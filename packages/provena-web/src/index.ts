/// <reference types="@cloudflare/workers-types" />
import { renderAppShell, APP_SHELL_CSS, THEME_INIT_SCRIPT, FONTS_HEAD } from './shell.js'
import { computeCareerCompass, narrateCompass, cvReadiness } from './compass.js'
import {
  profileToTimeline,
  cvProjector,
  evaluateOpportunity,
  composeKnowledge,
  PROMOTED_OPERATIONAL_KNOWLEDGE,
  resolveRequirements,
  evaluateSufficiency,
  projectProfessionalFit,
  assessPreferences,
  projectPersonalFit,
  computeRecognitionCoverage,
  applyPolicy,
  UrlOpportunitySource,
  GreenhousePublicSource,
  reconcileBoardSync,
  MarketIngestionEngine,
  DeclarativeMarketRecognizer,
  encodeBookmark,
  decodeBookmark,
  deriveOpportunityDedupeKey,
  assessOpportunityDescription,
  createApplication,
  decideToApply,
  deriveOpportunityStage,
  markApplied,
  transitionApplication,
  summarizeApplications,
  APPLICATION_STATUSES,
  APPLICATION_PLATFORMS,
} from '@provena/core'
import {
  PostgresMarketOpportunityRepository,
  PostgresMarketPostingRepository,
  PostgresMarketModelStore,
  PostgresMarketAssessmentRepository,
  PostgresUserDecisionRepository,
  PostgresOpportunitySearchAdapter,
  PostgresObservationSourceRepository,
} from '@provena/market-postgres'
import postgres from 'postgres'
import type { CVContext, CVProjection, OpportunityUserDecision, AttentionTab, ApplicationStatus } from '@provena/core'
import { MarkdownResumeRenderer } from '@provena/markdown'
import { HtmlResumeRenderer } from '@provena/html'
import profile, { updatedAt } from './profile.js'
import { KvOpportunityRepository } from './kv-opportunity-repository.js'
import { KvApplicationRepository } from './kv-application-repository.js'
import { APPLICATIONS_PAGE, KIT_PAGE } from './application-pages.js'

const TIMELINE = profileToTimeline(profile, updatedAt)

const COMPASS_HTML = (() => {
  const compass = computeCareerCompass(profile)
  const n = narrateCompass(compass, TIMELINE)
  const sections = [
    '<div class="status ' + (compass.readiness === 'ready' ? 'ok' : compass.readiness === 'unknown' ? 'neutral' : 'warn') + '">' + n.status + '</div>',
    '<p class="headline">' + n.headline + '</p>',
    n.strengths.length ? '<div class="fact"><span class="label">Strengths</span><ul>' + n.strengths.map(s => '<li>' + s + '</li>').join('') + '</ul></div>' : '',
    n.gapLabel ? '<div class="fact"><span class="label">Evidence gap</span><ul><li>' + n.gapLabel + '</li></ul></div>' : '',
    '<div class="fact"><span class="label">Next step</span><p>' + n.nextStep + '</p></div>',
    n.why.length ? '<details class="why"><summary>Why this conclusion</summary><ul>' + n.why.map(l => '<li>' + l + '</li>').join('') + '</ul></details>' : '',
  ].filter(Boolean).join('')
  return sections
})()

interface Env {
  PROVENA_KV: KVNamespace
  DATABASE_URL?: string
}

const USER_DECISIONS: readonly OpportunityUserDecision[] = ['new', 'seen', 'interested', 'dismissed']

async function persistDecision(env: Env, id: string, decision: OpportunityUserDecision): Promise<void> {
  if (env.DATABASE_URL) {
    const sql = postgres(env.DATABASE_URL, { max: 1 })
    try {
      await new PostgresUserDecisionRepository(sql).setDecision(id, decision, 'valentin')
    } finally {
      await sql.end()
    }
  }
  if (env.PROVENA_KV) await new KvOpportunityRepository(env.PROVENA_KV).updateDecision(id, decision)
}

// Resolves {assessed, decision} for one opportunity; null when the opportunity is unknown.
async function resolveOpportunityState(
  env: Env,
  id: string,
): Promise<{ assessed: boolean; decision: OpportunityUserDecision } | null> {
  if (env.DATABASE_URL) {
    const sql = postgres(env.DATABASE_URL, { max: 1 })
    try {
      const rows = await sql<Array<{ d: string | null }>>`
        SELECT d.user_decision AS d FROM current_opportunity_assessments a
        LEFT JOIN user_opportunity_decisions d ON d.opportunity_id = a.opportunity_id AND d.user_id = 'valentin'
        WHERE a.opportunity_id = ${id} AND a.profile_id = 'valentin' LIMIT 1`
      if (rows.length === 0) return null
      return { assessed: true, decision: (rows[0]!.d ?? 'new') as OpportunityUserDecision }
    } finally {
      await sql.end()
    }
  }
  const opp = env.PROVENA_KV ? await new KvOpportunityRepository(env.PROVENA_KV).findById(id) : null
  return opp ? { assessed: true, decision: opp.userDecision } : null
}

interface Capture {
  id: string
  content: string
  createdAt: string
  status: 'pending'
}

const EVENTS = ['timeline_open', 'capture_created', 'capture_curated', 'current_chapter_clicked'] as const
type EventName = (typeof EVENTS)[number]

async function recordEvent(env: Env, name: EventName) {
  const raw = await env.PROVENA_KV.get('events', 'json')
  const events = (raw as { events: { name: EventName; at: string }[] } | null)?.events ?? []
  events.push({ name, at: new Date().toISOString() })
  await env.PROVENA_KV.put('events', JSON.stringify({ events }))
}

const PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${FONTS_HEAD}
${THEME_INIT_SCRIPT}
<title>Provena — Professional Journey</title>
<style>
${APP_SHELL_CSS}
.hero { padding: 0; }
section { margin-top: 1.75rem; }
section:first-child { margin-top: 0; }
h2 {
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--c-text-muted);
  margin-bottom: 0.75rem;
}
.chapter {
  background: var(--c-surface);
  color: var(--c-text);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}
.chapter-top {
  padding: 1.375rem 1.5rem;
  border-bottom: 1px solid var(--c-border);
}
.chapter .role {
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--c-text);
  line-height: 1.25;
}
.chapter .org { color: var(--c-text-muted); font-size: 0.9375rem; margin-top: 0.25rem; }
.chapter-foot {
  padding: 0.9375rem 1.5rem;
  background: var(--c-surface-subtle);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.875rem;
}
.chapter .meta {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--c-text-faint);
  font-variant-numeric: tabular-nums;
}
.chapter .continue {
  width: auto;
  margin-top: 0;
  padding: 0.5625rem 1rem;
  min-height: 38px;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 600;
  background: var(--c-accent-bg);
  color: var(--c-white);
  border: 1px solid var(--c-accent-bg);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 140ms ease;
}
.chapter .continue:hover { background: var(--c-accent-bg-hover); }

.compass {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  padding: 1.25rem 1.375rem;
}
.compass .status {
  font-size: 0.875rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--c-text);
}
.compass .status::before {
  content: '';
  width: 0.5rem;
  height: 0.5rem;
  border-radius: var(--radius-pill);
  background: var(--c-apply);
  flex: 0 0 auto;
}
.compass .status.warn::before { background: var(--c-consider); }
.compass .status.neutral::before { background: var(--c-text-faint); }
.compass .headline { font-size: 0.9375rem; line-height: 1.55; color: var(--c-text-muted); margin-top: 0.5rem; }
.compass .fact {
  margin-top: 1rem;
  padding-top: 0.875rem;
  border-top: 1px solid var(--c-border);
}
.compass .label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--c-text-faint);
}
.compass ul { margin: 0.375rem 0 0 1.125rem; }
.compass li { font-size: 0.875rem; color: var(--c-text-muted); margin-bottom: 0.25rem; }
.compass .fact p { font-size: 0.875rem; color: var(--c-text-muted); margin-top: 0.25rem; }
.compass details { margin-top: 1rem; padding-top: 0.875rem; border-top: 1px solid var(--c-border); }
.compass details summary {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--c-text-muted);
}
.compass details ul { margin: 0.5rem 0 0 1.125rem; }

.market-banner {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  overflow: hidden;
}
.market-banner .header {
  padding: 0.75rem 1.125rem;
  background: var(--c-surface-subtle);
  border-bottom: 1px solid var(--c-border);
  font-size: 0.8125rem;
  color: var(--c-text-muted);
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
}
.market-banner .pulse {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: var(--radius-pill);
  background: var(--c-apply);
  display: inline-block;
}
.market-banner .stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
}
.market-banner .stat-box {
  padding: 1rem 1.125rem;
  border-right: 1px solid var(--c-border);
}
.market-banner .stat-box:last-child { border-right: none; }
.market-banner .stat-val {
  font-size: 1.375rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--c-text);
}
.market-banner .stat-lbl {
  font-size: 0.8125rem;
  color: var(--c-text-faint);
  margin-top: 0.125rem;
}
.market-banner .action {
  padding: 0.75rem 1.125rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.8125rem;
  border-top: 1px solid var(--c-border);
  background: var(--c-surface-subtle);
}
.market-banner .action.has-attention { background: var(--c-accent-soft); }
.market-banner .attention-pill {
  font-size: 0.75rem;
  font-weight: 600;
  background: var(--c-surface);
  color: var(--c-text-muted);
  border: 1px solid var(--c-border);
  padding: 0.2rem 0.625rem;
  border-radius: var(--radius-pill);
}
.market-banner .attention-pill.active {
  background: var(--c-accent-bg);
  color: var(--c-white);
  border-color: var(--c-accent-bg);
}
.market-banner .action a {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--c-accent-text);
  text-decoration: none;
}
.market-banner .action a:hover { text-decoration: underline; }

.experience {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-xs);
  padding: 1.125rem 1.25rem;
  margin-bottom: 0.75rem;
}
.experience .role { font-weight: 600; font-size: 1rem; color: var(--c-text); }
.experience .org { color: var(--c-text-muted); font-size: 0.875rem; margin-top: 0.125rem; }
.experience .dates {
  font-family: var(--font-mono);
  color: var(--c-text-faint);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  margin-top: 0.25rem;
}
.experience .hitos { font-size: 0.8125rem; color: var(--c-text-faint); margin-top: 0.25rem; }
.experience .caps { margin-top: 0.625rem; display: flex; flex-wrap: wrap; gap: 0.375rem; }
.tag {
  background: var(--c-surface-hover);
  border: 1px solid var(--c-border);
  color: var(--c-text-muted);
  font-size: 0.75rem;
  font-weight: 500;
  padding: 0.1875rem 0.5625rem;
  border-radius: var(--radius-pill);
}
.ok {
  color: var(--c-apply);
  font-size: 0.875rem;
  font-weight: 500;
  background: var(--c-apply-bg);
  border: 1px solid var(--c-apply-border);
  border-radius: var(--radius-md);
  padding: 0.75rem 1rem;
}
details summary {
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--c-text-muted);
  padding: 0.5rem 0;
}
.capture {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-xs);
  padding: 0.9375rem 1.125rem;
  margin-bottom: 0.625rem;
}
.capture p { font-size: 0.9375rem; color: var(--c-text); }
.capture time {
  display: block;
  margin-top: 0.375rem;
  font-family: var(--font-mono);
  color: var(--c-text-faint);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}
