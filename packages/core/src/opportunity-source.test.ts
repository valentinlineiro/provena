import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateSafeUrl, extractJobFromHtml, DeclarativeMarketRecognizer, composeKnowledge, DEFAULT_SOFTWARE_KNOWLEDGE, MLOPS_KNOWLEDGE, GreenhousePublicSource, AshbyPublicSource, LeverPublicSource, WorkablePublicSource, RecruiteePublicSource, RssFeedSource, parseJobBoardInput, createBoardSource, hashOpportunityKey, reconcileBoardSync, MemoryOpportunityRepository } from './index.js'
import type { RawOpportunity } from './index.js'

test('validateSafeUrl accepts valid public HTTP/HTTPS URLs', () => {
  const url1 = validateSafeUrl('https://boards.greenhouse.io/company/jobs/12345')
  assert.equal(url1.hostname, 'boards.greenhouse.io')

  const url2 = validateSafeUrl('http://example.com/job')
  assert.equal(url2.hostname, 'example.com')
})

test('validateSafeUrl blocks SSRF attempts on internal/loopback IPs', () => {
  assert.throws(() => validateSafeUrl('http://localhost:8080/job'), /Security Violation \(SSRF\)/)
  assert.throws(() => validateSafeUrl('http://127.0.0.1/admin'), /Security Violation \(SSRF\)/)
  assert.throws(() => validateSafeUrl('http://192.168.1.1/router'), /Security Violation \(SSRF\)/)
  assert.throws(() => validateSafeUrl('http://10.0.0.1/internal'), /Security Violation \(SSRF\)/)
  assert.throws(() => validateSafeUrl('http://169.254.169.254/latest/meta-data/'), /Security Violation \(SSRF\)/)
  assert.throws(() => validateSafeUrl('ftp://example.com/file'), /Forbidden protocol/)
})

test('extractJobFromHtml extracts JSON-LD schema.org/JobPosting when present', () => {
  const sampleHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Senior MLOps Engineer at TechCorp</title>
        <script type="application/ld+json">
          {
            "@context": "https://schema.org/",
            "@type": "JobPosting",
            "title": "Senior MLOps Engineer",
            "description": "<p>We are looking for a Senior MLOps Engineer with expertise in Python, Kubernetes, and Databricks MLflow.</p>",
            "hiringOrganization": {
              "@type": "Organization",
              "name": "TechCorp"
            },
            "jobLocation": {
              "@type": "Place",
              "address": {
                "addressLocality": "Remote Spain"
              }
            }
          }
        </script>
      </head>
      <body><h1>Ignore body</h1></body>
    </html>
  `

  const extracted = extractJobFromHtml('https://example.com/jobs/1', sampleHtml)
  assert.equal(extracted.title, 'Senior MLOps Engineer')
  assert.equal(extracted.company, 'TechCorp')
  assert.equal(extracted.location, 'Remote Spain')
  assert.ok(extracted.description.includes('Python'))
  assert.ok(extracted.description.includes('Kubernetes'))
  assert.ok(extracted.description.includes('Databricks MLflow'))
})

test('extractJobFromHtml falls back to clean HTML extraction when JSON-LD is absent', () => {
  const sampleHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Staff Software Engineer - Acme Corp</title>
        <style>.nav { color: red; }</style>
        <script>console.log('script');</script>
      </head>
      <body>
        <nav>Nav links to ignore</nav>
        <header>Header to ignore</header>
        <main>
          <h1>Staff Software Engineer</h1>
          <p>Requisitos: Experiencia en Python, AWS y arquitecturas orientadas a eventos.</p>
        </main>
        <footer>Footer text to ignore</footer>
      </body>
    </html>
  `

  const extracted = extractJobFromHtml('https://example.com/jobs/2', sampleHtml)
  assert.equal(extracted.title, 'Staff Software Engineer - Acme Corp')
  assert.ok(!extracted.description.includes('Nav links to ignore'))
  assert.ok(!extracted.description.includes('Footer text to ignore'))
  assert.ok(extracted.description.includes('Experiencia en Python'))
})

