// CARD-027: runs the periodic market ingestion sync outside Cloudflare
// Workers, whose Free-tier 10ms CPU budget the recognition+HTML-cleanup
// workload exceeds by ~200x (observed: ~2020ms median, 100% error rate).
// Invoked by .github/workflows/market-sync.yml on the same 6-hour cadence
// the Worker's Cron trigger used, and via workflow_dispatch for a manual
// run. The Worker keeps serving HTTP/API; this owns ingestion exclusively
// so the two runtimes never run the same sync twice (CARD-027's invariant).
import postgres from 'postgres'
import {
  GreenhousePublicSource,
  createBoardSource,
  parseJobBoardInput,
  MarketIngestionEngine,
  MarketFeedService,
  DeclarativeMarketRecognizer,
  composeKnowledge,
  PROMOTED_OPERATIONAL_KNOWLEDGE,
  assessOpportunityDescription,
  formatOpportunityForAssessment,
  makeOpportunityId,
} from '@provena/core'
import type { JobBoardProvider } from '@provena/core'
import profile from '../../provena-web/src/profile.js'
import {
  PostgresMarketOpportunityRepository,
  PostgresMarketPostingRepository,
  PostgresMarketModelStore,
  PostgresMarketAssessmentRepository,
  PostgresObservationSourceRepository,
} from './index.js'

const VALID_PROVIDERS = new Set<JobBoardProvider>(['greenhouse', 'ashby', 'lever', 'workable', 'recruitee', 'rss'])

function normalizeProvider(raw: string): JobBoardProvider | undefined {
  const lower = raw.toLowerCase().trim() as JobBoardProvider
  return VALID_PROVIDERS.has(lower) ? lower : undefined
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    console.error('DATABASE_URL is not set.')
    process.exit(1)
  }

  const sql = postgres(databaseUrl, { max: 5 })
  try {
    const oppRepo = new PostgresMarketOpportunityRepository(sql)
    const postRepo = new PostgresMarketPostingRepository(sql)
    const modelStore = new PostgresMarketModelStore(sql)
    const assessmentRepo = new PostgresMarketAssessmentRepository(sql)
    const sourceRepo = new PostgresObservationSourceRepository(sql)

    const composedK = composeKnowledge(...PROMOTED_OPERATIONAL_KNOWLEDGE)
    const recognizer = new DeclarativeMarketRecognizer(composedK)
    const engine = new MarketIngestionEngine(oppRepo, postRepo, modelStore, recognizer)
    const feedService = new MarketFeedService(postRepo, engine)

    const registered = await sourceRepo.list('valentin')
    const activeSources = registered.length > 0
      ? registered.filter(s => s.status.toLowerCase() !== 'paused')
      : [{
          id: 'stripe',
          profileId: 'valentin',
          name: 'Stripe Careers',
          provider: 'Greenhouse',
          url: 'https://boards.greenhouse.io/stripe',
          status: 'Watching',
          jobsObserved: 0,
        }]

    console.log(`Syncing ${activeSources.length} active observation source(s)...`)
    const digestHits: Array<{ source: string; title: string; recommendation: string; prof: number; pers: number; url?: string }> = []
    let totalNewlyAdded = 0

    for (const src of activeSources) {
      try {
        const explicitProvider = normalizeProvider(src.provider)
        const parsed = parseJobBoardInput(src.url || src.id, explicitProvider)
        const source = parsed.provider === 'greenhouse'
          ? new GreenhousePublicSource(parsed.boardToken, { maxSizeBytes: 10 * 1024 * 1024 })
          : createBoardSource(
              parsed.provider,
              parsed.provider === 'rss' ? parsed.canonicalUrl : parsed.boardToken,
              { maxSizeBytes: 10 * 1024 * 1024 },
            )

        const registration = {
          id: `${parsed.provider}-${parsed.boardToken}`,
          sourceType: parsed.provider,
          source,
          sourceBoardId: parsed.boardToken,
        }

        const result = await feedService.syncSource(registration, {
          now: new Date().toISOString(),
          marketKnowledgeVersion: composedK.version,
          recognitionOrder: 100,
        })

        console.log(`[${parsed.provider}:${parsed.boardToken}]`, JSON.stringify(result.ingestResult))
        totalNewlyAdded += result.ingestResult.newlyAddedPostings

        await sourceRepo.upsert({
          id: src.id,
          profileId: src.profileId,
          name: src.name,
          provider: src.provider,
          url: src.url,
          status: src.status,
          jobsObserved: result.ingestResult.totalIngested,
        })

        // CARD-028: materialize opportunity_assessments for every affected opportunity.
        const assessedAt = new Date().toISOString()
        const CONCURRENCY = 10
        let materialized = 0
        for (let i = 0; i < result.affectedOpportunityIds.length; i += CONCURRENCY) {
          const batch = result.affectedOpportunityIds.slice(i, i + CONCURRENCY)
          await Promise.all(batch.map(async (opportunityId) => {
            const oppId = makeOpportunityId(opportunityId)
            const [opp, postings] = await Promise.all([
              oppRepo.findById(oppId),
              postRepo.listByOpportunity(oppId),
            ])
            const posting = postings[0]
            if (!posting) return
            const assessmentText = formatOpportunityForAssessment({
              title: opp?.title,
              location: posting.location,
              description: posting.rawDescription,
            })
            const record = assessOpportunityDescription(opportunityId, assessmentText, profile, recognizer, assessedAt)
            await assessmentRepo.saveAssessment(record)
            if (record.recommendation === 'strong-candidate' || record.recommendation === 'consider') {
              digestHits.push({
                source: `${parsed.provider}:${parsed.boardToken}`,
                title: opp?.title ?? opportunityId,
                recommendation: record.recommendation,
                prof: record.professionalFit,
                pers: record.personalFit,
                url: posting.url,
              })
            }
            materialized++
          }))
        }
        console.log(`[${parsed.provider}:${parsed.boardToken}] Materialized ${materialized} assessment(s).`)
      } catch (err) {
        console.error(`[${src.provider}:${src.id}] Sync failed:`, err instanceof Error ? err.message : String(err))
      }
    }

    const webhookUrl = process.env.DIGEST_WEBHOOK_URL?.trim()
    if (webhookUrl && (totalNewlyAdded > 0 || digestHits.some(h => h.recommendation === 'strong-candidate'))) {
      const strong = digestHits.filter(h => h.recommendation === 'strong-candidate')
      const consider = digestHits.filter(h => h.recommendation === 'consider')
      const text = [
        `Provena Market Sync: ${totalNewlyAdded} new posting(s), ${strong.length} needs-attention, ${consider.length} worth-considering.`,
        ...strong.slice(0, 5).map(h => `• [ATTN] ${h.title} (${h.source}) ${h.url ?? ''}`),
        ...consider.slice(0, 5).map(h => `• [CONSIDER] ${h.title} (${h.source}) ${h.url ?? ''}`),
      ].join('\n')
      try {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, content: text, totalNewlyAdded, strong, consider }),
        })
        console.log('Sent digest webhook notification.')
      } catch (err) {
        console.error('Digest webhook failed:', err instanceof Error ? err.message : String(err))
      }
    }
  } finally {
    await sql.end()
  }
}

main().catch(err => {
  console.error(err instanceof Error ? err.message : String(err))
  process.exit(1)
})