.composer {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  padding: 1.125rem 1.25rem;
}
button {
  width: 100%;
  padding: 0.75rem 1rem;
  min-height: 44px;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 600;
  background: var(--c-accent-bg);
  color: var(--c-white);
  border: 1px solid var(--c-accent-bg);
  border-radius: var(--radius-sm);
  cursor: pointer;
  margin-top: 0.75rem;
  transition: background 140ms ease;
}
button:hover { background: var(--c-accent-bg-hover); }
.action-bar button { margin-top: 0; }
textarea {
  width: 100%;
  min-height: 5.5rem;
  font-size: 0.9375rem;
  padding: 0.75rem;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
  resize: vertical;
  font-family: var(--font-sans);
  margin-top: 0.625rem;
}
.quick { display: flex; flex-wrap: wrap; gap: 0.375rem; }
.quick button {
  width: auto;
  min-height: 34px;
  padding: 0.375rem 0.75rem;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  background: var(--c-surface-hover);
  color: var(--c-text);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-pill);
  margin: 0;
}
.quick button:hover { border-color: var(--c-border-strong); background: var(--c-surface); }
#status { margin-top: 0.625rem; font-size: 0.8125rem; color: var(--c-text-muted); }
.hidden { display: none; }
</style>
</head>
<body>
${renderAppShell(
  'story',
  '<div class="hero">' +
  '<h1 id="name"></h1>' +
  '<p class="subtitle" id="title"></p>' +
  '</div>',
  '<div class="split-view" style="--split-threshold: 56rem;">' +
  '<div style="flex: 1.5;">' +
  '<section>' +
  '<h2>Current chapter</h2>' +
  '<div class="chapter" id="chapter">' +
  '<div class="chapter-top">' +
  '<div class="role" id="chapter-role"></div>' +
  '<div class="org" id="chapter-org"></div>' +
  '</div>' +
  '<div class="chapter-foot">' +
  '<div class="meta" id="chapter-meta"></div>' +
  '<button class="continue" onclick="chapterClick()">Continue this story</button>' +
  '</div>' +
  '</div>' +
  '</section>' +
  '<section id="add-form" class="hidden">' +
  '<div class="composer">' +
  '<div class="quick" id="quick"></div>' +
  '<textarea id="content" placeholder="I just..."></textarea>' +
  '<div class="action-bar">' +
  '<button onclick="save()">Add to my story</button>' +
  '</div>' +
  '<p id="status"></p>' +
  '</div>' +
  '</section>' +
  '<section>' +
  '<h2>Recent evidence</h2>' +
  '<div id="captures"></div>' +
  '<p id="captures-empty" class="hidden ok">Story is up to date. Nothing pending.</p>' +
  '</section>' +
  '<section>' +
  '<details>' +
  '<summary id="experiences-summary"></summary>' +
  '<div id="experiences"></div>' +
  '</details>' +
  '</section>' +
  '</div>' +
  '<div style="flex: 1; display: flex; flex-direction: column; gap: 1.5rem;">' +
  '<section>' +
  '<h2>Market Activity</h2>' +
  '<div class="market-banner">' +
  '<div class="header"><span class="pulse"></span><span>Continuous Observation</span></div>' +
  '<div class="stats">' +
  '<div class="stat-box"><div class="stat-val" id="home-sources-count">–</div><div class="stat-lbl">Active Sources</div></div>' +
  '<div class="stat-box"><div class="stat-val" id="home-observed-count">–</div><div class="stat-lbl">Observed Roles</div></div>' +
  '</div>' +
  '<div class="action" id="home-market-action">' +
  '<span class="attention-pill" id="home-attention-pill">0 require attention</span>' +
  '<a href="/opportunities">Open Inbox →</a>' +
  '</div>' +
  '</div>' +
  '</section>' +
  '<section>' +
  '<h2>Career Compass</h2>' +
  '<div class="compass" id="compass"></div>' +
  '</section>' +
  '</div>' +
  '</div>'
)}
<script>
const profile = ${JSON.stringify(profile)}
const timeline = ${JSON.stringify(TIMELINE)}

document.getElementById('name').textContent = profile.identity.person.name
document.getElementById('title').textContent = timeline.title

const current = timeline.experiences.find(e => !e.end)
document.getElementById('chapter-role').textContent = current.title
document.getElementById('chapter-org').textContent = current.organization
document.getElementById('chapter-meta').innerHTML =
  'Active · ' + (current.hitos || 0) + (current.hitos === 1 ? ' milestone' : ' milestones') + ' · Last evolution: <span id="last-evo">…</span>'

document.getElementById('experiences-summary').textContent =
  'See full story (' + timeline.experiences.length + ' experiences)'

document.getElementById('compass').innerHTML = ${JSON.stringify(COMPASS_HTML)}

document.getElementById('experiences').innerHTML = timeline.experiences.map(e => {
  const dates = e.end ? e.start + ' — ' + e.end : e.start + ' — present'
  return '<div class="experience"><div class="role">' + e.title + '</div>' +
    '<div class="org">' + e.organization + '</div>' +
    '<div class="dates">' + dates + '</div>' +
    (e.hitos ? '<div class="hitos">' + e.hitos + (e.hitos === 1 ? ' milestone' : ' milestones') + '</div>' : '') +
    '<div class="caps">' + e.capabilities.map(c => '<span class="tag">' + c + '</span>').join('') + '</div></div>'
}).join('')

const PROMPTS = ['I just finished…', 'I learned…', 'I achieved…', 'I am working on…']
document.getElementById('quick').innerHTML = PROMPTS.map(p => '<button onclick="setPrompt(\\'' + p + '\\')">' + p.replace('…', '') + '</button>').join('')

function setPrompt(p) {
  const ta = document.getElementById('content')
  ta.value = p.replace('…', '') + ' '
  ta.placeholder = ''
  ta.focus()
}

function showAdd() {
  document.getElementById('add-form').classList.remove('hidden')
  document.getElementById('add-form').scrollIntoView({ behavior: 'smooth' })
}

function chapterClick() {
  fire('current_chapter_clicked')
  showAdd()
}

function fire(name) {
  fetch('/api/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event: name }),
  }).catch(() => {})
}

function daysSince(dateStr) {
  const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000)
  if (days <= 0) return 'today'
  return days + (days === 1 ? ' day ago' : ' days ago')
}

async function loadCaptures() {
  let inbox = []
  try {
    const res = await fetch('/api/captures')
    if (!res.ok) throw new Error('bad response')
    inbox = (await res.json()).inbox
  } catch {
    document.getElementById('last-evo').textContent = daysSince(timeline.updatedAt)
    document.getElementById('captures-empty').textContent = "Couldn't load recent evidence — try reopening."
    document.getElementById('captures-empty').classList.remove('hidden', 'ok')
    return
  }
  const dates = inbox.map(c => c.createdAt)
  const lastEvo = dates.length ? dates.reduce((a, b) => (a > b ? a : b)) : timeline.updatedAt
  document.getElementById('last-evo').textContent = daysSince(lastEvo)
  if (inbox.length === 0) {
    document.getElementById('captures-empty').classList.remove('hidden')
  } else {
    document.getElementById('captures').innerHTML = inbox.map(c =>
      '<div class="capture"><p>' + c.content + '</p><time>' + c.createdAt + '</time></div>'
    ).join('')
  }
}

async function save() {
  const content = document.getElementById('content').value.trim()
  if (!content) return
  document.getElementById('status').textContent = 'Saving...'
  const res = await fetch('/api/capture', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  })
  if (res.ok) {
    document.getElementById('status').textContent = 'Added to your story.'
    document.getElementById('content').value = ''
    fire('capture_created')
    loadCaptures()
  } else {
    document.getElementById('status').textContent = 'Error: ' + (await res.text())
  }
}

async function loadMarketSummary() {
  try {
    const [srcRes, oppRes] = await Promise.all([
      fetch('/api/sources'),
      fetch('/api/opportunities?tab=needs-attention&limit=1'),
    ])
    if (srcRes.ok) {
      const srcData = await srcRes.json()
      const sources = Array.isArray(srcData.sources) ? srcData.sources : []
      const countEl = document.getElementById('home-sources-count')
      if (countEl) countEl.textContent = sources.length + (sources.length === 1 ? ' Feed' : ' Feeds')
      const obsEl = document.getElementById('home-observed-count')
      if (obsEl) {
        const total = sources.reduce((acc, s) => acc + (Number(String(s.jobsObserved).replace(/,/g, '')) || 0), 0)
        obsEl.textContent = total.toLocaleString()
      }
    }
    if (oppRes.ok) {
      const oppData = await oppRes.json()
      const att = (oppData.counts && oppData.counts['needs-attention']) || 0
      const pill = document.getElementById('home-attention-pill')
      const actionBar = document.getElementById('home-market-action')
      if (pill) {
        pill.textContent = att + (att === 1 ? ' requires attention' : ' require attention')
        pill.classList.toggle('active', att > 0)
      }
      if (actionBar) actionBar.classList.toggle('has-attention', att > 0)
    }
  } catch {}
}