test('O1.1 Equivalence Invariant: extracted RawOpportunity produces identical MarketModel to manual text copy', () => {
  const manualText = `Senior MLOps Engineer
Requirements: Python, Kubernetes, MLOps, MLflow, feature store, and Databricks Unity Catalog.`

  const jsonLdHtml = `
    <script type="application/ld+json">
      {
        "@type": "JobPosting",
        "title": "Senior MLOps Engineer",
        "description": "<p>Requirements: Python, Kubernetes, MLOps, MLflow, feature store, and Databricks Unity Catalog.</p>"
      }
    </script>
  `

  const extracted = extractJobFromHtml('https://example.com/mlops-job', jsonLdHtml)
  
  const composedK = composeKnowledge(DEFAULT_SOFTWARE_KNOWLEDGE, MLOPS_KNOWLEDGE)
  const recognizer = new DeclarativeMarketRecognizer(composedK)

  const mmManual = recognizer.extractMarketRequirements(manualText)
  const mmExtracted = recognizer.extractMarketRequirements(extracted.description)

  const conceptsManual = mmManual.requirements.map(r => r.concept)
  const conceptsExtracted = mmExtracted.requirements.map(r => r.concept)

  assert.deepEqual(conceptsExtracted, conceptsManual, 'MarketModel requirements extracted via URL source must match manual copy')
})

test('GreenhousePublicSource.fetchAllBoardJobs maps the board jobs list to RawOpportunity[]', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async (input: string | URL) => {
    assert.ok(String(input).includes('boards-api.greenhouse.io/v1/boards/acme/jobs'))
    return new Response(JSON.stringify({
      jobs: [
        {
          id: 42,
          internal_job_id: 1,
          title: 'Senior MLOps Engineer',
          location: { name: 'Remote' },
          absolute_url: 'https://boards.greenhouse.io/acme/jobs/42',
          updated_at: '2026-01-01T00:00:00Z',
          content: '<p>Requirements: Python, Kubernetes, MLflow.</p>',
        },
      ],
    }), { status: 200, headers: { 'content-type': 'application/json' } })
  }) as typeof fetch

  try {
    const source = new GreenhousePublicSource('acme')
    const raws = await source.fetchAllBoardJobs()

    assert.equal(raws.length, 1)
    assert.equal(raws[0]!.source, 'greenhouse')
    assert.equal(raws[0]!.externalId, '42')
    assert.equal(raws[0]!.title, 'Senior MLOps Engineer')
    assert.equal(raws[0]!.location, 'Remote')
    assert.ok(raws[0]!.description.includes('Python'))
    assert.ok(!raws[0]!.description.includes('<p>'))
    assert.equal(hashOpportunityKey(raws[0]!), 'opp-acme-42')
  } finally {
    globalThis.fetch = originalFetch
  }
})

function fakeRaw(id: number, title = `Job ${id}`): RawOpportunity {
  return {
    externalId: String(id),
    source: 'greenhouse',
    url: `https://boards.greenhouse.io/acme/jobs/${id}`,
    title,
    company: 'acme',
    description: `Requirements for ${title}`,
  }
}

const fakeEvaluate = (raw: RawOpportunity) => ({
  evaluation: { rawOpportunity: raw } as any,
  knowledgeVersion: 'test-1.0.0',
})

const inScopeAcme = (raw: RawOpportunity) => raw.source === 'greenhouse' && raw.company === 'acme'

test('reconcileBoardSync: O1.3A market memory invariant — A,B,C then A,C,D reconciles seen/lastSeen/active correctly', () => {
  const t0 = '2026-08-05T00:00:00Z'
  const first = reconcileBoardSync([], [fakeRaw(1), fakeRaw(2), fakeRaw(3)], inScopeAcme, fakeEvaluate, t0)
  assert.equal(first.newlyAddedCount, 3)
  assert.ok(first.opportunities.every(o => o.active && o.firstSeenAt === t0 && o.lastSeenAt === t0))

  const t1 = '2026-08-06T00:00:00Z'
  const second = reconcileBoardSync(first.opportunities, [fakeRaw(1), fakeRaw(3), fakeRaw(4)], inScopeAcme, fakeEvaluate, t1)

  const byId = new Map(second.opportunities.map(o => [o.id, o]))
  const a = byId.get(hashOpportunityKey(fakeRaw(1)))!
  const b = byId.get(hashOpportunityKey(fakeRaw(2)))!
  const c = byId.get(hashOpportunityKey(fakeRaw(3)))!
  const d = byId.get(hashOpportunityKey(fakeRaw(4)))!

  assert.equal(second.newlyAddedCount, 1, 'only D is new')
  assert.equal(a.active, true)
  assert.equal(a.lastSeenAt, t1, 'A was seen again, lastSeenAt bumped')
  assert.equal(a.firstSeenAt, t0, 'A firstSeenAt must not change')

  assert.equal(b.active, false, 'B disappeared from the board, marked inactive not deleted')
  assert.equal(b.lastSeenAt, t0, 'B was not re-observed, lastSeenAt stays at t0')
  assert.ok(byId.has(b.id), 'B must still be present in memory, never deleted')

  assert.equal(c.active, true)
  assert.equal(c.lastSeenAt, t1)

  assert.equal(d.active, true)
  assert.equal(d.firstSeenAt, t1)
  assert.equal(d.userDecision, 'new')
})