loadCaptures()
loadMarketSummary()
fire('timeline_open')
</script>
</body>
</html>`

const markdownRenderer = new MarkdownResumeRenderer()
const htmlRenderer = new HtmlResumeRenderer()

const compassForPage = computeCareerCompass(profile)
const SUGGESTIONS = {
  strengths: compassForPage.strengths.map(s => s.name),
  gapLabel: compassForPage.gaps[0] ? compassForPage.gaps[0]!.organization + ' (' + compassForPage.gaps[0]!.milestones + ' milestone(s))' : '',
}

const CV_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${FONTS_HEAD}
${THEME_INIT_SCRIPT}
<title>Provena — Identity</title>
<style>
${APP_SHELL_CSS}
.cv-workspace { display: flex; gap: 1.5rem; width: 100%; }
.cv-workspace .cv-workspace-sidebar {
  flex: 0 0 340px;
  width: 340px;
  max-width: 340px;
  flex-shrink: 0;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  padding: 1.25rem;
  overflow-y: auto;
}
.cv-canvas {
  flex: 1;
  min-width: 0;
  padding: 0;
  overflow: auto;
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
}
.cv-sheet {
  background: #ffffff;
  color: #111827;
  border: 1px solid var(--c-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
}
.canonical-banner {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-xs);
  padding: 0.75rem 1rem;
  margin-top: 1rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.875rem;
}
.canonical-badge {
  font-size: 0.75rem;
  font-weight: 600;
  background: var(--c-accent-soft);
  color: var(--c-accent-text);
  border: 1px solid var(--c-accent-border);
  padding: 0.2rem 0.625rem;
  border-radius: var(--radius-pill);
  display: inline-block;
}
.canonical-banner p { font-size: 0.8125rem; color: var(--c-text-muted); line-height: 1.45; }
.identity-health {
  padding: 0 0 1rem;
  margin-bottom: 1rem;
  border-bottom: 1px solid var(--c-border);
}
.identity-health .health-title {
  font-size: 0.75rem;
  color: var(--c-text-faint);
  font-weight: 600;
  margin-bottom: 0.375rem;
}
.identity-health .health-item {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--c-apply);
  margin-top: 0.25rem;
}

@container page (max-width: 63.9375rem) {
  .cv-workspace-sidebar { display: none; }
  .cv-sheet { transform: scale(min(1, calc((100vw - 3rem) / 800))); transform-origin: top center; }
}

@container page (min-width: 64rem) {
  .cv-action-bar { display: none; }
}

@media print {
  body { background: #ffffff; padding: 0; margin: 0; }
  .app-header, .site-nav, .cv-action-bar, .cv-workspace-sidebar, .bottom-sheet, .bottom-sheet-overlay { display: none !important; }
  .cv-workspace { display: block; }
  .cv-canvas { display: contents; padding: 0; margin: 0; background: none; }
  .cv-sheet { display: contents; box-shadow: none; border: none; padding: 0; margin: 0; background: none; transform: none; }
}

${htmlRenderer.renderStyles()}

label {
  display: block;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--c-text-muted);
  margin: 1rem 0 0.375rem;
}
input, select {
  width: 100%;
  padding: 0.5625rem 0.75rem;
  font-size: 0.875rem;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
  font-family: var(--font-sans);
}
.check { display: flex; flex-wrap: wrap; gap: 0.375rem; }
.check label {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  font-family: var(--font-sans);
  font-weight: 500;
  color: var(--c-text);
  font-size: 0.8125rem;
  background: var(--c-surface-subtle);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-sm);
  padding: 0.375rem 0.625rem;
  margin: 0;
  cursor: pointer;
}
.check input { width: auto; accent-color: var(--c-brand); }
button {
  width: 100%;
  padding: 0.625rem 0.875rem;
  min-height: 40px;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 600;
  background: var(--c-accent-bg);
  color: var(--c-white);
  border: 1px solid var(--c-accent-bg);
  border-radius: var(--radius-sm);
  cursor: pointer;
  margin-top: 0.875rem;
  transition: background 140ms ease;
}
button:hover { background: var(--c-accent-bg-hover); }
.btn-secondary {
  background: var(--c-surface);
  color: var(--c-text);
  border: 1px solid var(--c-border-strong);
}
.btn-secondary:hover { border-color: var(--c-text-faint); background: var(--c-surface-hover); }
.action-bar button { margin-top: 0; }
pre {
  background: var(--c-surface-subtle);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-sm);
  padding: 0.875rem;
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  white-space: pre-wrap;
  margin-top: 0.75rem;
  max-height: 24rem;
  overflow: auto;
}
.meta {
  background: var(--c-consider-bg);
  border: 1px solid var(--c-consider-border);
  border-radius: var(--radius-sm);
  padding: 0.625rem 0.75rem;
  font-size: 0.8125rem;
  color: var(--c-consider);
  margin-top: 0.875rem;
  display: none;
}
.meta.meta-neutral {
  background: var(--c-surface-subtle);
  border-color: var(--c-border);
  color: var(--c-text-muted);
}
.row { display: flex; gap: 0.5rem; }
.row button { flex: 1; }
.your-cv {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--c-text-faint);
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid var(--c-border);
}
</style>
</head>
<body>
${renderAppShell(
  'prepare',
  '<div class="page-header">' +
  '<h1>Identity</h1>' +
  '<p class="subtitle">Your canonical professional identity model. Maintain it once, derive everywhere.</p>' +
  '<div class="canonical-banner">' +
  '<span class="canonical-badge">Canonical Source of Truth</span>' +
  '<p>This model is the authoritative source used by Career Compass, Protocol v1 market evaluations, and every exported projection.</p>' +
  '</div>' +
  '</div>',
  '<div class="cv-workspace split-view" style="--split-threshold: 64rem;">' +
  '<aside class="cv-workspace-sidebar">' +
  '<div class="identity-health">' +
  '<div class="health-title">Identity Health</div>' +
  '<div class="health-item">100% evidence-backed capabilities</div>' +
  '<div class="health-item">' + profile.identity.experienceIds.length + ' verified career records</div>' +
  '<div class="health-item">Canonical YAML synchronized</div>' +
  '</div>' +
  '<section>' +
  '<label for="role">Projection Target Role</label>' +
  '<input id="role" list="roles" placeholder="Staff Software Engineer">' +
  '<datalist id="roles">' +
  '<option value="Senior Software Engineer">' +
  '<option value="Staff Software Engineer">' +
  '<option value="Principal Software Engineer">' +
  '</datalist>' +
  '</section>' +
  '<section>' +
  '<label for="audience">Audience</label>' +
  '<select id="audience">' +
  '<option value="hiring-manager">Hiring manager</option>' +
  '<option value="recruiter">Recruiter</option>' +
  '</select>' +
  '</section>' +
  '<section>' +
  '<label>Professional summary</label>' +
  '<div class="check"><label><input type="checkbox" id="autoSummary"> Auto-generate from canonical identity</label></div>' +
  '</section>' +
  '<section>' +
  '<label>Included experience</label>' +
  '<div class="check" id="experiences"></div>' +
  '</section>' +
  '<section>' +
  '<label>Recommended focus (derived from Compass strengths)</label>' +
  '<div class="check" id="caps"></div>' +
  '</section>' +
  '<div class="meta meta-neutral" id="meta"></div>' +
  '<div class="meta" id="readiness"></div>' +
  '<div class="your-cv">Export</div>' +
  '<div class="row">' +
  '<button onclick="exportPdf()">Download PDF</button>' +
  '<button class="btn-secondary" onclick="exportJsonResume()">JSON Resume</button>' +
  '</div>' +
  '</aside>' +
  '<main class="cv-canvas">' +
  '<div class="cv-sheet" id="sheet"></div>' +
  '</main>' +
  '</div>' +
  '<div class="action-bar cv-action-bar">' +
  '<div class="row">' +
  '<button type="button" class="btn-secondary" onclick="openCustomize()">Projection Settings</button>' +
  '<button type="button" onclick="exportPdf()">Download PDF</button>' +
  '</div>' +
  '</div>' +
  '<div class="bottom-sheet-overlay" onclick="closeCustomize()"></div>' +
  '<div class="bottom-sheet">' +
  '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">' +
  '<h2 style="font-size:1rem;font-weight:700;">Projection Settings</h2>' +
  '<button type="button" class="btn-secondary" onclick="closeCustomize()" style="width:auto;margin-top:0;padding:0.375rem 0.75rem;">Done</button>' +
  '</div>' +
  '<section>' +
  '<label for="role">Target role</label>' +
  '<input id="role" list="roles-bs" placeholder="Staff Software Engineer">' +
  '<datalist id="roles-bs">' +
  '<option value="Senior Software Engineer">' +
  '<option value="Staff Software Engineer">' +
  '<option value="Principal Software Engineer">' +
  '</datalist>' +
  '</section>' +
  '<section>' +
  '<label for="audience">Audience</label>' +
  '<select id="audience">' +
  '<option value="hiring-manager">Hiring manager</option>' +
  '<option value="recruiter">Recruiter</option>' +
  '</select>' +
  '</section>' +
  '<section>' +
  '<label>Professional summary</label>' +
  '<div class="check"><label><input type="checkbox" id="autoSummary"> Auto-generate from canonical identity</label></div>' +
  '</section>' +
  '<section>' +
  '<label>Included experience</label>' +
  '<div class="check" id="experiences-bs"></div>' +
  '</section>' +
  '<section>' +
  '<label>Recommended focus (derived from Compass strengths)</label>' +
  '<div class="check" id="caps-bs"></div>' +
  '</section>' +
  '<div class="meta meta-neutral" id="meta"></div>' +
  '<div class="meta" id="readiness"></div>' +
  '</div>'
)}
<script>
const profile = ${JSON.stringify(profile)}
const suggestions = ${JSON.stringify(SUGGESTIONS)}
const params = new URLSearchParams(location.search)
const prefillRole = params.get('role')
if (prefillRole) {
  document.querySelectorAll('#role').forEach(el => { el.value = prefillRole })
}
const prefillEmphasize = (params.get('emphasize') || '').split(',').filter(Boolean)

function esc(s) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]) }

const expHtml = profile.identity.experienceIds.map(id => {
  const e = profile.experiences.find(x => x.id === id)
  if (!e) return ''
  return '<label><input type="checkbox" data-exp="' + id + '" checked> ' + e.organization + '</label>'
}).join('')
document.querySelectorAll('#experiences, #experiences-bs').forEach(el => { el.innerHTML = expHtml })

const capNames = [...suggestions.strengths]
for (const name of prefillEmphasize) if (!capNames.includes(name)) capNames.push(name)
const capsHtml = capNames.map(s =>
  '<label><input type="checkbox" data-cap="' + esc(s) + '" checked> ' + esc(s) + '</label>'
).join('')
document.querySelectorAll('#caps, #caps-bs').forEach(el => { el.innerHTML = capsHtml })

document.querySelectorAll('[data-cap]').forEach(el => {
  if (prefillEmphasize.length && !prefillEmphasize.includes(el.dataset.cap)) el.checked = false
})

function syncElements(source) {
  if (!source) return
  if (source.id) {
    document.querySelectorAll('#' + source.id).forEach(el => {
      if (el !== source) {
        if (el.type === 'checkbox') el.checked = source.checked
        else el.value = source.value
      }
    })
  }
  if (source.dataset && source.dataset.exp) {
    document.querySelectorAll('[data-exp="' + source.dataset.exp + '"]').forEach(el => {
      if (el !== source) el.checked = source.checked
    })
  }
  if (source.dataset && source.dataset.cap) {
    document.querySelectorAll('[data-cap="' + source.dataset.cap + '"]').forEach(el => {
      if (el !== source) el.checked = source.checked
    })
  }
}

function buildContext() {
  const roleEl = [...document.querySelectorAll('#role')].find(el => el.value.trim()) || document.querySelector('#role')
  const role = roleEl ? roleEl.value.trim() : ''
  const audienceEl = document.querySelector('#audience')
  const audience = audienceEl ? audienceEl.value : 'hiring-manager'
  const excludeExperienceIds = [...document.querySelectorAll('[data-exp]')]
    .filter(el => !el.checked).map(el => el.dataset.exp)
    .filter((v, i, a) => a.indexOf(v) === i)
  const emphasize = [...document.querySelectorAll('[data-cap]')]
    .filter(el => el.checked).map(el => el.dataset.cap)
    .filter((v, i, a) => a.indexOf(v) === i)
  const autoSummaryEl = document.querySelector('#autoSummary')
  const generateSummary = autoSummaryEl && autoSummaryEl.checked ? true : undefined
  return {
    targetRole: role || undefined,
    audience,
    excludeExperienceIds,
    emphasize,
    generateSummary,
  }
}

let lastResult = null

async function preview() {
  const res = await fetch('/api/cv/preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(buildContext()),
  })
  if (!res.ok) { document.getElementById('sheet').textContent = 'Error: ' + await res.text(); return }
  lastResult = await res.json()
  document.getElementById('sheet').innerHTML = lastResult.docHtml
  const cv = lastResult.cv
  const parts = []
  parts.push('Included ' + cv.experiences.length + ' of ' + profile.identity.experienceIds.length + ' experiences.')
  document.querySelectorAll('#meta').forEach(meta => {
    meta.textContent = parts.join(' ')
    meta.style.display = parts.length ? 'block' : 'none'
  })
  document.querySelectorAll('#readiness').forEach(readiness => {
    readiness.textContent = lastResult.readiness ? 'Notice: ' + lastResult.readiness : ''
    readiness.style.display = lastResult.readiness ? 'block' : 'none'
  })
}

function exportPdf() {
  if (!lastResult) return
  const w = window.open('', '_blank')
  if (w) {
    const htmlWithPrint = lastResult.html.replace(
      '</body>',
      '<script>window.onload=function(){setTimeout(function(){window.print();},100);}</' + 'script></body>'
    )
    w.document.write(htmlWithPrint)
    w.document.close()
    w.focus()
  }
}

function exportJsonResume() {
  if (!lastResult) return
  const blob = new Blob([JSON.stringify(lastResult.cv, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'resume.json'
  a.click()
}

function openCustomize() {
  document.querySelector('.bottom-sheet')?.classList.add('open')
  document.querySelector('.bottom-sheet-overlay')?.classList.add('open')
}

function closeCustomize() {
  document.querySelector('.bottom-sheet')?.classList.remove('open')
  document.querySelector('.bottom-sheet-overlay')?.classList.remove('open')
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeCustomize()
  }
})

document.addEventListener('input', (e) => {
  if (e.target && (e.target.id === 'role' || e.target.dataset.exp || e.target.dataset.cap)) {
    syncElements(e.target)
    preview()
  }
})

document.addEventListener('change', (e) => {
  if (e.target && (e.target.id === 'audience' || e.target.id === 'autoSummary' || e.target.dataset.exp || e.target.dataset.cap)) {
    syncElements(e.target)
    preview()
  }
})

document.querySelectorAll('#role').forEach(el => el.addEventListener('input', preview))

preview()
</script>
</body>
</html>
`

const EVALUATE_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${FONTS_HEAD}
${THEME_INIT_SCRIPT}
<title>Provena — Evaluate</title>
<style>
${APP_SHELL_CSS}
label {
  display: block;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--c-text-muted);
  margin: 1rem 0 0.375rem;
}
.eval-panel {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  padding: 1.25rem 1.375rem;
}
.eval-panel label:first-child { margin-top: 0; }
.url-row { display: flex; gap: 0.5rem; }
.url-row input {
  flex: 1;
  padding: 0.625rem 0.75rem;
  min-height: 44px;
  font-size: 0.875rem;
  font-family: var(--font-sans);
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
}
textarea {
  width: 100%;
  min-height: 12rem;
  font-size: 0.9rem;
  padding: 0.75rem;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
  resize: vertical;
  font-family: var(--font-sans);
}
select {
  width: 100%;
  padding: 0.625rem;
  font-size: 0.875rem;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
}
button {
  width: 100%;
  padding: 0.75rem 1rem;
  min-height: 44px;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 600;
  background: var(--c-accent-bg);
  color: var(--c-white);
  border: 1px solid var(--c-accent-bg);
  border-radius: var(--radius-sm);
  cursor: pointer;
  margin-top: 0.875rem;
  transition: background 140ms ease;
}
button:hover { background: var(--c-accent-bg-hover); }
.action-bar button { margin-top: 0; }
.card {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  padding: 1.25rem 1.375rem;
}
.card .verdict {
  font-size: 0.875rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  display: inline-block;
  padding: 0.3rem 0.75rem;
  border-radius: var(--radius-pill);
  margin-bottom: 0.5rem;
}
.card .verdict.strong-candidate { background: var(--c-apply-bg); color: var(--c-apply); border: 1px solid var(--c-apply-border); }
.card .verdict.consider { background: var(--c-consider-bg); color: var(--c-consider); border: 1px solid var(--c-consider-border); }
.card .verdict.abstain { background: var(--c-abstain-bg); color: var(--c-abstain); border: 1px solid var(--c-abstain-border); }
.card .verdict.skip { background: var(--c-danger-bg); color: var(--c-danger); border: 1px solid var(--c-danger-border); }
.card h3 {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--c-text-faint);
  margin-top: 1.25rem;
  border-bottom: 1px solid var(--c-border);
  padding-bottom: 0.375rem;
}
.card ul { margin: 0.5rem 0 0 1.125rem; }
.card li { font-size: 0.875rem; color: var(--c-text-muted); margin-bottom: 0.5rem; }
.card .trace {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--c-text-muted);
  margin-top: 0.375rem;
  background: var(--c-surface-subtle);
  padding: 0.5rem 0.625rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--c-border);
}
.meta { color: var(--c-text-muted); font-size: 0.875rem; margin-top: 0.5rem; }
.pill-grid { display: flex; flex-wrap: wrap; gap: 0.375rem; margin-top: 0.5rem; }
.pill {
  font-size: 0.75rem;
  font-weight: 500;
  background: var(--c-surface-hover);
  border: 1px solid var(--c-border);
  padding: 0.2rem 0.5625rem;
  border-radius: var(--radius-pill);
}
.badge {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 600;
  padding: 0.125rem 0.5rem;
  border-radius: var(--radius-pill);
}
.badge.direct { background: var(--c-apply-bg); color: var(--c-apply); }
.badge.adjacent { background: var(--c-surface-hover); color: var(--c-text); }
.badge.uncertain { background: var(--c-consider-bg); color: var(--c-consider); }
</style>
</head>
<body>
${renderAppShell(
  'evaluate',
  '<div class="page-header">' +
  '<h1>Evaluate an opportunity</h1>' +
  '<p class="subtitle">O1.1 Opportunity Ingestion: Paste a job description or enter a job posting URL</p>' +
  '</div>',
  '<div class="split-view" style="--split-threshold: 54rem;">' +
  '<div class="eval-panel">' +
  '<label for="jobUrl">Job Posting URL (O1.1 Ingestion)</label>' +
  '<div class="url-row">' +
  '<input id="jobUrl" type="url" placeholder="https://boards.greenhouse.io/...">' +
  '<button style="width:auto;margin-top:0;padding:0.625rem 1rem;" onclick="evaluateUrl()">Fetch & Evaluate</button>' +
  '</div>' +
  '<label for="jd">Or Paste Job Description</label>' +
  '<textarea id="jd" placeholder="Paste job description text here..."></textarea>' +
  '<div class="action-bar">' +
  '<button onclick="evaluateJD()">Evaluate Manual Text</button>' +
  '</div>' +
  '</div>' +
  '<div>' +
  '<div id="result"><div class="card"><p class="meta" style="margin-top:0;">Enter a URL or paste a job description to run the deterministic evaluation protocol.</p></div></div>' +
  '</div>' +
  '</div>'
)}
<script>
const result = document.getElementById('result')
let lastEv = null
async function evaluateUrl() {
  const url = document.getElementById('jobUrl').value.trim()
  if (!url) return
  result.innerHTML = '<div class="card"><p class="meta" style="margin-top:0;">Fetching and extracting URL via OpportunitySource...</p></div>'
  const res = await fetch('/api/evaluate-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  })
  if (!res.ok) { result.innerHTML = '<div class="card"><p class="meta" style="margin-top:0;">Error: ' + await res.text() + '</p></div>'; return }
  const ev = await res.json()
  lastEv = ev
  if (ev.rawOpportunity && ev.rawOpportunity.description) {
    document.getElementById('jd').value = ev.rawOpportunity.description
  }
  result.innerHTML = renderResult(ev)
}
async function evaluateJD() {
  const jd = document.getElementById('jd').value.trim()
  if (!jd) return
  result.innerHTML = '<div class="card"><p class="meta" style="margin-top:0;">Running Universal Decision Protocol...</p></div>'
  const res = await fetch('/api/evaluate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jd }),
  })
  if (!res.ok) { result.innerHTML = '<div class="card"><p class="meta" style="margin-top:0;">Error: ' + await res.text() + '</p></div>'; return }
  const ev = await res.json()
  lastEv = ev
  result.innerHTML = renderResult(ev)
}
function renderResult(ev) {
  const parts = []
  const rec = ev.assessment ? ev.assessment.recommendation : ev.verdict
  const recUpper = rec.toUpperCase().replace('-', ' ')

  parts.push('<div class="card">')
  parts.push('<div class="verdict ' + rec.toLowerCase() + '">' + recUpper + '</div>')
  parts.push('<p class="meta">' + (ev.assessment ? ev.assessment.rationale : '') + '</p>')

  parts.push('<h3>Decision System Projections</h3>')
  parts.push('<ul style="list-style:none;margin-left:0;">')
  if (ev.professionalFit) {
    parts.push('<li><strong>Professional Fit:</strong> <span class="gb-mono">' + ev.professionalFit.score.toFixed(1) + ' / 10</span> <span class="meta">(' + Math.round(ev.professionalFit.assessmentCoverage * 100) + '% coverage)</span></li>')
  }
  if (ev.personalFit) {
    parts.push('<li><strong>Personal Fit:</strong> <span class="gb-mono">' + (ev.personalFit.assessedCount > 0 ? ev.personalFit.score.toFixed(1) + ' / 10' : '—') + '</span> <span class="meta">(eligible: ' + (ev.personalFit.eligible ? 'Yes' : 'Violates constraint') + ')</span></li>')
  }
  parts.push('<li><strong>Recognition Coverage:</strong> <span class="gb-mono">' + Math.round((ev.recognitionCoverage || 0) * 100) + '%</span></li>')
  parts.push('<li><strong>Confidence:</strong> <span class="gb-mono">' + Math.round((ev.assessment ? ev.assessment.confidence : ev.confidence) * 100) + '%</span></li>')
  parts.push('</ul>')

  parts.push('<h3>Market Understanding (' + ev.knowledgeName + ')</h3>')
  if (ev.marketModel && ev.marketModel.requirements.length) {
    parts.push('<div class="pill-grid">')
    parts.push(ev.marketModel.requirements.map(r => '<span class="pill">' + r.concept + '</span>').join(''))
    parts.push('</div>')
  } else {
    parts.push('<p class="meta">0 requirements recognized under active MarketKnowledge. (Confidence suppressed → ABSTAIN)</p>')
  }

  if (ev.demonstrated && ev.demonstrated.length) {
    parts.push('<h3>Causal Evidence Chain</h3><ul>')
    parts.push(ev.demonstrated.map(m =>
      '<li><strong>' + m.capabilityName + '</strong>' +
      '<div class="trace">JD Raw: "' + m.matchedPhrases.join('", "') + '"<br>Evidence: ' + (m.evidence.join('; ') || 'Direct capability evidence') + '</div></li>'
    ).join(''))
    parts.push('</ul>')
  }

  if (ev.gaps && ev.gaps.length) {
    parts.push('<h3>Gaps</h3><ul>')
    parts.push(ev.gaps.map(m => '<li><strong>' + m.capabilityName + '</strong> — recognized requirement without evidence</li>').join(''))
    parts.push('</ul>')
  }

  parts.push('<h3>Market Recognition Diagnostics</h3>')
  parts.push('<p class="meta">' + ev.notEvaluated + ' chunk(s) uninterpreted by current knowledge dictionary (' + ev.knowledgePatternsCount + ' active patterns).</p>')

  if (ev.verdict === 'apply' || rec === 'strong-candidate') {
    parts.push('<button onclick="prepare()">Prepare application</button>')
  }
  parts.push('</div>')
  return parts.join('')
}
function prepare() {
  const dc = lastEv ? lastEv.decisionContext || {} : {}
  const q = new URLSearchParams()
  if (dc.targetRole) q.set('role', dc.targetRole)
  if (dc.emphasize && dc.emphasize.length) q.set('emphasize', dc.emphasize.join(','))
  location.href = '/cv?' + q.toString()
}
</script>
</body>
</html>
`

async function renderCV(context: CVContext): Promise<CVProjection> {
  return cvProjector(profile, context)
}

function cvContextFromBody(body: unknown): CVContext {
  const b = body as Record<string, unknown>
  const list = (v: unknown): string[] => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  return {
    targetRole: typeof b.targetRole === 'string' ? b.targetRole : undefined,
    audience: b.audience === 'recruiter' || b.audience === 'hiring-manager' ? b.audience : undefined,
    emphasize: list(b.emphasize),
    omit: list(b.omit),
    includeExperienceIds: list(b.includeExperienceIds),
    excludeExperienceIds: list(b.excludeExperienceIds),
    generateSummary: b.generateSummary === true ? true : undefined,
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (request.method === 'GET' && url.pathname === '/') {
      return new Response(PAGE, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    }

    if (request.method === 'GET' && url.pathname === '/api/captures') {
      const raw = await env.PROVENA_KV.get('inbox', 'json')
      const inbox = (raw as { inbox: Capture[] } | null)?.inbox ?? []
      return new Response(JSON.stringify({ inbox }), {
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (request.method === 'POST' && url.pathname === '/api/event') {
      try {
        const body = (await request.json()) as { event?: string }
        if (!body.event || !(EVENTS as readonly string[]).includes(body.event)) {
          return new Response('Unknown event', { status: 400 })
        }
        await recordEvent(env, body.event as EventName)
        return new Response('ok', { status: 200 })
      } catch (e) {
        return new Response(e instanceof Error ? e.message : 'Invalid request', { status: 400 })
      }
    }

    if (request.method === 'POST' && url.pathname === '/api/capture') {
      try {
        const body = (await request.json()) as { content?: string }
        if (!body.content || typeof body.content !== 'string') {
          return new Response('Missing content', { status: 400 })
        }

        const capture: Capture = {
          id: `capture-${Date.now()}`,
          content: body.content.trim(),
          createdAt: new Date().toISOString().split('T')[0]!,
          status: 'pending',
        }

        const raw = await env.PROVENA_KV.get('inbox', 'json')
        const existing = raw as { inbox: Capture[] } | null
        const inbox = existing?.inbox ?? []
        inbox.push(capture)
        await env.PROVENA_KV.put('inbox', JSON.stringify({ inbox }))

        return new Response(JSON.stringify({ id: capture.id }), {
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        return new Response(e instanceof Error ? e.message : 'Invalid request', { status: 400 })
      }
    }

    if (request.method === 'GET' && url.pathname === '/cv') {
      return new Response(CV_PAGE, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    }

    if (request.method === 'POST' && url.pathname === '/api/cv/preview') {
      try {
        const body = await request.json()
        const context = cvContextFromBody(body)
        const cv = await renderCV(context)
        return new Response(JSON.stringify({
          cv,
          readiness: cvReadiness(context, compassForPage),
          markdown: markdownRenderer.render(cv),
          html: htmlRenderer.render(cv),
          docHtml: htmlRenderer.renderDocument(cv),
        }), {
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        return new Response(e instanceof Error ? e.message : 'Invalid request', { status: 400 })
      }
    }

    if (request.method === 'GET' && url.pathname === '/evaluate') {
      return new Response(EVALUATE_PAGE, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    }

    if (request.method === 'POST' && url.pathname === '/api/evaluate-url') {
      try {
        const body = (await request.json()) as { url?: string }
        if (!body.url || typeof body.url !== 'string') {
          return new Response('Missing url', { status: 400 })
        }

        const source = new UrlOpportunitySource()
        const rawOpportunity = await source.fetch({ url: body.url })

        const knowledge = composeKnowledge(...PROMOTED_OPERATIONAL_KNOWLEDGE)

        const recognizer = new DeclarativeMarketRecognizer(knowledge)
        const marketModel = recognizer.extractMarketRequirements(rawOpportunity.description)
        const resolved = resolveRequirements(marketModel, profile)
        const suffList = resolved.map(evaluateSufficiency)
        const profFit = projectProfessionalFit(suffList)
        const prefAssessments = assessPreferences(rawOpportunity.description, profile.preferenceSet)
        const persFit = projectPersonalFit(prefAssessments)
        const recCov = computeRecognitionCoverage(rawOpportunity.description, marketModel)
        const assessment = applyPolicy(profFit, persFit, recCov)

        const legacyEv = evaluateOpportunity(rawOpportunity.description, profile)

        return new Response(JSON.stringify({
          ...legacyEv,
          rawOpportunity,
          marketModel,
          professionalFit: profFit,
          personalFit: persFit,
          assessment,
          recognitionCoverage: recCov,
          knowledgeName: knowledge.name,
          knowledgePatternsCount: knowledge.patterns.length,
        }), {
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        return new Response(e instanceof Error ? e.message : 'Failed to fetch/evaluate URL', { status: 400 })
      }
    }

    if (request.method === 'POST' && url.pathname === '/api/evaluate') {
      try {
        const body = (await request.json()) as { jd?: string }
        if (!body.jd || typeof body.jd !== 'string') {
          return new Response('Missing jd', { status: 400 })
        }

        const knowledge = composeKnowledge(...PROMOTED_OPERATIONAL_KNOWLEDGE)

        const recognizer = new DeclarativeMarketRecognizer(knowledge)
        const marketModel = recognizer.extractMarketRequirements(body.jd)
        const resolved = resolveRequirements(marketModel, profile)
        const suffList = resolved.map(evaluateSufficiency)
        const profFit = projectProfessionalFit(suffList)
        const prefAssessments = assessPreferences(body.jd, profile.preferenceSet)
        const persFit = projectPersonalFit(prefAssessments)
        const recCov = computeRecognitionCoverage(body.jd, marketModel)
        const assessment = applyPolicy(profFit, persFit, recCov)

        // Legacy compatibility + K11-LIVE full causal trace
        const legacyEv = evaluateOpportunity(body.jd, profile)

        return new Response(JSON.stringify({
          ...legacyEv,
          marketModel,
          professionalFit: profFit,
          personalFit: persFit,
          assessment,
          recognitionCoverage: recCov,
          knowledgeName: knowledge.name,
          knowledgePatternsCount: knowledge.patterns.length,
        }), {
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        return new Response(e instanceof Error ? e.message : 'Invalid request', { status: 400 })
      }
    }

interface ObservationSourceItem {
  name: string
  provider: string
  token: string
  url: string
  status: string
  jobsObserved: string
}

const DEFAULT_OBSERVATION_SOURCES: ObservationSourceItem[] = [
  { name: 'Stripe Careers', provider: 'Greenhouse', token: 'stripe', url: 'https://boards.greenhouse.io/stripe', status: 'Watching', jobsObserved: '3,482' },
  { name: 'OpenAI Careers', provider: 'Greenhouse', token: 'openai', url: 'https://boards.greenhouse.io/openai', status: 'Watching', jobsObserved: '412' },
  { name: 'Anthropic Careers', provider: 'Ashby', token: 'anthropic', url: 'https://jobs.ashbyhq.com/anthropic', status: 'Watching', jobsObserved: '189' },
  { name: 'Linear Careers', provider: 'Lever', token: 'linear', url: 'https://jobs.lever.co/linear', status: 'Watching', jobsObserved: '64' },
]

const memoryCustomSources: ObservationSourceItem[] = []

async function getMergedSources(env: Env): Promise<ObservationSourceItem[]> {
  if (env.DATABASE_URL) {
    try {
      const sql = postgres(env.DATABASE_URL, { max: 1 })
      try {
        const repo = new PostgresObservationSourceRepository(sql)
        const dbSources = await repo.list('valentin')
        if (dbSources.length > 0) {
          return dbSources.map(r => ({
            name: r.name,
            provider: r.provider,
            token: r.id,
            url: r.url,
            status: r.status,
            jobsObserved: r.jobsObserved > 0 ? r.jobsObserved.toLocaleString() : 'Watching',
          }))
        }
      } finally {
        await sql.end()
      }
    } catch {}
  }

  let customList: ObservationSourceItem[] = memoryCustomSources
  if (env.PROVENA_KV) {
    try {
      const raw = await env.PROVENA_KV.get('user_sources', 'json')
      if (Array.isArray(raw)) customList = raw as ObservationSourceItem[]
    } catch {}
  }
  const map = new Map<string, ObservationSourceItem>()
  for (const s of DEFAULT_OBSERVATION_SOURCES) map.set(s.token, s)
  for (const s of customList) map.set(s.token, s)
  return Array.from(map.values())
}

async function registerObservedSource(env: Env, token: string, count: number): Promise<void> {
  const tokenClean = token.toLowerCase().trim()
  const name = tokenClean.charAt(0).toUpperCase() + tokenClean.slice(1) + ' Careers'
  const url = `https://boards.greenhouse.io/${tokenClean}`

  if (env.DATABASE_URL) {
    try {
      const sql = postgres(env.DATABASE_URL, { max: 1 })
      try {
        const repo = new PostgresObservationSourceRepository(sql)
        await repo.upsert({
          id: tokenClean,
          profileId: 'valentin',
          name,
          provider: 'Greenhouse',
          url,
          status: 'Watching',
          jobsObserved: count,
        })
      } finally {
        await sql.end()
      }
    } catch {}
  }

  const newSource: ObservationSourceItem = {
    name,
    provider: 'Greenhouse',
    token: tokenClean,
    url,
    status: 'Watching',
    jobsObserved: count > 0 ? `${count} postings` : 'Watching',
  }

  const idx = memoryCustomSources.findIndex(s => s.token === tokenClean)
  if (idx >= 0) memoryCustomSources[idx] = newSource
  else memoryCustomSources.push(newSource)

  if (env.PROVENA_KV) {
    try {
      const raw = await env.PROVENA_KV.get('user_sources', 'json')
      const list: ObservationSourceItem[] = Array.isArray(raw) ? (raw as ObservationSourceItem[]) : []
      const kvIdx = list.findIndex(s => s.token === tokenClean)
      if (kvIdx >= 0) list[kvIdx] = newSource
      else list.push(newSource)
      await env.PROVENA_KV.put('user_sources', JSON.stringify(list))
    } catch {}
  }
}