test('reconcileBoardSync: a human decision on an opportunity survives it disappearing from the source', () => {
  const t0 = '2026-08-05T00:00:00Z'
  const first = reconcileBoardSync([], [fakeRaw(1)], inScopeAcme, fakeEvaluate, t0)
  const applied = { ...first.opportunities[0]!, userDecision: 'dismissed' as const }

  const t1 = '2026-08-06T00:00:00Z'
  const second = reconcileBoardSync([applied], [], inScopeAcme, fakeEvaluate, t1)

  assert.equal(second.opportunities.length, 1)
  assert.equal(second.opportunities[0]!.userDecision, 'dismissed', 'decision must not be lost when position closes')
  assert.equal(second.opportunities[0]!.active, false)
})

test('reconcileBoardSync only deactivates opportunities in scope for this sync, leaving other sources untouched', () => {
  const t0 = '2026-08-05T00:00:00Z'
  const acmeOpp = reconcileBoardSync([], [fakeRaw(1)], inScopeAcme, fakeEvaluate, t0).opportunities[0]!
  const urlOpp = {
    ...acmeOpp,
    id: 'opp-hash-example_com_jobs_9',
    raw: { source: 'url-fetch', url: 'https://example.com/jobs/9', title: 'Unrelated Job', description: 'x' } as RawOpportunity,
  }

  const t1 = '2026-08-06T00:00:00Z'
  const result = reconcileBoardSync([acmeOpp, urlOpp], [], inScopeAcme, fakeEvaluate, t1)
  const byId = new Map(result.opportunities.map(o => [o.id, o]))

  assert.equal(byId.get(acmeOpp.id)!.active, false, 'acme board sync deactivates its own missing posting')
  assert.equal(byId.get(urlOpp.id)!.active, true, 'unrelated url-sourced opportunity must not be touched by an acme board sync')
})

test('MemoryOpportunityRepository: save/findById/findByDedupeKey/updateDecision round trip without losing evaluation history', async () => {
  const repo = new MemoryOpportunityRepository()
  const raw = fakeRaw(1)
  const id = hashOpportunityKey(raw)
  const stored = {
    id,
    raw,
    firstSeenAt: '2026-08-05T00:00:00Z',
    lastSeenAt: '2026-08-05T00:00:00Z',
    active: true,
    evaluation: { rawOpportunity: raw } as any,
    evaluatedAt: '2026-08-05T00:00:00Z',
    knowledgeVersion: 'test-1.0.0',
    userDecision: 'new' as const,
    createdAt: '2026-08-05T00:00:00Z',
    updatedAt: '2026-08-05T00:00:00Z',
  }

  await repo.save(stored)
  assert.deepEqual(await repo.findById(id), stored)
  assert.deepEqual(await repo.findByDedupeKey(id), stored)

  await repo.updateDecision(id, 'interested')
  const updated = await repo.findById(id)
  assert.equal(updated!.userDecision, 'interested')
  assert.deepEqual(updated!.evaluation, stored.evaluation, 'evaluation snapshot must survive a decision update')
  assert.equal(updated!.firstSeenAt, stored.firstSeenAt)
})

test('GreenhousePublicSource.fetchAllBoardJobs returns empty array when jobs field is missing', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({}), { status: 200, headers: { 'content-type': 'application/json' } })
  ) as typeof fetch

  try {
    const source = new GreenhousePublicSource('empty-board')
    const raws = await source.fetchAllBoardJobs()
    assert.deepEqual(raws, [])
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('parseJobBoardInput detects Greenhouse, Ashby, and Lever from URLs and shorthands', () => {
  assert.deepEqual(parseJobBoardInput('https://boards.greenhouse.io/openai'), {
    provider: 'greenhouse',
    boardToken: 'openai',
    canonicalUrl: 'https://boards.greenhouse.io/openai',
  })
  assert.deepEqual(parseJobBoardInput('https://jobs.ashbyhq.com/anthropic'), {
    provider: 'ashby',
    boardToken: 'anthropic',
    canonicalUrl: 'https://jobs.ashbyhq.com/anthropic',
  })
  assert.deepEqual(parseJobBoardInput('https://jobs.lever.co/linear'), {
    provider: 'lever',
    boardToken: 'linear',
    canonicalUrl: 'https://jobs.lever.co/linear',
  })
  assert.deepEqual(parseJobBoardInput('ashby:vercel'), {
    provider: 'ashby',
    boardToken: 'vercel',
    canonicalUrl: 'https://jobs.ashbyhq.com/vercel',
  })
  assert.deepEqual(parseJobBoardInput('stripe'), {
    provider: 'greenhouse',
    boardToken: 'stripe',
    canonicalUrl: 'https://boards.greenhouse.io/stripe',
  })
})

test('AshbyPublicSource.fetchAllBoardJobs maps Ashby posting API payload to RawOpportunity[]', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({
      jobs: [{
        id: 'ash-1',
        title: 'Staff Systems Engineer',
        location: 'Remote',
        jobUrl: 'https://jobs.ashbyhq.com/anthropic/ash-1',
        publishedAt: '2026-10-01T00:00:00Z',
        descriptionPlain: 'Build distributed TypeScript and Kubernetes systems.',
      }],
    }), { status: 200, headers: { 'content-type': 'application/json' } })
  ) as typeof fetch

  try {
    const source = createBoardSource('ashby', 'anthropic')
    assert.ok(source instanceof AshbyPublicSource)
    const raws = await source.fetchAllBoardJobs()
    assert.equal(raws.length, 1)
    assert.equal(raws[0]!.source, 'ashby')
    assert.equal(raws[0]!.externalId, 'ash-1')
    assert.equal(raws[0]!.title, 'Staff Systems Engineer')
    assert.equal(raws[0]!.location, 'Remote')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('LeverPublicSource.fetchAllBoardJobs maps Lever posting API payload including lists to RawOpportunity[]', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async () =>
    new Response(JSON.stringify([{
      id: 'lev-1',
      text: 'Principal Architect',
      hostedUrl: 'https://jobs.lever.co/linear/lev-1',
      createdAt: 1767225600000,
      categories: { location: 'Remote Europe' },
      descriptionPlain: 'Lead architecture evolution.',
      lists: [{ text: 'Requirements', content: '<li>TypeScript</li><li>Distributed systems</li>' }],
    }]), { status: 200, headers: { 'content-type': 'application/json' } })
  ) as typeof fetch

  try {
    const source = createBoardSource('lever', 'linear')
    assert.ok(source instanceof LeverPublicSource)
    const raws = await source.fetchAllBoardJobs()
    assert.equal(raws.length, 1)
    assert.equal(raws[0]!.source, 'lever')
    assert.equal(raws[0]!.externalId, 'lev-1')
    assert.equal(raws[0]!.title, 'Principal Architect')
    assert.ok(raws[0]!.description.includes('TypeScript'))
    assert.equal(raws[0]!.location, 'Remote Europe')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('parseJobBoardInput detects Workable, Recruitee, and RSS/Atom feeds', () => {
  assert.deepEqual(parseJobBoardInput('https://apply.workable.com/acme-corp/'), {
    provider: 'workable',
    boardToken: 'acme-corp',
    canonicalUrl: 'https://apply.workable.com/acme-corp/',
  })
  assert.deepEqual(parseJobBoardInput('https://acme.recruitee.com/'), {
    provider: 'recruitee',
    boardToken: 'acme',
    canonicalUrl: 'https://acme.recruitee.com/',
  })
  assert.deepEqual(parseJobBoardInput('workable:beta'), {
    provider: 'workable',
    boardToken: 'beta',
    canonicalUrl: 'https://apply.workable.com/beta/',
  })
  assert.deepEqual(parseJobBoardInput('recruitee:gamma'), {
    provider: 'recruitee',
    boardToken: 'gamma',
    canonicalUrl: 'https://gamma.recruitee.com/',
  })
  const rssParsed = parseJobBoardInput('https://weworkremotely.com/categories/remote-programming-jobs.rss')
  assert.equal(rssParsed.provider, 'rss')
  assert.equal(rssParsed.canonicalUrl, 'https://weworkremotely.com/categories/remote-programming-jobs.rss')
  assert.ok(rssParsed.boardToken.startsWith('weworkremotely.com-'))
})

test('WorkablePublicSource, RecruiteePublicSource, and RssFeedSource map payloads to RawOpportunity[]', async () => {
  const originalFetch = globalThis.fetch
  try {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({
        jobs: [{
          title: 'Staff Platform Engineer',
          shortcode: 'WK123',
          url: 'https://apply.workable.com/acme/j/WK123/',
          city: 'Madrid',
          country: 'Spain',
          telecommuting: true,
          published_on: '2026-10-01',
          description: '<p>TypeScript &amp; Node.js platform engineering.</p>',
          requirements: '<ul><li>Distributed systems</li></ul>',
        }],
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    ) as typeof fetch

    const wk = createBoardSource('workable', 'acme')
    assert.ok(wk instanceof WorkablePublicSource)
    const wkJobs = await wk.fetchAllBoardJobs()
    assert.equal(wkJobs.length, 1)
    assert.equal(wkJobs[0]!.source, 'workable')
    assert.equal(wkJobs[0]!.externalId, 'WK123')
    assert.equal(wkJobs[0]!.location, 'Madrid, Spain (Remote)')
    assert.ok(wkJobs[0]!.description.includes('TypeScript & Node.js'))

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({
        offers: [{
          id: 901,
          slug: 'principal-ts',
          title: 'Principal TypeScript Engineer',
          careers_url: 'https://acme.recruitee.com/o/principal-ts',
          remote: true,
          description: '<p>Build resilient APIs.</p>',
          requirements: '<p>TypeScript and Postgres</p>',
        }],
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    ) as typeof fetch

    const rec = createBoardSource('recruitee', 'acme')
    assert.ok(rec instanceof RecruiteePublicSource)
    const recJobs = await rec.fetchAllBoardJobs()
    assert.equal(recJobs.length, 1)
    assert.equal(recJobs[0]!.source, 'recruitee')
    assert.equal(recJobs[0]!.externalId, '901')
    assert.equal(recJobs[0]!.location, 'Remote')
    assert.ok(recJobs[0]!.description.includes('Postgres'))

    globalThis.fetch = (async () =>
      new Response(`<?xml version="1.0" encoding="UTF-8"?>
        <rss version="2.0"><channel><title>Jobs</title>
          <item>
            <title><![CDATA[Senior Backend Engineer]]></title>
            <link>https://jobs.example.com/1</link>
            <guid>job-1</guid>
            <description><![CDATA[<p>TypeScript, Postgres, Kafka</p>]]></description>
            <pubDate>Tue, 01 Oct 2026 10:00:00 GMT</pubDate>
          </item>
        </channel></rss>`, { status: 200, headers: { 'content-type': 'application/xml' } })
    ) as typeof fetch

    const rss = createBoardSource('rss', 'https://jobs.example.com/feed.rss')
    assert.ok(rss instanceof RssFeedSource)
    const rssJobs = await rss.fetchAllBoardJobs()
    assert.equal(rssJobs.length, 1)
    assert.equal(rssJobs[0]!.source, 'rss')
    assert.equal(rssJobs[0]!.title, 'Senior Backend Engineer')
    assert.ok(rssJobs[0]!.description.includes('Kafka'))

    globalThis.fetch = (async () =>
      new Response(`<?xml version="1.0" encoding="UTF-8"?>
        <feed xmlns="http://www.w3.org/2005/Atom">
          <entry>
            <id>atom-42</id>
            <title>Staff Architect</title>
            <link href="https://jobs.example.com/atom-42" />
            <summary>Distributed systems &amp; Rust</summary>
            <updated>2026-10-02T12:00:00Z</updated>
          </entry>
        </feed>`, { status: 200, headers: { 'content-type': 'application/atom+xml' } })
    ) as typeof fetch

    const atomJobs = await rss.fetchAllBoardJobs()
    assert.equal(atomJobs.length, 1)
    assert.equal(atomJobs[0]!.externalId, 'atom-42')
    assert.equal(atomJobs[0]!.title, 'Staff Architect')
    assert.ok(atomJobs[0]!.description.includes('Rust'))
  } finally {
    globalThis.fetch = originalFetch
  }
})