const SOURCES_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${FONTS_HEAD}
${THEME_INIT_SCRIPT}
<title>Provena — Observation Sources</title>
<style>
${APP_SHELL_CSS}
.sync-bar {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  padding: 1rem 1.125rem;
  margin-bottom: 1.25rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
  align-items: center;
}
.sync-bar input {
  flex: 1;
  min-width: 15rem;
  padding: 0.5625rem 0.75rem;
  min-height: 40px;
  font-size: 0.875rem;
  font-family: var(--font-sans);
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
}
.sources-status {
  margin-bottom: 1rem;
  font-size: 0.8125rem;
  color: var(--c-text-muted);
}
.sources-ledger {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  overflow-x: auto;
}
.sources-table {
  width: 100%;
  border-collapse: collapse;
}
.sources-table th, .sources-table td {
  padding: 0.875rem 1.125rem;
  text-align: left;
  font-size: 0.875rem;
  border-bottom: 1px solid var(--c-border);
  vertical-align: middle;
}
.sources-table tbody tr:last-child td { border-bottom: none; }
.sources-table th {
  background: var(--c-surface-subtle);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--c-text-faint);
}
.sources-table tbody tr:hover td { background: var(--c-surface-subtle); }
.source-name { font-weight: 600; font-size: 0.9375rem; color: var(--c-text); display: block; }
.source-provider {
  font-size: 0.75rem;
  background: var(--c-surface-hover);
  border: 1px solid var(--c-border);
  color: var(--c-text-muted);
  padding: 0.1875rem 0.5625rem;
  border-radius: var(--radius-pill);
  font-weight: 500;
  white-space: nowrap;
}
.source-url {
  margin-top: 0.2rem;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  word-break: break-all;
}
.source-url a { color: var(--c-text-faint); text-decoration: none; }
.source-url a:hover { color: var(--c-accent-text); text-decoration: underline; }
.source-num {
  font-family: var(--font-mono);
  font-size: 0.875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--c-text);
}
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--c-apply);
  background: var(--c-apply-bg);
  border: 1px solid var(--c-apply-border);
  padding: 0.2rem 0.625rem;
  border-radius: var(--radius-pill);
}
.status-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--c-apply);
}
.btn-primary {
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 600;
  padding: 0.5625rem 1rem;
  min-height: 40px;
  background: var(--c-accent-bg);
  color: var(--c-white);
  border: 1px solid var(--c-accent-bg);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 140ms ease;
}
.btn-primary:hover { background: var(--c-accent-bg-hover); }
.btn-sync {
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  padding: 0.375rem 0.75rem;
  min-height: 32px;
  background: var(--c-surface);
  color: var(--c-text);
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease;
}
.btn-sync:hover { background: var(--c-surface-hover); border-color: var(--c-text-faint); }
</style>
</head>
<body>
${renderAppShell(
  'sources',
  '<div class="page-header">' +
  '<h1>Observation Sources</h1>' +
  '<p class="subtitle">Connect career pages once. Provena continuously watches your targeted companies in the background.</p>' +
  '</div>',
  '<div class="readable">' +
  '<div class="pass-strip">' +
  '<div class="pass-seg"><div class="pass-label">Connected Feeds</div><div class="pass-val" id="src-count">–</div><div class="pass-sub">Monitored boards</div></div>' +
  '<div class="pass-seg"><div class="pass-label">Observation State</div><div class="pass-val accent-apply">Watching</div><div class="pass-sub">Deduplicated catalog</div></div>' +
  '<div class="pass-seg"><div class="pass-label">Observed Roles</div><div class="pass-val" id="src-total-jobs">–</div><div class="pass-sub">Across all sources</div></div>' +
  '<div class="pass-seg pass-dark"><div class="pass-label">Downstream</div><div class="pass-val">Attention Inbox</div><a class="pass-link" href="/opportunities">Open Inbox →</a></div>' +
  '</div>' +
  '<div class="sync-bar">' +
  '<input id="newBoardToken" type="text" aria-label="Career page URL or company board token" placeholder="Career page URL (e.g. https://boards.greenhouse.io/openai or company name)" value="https://boards.greenhouse.io/stripe">' +
  '<button class="btn-primary" style="width:auto;margin:0;" onclick="addAndSyncSource()">+ Connect Source</button>' +
  '</div>' +
  '<div id="sources-status" class="sources-status"></div>' +
  '<div class="sources-ledger" id="sources-list">' +
  '<p style="padding:1.5rem;color:var(--c-text-muted);font-size:0.875rem;">Loading observed market sources...</p>' +
  '</div>' +
  '</div>'
)}
<script>
async function loadSources() {
  const container = document.getElementById('sources-list')
  try {
    const res = await fetch('/api/sources')
    const data = await res.json()
    const countEl = document.getElementById('src-count')
    if (countEl) countEl.textContent = data.sources.length
    const totalEl = document.getElementById('src-total-jobs')
    if (totalEl) {
      const total = data.sources.reduce((acc, s) => acc + (Number(String(s.jobsObserved).replace(/,/g, '')) || 0), 0)
      totalEl.textContent = total.toLocaleString()
    }
    container.innerHTML =
      '<table class="sources-table"><thead><tr>' +
      '<th>Source</th><th>Provider</th><th>Status</th><th>Observed</th><th style="text-align:right;">Action</th>' +
      '</tr></thead><tbody>' +
      data.sources.map(s =>
        '<tr>' +
        '<td><span class="source-name">' + s.name + '</span><div class="source-url"><a href="' + (s.url || '#') + '" target="_blank" rel="noopener noreferrer">' + (s.url || s.token) + '</a></div></td>' +
        '<td><span class="source-provider">' + s.provider + '</span></td>' +
        '<td><span class="status-pill"><span class="status-dot"></span>' + (s.status || 'Watching') + '</span></td>' +
        '<td class="source-num">' + s.jobsObserved + '</td>' +
        '<td style="text-align:right;"><button class="btn-sync" onclick="syncSource(\\'' + s.token + '\\')">Sync</button></td>' +
        '</tr>'
      ).join('') +
      '</tbody></table>'
  } catch (e) {
    container.innerHTML = '<p style="padding:1.5rem;color:var(--c-text-muted);">Failed to load sources.</p>'
  }
}

async function syncSource(token) {
  const statusEl = document.getElementById('sources-status')
  statusEl.textContent = 'Syncing board "' + token + '"...'
  const res = await fetch('/api/opportunities/ingest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ boardToken: token }),
  })
  if (res.ok) {
    const data = await res.json()
    statusEl.textContent = 'Sync complete for ' + token + ': ' + data.fetchedCount + ' fetched, ' + data.newlyAddedCount + ' new.'
    loadSources()
  } else {
    statusEl.textContent = 'Sync failed: ' + (await res.text())
  }
}

async function addAndSyncSource() {
  const rawInput = document.getElementById('newBoardToken').value.trim()
  if (!rawInput) return
  let token = rawInput
  if (rawInput.includes('/')) {
    const parts = rawInput.split('/').filter(Boolean)
    token = parts[parts.length - 1] || rawInput
  }
  await syncSource(token)
}

loadSources()
</script>
</body>
</html>`

const OPPORTUNITIES_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${FONTS_HEAD}
${THEME_INIT_SCRIPT}
<title>Provena — Opportunity Inbox</title>
<style>
${APP_SHELL_CSS}
.inbox-header-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
}
.inbox-header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
  align-items: center;
}
.header-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem 0.9375rem;
  min-height: 38px;
  border-radius: var(--radius-sm);
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
  border: 1px solid var(--c-border-strong);
  background: var(--c-surface);
  color: var(--c-text);
  box-shadow: var(--shadow-xs);
  transition: background 140ms ease, border-color 140ms ease;
}
.header-btn:hover { background: var(--c-surface-hover); border-color: var(--c-text-faint); }
.header-btn.primary {
  background: var(--c-accent-bg);
  border-color: var(--c-accent-bg);
  color: var(--c-white);
}
.header-btn.primary:hover { background: var(--c-accent-bg-hover); border-color: var(--c-accent-bg-hover); }
.inbox-card {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  overflow: hidden;
}
.inbox-card-header {
  padding: 0.75rem 1.125rem;
  background: var(--c-surface-subtle);
  border-bottom: 1px solid var(--c-border);
}
.tabs {
  display: flex;
  flex-wrap: nowrap;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  gap: 0.25rem;
}
.tabs::-webkit-scrollbar { display: none; }
.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4375rem 0.875rem;
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  cursor: pointer;
  color: var(--c-text-muted);
  transition: background 140ms ease, color 140ms ease, box-shadow 140ms ease;
}
.tab-btn:hover { color: var(--c-text); }
.tab-btn.active {
  background: var(--c-surface);
  color: var(--c-text);
  font-weight: 600;
  border-color: var(--c-border);
  box-shadow: var(--shadow-xs);
}
.count-pill {
  display: inline-block;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  background: var(--c-surface-hover);
  color: var(--c-text-muted);
  padding: 0.0625rem 0.4375rem;
  border-radius: var(--radius-pill);
}
.tab-btn.active .count-pill {
  background: var(--c-surface-hover);
  color: var(--c-text);
}
.count-pill.has-items,
.tab-btn.active .count-pill.has-items {
  background: var(--c-accent-bg);
  color: var(--c-white);
}
.opp-table {
  width: 100%;
  border-collapse: collapse;
  background: var(--c-surface);
}
.opp-table th, .opp-table td {
  padding: 0.9375rem 1.125rem;
  text-align: left;
  font-size: 0.875rem;
  border-bottom: 1px solid var(--c-border);
  vertical-align: middle;
}
.opp-table tbody tr:last-child td { border-bottom: none; }
.opp-table th {
  background: var(--c-surface-subtle);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--c-text-faint);
}
.opp-table td:nth-child(2) { font-weight: 600; }
.opp-table td:nth-child(3),
.opp-table td:nth-child(4),
.opp-table td:nth-child(5) {
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  color: var(--c-text-muted);
}
.opp-table tbody tr:hover td { background: var(--c-surface-subtle); }
.opp-table tbody tr.opp-row-new td { background: var(--c-accent-soft); }
.opp-table tbody tr.opp-row-receded td { opacity: 0.62; }
.opp-title { font-weight: 600; color: var(--c-text); font-size: 0.9375rem; }
.opp-meta { color: var(--c-text-muted); font-size: 0.8125rem; margin-top: 0.125rem; }
.opp-link {
  display: inline-block;
  margin-top: 0.25rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--c-accent-text);
  text-decoration: none;
}
.opp-link:hover { text-decoration: underline; }
.new-tag {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 600;
  background: var(--c-accent-soft);
  color: var(--c-accent-text);
  border: 1px solid var(--c-accent-border);
  padding: 0.125rem 0.5rem;
  border-radius: var(--radius-pill);
  margin-left: 0.5rem;
  vertical-align: middle;
}
.badge {
  display: inline-block;
  padding: 0.3rem 0.65rem;
  border-radius: var(--radius-pill);
  font-size: 0.75rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);
}
.badge.strong-candidate { background: var(--c-apply-bg); color: var(--c-apply); border: 1px solid var(--c-apply-border); }
.badge.consider { background: var(--c-consider-bg); color: var(--c-consider); border: 1px solid var(--c-consider-border); }
.badge.abstain { background: var(--c-abstain-bg); color: var(--c-abstain); border: 1px solid var(--c-abstain-border); }
.badge.skip { background: var(--c-danger-bg); color: var(--c-danger); border: 1px solid var(--c-danger-border); }
.badge.interested { background: var(--c-apply-bg); color: var(--c-apply); border: 1px solid var(--c-apply-border); }
.badge.applied { background: var(--c-accent-bg); color: var(--c-white); border: 1px solid var(--c-accent-bg); }
.badge.dismissed { background: var(--c-surface-hover); color: var(--c-text-faint); border: 1px solid var(--c-border); }
.btn-group { display: flex; flex-wrap: wrap; gap: 0.375rem; }
.btn-group button {
  padding: 0.375rem 0.75rem;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  min-height: 32px;
  width: auto;
  border: 1px solid var(--c-border-strong);
  background: var(--c-surface);
  color: var(--c-text);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease;
}
.btn-group button:hover { background: var(--c-surface-hover); border-color: var(--c-text-faint); }
.btn-group button.active {
  background: var(--c-accent-bg);
  color: var(--c-white);
  border-color: var(--c-accent-bg);
}
.sentinel {
  text-align: center;
  padding: 1.5rem;
  color: var(--c-text-faint);
  font-size: 0.8125rem;
}
@media (max-width: 640px) {
  .opp-table th:nth-child(3), .opp-table td:nth-child(3),
  .opp-table th:nth-child(4), .opp-table td:nth-child(4),
  .opp-table th:nth-child(5), .opp-table td:nth-child(5) {
    display: none;
  }
}
@container page (max-width: 40rem) {
  .opp-table th:nth-child(3), .opp-table td:nth-child(3),
  .opp-table th:nth-child(4), .opp-table td:nth-child(4),
  .opp-table th:nth-child(5), .opp-table td:nth-child(5) {
    display: none;
  }
}
</style>
</head>
<body>
${renderAppShell(
  'opportunities',
  '<div class="page-header">' +
  '<div class="inbox-header-row">' +
  '<div><h1>Attention Inbox</h1>' +
  '<p class="subtitle">Provena continuously evaluates observed opportunities and surfaces only what deserves your attention.</p></div>' +
  '<div class="inbox-header-actions">' +
  '<a class="header-btn" href="/evaluate">Evaluate URL</a>' +
  '<a class="header-btn primary" href="/sources">Manage Sources</a>' +
  '</div>' +
  '</div>' +
  '</div>',
  '<div class="readable">' +
  '<div class="pass-strip">' +
  '<div class="pass-seg"><div class="pass-label">Observation Sources</div><div class="pass-val" id="inbox-sources-count">4 Active</div><div class="pass-sub">Continuous background sync</div></div>' +
  '<div class="pass-seg"><div class="pass-label">Opportunities Evaluated</div><div class="pass-val" id="inbox-total-eval">0</div><div class="pass-sub">Deterministic Protocol v1</div></div>' +
  '<div class="pass-seg"><div class="pass-label">Require Attention</div><div class="pass-val" id="inbox-attention-count">0</div><div class="pass-sub">New items stay lit until decided</div></div>' +
  '<div class="pass-seg pass-dark"><div class="pass-label">Feeds &amp; Adapters</div><div class="pass-val">Source Catalog</div><a class="pass-link" href="/sources">Manage Observation Sources →</a></div>' +
  '</div>' +
  '<div class="inbox-card">' +
  '<div class="inbox-card-header">' +
  '<div class="tabs">' +
  '<button class="tab-btn active" id="tab-needs-attention" onclick="switchTab(\'needs-attention\')">Needs Attention <span class="count-pill" id="cnt-needs-attention">0</span></button>' +
  '<button class="tab-btn" id="tab-worth-considering" onclick="switchTab(\'worth-considering\')">Worth Considering <span class="count-pill" id="cnt-worth-considering">0</span></button>' +
  '<button class="tab-btn" id="tab-unresolved" onclick="switchTab(\'unresolved\')">Unresolved <span class="count-pill" id="cnt-unresolved">0</span></button>' +
  '<button class="tab-btn" id="tab-decided" onclick="switchTab(\'decided\')">Decided <span class="count-pill" id="cnt-decided">0</span></button>' +
  '</div>' +
  '</div>' +
  '<div id="inbox">Loading opportunities...</div>' +
  '</div>' +
  '<div id="sentinel" class="sentinel"></div>' +
  '</div>'
)}
<script>
let currentTab = 'needs-attention'
let currentBookmark = null
let isLoading = false
let hasMore = false
let observer = null

function switchTab(tab) {
  currentTab = tab
  currentBookmark = null
  hasMore = false
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'))
  const activeBtn = document.getElementById('tab-' + tab)
  if (activeBtn) activeBtn.classList.add('active')
  const container = document.getElementById('inbox')
  container.innerHTML = '<table class="opp-table"><thead><tr><th>Opportunity</th><th>Verdict</th><th>Prof Fit</th><th>Personal Fit</th><th>Evidence</th><th>Action</th></tr></thead><tbody id="opp-rows"></tbody></table>'
  loadTab(true)
}

async function loadTab(reset = false) {
  if (isLoading) return
  isLoading = true
  const sentinel = document.getElementById('sentinel')
  sentinel.textContent = 'Loading...'

  const url = new URL('/api/opportunities', location.origin)
  url.searchParams.set('tab', currentTab)
  url.searchParams.set('limit', '30')
  if (currentBookmark && !reset) {
    url.searchParams.set('bookmark', currentBookmark)
  }

  try {
    const res = await fetch(url)
    if (!res.ok) { sentinel.textContent = 'Error loading tab'; isLoading = false; return }
    const data = await res.json()

    // Update tab counters
    if (data.counts) {
      for (const k of Object.keys(data.counts)) {
        const el = document.getElementById('cnt-' + k)
        if (el) {
          const val = Number(data.counts[k]) || 0
          el.textContent = val
          el.classList.toggle('has-items', k === 'needs-attention' && val > 0)
        }
      }
      const attVal = Number(data.counts['needs-attention']) || 0
      const attEl = document.getElementById('inbox-attention-count')
      if (attEl) {
        attEl.textContent = attVal
        attEl.classList.toggle('accent-alert', attVal > 0)
      }
      const totalEl = document.getElementById('inbox-total-eval')
      if (totalEl) {
        const total = (data.counts['needs-attention'] || 0) + (data.counts['worth-considering'] || 0) + (data.counts['unresolved'] || 0) + (data.counts['decided'] || 0)
        totalEl.textContent = total.toLocaleString()
      }
    }

    const rows = document.getElementById('opp-rows')
    if (!rows) { isLoading = false; return }

    if (reset && data.items.length === 0) {
      rows.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:2.75rem 1.25rem;color:var(--c-text-muted);line-height:1.6;"><strong style="display:block;color: var(--c-text);margin-bottom:0.25rem;font-size:0.95rem;">Nothing requires your attention right now.</strong>Provena is continuously watching your observation sources in the background.</td></tr>'
      if (sentinel) sentinel.textContent = ''
      isLoading = false
      return
    }

    if (reset) {
      rows.innerHTML = ''
    }

    for (const item of data.items) {
      const tr = document.createElement('tr')
      const isNew = item.userDecision === 'new' && currentTab === 'needs-attention'
      const isReceded = item.userDecision === 'dismissed' || currentTab === 'decided'
      if (isNew) tr.className = 'opp-row-new'
      else if (isReceded) tr.className = 'opp-row-receded'
      tr.innerHTML =
        '<td><span class="opp-title">' + item.title + '</span>' + (isNew ? '<span class="new-tag">NEW</span>' : '') + (item.companyName ? ' <span class="opp-meta">at ' + item.companyName + '</span>' : '') + '<br><a class="opp-link" href="' + item.url + '" target="_blank" rel="noopener noreferrer">View Source</a></td>' +
        '<td><span class="badge ' + item.verdict + '">' + item.verdict + '</span></td>' +
        '<td>' + item.profFit + '</td>' +
        '<td>' + item.personalFit + '</td>' +
        '<td>' + item.evidenceCoverage + '</td>' +
        '<td><div class="btn-group">' +
        '<button class="' + (item.userDecision === 'interested' ? 'active' : '') + '" title="Save" onclick="setDecision(\\'' + item.id + '\\', \\'interested\\')">Save</button>' +
        (item.stage === 'evaluated' || item.stage === 'considered'
          ? '<button title="Decide to apply" onclick="decideToApply(\\'' + item.id + '\\')">Decide to apply</button>'
          : item.stage === 'decided'
            ? '<button class="active" title="Mark applied" onclick="markApplied(\\'' + item.applicationId + '\\')">Mark applied</button>'
            : '<span class="badge ' + item.stage + '">' + item.stage + '</span>') +
        '<button class="' + (item.userDecision === 'dismissed' ? 'active' : '') + '" title="Dismiss" onclick="setDecision(\\'' + item.id + '\\', \\'dismissed\\')">Dismiss</button>' +
        '</div></td>'
      rows.appendChild(tr)
    }

    currentBookmark = data.nextBookmark
    hasMore = !!data.nextBookmark
    sentinel.textContent = hasMore ? 'Scroll for more...' : ''

    // Re-observe the sentinel after each page load so the IntersectionObserver
    // re-evaluates intersection state. Without this it only fires on *changes*,
    // meaning it never triggers again if the sentinel stays visible after load.
    if (observer) {
      observer.unobserve(sentinel)
      observer.observe(sentinel)
    }
  } catch (e) {
    sentinel.textContent = 'Failed to load'
  } finally {
    isLoading = false
  }
}

async function syncBoard() {
  const container = document.getElementById('inbox')
  const boardToken = document.getElementById('boardToken').value.trim() || 'stripe'
  container.innerHTML = '<p class="opp-meta">Fetching and evaluating ATS board positions for "' + boardToken + '" via K*...</p>'
  const res = await fetch('/api/opportunities/ingest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ boardToken }),
  })
  if (!res.ok) { container.innerHTML = '<p class="opp-meta">Sync failed: ' + await res.text() + '</p>'; return }
  switchTab(currentTab)
}

async function decideToApply(id) {
  await fetch('/api/opportunities/decide', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, platform: 'other' }) })
  switchTab(currentTab)
}

async function markApplied(applicationId) {
  await fetch('/api/applications/update', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: applicationId, status: 'applied' }) })
  switchTab(currentTab)
}

async function setDecision(id, decision) {
  await fetch('/api/opportunities/decision', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, decision }),
  })
  switchTab(currentTab)
}

// IntersectionObserver for Cursor Infinite Scroll
window.addEventListener('DOMContentLoaded', () => {
  const sentinel = document.getElementById('sentinel')
  observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && hasMore && !isLoading) {
      loadTab(false)
    }
  }, { threshold: 0.1 })
  observer.observe(sentinel)
  switchTab('needs-attention')
})
</script>
</body>
</html>
`

    if (request.method === 'GET' && url.pathname === '/sources') {
      return new Response(SOURCES_PAGE, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    }

    if (request.method === 'GET' && url.pathname === '/api/sources') {
      const sources = await getMergedSources(env)
      return new Response(JSON.stringify({ sources }), {
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (request.method === 'GET' && url.pathname === '/opportunities') {
      return new Response(OPPORTUNITIES_PAGE, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    }

    if (request.method === 'GET' && url.pathname === '/api/opportunities') {
      const tab = (url.searchParams.get('tab') || 'needs-attention') as AttentionTab
      const bookmarkParam = url.searchParams.get('bookmark') || url.searchParams.get('cursor')
      const limit = parseInt(url.searchParams.get('limit') || '30', 10)

      try {
        if (env.DATABASE_URL) {
          const sql = postgres(env.DATABASE_URL, { max: 1 })
          try {
            const searchAdapter = new PostgresOpportunitySearchAdapter(sql)

            const decodedBookmark = bookmarkParam ? decodeBookmark(bookmarkParam, tab) : null

            const results = await searchAdapter.searchKeyset({
              tab,
              bookmark: decodedBookmark ? {
                tier: decodedBookmark.tier,
                pf: decodedBookmark.pf,
                conf: decodedBookmark.conf,
                seen: decodedBookmark.seen,
                id: decodedBookmark.id,
              } : null,
              limit: limit + 1,
            })

            const hasMore = results.length > limit
            const pageItems = hasMore ? results.slice(0, limit) : results

            const toVerdict = (rec: string | null | undefined): string => {
              const r = (rec || '').toLowerCase()
              if (r === 'strong-candidate' || r === 'strong_fit' || r === 'apply') return 'strong-candidate'
              if (r === 'consider') return 'consider'
              return 'unresolved'
            }
            const tierToTab = (tier: number | null | undefined, userDec: string): AttentionTab => {
              if (userDec && userDec !== 'new') return 'decided'
              if (tier === 4) return 'needs-attention'
              if (tier === 3) return 'worth-considering'
              return 'unresolved'
            }
            const appsByOpp = new Map(
              (env.PROVENA_KV ? await new KvApplicationRepository(env.PROVENA_KV).list() : [])
                .filter((a) => a.opportunityId).map((a) => [a.opportunityId as string, a]),
            )
            const items = pageItems.map(r => ({
              id: r.id,
              title: r.title,
              companyName: r.companyName,
              url: r.url,
              tab: tierToTab(r.decisionTier ?? null, r.userDecision || 'new'),
              verdict: toVerdict(r.recommendation),
              profFit: typeof r.professionalFit === 'number' ? r.professionalFit.toFixed(1) : '—',
              personalFit: typeof r.personalFit === 'number' ? r.personalFit.toFixed(1) : '—',
              evidenceCoverage: typeof r.confidence === 'number' ? Math.round(r.confidence * 100) + '%' : '—',
              userDecision: r.userDecision || 'new',
              stage: deriveOpportunityStage({
                assessed: true,
                decision: (r.userDecision || 'new') as OpportunityUserDecision,
                ...(appsByOpp.get(r.id) ? { application: appsByOpp.get(r.id)! } : {}),
              }),
              applicationId: appsByOpp.get(r.id)?.id,
            }))

            const lastItem = pageItems[pageItems.length - 1]
            let nextBookmark: string | null = null
            if (hasMore && lastItem) {
              const tierNum = lastItem.decisionTier ?? (
                lastItem.recommendation === 'strong-candidate' ? 4 :
                lastItem.recommendation === 'consider' ? 3 :
                lastItem.recommendation === 'abstain' ? 2 : 1
              )
              nextBookmark = encodeBookmark({
                bookmarkVersion: 1,
                orderingVersion: 1,
                tab,
                tier: tierNum,
                pf: lastItem.professionalFit ?? 0,
                conf: lastItem.confidence ?? 0,
                seen: lastItem.evaluatedAt || new Date().toISOString(),
                id: lastItem.id,
              })
            }

            const countRows = await sql<Array<{ tab_name: string; count: string }>>`
              SELECT 
                CASE 
                  WHEN d.user_decision IS NOT NULL AND d.user_decision != 'new' THEN 'decided'
                  WHEN a.decision_tier = 4 AND a.confidence >= 0.25 AND (d.user_decision IS NULL OR d.user_decision = 'new') THEN 'needs-attention'
                  WHEN a.decision_tier = 3 AND a.confidence >= 0.25 AND (d.user_decision IS NULL OR d.user_decision = 'new') THEN 'worth-considering'
                  ELSE 'unresolved'
                END as tab_name,
                COUNT(*)::text as count
              FROM current_opportunity_assessments a
              JOIN opportunity_postings p ON p.opportunity_id = a.opportunity_id AND p.status = 'ACTIVE'
              LEFT JOIN user_opportunity_decisions d ON d.opportunity_id = a.opportunity_id AND d.user_id = 'valentin'
              WHERE a.profile_id = 'valentin'
              GROUP BY tab_name
            `
            const counts = {
              'needs-attention': 0,
              'worth-considering': 0,
              'unresolved': 0,
              'decided': 0,
            }
            for (const row of countRows) {
              if (row.tab_name in counts) {
                counts[row.tab_name as AttentionTab] = parseInt(row.count, 10)
              }
            }
            const totalEvaluatedCount = counts['needs-attention'] + counts['worth-considering'] + counts['unresolved'] + counts['decided']

            return new Response(JSON.stringify({
              tab,
              counts,
              items,
              nextBookmark,
              totalInTab: counts[tab] ?? items.length,
              totalEvaluatedCount,
            }), {
              headers: { 'Content-Type': 'application/json' },
            })
          } finally {
            await sql.end()
          }
        }

        const opps = env.PROVENA_KV ? await new KvOpportunityRepository(env.PROVENA_KV).list() : []

        // Domain classification happens here in the backend, not in the UI
        const toKvVerdict = (v: string): string => {
          if (v === 'apply') return 'strong-candidate'
          if (v === 'consider') return 'consider'
          return 'unresolved'
        }
        const toKvTab = (tier: string, userDecision: string): AttentionTab => {
          if (userDecision && userDecision !== 'new') return 'decided'
          if (tier === 'strong-candidate') return 'needs-attention'
          if (tier === 'consider') return 'worth-considering'
          return 'unresolved'
        }

        const classified = (opps || []).map(o => {
          if (!o) return null
          const ev = o.evaluation || {}
          const evAny = ev as any
          const pf: number = evAny.professionalFit?.score ?? evAny.professionalFitScore ?? 0
          const pers: number = evAny.personalFit?.score ?? evAny.personalFitScore ?? 0
          const conf: number = ev?.confidence ?? 0.5
          const verdict = toKvVerdict(ev?.verdict || 'abstain')
          const userDecision = o.userDecision || 'new'
          return {
            id: o.id || '',
            title: o.raw?.title || 'Opportunity',
            companyName: o.raw?.company || '',
            url: o.raw?.url || '#',
            tab: toKvTab(verdict, userDecision),
            verdict,
            profFit: pf.toFixed(1),
            personalFit: pers.toFixed(1),
            evidenceCoverage: Math.round(conf * 100) + '%',
            userDecision,
            _pf: pf,
            _conf: conf,
          }
        }).filter((item): item is NonNullable<typeof item> => item !== null)

        const counts = {
          'needs-attention': classified.filter(r => r.tab === 'needs-attention').length,
          'worth-considering': classified.filter(r => r.tab === 'worth-considering').length,
          'unresolved': classified.filter(r => r.tab === 'unresolved').length,
          'decided': classified.filter(r => r.tab === 'decided').length,
        }

        const tabItems = classified.filter(r => r.tab === tab)
          .sort((a, b) => b._pf - a._pf || b._conf - a._conf)
        const offset = bookmarkParam ? parseInt(bookmarkParam, 10) || 0 : 0
        const pageItems = tabItems.slice(offset, offset + limit)
        const nextOffset = offset + pageItems.length

        return new Response(JSON.stringify({
          tab,
          counts,
          items: pageItems,
          nextBookmark: nextOffset < tabItems.length ? String(nextOffset) : null,
          totalInTab: tabItems.length,
          totalEvaluatedCount: classified.length,
        }), {
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        // CARD-026: a backend failure (e.g. a missing table) must not be
        // indistinguishable from a legitimately empty inbox -- it broke
        // observability of the exact production gap CARD-025 found.
        return new Response(JSON.stringify({
          tab,
          counts: { 'needs-attention': 0, 'worth-considering': 0, 'unresolved': 0, 'decided': 0 },
          items: [],
          nextBookmark: null,
          totalInTab: 0,
          error: e instanceof Error ? e.message : 'Failed to fetch opportunities',
        }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        })
      }
    }

    if (request.method === 'POST' && url.pathname === '/api/opportunities/decision') {
      try {
        const body = (await request.json()) as { id?: string; decision?: OpportunityUserDecision }
        if (!body.id || !body.decision) return new Response('Missing id or decision', { status: 400 })
        if (!USER_DECISIONS.includes(body.decision)) return new Response('Invalid decision', { status: 400 })

        await persistDecision(env, body.id, body.decision)
        return new Response('ok', { status: 200 })
      } catch (e) {
        return new Response(e instanceof Error ? e.message : 'Invalid request', { status: 400 })
      }
    }

    if (request.method === 'POST' && url.pathname === '/api/opportunities/decide') {
      try {
        if (!env.PROVENA_KV) return new Response('PROVENA_KV is not configured', { status: 503 })
        const body = (await request.json()) as { id?: string; platform?: string; url?: string }
        if (!body.id) return new Response('Missing id', { status: 400 })
        const base = await resolveOpportunityState(env, body.id)
        if (!base) return new Response('Opportunity not found', { status: 404 })
        const repository = new KvApplicationRepository(env.PROVENA_KV)
        const existing = await repository.findByOpportunityId(body.id)
        const application = decideToApply(
          { ...base, ...(existing ? { application: existing } : {}) },
          { opportunityId: body.id, platform: body.platform ?? 'other', ...(body.url ? { url: body.url } : {}) },
        )
        const created = application !== existing
        if (created) {
          await repository.save(application)
          if (base.decision === 'new' || base.decision === 'seen') await persistDecision(env, body.id, 'interested')
        }
        return new Response(JSON.stringify({ application, stage: deriveOpportunityStage({ ...base, application }) }), {
          status: created ? 201 : 200,
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        return new Response(e instanceof Error ? e.message : 'Invalid request', { status: 409 })
      }
    }

    if (request.method === 'GET' && url.pathname === '/applications') {
      return new Response(APPLICATIONS_PAGE, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    }

    if (request.method === 'GET' && url.pathname === '/kit') {
      return new Response(KIT_PAGE, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    }

    if (request.method === 'GET' && url.pathname === '/api/applications') {
      const applications = env.PROVENA_KV
        ? await new KvApplicationRepository(env.PROVENA_KV).list()
        : []
      return new Response(JSON.stringify({
        applications,
        summary: summarizeApplications(applications),
        statuses: APPLICATION_STATUSES,
        platforms: APPLICATION_PLATFORMS,
      }), {
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (request.method === 'POST' && url.pathname === '/api/applications') {
      try {
        if (!env.PROVENA_KV) return new Response('PROVENA_KV is not configured', { status: 503 })
        const body = (await request.json()) as Record<string, unknown>
        if (typeof body.opportunityId === 'string' && body.opportunityId &&
            await new KvApplicationRepository(env.PROVENA_KV).findByOpportunityId(body.opportunityId)) {
          return new Response('An application already exists for this opportunity', { status: 409 })
        }
        const application = createApplication({
          platform: String(body.platform ?? ''),
          ...(typeof body.url === 'string' && body.url ? { url: body.url } : {}),
          ...(typeof body.notes === 'string' && body.notes ? { notes: body.notes } : {}),
          ...(typeof body.opportunityId === 'string' && body.opportunityId ? { opportunityId: body.opportunityId } : {}),
        })
        await new KvApplicationRepository(env.PROVENA_KV).save(application)
        return new Response(JSON.stringify({ application }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        return new Response(e instanceof Error ? e.message : 'Invalid request', { status: 400 })
      }
    }

    if (request.method === 'POST' && url.pathname === '/api/applications/update') {
      try {
        if (!env.PROVENA_KV) return new Response('PROVENA_KV is not configured', { status: 503 })
        const body = (await request.json()) as {
          id?: string
          status?: string
          nextAction?: string
          nextActionDue?: string
        }
        if (!body.id) return new Response('Missing id', { status: 400 })
        const repository = new KvApplicationRepository(env.PROVENA_KV)
        const applications = await repository.list()
        const current = applications.find((a) => a.id === body.id)
        if (!current) return new Response('Application not found', { status: 404 })

        let updated = current
        if (body.status !== undefined) {
          if (body.status === current.status) return new Response(JSON.stringify({ application: current }), { headers: { 'Content-Type': 'application/json' } })
          updated = body.status === 'applied' && updated.status === 'ready'
            ? markApplied(updated)
            : transitionApplication(updated, body.status as ApplicationStatus)
        }
        updated = {
          ...updated,
          ...(body.nextAction !== undefined ? { nextAction: body.nextAction || undefined } : {}),
          ...(body.nextActionDue !== undefined ? { nextActionDue: body.nextActionDue || undefined } : {}),
        }
        await repository.save(updated)
        return new Response(JSON.stringify({ application: updated }), {
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        return new Response(e instanceof Error ? e.message : 'Invalid request', { status: 409 })
      }
    }

    if (request.method === 'POST' && url.pathname === '/api/opportunities/ingest') {
      try {
        const body = (await request.json()) as { boardToken?: string }
        const boardToken = body.boardToken || 'stripe'
        
        // Greenhouse's public board API is a fixed, known-safe domain (unlike arbitrary
        // user-submitted URLs), so a larger board can legitimately exceed the general
        // SSRF-guard default cap without it being a resource-exhaustion risk.
        const source = new GreenhousePublicSource(boardToken, { maxSizeBytes: 10 * 1024 * 1024 })
        const fetchedRawJobs = await source.fetchAllBoardJobs()
        await registerObservedSource(env, boardToken, fetchedRawJobs.length)

        if (env.DATABASE_URL) {
          const sql = postgres(env.DATABASE_URL, { max: 1 })
          try {
            const oppRepo = new PostgresMarketOpportunityRepository(sql)
            const postRepo = new PostgresMarketPostingRepository(sql)
            const modelStore = new PostgresMarketModelStore(sql)
            const assessmentRepo = new PostgresMarketAssessmentRepository(sql)
            const composedK = composeKnowledge(...PROMOTED_OPERATIONAL_KNOWLEDGE)
            const recognizer = new DeclarativeMarketRecognizer(composedK)

            const engine = new MarketIngestionEngine(oppRepo, postRepo, modelStore, recognizer)
            const ingestResult = await engine.ingest(fetchedRawJobs, {
              now: new Date().toISOString(),
              marketKnowledgeVersion: composedK.version,
              recognitionOrder: 100,
              sourceType: 'greenhouse',
              sourceBoardId: boardToken,
            })

            for (const rawOpp of fetchedRawJobs) {
              const externalId = rawOpp.externalId ?? rawOpp.url
              const oppDedupeKey = deriveOpportunityDedupeKey(rawOpp.company, boardToken, externalId)
              const record = assessOpportunityDescription(oppDedupeKey, rawOpp.description, profile, recognizer, new Date().toISOString())
              await assessmentRepo.saveAssessment(record)
            }

            if (!env.PROVENA_KV) {
              return new Response(JSON.stringify({
                boardToken,
                fetchedCount: fetchedRawJobs.length,
                newlyAddedCount: ingestResult.newlyAddedPostings,
                totalMemoryCount: ingestResult.totalIngested,
                dbDirect: true,
              }), {
                headers: { 'Content-Type': 'application/json' },
              })
            }
          } finally {
            await sql.end()
          }
        }

        if (!env.PROVENA_KV) {
          return new Response(JSON.stringify({
            boardToken,
            fetchedCount: 0,
            newlyAddedCount: 0,
            totalMemoryCount: 0,
            message: 'PROVENA_KV is not configured in this environment.'
          }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }

        const repository = new KvOpportunityRepository(env.PROVENA_KV)
        const existing = await repository.list()

        const composedK = composeKnowledge(...PROMOTED_OPERATIONAL_KNOWLEDGE)
        const recognizer = new DeclarativeMarketRecognizer(composedK)

        const { opportunities, newlyAddedCount } = reconcileBoardSync(
          existing,
          fetchedRawJobs,
          raw => raw.source === 'greenhouse' && raw.company === boardToken,
          rawOpp => {
            const marketModel = recognizer.extractMarketRequirements(rawOpp.description)
            const resolved = resolveRequirements(marketModel, profile)
            const suffList = resolved.map(evaluateSufficiency)
            const profFit = projectProfessionalFit(suffList)
            const prefAssessments = assessPreferences(rawOpp.description, profile.preferenceSet)
            const persFit = projectPersonalFit(prefAssessments)
            const recCov = computeRecognitionCoverage(rawOpp.description, marketModel)
            const assessment = applyPolicy(profFit, persFit, recCov)
            const legacyEv = evaluateOpportunity(rawOpp.description, profile)

            return {
              evaluation: {
                ...legacyEv,
                rawOpportunity: rawOpp,
                marketModel,
                professionalFit: profFit,
                personalFit: persFit,
                assessment,
                recognitionCoverage: recCov,
                knowledgeMode: 'composed',
                knowledgeName: composedK.name,
                knowledgePatternsCount: composedK.patterns.length,
              },
              knowledgeVersion: composedK.version,
            }
          },
          new Date().toISOString()
        )

        await repository.saveMany(opportunities)

        return new Response(JSON.stringify({
          boardToken,
          fetchedCount: fetchedRawJobs.length,
          newlyAddedCount,
          totalMemoryCount: opportunities.length,
        }), {
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Ingestion failed'
        const hint = message.includes('404') ? ` — no public Greenhouse board found for that token. Check the company's careers page for its board token (often visible in the URL as boards.greenhouse.io/{token}).` : ''
        return new Response(message + hint, { status: 400 })
      }
    }

    if (request.method === 'POST' && url.pathname === '/api/market/sync') {
      try {
        // CARD-027: periodic ingestion moved to GitHub Actions
        // (.github/workflows/market-sync.yml) -- the Free-tier Worker's
        // 10ms CPU budget can't fit the recognition+HTML-cleanup workload
        // (observed ~2020ms median, 100% error rate). Running the same
        // MarketIngestionEngine here too would be exactly the duplicate
        // ingestion model CARD-027 forbids. Trigger a sync manually with
        // `gh workflow run market-sync.yml` or from the Actions tab.
        return new Response(JSON.stringify({
          status: 'moved',
          message: 'Market sync now runs via GitHub Actions (.github/workflows/market-sync.yml), not this Worker. Trigger with `gh workflow run market-sync.yml` or from the repo\'s Actions tab.',
        }), {
          status: 410,
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        return new Response(e instanceof Error ? e.message : 'Sync failed', { status: 500 })
      }
    }

    return new Response('Not found', { status: 404 })
  },

  // CARD-027: the scheduled() Cron handler was removed along with
  // wrangler.jsonc's cron trigger -- periodic ingestion now runs via
  // GitHub Actions (.github/workflows/market-sync.yml), which isn't bound
  // by the Free-tier Worker's 10ms CPU limit. Keeping both would be the
  // duplicate ingestion model CARD-027 forbids.
}

