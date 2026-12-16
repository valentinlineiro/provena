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
  parseJobBoardInput,
  createBoardSource,
  hashOpportunityKey,
  reconcileBoardSync,
  MarketIngestionEngine,
  DeclarativeMarketRecognizer,
  encodeBookmark,
  decodeBookmark,
  deriveOpportunityDedupeKey,
  assessOpportunityDescription,
  formatOpportunityForAssessment,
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
import type { CVContext, CVProjection, OpportunityUserDecision, AttentionTab, ApplicationStatus, JobBoardProvider, RawOpportunity } from '@provena/core'
import { MarkdownResumeRenderer } from '@provena/markdown'
import { HtmlResumeRenderer } from '@provena/html'
import profile, { updatedAt } from './profile.js'
import { KvOpportunityRepository } from './kv-opportunity-repository.js'
import { KvApplicationRepository } from './kv-application-repository.js'
import { APPLICATIONS_PAGE, KIT_PAGE } from './application-pages.js'

const TIMELINE = profileToTimeline(profile, updatedAt)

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
  position: sticky;
  top: 4.75rem;
  max-height: calc(100vh - 6rem);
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
  .cv-workspace { padding-bottom: 5.5rem; }
  .cv-action-bar {
    position: fixed;
    inset: auto 0 0 0;
    background: var(--c-surface);
    backdrop-filter: none;
    border-top: 1px solid var(--c-border);
    box-shadow: var(--shadow-bar);
  }
  .cv-sheet { padding: 0; overflow-x: visible; }
  .cv-sheet .cv-document { padding: 1.25rem !important; max-width: 100% !important; width: 100% !important; }
  .cv-sheet .cv-document-article-header { flex-direction: column !important; align-items: flex-start !important; gap: 0.2rem; }
}

@container page (min-width: 64rem) {
  .cv-action-bar { display: none; }
}

@media print {
  body { background: #ffffff; padding: 0; margin: 0; }
  .app-header, .site-nav, .site-footer, .cv-action-bar, .cv-workspace-sidebar, .bottom-sheet, .bottom-sheet-overlay { display: none !important; }
  .cv-workspace { display: block; padding-bottom: 0; }
  .cv-canvas { display: contents; padding: 0; margin: 0; background: none; }
  .cv-sheet { display: contents; box-shadow: none; border: none; padding: 0; margin: 0; background: none; transform: none; }
}

${htmlRenderer.renderStyles()}

@media screen {
  .cv-sheet .cv-chip { font-size: 0.75rem !important; line-height: 1.35 !important; padding: 0.15rem 0.5rem !important; }
  .cv-sheet .summary, .cv-sheet p.summary { max-width: 52ch !important; text-wrap: pretty; }
  .cv-sheet .cv-document-article p, .cv-sheet .cv-document-article li { max-width: 62ch; text-wrap: pretty; }
  .cv-sheet .cv-document-article-header span, .cv-sheet time { white-space: nowrap; flex-shrink: 0; }
}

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
  border-top: 1px solid var(--c-border);
  padding-top: 0.75rem;
  font-size: 0.8125rem;
  color: var(--c-consider);
  margin-top: 0.875rem;
  display: none;
}
.meta.meta-neutral {
  color: var(--c-text-muted);
}
.row { display: flex; gap: 0.5rem; }
.row button { flex: 1; }
.link-btn {
  width: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0.125rem 0.25rem !important;
  border: none !important;
  background: transparent !important;
  font-size: 0.75rem !important;
  font-weight: 500 !important;
  color: var(--c-accent-text) !important;
  cursor: pointer;
}
.link-btn.muted { color: var(--c-text-faint) !important; }
.link-btn:hover { text-decoration: underline; background: transparent !important; }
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
  '<span class="canonical-badge">Read-only Projection · Synced ' + updatedAt + ' · ' + profile.identity.experienceIds.length + ' experiences</span>' +
  '<p>Synced from your YAML career profile and shared with every evaluation. Edit your YAML workspace and run <code>npm run profile:sync</code> to refresh.</p>' +
  '</div>' +
  '</div>',
  '<div class="cv-workspace split-view" style="--split-threshold: 64rem;">' +
  '<aside class="cv-workspace-sidebar">' +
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
  '<fieldset style="border:none;padding:0;margin:0;">' +
  '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.375rem;">' +
  '<legend style="font-size:0.8125rem;font-weight:600;color:var(--c-text-muted);">Included experience</legend>' +
  '<span style="display:inline-flex;gap:0.375rem;"><button type="button" class="link-btn" aria-label="Select all experiences" onclick="toggleGroup(\'exp\',true)">All</button><button type="button" class="link-btn muted" aria-label="Clear all experiences" onclick="toggleGroup(\'exp\',false)">None</button></span>' +
  '</div>' +
  '<div class="check" id="experiences"></div>' +
  '</fieldset>' +
  '</section>' +
  '<section>' +
  '<fieldset style="border:none;padding:0;margin:0;">' +
  '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.375rem;">' +
  '<legend style="font-size:0.8125rem;font-weight:600;color:var(--c-text-muted);">Emphasized capabilities</legend>' +
  '<span style="display:inline-flex;gap:0.375rem;"><button type="button" class="link-btn" aria-label="Select all capabilities" onclick="toggleGroup(\'cap\',true)">All</button><button type="button" class="link-btn muted" aria-label="Clear all capabilities" onclick="toggleGroup(\'cap\',false)">None</button></span>' +
  '</div>' +
  '<div class="check" id="caps"></div>' +
  '</fieldset>' +
  '</section>' +
  '<div class="meta meta-neutral" id="meta" data-meta="count" aria-live="polite"></div>' +
  '<div class="your-cv">Export</div>' +
  '<div class="row">' +
  '<button type="button" data-export-btn disabled onclick="exportPdf()">Download PDF</button>' +
  '<button type="button" class="btn-secondary" data-export-btn disabled onclick="exportJsonResume()">JSON Resume</button>' +
  '</div>' +
  '</aside>' +
  '<div class="cv-canvas">' +
  '<div class="cv-sheet" id="sheet"><p style="color:#64748b;padding:2rem;font-size:0.9rem;">Rendering identity projection…</p></div>' +
  '</div>' +
  '</div>' +
  '<div class="action-bar cv-action-bar">' +
  '<div class="row">' +
  '<button type="button" id="open-customize-btn" class="btn-secondary" onclick="openCustomize()">Projection Settings</button>' +
  '<button type="button" data-export-btn disabled onclick="exportPdf()">Download PDF</button>' +
  '</div>' +
  '</div>' +
  '<div class="bottom-sheet-overlay" onclick="closeCustomize()"></div>' +
  '<div class="bottom-sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" inert>' +
  '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">' +
  '<h2 id="sheet-title" style="font-size:0.9375rem;font-weight:700;">Projection Settings</h2>' +
  '<button type="button" class="btn-secondary" onclick="closeCustomize()" style="width:auto;margin-top:0;padding:0.375rem 0.75rem;">Done</button>' +
  '</div>' +
  '<section>' +
  '<label for="role-bs">Target role</label>' +
  '<input id="role-bs" data-field="role" list="roles-bs" placeholder="Staff Software Engineer">' +
  '<datalist id="roles-bs">' +
  '<option value="Senior Software Engineer">' +
  '<option value="Staff Software Engineer">' +
  '<option value="Principal Software Engineer">' +
  '</datalist>' +
  '</section>' +
  '<section>' +
  '<label for="audience-bs">Audience</label>' +
  '<select id="audience-bs" data-field="audience">' +
  '<option value="hiring-manager">Hiring manager</option>' +
  '<option value="recruiter">Recruiter</option>' +
  '</select>' +
  '</section>' +
  '<section>' +
  '<label>Professional summary</label>' +
  '<div class="check"><label><input type="checkbox" id="autoSummary-bs" data-field="autoSummary"> Auto-generate from canonical identity</label></div>' +
  '</section>' +
  '<section>' +
  '<fieldset style="border:none;padding:0;margin:0;">' +
  '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.375rem;">' +
  '<legend style="font-size:0.8125rem;font-weight:600;color:var(--c-text-muted);">Included experience</legend>' +
  '<span style="display:inline-flex;gap:0.375rem;"><button type="button" class="link-btn" aria-label="Select all experiences" onclick="toggleGroup(\'exp\',true)">All</button><button type="button" class="link-btn muted" aria-label="Clear all experiences" onclick="toggleGroup(\'exp\',false)">None</button></span>' +
  '</div>' +
  '<div class="check" id="experiences-bs"></div>' +
  '</fieldset>' +
  '</section>' +
  '<section>' +
  '<fieldset style="border:none;padding:0;margin:0;">' +
  '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.375rem;">' +
  '<legend style="font-size:0.8125rem;font-weight:600;color:var(--c-text-muted);">Emphasized capabilities</legend>' +
  '<span style="display:inline-flex;gap:0.375rem;"><button type="button" class="link-btn" aria-label="Select all capabilities" onclick="toggleGroup(\'cap\',true)">All</button><button type="button" class="link-btn muted" aria-label="Clear all capabilities" onclick="toggleGroup(\'cap\',false)">None</button></span>' +
  '</div>' +
  '<div class="check" id="caps-bs"></div>' +
  '</fieldset>' +
  '</section>' +
  '<div class="meta meta-neutral" id="meta-bs" data-meta="count" aria-live="polite"></div>' +
  '<div class="your-cv">Export</div>' +
  '<div class="row">' +
  '<button type="button" data-export-btn disabled onclick="exportPdf()">Download PDF</button>' +
  '<button type="button" class="btn-secondary" data-export-btn disabled onclick="exportJsonResume()">JSON Resume</button>' +
  '</div>' +
  '</div>'
)}
<script>
const profile = ${JSON.stringify(profile)}
const suggestions = ${JSON.stringify(SUGGESTIONS)}
const params = new URLSearchParams(location.search)
const prefillRole = params.get('role')
if (prefillRole) {
  document.querySelectorAll('#role, [data-field="role"]').forEach(el => { el.value = prefillRole })
}
const prefillEmphasize = (params.get('emphasize') || '').split(',').filter(Boolean)

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]) }

const orgCounts = {}
profile.identity.experienceIds.forEach(id => {
  const e = profile.experiences.find(x => x.id === id)
  if (e) orgCounts[e.organization] = (orgCounts[e.organization] || 0) + 1
})
const expHtml = profile.identity.experienceIds.map(id => {
  const e = profile.experiences.find(x => x.id === id)
  if (!e) return ''
  const label = orgCounts[e.organization] > 1 && e.title
    ? e.organization + ' (' + e.title.split(' ').slice(0, 2).join(' ') + ')'
    : e.organization
  return '<label><input type="checkbox" data-exp="' + esc(id) + '" checked> ' + esc(label) + '</label>'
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
  const field = (source.dataset && source.dataset.field) || source.id
  if (field === 'role' || field === 'audience' || field === 'autoSummary') {
    document.querySelectorAll('#' + field + ', [data-field="' + field + '"]').forEach(el => {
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

function toggleGroup(kind, checked) {
  const attr = kind === 'exp' ? '[data-exp]' : '[data-cap]'
  document.querySelectorAll(attr).forEach(el => { el.checked = checked })
  preview()
}

function buildContext() {
  const roleEl = document.getElementById('role')
  const role = roleEl ? roleEl.value.trim() : ''
  const audienceEl = document.getElementById('audience')
  const audience = audienceEl ? audienceEl.value : 'hiring-manager'
  const excludeExperienceIds = [...document.querySelectorAll('#experiences [data-exp]')]
    .filter(el => !el.checked).map(el => el.dataset.exp)
  const emphasize = [...document.querySelectorAll('#caps [data-cap]')]
    .filter(el => el.checked).map(el => el.dataset.cap)
  const autoSummaryEl = document.getElementById('autoSummary')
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
let previewTimer = null
let previewController = null

function preview() {
  clearTimeout(previewTimer)
  previewTimer = setTimeout(runPreview, 120)
}

async function runPreview() {
  if (previewController) previewController.abort()
  previewController = new AbortController()
  const sheetEl = document.getElementById('sheet')
  if (sheetEl && lastResult) sheetEl.style.opacity = '0.65'
  try {
    const res = await fetch('/api/cv/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildContext()),
      signal: previewController.signal,
    })
    if (!res.ok) {
      if (sheetEl) sheetEl.style.opacity = ''
      document.getElementById('sheet').innerHTML = '<div class="inline-alert" role="alert" style="margin:1.25rem;">Could not render preview (' + res.status + '). <button type="button" onclick="runPreview()" style="width:auto;margin:0 0 0 0.5rem;min-height:32px;padding:0.25rem 0.625rem;">Retry</button></div>'
      return
    }
    lastResult = await res.json()
    if (sheetEl) sheetEl.style.opacity = ''
    document.querySelectorAll('[data-export-btn]').forEach(btn => { btn.disabled = false })
    document.getElementById('sheet').innerHTML = lastResult.docHtml
    const cv = lastResult.cv
    const summaryText = 'Included ' + cv.experiences.length + ' of ' + profile.identity.experienceIds.length + ' experiences.'
    document.querySelectorAll('[data-meta="count"]').forEach(meta => {
      meta.textContent = summaryText
      meta.style.display = 'block'
    })
  } catch (err) {
    if (err && err.name === 'AbortError') return
    if (sheetEl) sheetEl.style.opacity = ''
    document.getElementById('sheet').innerHTML = '<div class="inline-alert" role="alert" style="margin:1.25rem;">Network error while generating preview. <button type="button" onclick="runPreview()" style="width:auto;margin:0 0 0 0.5rem;min-height:32px;padding:0.25rem 0.625rem;">Retry</button></div>'
  }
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
  } else {
    window.print()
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

let lastFocusedBeforeSheet = null
function openCustomize() {
  lastFocusedBeforeSheet = document.activeElement
  const sheet = document.querySelector('.bottom-sheet')
  if (sheet) {
    sheet.removeAttribute('inert')
    sheet.classList.add('open')
    const firstFocus = sheet.querySelector('button, input, select')
    if (firstFocus && typeof firstFocus.focus === 'function') firstFocus.focus()
  }
  document.querySelector('.bottom-sheet-overlay')?.classList.add('open')
}

function closeCustomize() {
  const sheet = document.querySelector('.bottom-sheet')
  if (sheet) { sheet.classList.remove('open'); sheet.setAttribute('inert', '') }
  document.querySelector('.bottom-sheet-overlay')?.classList.remove('open')
  const trigger = lastFocusedBeforeSheet || document.getElementById('open-customize-btn')
  if (trigger && typeof trigger.focus === 'function') trigger.focus()
  lastFocusedBeforeSheet = null
}

document.addEventListener('keydown', (e) => {
  const sheet = document.querySelector('.bottom-sheet')
  if (!sheet || !sheet.classList.contains('open')) return
  if (e.key === 'Escape') {
    closeCustomize()
    return
  }
  if (e.key === 'Tab') {
    const focusables = Array.from(sheet.querySelectorAll('button, input, select, a[href], [tabindex]:not([tabindex="-1"])')).filter(el => !el.disabled)
    if (!focusables.length) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
})

document.addEventListener('input', (e) => {
  if (e.target && (e.target.id === 'role' || (e.target.dataset && (e.target.dataset.field === 'role' || e.target.dataset.exp || e.target.dataset.cap)))) {
    syncElements(e.target)
  }
})
document.getElementById('role')?.addEventListener('input', preview)
document.getElementById('role-bs')?.addEventListener('input', preview)

document.addEventListener('change', (e) => {
  if (e.target && (e.target.id === 'audience' || e.target.id === 'autoSummary' || (e.target.dataset && (e.target.dataset.field || e.target.dataset.exp || e.target.dataset.cap)))) {
    syncElements(e.target)
    preview()
  }
})

runPreview()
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
@media (max-width: 480px) {
  .url-row { flex-direction: column; }
  .url-row button { width: 100% !important; }
}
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
.card .verdict.strong-candidate, .card .verdict.apply { background: var(--c-apply-bg); color: var(--c-apply); border: 1px solid var(--c-apply-border); }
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
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.125rem 0.5rem;
  border-radius: var(--radius-pill);
}
.badge.direct { background: var(--c-apply-bg); color: var(--c-apply); }
.badge.adjacent { background: var(--c-surface-hover); color: var(--c-text); }
.badge.uncertain { background: var(--c-consider-bg); color: var(--c-consider); }
.eval-back {
  display: inline-block;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--c-text-muted);
  text-decoration: none;
  margin-bottom: 0.5rem;
}
.eval-back:hover { color: var(--c-text); text-decoration: underline; }
.eval-panel .action-bar { display: flex; gap: 0.5rem; }
</style>
</head>
<body>
${renderAppShell(
  'opportunities',
  '<div class="page-header">' +
  '<a class="sub-back" href="/">← Attention Inbox</a>' +
  '<h1>Evaluate an opportunity</h1>' +
  '<p class="subtitle">Enter a job posting URL or paste a description to see the deterministic evidence trace against your canonical identity.</p>' +
  '</div>',
  '<div class="split-view" style="--split-threshold: 54rem;">' +
  '<div class="eval-panel">' +
  '<form onsubmit="event.preventDefault(); evaluateUrl();">' +
  '<label for="jobUrl">Job Posting URL</label>' +
  '<div class="url-row">' +
  '<input id="jobUrl" type="url" placeholder="https://boards.greenhouse.io/...">' +
  '<button id="fetch-eval-btn" type="submit" style="width:auto;margin-top:0;padding:0.625rem 1rem;background:var(--c-surface);color:var(--c-text);border-color:var(--c-border-strong);">Fetch &amp; Evaluate</button>' +
  '</div>' +
  '</form>' +
  '<label for="jd">Or Paste Job Description</label>' +
  '<textarea id="jd" placeholder="Paste job description text here... (Ctrl/Cmd+Enter to evaluate)"></textarea>' +
  '<div class="action-bar">' +
  '<button id="text-eval-btn" type="button" onclick="evaluateJD()">Evaluate Text</button>' +
  '<button type="button" style="width:auto;background:var(--c-surface);color:var(--c-text);border-color:var(--c-border-strong);" onclick="clearEvaluator()">Clear</button>' +
  '</div>' +
  '</div>' +
  '<div>' +
  '<div id="result" aria-live="polite"><div class="card"><p class="meta" style="margin-top:0;">Enter a URL or paste a job description to inspect matched capabilities, causal evidence, and gaps against your canonical identity.</p></div></div>' +
  '</div>' +
  '</div>'
)}
<script>
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  })
}
async function parseErrorText(res) {
  const txt = await res.text()
  try {
    const parsed = JSON.parse(txt)
    if (parsed && typeof parsed.error === 'string') return parsed.error
  } catch {}
  return txt || ('HTTP ' + res.status)
}
function humanVerdict(v) {
  const k = String(v || '').toLowerCase()
  if (k === 'strong-candidate' || k === 'apply') return 'Apply'
  if (k === 'consider') return 'Consider'
  if (k === 'abstain') return 'Abstain'
  if (k === 'skip') return 'Skip'
  return 'Unresolved'
}
function clearEvaluator() {
  document.getElementById('jobUrl').value = ''
  document.getElementById('jd').value = ''
  lastEv = null
  result.innerHTML = '<div class="card"><p class="meta" style="margin-top:0;">Enter a URL or paste a job description to inspect matched capabilities, causal evidence, and gaps against your canonical identity.</p></div>'
  document.getElementById('jobUrl').focus()
}
document.getElementById('jd')?.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    e.preventDefault()
    evaluateJD()
  }
})
const result = document.getElementById('result')
let lastEv = null
async function evaluateUrl() {
  const url = document.getElementById('jobUrl').value.trim()
  if (!url) {
    result.innerHTML = '<div class="inline-alert" role="alert">Enter a job posting URL first.</div>'
    document.getElementById('jobUrl').focus()
    return
  }
  const btn = document.getElementById('fetch-eval-btn')
  if (btn) { btn.disabled = true; btn.textContent = 'Fetching…' }
  result.innerHTML = '<div class="card"><p class="meta" style="margin-top:0;">Fetching job description...</p></div>'
  try {
    const res = await fetch('/api/evaluate-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
    if (!res.ok) { result.innerHTML = '<div class="inline-alert" role="alert">' + esc(await parseErrorText(res)) + '</div>'; return }
    const ev = await res.json()
    lastEv = ev
    if (ev.rawOpportunity && ev.rawOpportunity.description) {
      document.getElementById('jd').value = ev.rawOpportunity.description
    }
    result.innerHTML = renderResult(ev)
  } catch {
    result.innerHTML = '<div class="inline-alert" role="alert">Network error while fetching URL. Please retry.</div>'
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Fetch & Evaluate' }
  }
}
async function evaluateJD() {
  const jd = document.getElementById('jd').value.trim()
  if (!jd) {
    result.innerHTML = '<div class="inline-alert" role="alert">Paste a job description first.</div>'
    document.getElementById('jd').focus()
    return
  }
  const btn = document.getElementById('text-eval-btn')
  if (btn) { btn.disabled = true; btn.textContent = 'Evaluating…' }
  result.innerHTML = '<div class="card"><p class="meta" style="margin-top:0;">Evaluating fit against your canonical identity...</p></div>'
  try {
    const res = await fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jd }),
    })
    if (!res.ok) { result.innerHTML = '<div class="inline-alert" role="alert">' + esc(await parseErrorText(res)) + '</div>'; return }
    const ev = await res.json()
    lastEv = ev
    result.innerHTML = renderResult(ev)
  } catch {
    result.innerHTML = '<div class="inline-alert" role="alert">Network error while evaluating text. Please retry.</div>'
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Evaluate Text' }
  }
}
const initUrl = new URLSearchParams(location.search).get('url')
if (initUrl) {
  document.getElementById('jobUrl').value = initUrl
  evaluateUrl()
}
function renderResult(ev) {
  const parts = []
  const rec = ev.assessment ? ev.assessment.recommendation : ev.verdict
  const recLabel = humanVerdict(rec)

  parts.push('<div class="card">')
  parts.push('<div class="verdict ' + esc(rec.toLowerCase()) + '">' + esc(recLabel) + '</div>')
  parts.push('<p class="meta">' + esc(ev.assessment ? ev.assessment.rationale : '') + '</p>')

  parts.push('<h3>Assessment Summary</h3>')
  parts.push('<ul style="list-style:none;margin-left:0;">')
  if (ev.professionalFit) {
    parts.push('<li><strong>Professional Fit:</strong> <span class="mono-num">' + ev.professionalFit.score.toFixed(1) + ' / 10</span> <span class="meta">(' + Math.round(ev.professionalFit.assessmentCoverage * 100) + '% coverage)</span></li>')
  }
  if (ev.personalFit) {
    parts.push('<li><strong>Personal Fit:</strong> <span class="mono-num">' + (ev.personalFit.assessedCount > 0 ? ev.personalFit.score.toFixed(1) + ' / 10' : '—') + '</span> <span class="meta">(' + (ev.personalFit.eligible ? 'Constraints met' : 'Constraint mismatch') + ')</span></li>')
  }
  parts.push('<li><strong>Recognition Coverage:</strong> <span class="mono-num">' + Math.round((ev.recognitionCoverage || 0) * 100) + '%</span></li>')
  parts.push('<li><strong>Confidence:</strong> <span class="mono-num">' + Math.round((ev.assessment ? ev.assessment.confidence : ev.confidence) * 100) + '%</span></li>')
  parts.push('</ul>')

  parts.push('<h3>Recognized Requirements</h3>')
  if (ev.marketModel && ev.marketModel.requirements.length) {
    parts.push('<div class="pill-grid">')
    parts.push(ev.marketModel.requirements.map(r => '<span class="pill">' + esc(r.concept) + '</span>').join(''))
    parts.push('</div>')
  } else {
    parts.push('<p class="meta">No requirements recognized from this description (abstained for safety).</p>')
  }

  if (ev.demonstrated && ev.demonstrated.length) {
    parts.push('<h3>Matched Evidence</h3><ul>')
    parts.push(ev.demonstrated.map(m =>
      '<li><strong>' + esc(m.capabilityName) + '</strong>' +
      '<div class="trace">Matched in posting: "' + esc(m.matchedPhrases.join('", "')) + '"<br>Your evidence: ' + esc(m.evidence.join('; ') || 'Direct capability evidence') + '</div></li>'
    ).join(''))
    parts.push('</ul>')
  }

  if (ev.gaps && ev.gaps.length) {
    parts.push('<h3>Missing Evidence</h3><ul>')
    parts.push(ev.gaps.map(m => '<li><strong>' + esc(m.capabilityName) + '</strong> — recognized requirement without recorded evidence</li>').join(''))
    parts.push('</ul>')
  }

  parts.push('<h3>Coverage Notes</h3>')
  parts.push('<p class="meta">' + esc(ev.notEvaluated) + ' section(s) were not matched against your canonical identity.</p>')

  parts.push('<div id="eval-action-error" class="inline-alert" role="alert" style="display:none;margin-top:0.75rem;"></div>')
  parts.push('<div id="eval-action-status" class="meta" role="status" aria-live="polite" style="margin-top:0.75rem;"></div>')
  parts.push('<div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-top:0.75rem;">')
  parts.push('<button id="save-inbox-btn" type="button" style="width:auto;margin-top:0;" onclick="saveToInbox()">Save to Inbox</button>')
  if (ev.verdict === 'apply' || rec === 'strong-candidate' || rec === 'consider') {
    parts.push('<button type="button" style="width:auto;margin-top:0;background:var(--c-surface);color:var(--c-text);border-color:var(--c-border-strong);" onclick="prepare()">Tailor Identity / CV</button>')
  }
  parts.push('</div>')
  parts.push('</div>')
  return parts.join('')
}
async function saveToInbox() {
  const statusEl = document.getElementById('eval-action-status')
  const errEl = document.getElementById('eval-action-error')
  const btn = document.getElementById('save-inbox-btn')
  if (errEl) { errEl.style.display = 'none'; errEl.textContent = '' }
  const jd = document.getElementById('jd').value.trim()
  const urlVal = document.getElementById('jobUrl').value.trim()
  const raw = lastEv && lastEv.rawOpportunity ? lastEv.rawOpportunity : {}
  const title = raw.title || (lastEv && lastEv.decisionContext && lastEv.decisionContext.targetRole) || 'Evaluated Opportunity'
  const company = raw.company || ''
  if (!jd) {
    if (errEl) { errEl.textContent = 'Evaluate a posting first.'; errEl.style.display = 'block' }
    return
  }
  if (btn) { btn.disabled = true; btn.textContent = 'Saving…' }
  if (statusEl) statusEl.textContent = ''
  try {
    const res = await fetch('/api/opportunities/ingest-item', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        company,
        url: urlVal || raw.url || undefined,
        description: jd,
        source: 'evaluate',
      }),
    })
    if (!res.ok) {
      if (errEl) { errEl.textContent = 'Could not save: ' + await parseErrorText(res); errEl.style.display = 'block' }
      if (btn) { btn.disabled = false; btn.textContent = 'Save to Inbox' }
      return
    }
    if (btn) { btn.textContent = 'Saved' }
    if (statusEl) statusEl.innerHTML = 'Saved to <a href="/" style="color:var(--c-accent-text);font-weight:600;">Attention Inbox</a>.'
  } catch {
    if (errEl) { errEl.textContent = 'Network error while saving to Inbox. Please retry.'; errEl.style.display = 'block' }
    if (btn) { btn.disabled = false; btn.textContent = 'Save to Inbox' }
  }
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

const LLMS_TXT = `# Provena — Agent Discovery Manifest (/llms.txt)
> Traditional job platforms optimize for engagement. Provena optimizes for preserved attention ("Helping to look less").
> Deterministic, zero-LLM assessment (Protocol v1) over a canonical plain-YAML professional identity.

## Quick Context (One-Shot JSON for Agents)
- GET /api/agent/context
  Returns canonical identity summary, Career Compass readiness/strengths/gaps, active observation sources count, and endpoint index.

## Deterministic Evaluation (Protocol v1)
- POST /api/evaluate
  Body: { "jd": "<job description text>" }
  Returns: verdict, assessment (recommendation, rationale, confidence), professionalFit, personalFit, recognitionCoverage, demonstrated (causal evidence chain), gaps.
- POST /api/evaluate-url
  Body: { "url": "<public job posting URL>" }
  Fetches via SSRF-guarded extractor (JSON-LD JobPosting + OpenGraph + clean HTML) and runs Protocol v1.

## Multi-Provider Source Connectivity (Greenhouse, Ashby, Lever)
- GET /api/sources
  Lists connected observation sources across Greenhouse, Ashby, and Lever.
- POST /api/opportunities/ingest
  Body: { "url": "https://jobs.ashbyhq.com/anthropic" } OR { "boardToken": "linear", "provider": "lever" } OR { "boardToken": "stripe" }
  Auto-detects provider (greenhouse | ashby | lever) from URL or prefix ("ashby:anthropic", "lever:linear", "greenhouse:stripe"), fetches all postings, evaluates deterministically, and reconciles market memory.

## Agent-Assisted Single-Item Ingestion
- POST /api/opportunities/ingest-item
  Body: { "title": "Staff Engineer", "company": "Acme", "url": "https://...", "description": "...", "location": "Remote", "source": "manual" }
  For agents browsing LinkedIn, Workday, or recruiter emails: evaluates immediately under Protocol v1, persists into the Attention Inbox, and returns the deterministic verdict and causal trace.

## Attention Inbox & Triage
- GET /api/opportunities?tab=needs-attention|worth-considering|unresolved|decided&limit=30&bookmark=<cursor>
- POST /api/opportunities/decision   Body: { "id": "<oppId>", "decision": "new|seen|interested|dismissed" }
- POST /api/opportunities/decide     Body: { "id": "<oppId>", "url": "<url>", "notes": "<Role · Company>" }

## Applications & Projections
- GET /api/applications
- POST /api/applications             Body: { "platform": "greenhouse|ashby|lever|linkedin|workday|company-site|other", "url": "...", "notes": "..." }
- POST /api/applications/update      Body: { "id": "<appId>", "status": "...", "nextAction": "...", "nextActionDue": "YYYY-MM-DD" }
- POST /api/applications/delete      Body: { "id": "<appId>" }
- POST /api/cv/preview               Body: { "targetRole": "...", "audience": "hiring-manager|recruiter", "emphasize": [...] }
`

function htmlPageResponse(request: Request, html: string): Response {
  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
  }
  return new Response(request.method === 'HEAD' ? null : html, { headers })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const isRead = request.method === 'GET' || request.method === 'HEAD'

    if (isRead && url.pathname === '/llms.txt') {
      return new Response(request.method === 'HEAD' ? null : LLMS_TXT, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
        },
      })
    }

    if (isRead && url.pathname === '/cv') {
      return htmlPageResponse(request, CV_PAGE)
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

    if (isRead && url.pathname === '/evaluate') {
      return htmlPageResponse(request, EVALUATE_PAGE)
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

const DEFAULT_OBSERVATION_SOURCES: ObservationSourceItem[] = []

const memoryCustomSources: ObservationSourceItem[] = []

const SOURCES_CACHE_KEY = 'sources_cache_v1'

async function getMergedSources(env: Env, opts: { fresh?: boolean } = {}): Promise<ObservationSourceItem[]> {
  if (!opts.fresh && env.PROVENA_KV) {
    try {
      const cached = await env.PROVENA_KV.get(SOURCES_CACHE_KEY, 'json')
      if (Array.isArray(cached) && cached.length > 0) {
        return cached as ObservationSourceItem[]
      }
    } catch {}
  }

  if (env.DATABASE_URL) {
    try {
      const sql = postgres(env.DATABASE_URL, { max: 1 })
      try {
        const repo = new PostgresObservationSourceRepository(sql)
        const dbSources = await repo.list('valentin')
        if (dbSources.length > 0) {
          const mapped: ObservationSourceItem[] = dbSources.map(r => ({
            name: r.name,
            provider: r.provider,
            token: r.id,
            url: r.url,
            status: r.status,
            jobsObserved: r.jobsObserved > 0 ? r.jobsObserved.toLocaleString() : 'Watching',
          }))
          if (env.PROVENA_KV) {
            try {
              await env.PROVENA_KV.put(SOURCES_CACHE_KEY, JSON.stringify(mapped), { expirationTtl: 300 })
            } catch {}
          }
          return mapped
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

function formatProviderLabel(provider: JobBoardProvider): string {
  switch (provider) {
    case 'ashby': return 'Ashby'
    case 'lever': return 'Lever'
    case 'workable': return 'Workable'
    case 'recruitee': return 'Recruitee'
    case 'rss': return 'RSS'
    default: return 'Greenhouse'
  }
}

async function registerObservedSource(
  env: Env,
  token: string,
  count: number,
  provider: JobBoardProvider = 'greenhouse',
  canonicalUrl?: string,
): Promise<void> {
  const tokenClean = token.toLowerCase().trim()
  const name = provider === 'rss'
    ? tokenClean
    : tokenClean.charAt(0).toUpperCase() + tokenClean.slice(1) + ' Careers'
  const providerLabel = formatProviderLabel(provider)
  const url = canonicalUrl || (
    provider === 'ashby'
      ? `https://jobs.ashbyhq.com/${tokenClean}`
      : provider === 'lever'
        ? `https://jobs.lever.co/${tokenClean}`
        : provider === 'workable'
          ? `https://apply.workable.com/${tokenClean}/`
          : provider === 'recruitee'
            ? `https://${tokenClean}.recruitee.com/`
            : `https://boards.greenhouse.io/${tokenClean}`
  )

  if (env.DATABASE_URL) {
    try {
      const sql = postgres(env.DATABASE_URL, { max: 1 })
      try {
        const repo = new PostgresObservationSourceRepository(sql)
        await repo.upsert({
          id: tokenClean,
          profileId: 'valentin',
          name,
          provider: providerLabel,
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
    provider: providerLabel,
    token: tokenClean,
    url,
    status: 'Watching',
    jobsObserved: count > 0 ? count.toLocaleString() : '0',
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
      await env.PROVENA_KV.delete(SOURCES_CACHE_KEY)
    } catch {}
  }
}

async function deleteObservedSource(env: Env, token: string): Promise<void> {
  const tokenClean = token.toLowerCase().trim()
  if (env.DATABASE_URL) {
    try {
      const sql = postgres(env.DATABASE_URL, { max: 1 })
      try {
        const repo = new PostgresObservationSourceRepository(sql)
        await repo.delete(tokenClean, 'valentin')
      } finally {
        await sql.end()
      }
    } catch {}
  }

  const memIdx = memoryCustomSources.findIndex(s => s.token === tokenClean)
  if (memIdx >= 0) memoryCustomSources.splice(memIdx, 1)

  if (env.PROVENA_KV) {
    try {
      const raw = await env.PROVENA_KV.get('user_sources', 'json')
      if (Array.isArray(raw)) {
        const filtered = (raw as ObservationSourceItem[]).filter(s => s.token !== tokenClean)
        await env.PROVENA_KV.put('user_sources', JSON.stringify(filtered))
      }
      await env.PROVENA_KV.delete(SOURCES_CACHE_KEY)
    } catch {}
  }
}

async function updateObservedSourceStatus(env: Env, token: string, status: 'Watching' | 'Paused'): Promise<ObservationSourceItem | null> {
  const tokenClean = token.toLowerCase().trim()
  let updated: ObservationSourceItem | null = null

  if (env.DATABASE_URL) {
    try {
      const sql = postgres(env.DATABASE_URL, { max: 1 })
      try {
        const repo = new PostgresObservationSourceRepository(sql)
        const list = await repo.list('valentin')
        const found = list.find(r => r.id === tokenClean)
        if (found) {
          await repo.upsert({
            id: found.id,
            profileId: found.profileId,
            name: found.name,
            provider: found.provider,
            url: found.url,
            status,
            jobsObserved: found.jobsObserved,
          })
          updated = {
            name: found.name,
            provider: found.provider,
            token: found.id,
            url: found.url,
            status,
            jobsObserved: found.jobsObserved > 0 ? found.jobsObserved.toLocaleString() : 'Watching',
          }
        }
      } finally {
        await sql.end()
      }
    } catch {}
  }

  const memIdx = memoryCustomSources.findIndex(s => s.token === tokenClean)
  if (memIdx >= 0) {
    memoryCustomSources[memIdx] = { ...memoryCustomSources[memIdx]!, status }
    if (!updated) updated = memoryCustomSources[memIdx]!
  }

  if (env.PROVENA_KV) {
    try {
      const raw = await env.PROVENA_KV.get('user_sources', 'json')
      if (Array.isArray(raw)) {
        const list = (raw as ObservationSourceItem[]).map(s => {
          if (s.token !== tokenClean) return s
          const next = { ...s, status }
          if (!updated) updated = next
          return next
        })
        await env.PROVENA_KV.put('user_sources', JSON.stringify(list))
      }
      await env.PROVENA_KV.delete(SOURCES_CACHE_KEY)
    } catch {}
  }

  return updated
}

    if (request.method === 'GET' && url.pathname === '/api/agent/context') {
      const sources = await getMergedSources(env)
      const compass = computeCareerCompass(profile)
      const narrated = narrateCompass(compass, TIMELINE)
      return new Response(JSON.stringify({
        product: {
          name: 'Provena',
          promise: 'Helping to look less.',
          protocol: 'Protocol v1 (deterministic, zero-LLM)',
          llmsTxt: '/llms.txt',
        },
        identity: {
          name: profile.identity.person.name,
          title: TIMELINE.title,
          location: profile.identity.person.location,
          availability: profile.identity.person.availability,
          updatedAt,
          experienceCount: profile.identity.experienceIds.length,
        },
        compass: {
          readiness: compass.readiness,
          status: narrated.status,
          headline: narrated.headline,
          strengths: narrated.strengths,
          gap: narrated.gapLabel,
          nextStep: narrated.nextStep,
        },
        sources: {
          count: sources.length,
          supportedProviders: ['greenhouse', 'ashby', 'lever', 'workable', 'recruitee', 'rss'],
          items: sources,
        },
        endpoints: {
          evaluateText: 'POST /api/evaluate',
          evaluateUrl: 'POST /api/evaluate-url',
          ingestBoard: 'POST /api/opportunities/ingest',
          ingestItem: 'POST /api/opportunities/ingest-item',
          inbox: 'GET /api/opportunities?tab=needs-attention',
          digest: 'GET /api/digest',
          applications: 'GET /api/applications',
          cvPreview: 'POST /api/cv/preview',
        },
      }), {
        headers: { 'Content-Type': 'application/json' },
      })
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
  max-width: 24rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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
.status-pill.paused {
  color: var(--c-text-muted);
  background: var(--c-surface-subtle);
  border-color: var(--c-border);
}
.status-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--c-apply);
}
.status-pill.paused .status-dot {
  background: var(--c-text-faint);
}
.row-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.375rem;
  flex-wrap: wrap;
}
.btn-ghost-sm {
  font-family: var(--font-sans);
  font-size: 0.75rem;
  font-weight: 500;
  padding: 0.35rem 0.625rem;
  min-height: 36px;
  background: transparent;
  color: var(--c-text-muted);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
}
.btn-ghost-sm:hover { background: var(--c-surface-hover); color: var(--c-text); border-color: var(--c-border-strong); }
.btn-ghost-sm.danger:hover { color: var(--c-danger); border-color: var(--c-danger-border); background: var(--c-danger-bg); }
.btn-ghost-sm.confirming { color: var(--c-danger); border-color: var(--c-danger-border); background: var(--c-danger-bg); font-weight: 600; }
.btn-ghost-sm:disabled { opacity: 0.5; cursor: default; }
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
.auto-badge {
  display: inline-block;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--c-text-muted);
  background: var(--c-surface-subtle);
  border: 1px solid var(--c-border);
  padding: 0.25rem 0.625rem;
  border-radius: var(--radius-pill);
}
.source-hint {
  font-size: 0.8125rem;
  color: var(--c-text-faint);
  margin: -0.5rem 0 0.875rem;
}
@media (max-width: 640px) {
  .sources-table thead { display: none; }
  .sources-table, .sources-table tbody, .sources-table tr, .sources-table td { display: block; width: 100%; }
  .sources-table tr { padding: 0.875rem 1rem; border-bottom: 1px solid var(--c-border); }
  .sources-table tr:last-child { border-bottom: none; }
  .sources-table td { padding: 0.3rem 0; border-bottom: none; text-align: left !important; }
  .sources-table td[data-label]::before {
    content: attr(data-label);
    display: inline-block;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--c-text-faint);
    margin-right: 0.5rem;
  }
  .source-url { max-width: 100%; }
  .btn-ghost-sm { min-height: 44px; padding: 0.5rem 0.75rem; }
}
@media (pointer: coarse) {
  .btn-ghost-sm { min-height: 44px; padding: 0.5rem 0.75rem; }
}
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
  '<div id="sources-error" class="inline-alert" role="alert" style="display:none;"></div>' +
  '<p id="sources-summary" style="font-size:0.8125rem;color:var(--c-text-muted);margin-bottom:0.875rem;"></p>' +
  '<form class="sync-bar" onsubmit="event.preventDefault(); addAndSyncSource();">' +
  '<input id="newBoardToken" type="text" aria-label="Career page URL or board token" placeholder="Paste a careers page URL or RSS feed">' +
  '<button id="connect-source-btn" type="submit" class="btn-primary" style="width:auto;margin:0;">+ Connect Source</button>' +
  '</form>' +
  '<p class="source-hint">Supports Greenhouse, Ashby, Lever, Workable, Recruitee, and RSS/Atom — e.g. <code>https://boards.greenhouse.io/stripe</code></p>' +
  '<div id="sources-status" class="sources-status" role="status" aria-live="polite"></div>' +
  '<div class="sources-ledger" id="sources-list">' +
  '<p style="padding:1.5rem;color:var(--c-text-muted);font-size:0.875rem;">Loading observed market sources...</p>' +
  '</div>' +
  '</div>'
)}
<script>
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  })
}
function humanVerdict(v) {
  const k = String(v || '').toLowerCase()
  if (k === 'strong-candidate' || k === 'apply') return 'Apply'
  if (k === 'consider') return 'Consider'
  if (k === 'abstain') return 'Abstain'
  if (k === 'skip') return 'Skip'
  return 'Unresolved'
}
function parseJobCount(raw) {
  return parseInt(String(raw == null ? '0' : raw).replace(/,/g, ''), 10) || 0
}
let currentSources = []
let pendingRemoveToken = null
function showSourcesError(msg) {
  const el = document.getElementById('sources-error')
  if (!el) return
  if (!msg) { el.style.display = 'none'; el.textContent = ''; return }
  el.textContent = msg
  el.style.display = 'block'
}
async function parseSourcesError(res) {
  const txt = await res.text()
  try {
    const parsed = JSON.parse(txt)
    if (parsed && typeof parsed.error === 'string') return parsed.error
  } catch {}
  return txt || ('HTTP ' + res.status)
}
function renderSourcesList(sources) {
  currentSources = sources || []
  const container = document.getElementById('sources-list')
  const sumEl = document.getElementById('sources-summary')
  const watchingCount = currentSources.filter(s => String(s.status || 'Watching').toLowerCase() !== 'paused').length
  const pausedCount = currentSources.length - watchingCount
  const totalObserved = currentSources.reduce((acc, s) => acc + parseJobCount(s.jobsObserved), 0)
  if (sumEl) {
    if (!currentSources.length) {
      sumEl.textContent = 'No observation sources connected yet.'
    } else {
      const parts = [watchingCount + ' watching']
      if (pausedCount > 0) parts.push(pausedCount + ' paused')
      if (totalObserved > 0) parts.push(totalObserved.toLocaleString() + ' observed')
      parts.push('checked automatically on schedule')
      sumEl.textContent = parts.join(' · ')
    }
  }
  if (!currentSources.length) {
    container.innerHTML =
      '<div style="padding:2.5rem 1.5rem;text-align:center;color:var(--c-text-muted);font-size:0.9rem;">' +
      '<strong style="display:block;color:var(--c-text);margin-bottom:0.25rem;">No observation sources connected yet.</strong>' +
      '<span>Paste a Greenhouse, Ashby, Lever, Workable, Recruitee, or RSS/Atom careers URL above to start watching quietly in the background.</span>' +
      '</div>'
    return
  }
  container.innerHTML =
    '<table class="sources-table"><thead><tr>' +
    '<th>Source</th><th>Provider</th><th>Status</th><th>Observed</th><th style="text-align:right;">Action</th>' +
    '</tr></thead><tbody>' +
    currentSources.map(s => {
      const num = parseJobCount(s.jobsObserved)
      const isPaused = String(s.status || 'Watching').toLowerCase() === 'paused'
      const nextStatus = isPaused ? 'Watching' : 'Paused'
      const isConfirm = pendingRemoveToken === s.token
      return '<tr>' +
        '<td><span class="source-name">' + esc(s.name) + '</span><div class="source-url"><a href="' + esc(s.url || '#') + '" target="_blank" rel="noopener noreferrer">' + esc(s.url || s.token) + '</a></div></td>' +
        '<td data-label="Provider"><span class="source-provider">' + esc(s.provider) + '</span></td>' +
        '<td data-label="Status"><span class="status-pill' + (isPaused ? ' paused' : '') + '"><span class="status-dot"></span>' + esc(s.status || 'Watching') + '</span></td>' +
        '<td data-label="Observed" class="source-num">' + num.toLocaleString() + '</td>' +
        '<td style="text-align:right;"><div class="row-actions">' +
          '<span class="auto-badge">' + (isPaused ? 'Sync paused' : 'Auto-synced') + '</span>' +
          '<button type="button" class="btn-ghost-sm" data-token="' + esc(s.token) + '" data-status="' + nextStatus + '" onclick="toggleSourceStatus(this.dataset.token, this.dataset.status, this)">' + (isPaused ? 'Resume' : 'Pause') + '</button>' +
          (isConfirm
            ? '<button type="button" class="btn-ghost-sm confirming" data-confirm-token="' + esc(s.token) + '" data-token="' + esc(s.token) + '" onclick="removeSource(this.dataset.token, this)">Confirm?</button><button type="button" class="btn-ghost-sm" data-cancel-token="' + esc(s.token) + '" onclick="cancelRemoveSource(this.dataset.cancelToken)">Cancel</button>'
            : '<button type="button" class="btn-ghost-sm danger" data-remove-token="' + esc(s.token) + '" data-token="' + esc(s.token) + '" onclick="requestRemoveSource(this.dataset.token)">Remove</button>') +
        '</div></td>' +
        '</tr>'
    }).join('') +
    '</tbody></table>'
}
function requestRemoveSource(token) {
  pendingRemoveToken = token
  renderSourcesList(currentSources)
  const btn = document.querySelector('[data-confirm-token="' + CSS.escape(token) + '"]')
  if (btn) btn.focus()
}
function cancelRemoveSource(token) {
  pendingRemoveToken = null
  renderSourcesList(currentSources)
  if (token) {
    const btn = document.querySelector('[data-remove-token="' + CSS.escape(token) + '"]')
    if (btn) btn.focus()
  }
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && pendingRemoveToken) {
    const tok = pendingRemoveToken
    cancelRemoveSource(tok)
  }
})

async function loadSources(forceFresh) {
  if (!forceFresh && Array.isArray(window.__INITIAL_SOURCES__)) {
    renderSourcesList(window.__INITIAL_SOURCES__)
    window.__INITIAL_SOURCES__ = null
    return
  }
  const container = document.getElementById('sources-list')
  try {
    const res = await fetch(forceFresh ? '/api/sources?fresh=1' : '/api/sources', forceFresh ? { cache: 'no-store' } : undefined)
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const data = await res.json()
    renderSourcesList(data.sources || [])
  } catch (e) {
    container.innerHTML = '<p style="padding:1.5rem;color:var(--c-text-muted);">Failed to load sources. Refresh to retry.</p>'
  }
}

async function toggleSourceStatus(token, nextStatus, btn) {
  const statusEl = document.getElementById('sources-status')
  showSourcesError('')
  if (btn) btn.disabled = true
  try {
    const res = await fetch('/api/sources', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, status: nextStatus }),
    })
    if (res.ok) {
      statusEl.textContent = 'Source "' + token + '" is now ' + nextStatus + '.'
      loadSources(true)
    } else {
      showSourcesError('Update failed: ' + (await parseSourcesError(res)))
    }
  } catch {
    showSourcesError('Network error while updating source. Check your connection and retry.')
  } finally {
    if (btn) btn.disabled = false
  }
}

async function removeSource(token, btn) {
  const statusEl = document.getElementById('sources-status')
  showSourcesError('')
  pendingRemoveToken = null
  if (btn) btn.disabled = true
  try {
    const res = await fetch('/api/sources?token=' + encodeURIComponent(token), { method: 'DELETE' })
    if (res.ok) {
      statusEl.textContent = 'Removed source "' + token + '".'
      loadSources(true)
    } else {
      showSourcesError('Remove failed: ' + (await parseSourcesError(res)))
    }
  } catch {
    showSourcesError('Network error while removing source. Check your connection and retry.')
  } finally {
    if (btn) btn.disabled = false
  }
}

async function addAndSyncSource() {
  const input = document.getElementById('newBoardToken')
  const btn = document.getElementById('connect-source-btn')
  const statusEl = document.getElementById('sources-status')
  showSourcesError('')
  const rawInput = input.value.trim()
  if (!rawInput) {
    showSourcesError('Enter a careers page URL or board token first.')
    input.focus()
    return
  }
  if (btn) btn.disabled = true
  statusEl.textContent = 'Connecting "' + rawInput + '"...'
  try {
    const res = await fetch('/api/opportunities/ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rawInput.startsWith('http://') || rawInput.startsWith('https://') ? { url: rawInput } : { boardToken: rawInput }),
    })
    if (res.ok) {
      const data = await res.json()
      statusEl.textContent = 'Connected ' + (data.boardToken || rawInput) + ' — ' + data.fetchedCount + ' roles observed (' + data.newlyAddedCount + ' new).'
      input.value = ''
      loadSources(true)
    } else {
      statusEl.textContent = ''
      showSourcesError('Connect failed: ' + (await parseSourcesError(res)))
    }
  } catch {
    statusEl.textContent = ''
    showSourcesError('Network error while connecting source. Check the URL and retry.')
  } finally {
    if (btn) btn.disabled = false
  }
}

loadSources(false)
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
<title>Provena — Attention Inbox</title>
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
  min-height: 40px;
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
.opp-table tbody tr.opp-row-receded { opacity: 0.62; transition: opacity 140ms ease; }
.opp-table tbody tr.opp-row-receded:hover,
.opp-table tbody tr.opp-row-receded:focus-within { opacity: 1; }
.opp-table tbody tr.opp-row-receded td { background: var(--c-surface-subtle); color: var(--c-text-muted); }
.opp-table tbody tr.opp-row-receded .opp-title { color: var(--c-text-muted); }
.opp-title { font-weight: 600; color: var(--c-text); font-size: 0.9375rem; overflow-wrap: anywhere; }
.opp-meta { color: var(--c-text-muted); font-size: 0.8125rem; margin-top: 0.125rem; overflow-wrap: anywhere; }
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
  font-size: 0.75rem;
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
.badge.unresolved { background: var(--c-abstain-bg); color: var(--c-abstain); border: 1px solid var(--c-abstain-border); }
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
.btn-group button.active,
.btn-group button.btn-primary-sm {
  background: var(--c-accent-bg);
  color: var(--c-white);
  border-color: var(--c-accent-bg);
  font-weight: 600;
}
.btn-group button.btn-primary-sm:hover { background: var(--c-accent-bg-hover); border-color: var(--c-accent-bg-hover); }
.btn-group button.btn-quiet {
  background: transparent;
  border-color: transparent;
  color: var(--c-text-muted);
}
.btn-group button.btn-quiet:hover {
  background: var(--c-surface-hover);
  color: var(--c-text);
}
.mobile-scores {
  display: none;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.25rem;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  color: var(--c-text-muted);
}
.opp-table.is-empty thead { display: none; }
.opp-table tbody tr.opp-row-selected td { background: var(--c-accent-soft); }
.opp-table tbody tr.opp-row-selected td:first-child { box-shadow: inset 3px 0 0 var(--c-brand); }
.inbox-card-header {
  padding: 0.75rem 1.125rem;
  background: var(--c-surface-subtle);
  border-bottom: 1px solid var(--c-border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
.inbox-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}
.inbox-filters input, .inbox-filters select {
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  padding: 0.375rem 0.625rem;
  min-height: 34px;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
}
.inbox-filters input { width: 13rem; max-width: 100%; }
.load-more-wrap {
  padding: 1rem;
  text-align: center;
  border-top: 1px solid var(--c-border);
}
.load-more-btn {
  padding: 0.5rem 1rem;
  min-height: 38px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--c-border-strong);
  background: var(--c-surface);
  color: var(--c-text);
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}
.load-more-btn:hover { background: var(--c-surface-hover); border-color: var(--c-text-faint); }
.glossary-details {
  margin-top: 1rem;
  font-size: 0.8125rem;
  color: var(--c-text-muted);
}
.glossary-details summary {
  cursor: pointer;
  font-weight: 500;
  color: var(--c-text-faint);
  padding: 0.25rem 0;
}
.glossary-grid {
  margin-top: 0.625rem;
  padding: 0.875rem 1rem;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-md);
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  gap: 0.75rem 1.25rem;
}
.glossary-grid strong { color: var(--c-text); display: block; margin-bottom: 0.125rem; }
.inline-trace-box {
  margin-top: 0.75rem;
  padding: 0.75rem 0.875rem;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-sm);
  font-size: 0.8125rem;
}
.inline-trace-box ul { margin: 0.375rem 0 0 1.125rem; }
.inline-trace-box li { margin-bottom: 0.25rem; color: var(--c-text-muted); }
.evidence-row td {
  background: var(--c-surface-subtle);
  padding: 0.875rem 1.125rem 1rem;
  border-bottom: 1px solid var(--c-border);
}
.evidence-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.75rem;
  margin-bottom: 0.625rem;
}
.evidence-cell-lbl { font-size: 0.75rem; font-weight: 500; color: var(--c-text-faint); }
.evidence-cell-val { font-family: var(--font-mono); font-size: 0.8125rem; font-weight: 600; color: var(--c-text); margin-top: 0.125rem; }
.evidence-foot { font-size: 0.8125rem; color: var(--c-text-muted); display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; }
.evidence-foot a { color: var(--c-accent-text); font-weight: 600; text-decoration: none; }
.evidence-foot a:hover { text-decoration: underline; }
.quiet-receipt {
  text-align: center;
  padding: 3rem 1.5rem;
  color: var(--c-text-muted);
  line-height: 1.6;
}
.quiet-receipt strong {
  display: block;
  color: var(--c-text);
  font-size: 0.9375rem;
  margin-bottom: 0.375rem;
}
.quiet-receipt-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  margin-top: 0.875rem;
  padding: 0.25rem 0.75rem;
  border-radius: var(--radius-pill);
  background: var(--c-apply-bg);
  color: var(--c-apply);
  border: 1px solid var(--c-apply-border);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
}
.kbd-hint {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: flex-end;
  margin-top: 0.625rem;
  font-size: 0.75rem;
  color: var(--c-text-faint);
}
.kbd-hint kbd {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  padding: 0.0625rem 0.35rem;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
}
.sentinel {
  text-align: center;
  padding: 1.5rem;
  color: var(--c-text-faint);
  font-size: 0.8125rem;
}
@media (max-width: 640px) {
  .tabs { display: grid; grid-template-columns: repeat(2, 1fr); overflow: visible; gap: 0.375rem; }
  .tab-btn { justify-content: space-between; min-height: 44px; padding: 0.5rem 0.75rem; }
  .btn-group button { min-height: 44px; padding: 0.5rem 0.75rem; }
  .kbd-hint { display: none; }
  .opp-table thead { display: none; }
  .opp-table, .opp-table tbody, .opp-table tr, .opp-table td { display: block; width: 100%; }
  .opp-table tbody tr { padding: 0.875rem 1rem; border-bottom: 1px solid var(--c-border); }
  .opp-table tbody tr:last-child { border-bottom: none; }
  .opp-table td { padding: 0.25rem 0; border-bottom: none; }
  .opp-table th:nth-child(3), .opp-table td:nth-child(3),
  .opp-table th:nth-child(4), .opp-table td:nth-child(4),
  .opp-table th:nth-child(5), .opp-table td:nth-child(5) {
    display: none;
  }
  .mobile-scores { display: flex; }
}
@container page (max-width: 40rem) {
  .opp-table th:nth-child(3), .opp-table td:nth-child(3),
  .opp-table th:nth-child(4), .opp-table td:nth-child(4),
  .opp-table th:nth-child(5), .opp-table td:nth-child(5) {
    display: none;
  }
  .mobile-scores { display: flex; }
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
  '</div>' +
  '</div>' +
  '</div>',
  '<div class="readable">' +
  '<div id="inbox-error" class="inline-alert" role="alert" style="display:none;"></div>' +
  '<div class="inbox-card">' +
  '<div class="inbox-card-header">' +
  '<div class="tabs" role="tablist" aria-label="Attention Inbox tabs">' +
  '<button type="button" class="tab-btn active" role="tab" aria-selected="true" aria-controls="inbox" id="tab-needs-attention" onclick="switchTab(\'needs-attention\')">Needs Attention <span class="count-pill" id="cnt-needs-attention">0</span></button>' +
  '<button type="button" class="tab-btn" role="tab" aria-selected="false" aria-controls="inbox" id="tab-worth-considering" onclick="switchTab(\'worth-considering\')">Worth Considering <span class="count-pill" id="cnt-worth-considering">0</span></button>' +
  '<button type="button" class="tab-btn" role="tab" aria-selected="false" aria-controls="inbox" id="tab-unresolved" onclick="switchTab(\'unresolved\')">Unresolved <span class="count-pill" id="cnt-unresolved">0</span></button>' +
  '<button type="button" class="tab-btn" role="tab" aria-selected="false" aria-controls="inbox" id="tab-decided" onclick="switchTab(\'decided\')">Decided <span class="count-pill" id="cnt-decided">0</span></button>' +
  '</div>' +
  '<div class="inbox-filters" id="inbox-filters" style="display:none;">' +
  '<input id="inbox-search" type="search" aria-label="Filter loaded opportunities by title or company" placeholder="Filter loaded rows by title or company..." oninput="applyFilters()">' +
  '</div>' +
  '</div>' +
  '<div id="inbox-sr-status" class="sr-only" role="status" aria-live="polite"></div>' +
  '<div id="inbox" role="tabpanel"><div class="quiet-receipt">Loading opportunities…</div></div>' +
  '<div id="load-more-wrap" class="load-more-wrap" style="display:none;"><button type="button" class="load-more-btn" id="load-more-btn" onclick="loadTab(false)">Load 30 more</button></div>' +
  '</div>' +
  '<div class="kbd-hint" id="kbd-hint" aria-label="Keyboard shortcuts" style="display:none;"><span><kbd>j</kbd>/<kbd>k</kbd> move</span><span><kbd>e</kbd> evidence</span><span><kbd>a</kbd> apply</span><span><kbd>d</kbd> dismiss</span><span><kbd>o</kbd> source</span><span><kbd>Esc</kbd> close</span></div>' +
  '<details class="glossary-details"><summary>How evaluations work</summary>' +
  '<div class="glossary-grid">' +
  '<div><strong>Prof Fit &amp; Personal Fit</strong>Rule-based 0–10 fit scores derived from your YAML career profile and personal constraints (no AI guesswork).</div>' +
  '<div><strong>Evidence Confidence</strong>How strongly recognized job requirements support the verdict against your recorded capabilities.</div>' +
  '<div><strong>Needs Attention vs Unresolved</strong>Roles matching your thresholds surface in Needs Attention; low-coverage or skipped roles stay quietly in Unresolved.</div>' +
  '</div></details>' +
  '<div id="sentinel" class="sentinel"></div>' +
  '<div id="inbox-toast" class="toast-bar" role="status" aria-live="polite" style="display:none;"></div>' +
  '</div>'
)}
<script>
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  })
}
function humanVerdict(v) {
  const k = String(v || '').toLowerCase()
  if (k === 'strong-candidate' || k === 'apply') return 'Apply'
  if (k === 'consider') return 'Consider'
  if (k === 'abstain') return 'Abstain'
  if (k === 'skip') return 'Skip'
  return 'Unresolved'
}
function humanLabel(s) {
  return String(s || '').replace(/[-_]/g, ' ').replace(/\b\w/g, function(m) { return m.toUpperCase() })
}
function formatRelativeTime(iso) {
  if (!iso) return ''
  const ms = Date.now() - new Date(iso).getTime()
  if (!Number.isFinite(ms) || ms < 0) return 'just now'
  const mins = Math.floor(ms / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return mins + 'm ago'
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return hrs + 'h ago'
  const days = Math.floor(hrs / 24)
  return days + 'd ago'
}
function announceStatus(msg) {
  const el = document.getElementById('inbox-sr-status')
  if (el) el.textContent = msg
}
let currentTab = 'needs-attention'
let currentBookmark = null
let isLoading = false
let hasMore = false
let totalEvaluated = 0
let activeSourceCount = null
let lastObservedAt = null
let tabCounts = { 'needs-attention': 0, 'worth-considering': 0, 'unresolved': 0, 'decided': 0 }
let selectedIdx = -1
let toastTimer = null
const itemMap = new Map()
const traceCache = new Map()

function showError(msg) {
  const el = document.getElementById('inbox-error')
  if (!el) return
  if (!msg) { el.style.display = 'none'; el.textContent = ''; return }
  el.textContent = msg
  el.style.display = 'block'
}

function showToast(msg, undoFn, linkObj) {
  const el = document.getElementById('inbox-toast')
  if (!el) return
  clearTimeout(toastTimer)
  const linkHtml = linkObj ? '<a href="' + esc(linkObj.href) + '" style="color:var(--c-surface);text-decoration:underline;font-weight:600;white-space:nowrap;">' + esc(linkObj.label) + '</a>' : ''
  el.innerHTML = '<span>' + esc(msg) + '</span>' + linkHtml + (undoFn ? '<button type="button" id="toast-undo-btn">Undo</button>' : '')
  el.style.display = 'flex'
  if (undoFn) {
    const btn = document.getElementById('toast-undo-btn')
    if (btn) btn.onclick = function() { el.style.display = 'none'; clearTimeout(toastTimer); undoFn() }
  }
  toastTimer = setTimeout(function() { el.style.display = 'none' }, 5000)
}

function syncCountUI() {
  for (const k of Object.keys(tabCounts)) {
    const el = document.getElementById('cnt-' + k)
    if (el) {
      const val = Math.max(0, Number(tabCounts[k]) || 0)
      el.textContent = val
      el.classList.toggle('has-items', k === 'needs-attention' && val > 0)
    }
  }
  totalEvaluated = (tabCounts['needs-attention'] || 0) + (tabCounts['worth-considering'] || 0) + (tabCounts['unresolved'] || 0) + (tabCounts['decided'] || 0)
}

function updateRowChrome() {
  const count = document.querySelectorAll('#opp-rows tr[data-opp-id]').length
  const kbd = document.getElementById('kbd-hint')
  if (kbd) {
    kbd.style.display = count > 0 ? '' : 'none'
    const dLabel = currentTab === 'decided' ? 'restore' : 'dismiss'
    const aLabel = currentTab === 'decided' ? 'mark applied' : 'apply'
    kbd.innerHTML = '<span><kbd>j</kbd>/<kbd>k</kbd> move</span><span><kbd>e</kbd> evidence</span><span><kbd>a</kbd> ' + aLabel + '</span><span><kbd>d</kbd> ' + dLabel + '</span><span><kbd>o</kbd> source</span><span><kbd>Esc</kbd> close</span>'
  }
  const filters = document.getElementById('inbox-filters')
  if (filters) filters.style.display = (count > 0 || (tabCounts[currentTab] || 0) > 0) ? 'flex' : 'none'
}

function clearInboxSearch() {
  const searchEl = document.getElementById('inbox-search')
  if (searchEl) { searchEl.value = ''; searchEl.focus() }
  applyFilters()
}

function applyFilters() {
  const q = (document.getElementById('inbox-search')?.value || '').trim().toLowerCase()
  const rows = Array.from(document.querySelectorAll('#opp-rows tr[data-opp-id]'))
  let visibleCount = 0
  rows.forEach(function(tr) {
    const id = tr.dataset.oppId
    const item = itemMap.get(id)
    const show = !q || ((item?.title || '') + ' ' + (item?.companyName || '')).toLowerCase().includes(q)
    tr.style.display = show ? '' : 'none'
    if (show) visibleCount++
    const ev = document.getElementById('ev-' + id)
    if (ev && !show) ev.remove()
  })
  const tbody = document.getElementById('opp-rows')
  const existingEmpty = document.getElementById('filter-empty-row')
  if (existingEmpty) existingEmpty.remove()
  if (tbody && rows.length > 0 && visibleCount === 0 && q) {
    const tr = document.createElement('tr')
    tr.id = 'filter-empty-row'
    tr.innerHTML = '<td colspan="6" style="text-align:center;padding:1.5rem;color:var(--c-text-muted);">No loaded rows match "' + esc(q) + '". <button type="button" class="load-more-btn" style="margin-left:0.5rem;min-height:32px;padding:0.25rem 0.625rem;" onclick="clearInboxSearch()">Clear filter</button></td>'
    tbody.appendChild(tr)
  }
}

function switchTab(tab) {
  currentTab = tab
  currentBookmark = null
  hasMore = false
  selectedIdx = -1
  showError('')
  const searchEl = document.getElementById('inbox-search')
  if (searchEl) searchEl.value = ''
  document.querySelectorAll('.tab-btn').forEach(function(el) {
    el.classList.remove('active')
    el.setAttribute('aria-selected', 'false')
  })
  const activeBtn = document.getElementById('tab-' + tab)
  if (activeBtn) {
    activeBtn.classList.add('active')
    activeBtn.setAttribute('aria-selected', 'true')
  }
  const container = document.getElementById('inbox')
  container.innerHTML = '<table class="opp-table"><thead><tr><th>Opportunity</th><th>Verdict</th><th>Prof Fit</th><th>Personal Fit</th><th>Evidence</th><th>Action</th></tr></thead><tbody id="opp-rows"></tbody></table>'
  loadTab(true)
}

async function fetchLiveTrace(id) {
  const item = itemMap.get(id)
  const box = document.getElementById('trace-' + id)
  if (!item || !item.url || !box) return
  if (traceCache.has(id)) { box.innerHTML = traceCache.get(id); return }
  box.innerHTML = 'Running deterministic Protocol v1 trace...'
  try {
    const res = await fetch('/api/evaluate-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: item.url }),
    })
    if (!res.ok) { box.textContent = 'Could not fetch live trace (' + res.status + '). Use the Evaluator link below.'; return }
    const ev = await res.json()
    const matched = (ev.demonstrated || []).slice(0, 4).map(m => '<li><strong>' + esc(m.capabilityName) + '</strong>: ' + esc((m.evidence || []).join('; ') || 'Direct capability evidence') + '</li>').join('')
    const gaps = (ev.gaps || []).slice(0, 3).map(g => '<li><strong>Gap: ' + esc(g.capabilityName) + '</strong></li>').join('')
    const rationale = ev.assessment && ev.assessment.rationale ? '<p style="margin-bottom:0.375rem;">' + esc(ev.assessment.rationale) + '</p>' : ''
    const html = rationale + (matched || gaps ? '<ul>' + matched + gaps + '</ul>' : '<span>No additional requirements recognized beyond summary metrics.</span>')
    traceCache.set(id, html)
    box.innerHTML = html
  } catch {
    box.textContent = 'Network error while fetching live trace.'
  }
}

function toggleEvidence(id) {
  const row = document.querySelector('tr[data-opp-id="' + CSS.escape(id) + '"]')
  const whyBtn = row ? row.querySelector('button[data-why-btn]') : null
  const existing = document.getElementById('ev-' + id)
  if (existing) {
    existing.remove()
    if (whyBtn) whyBtn.setAttribute('aria-expanded', 'false')
    return
  }
  const item = itemMap.get(id)
  if (!item || !row) return
  if (whyBtn) whyBtn.setAttribute('aria-expanded', 'true')
  const evTr = document.createElement('tr')
  evTr.id = 'ev-' + id
  evTr.className = 'evidence-row'
  const evalHref = item.url ? '/evaluate?url=' + encodeURIComponent(item.url) : '/evaluate'
  const hasPersisted = (item.matchedCapabilities && item.matchedCapabilities.length) || (item.gaps && item.gaps.length) || item.rationale
  let persistedHtml = ''
  if (hasPersisted) {
    const rHtml = item.rationale ? '<p style="margin-bottom:0.375rem;">' + esc(item.rationale) + '</p>' : ''
    const mHtml = (item.matchedCapabilities || []).slice(0, 4).map(m => '<li><strong>' + esc(m) + '</strong> (matched)</li>').join('')
    const gHtml = (item.gaps || []).slice(0, 3).map(g => '<li><strong>Gap: ' + esc(g) + '</strong></li>').join('')
    persistedHtml = rHtml + (mHtml || gHtml ? '<ul>' + mHtml + gHtml + '</ul>' : '')
  }
  evTr.innerHTML =
    '<td colspan="6">' +
    '<div style="font-size:0.8125rem;color:var(--c-text-muted);margin-bottom:0.5rem;"><strong>Stage:</strong> ' + esc(humanLabel(item.stage || item.userDecision)) + '</div>' +
    '<div class="inline-trace-box" id="trace-' + esc(id) + '" aria-live="polite">' +
    (persistedHtml || (item.url ? 'Loading causal evidence chain...' : 'Open Evaluator to inspect full trace.')) +
    '</div>' +
    '<div class="evidence-foot" style="margin-top:0.625rem;">' +
    (item.url ? '<a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer">Open original posting →</a>' : '') +
    '<a href="' + esc(evalHref) + '">Open full trace in Evaluator →</a>' +
    '</div></td>'
  row.insertAdjacentElement('afterend', evTr)
  if (!hasPersisted && item.url) {
    fetchLiveTrace(id)
  }
}

function renderEmptyReceipt(rows) {
  const table = rows.closest('table')
  if (table) table.classList.add('is-empty')
  if (totalEvaluated === 0 && activeSourceCount === 0) {
    rows.innerHTML =
      '<tr><td colspan="6"><div class="quiet-receipt">' +
      '<strong>No observation sources connected yet.</strong>' +
      '<span>Connect a company careers page or RSS feed to start evaluating opportunities quietly in the background.</span>' +
      '<div style="margin-top:0.5rem;"><a class="header-btn" href="/sources">Connect a source →</a></div>' +
      '</div></td></tr>'
    updateRowChrome()
    return
  }
  const msg = currentTab === 'needs-attention'
    ? 'Nothing requires your attention right now.'
    : 'No opportunities in this tab.'
  const rel = formatRelativeTime(lastObservedAt)
  const heartbeat = activeSourceCount > 0
    ? (rel ? 'Last checked ' + rel + ' across ' : 'Watching ') + activeSourceCount + ' source' + (activeSourceCount === 1 ? '' : 's')
    : ''
  const sub = totalEvaluated > 0
    ? totalEvaluated.toLocaleString() + ' postings observed and evaluated in the background.' + (heartbeat ? ' ' + heartbeat + '.' : '')
    : (heartbeat ? heartbeat + '.' : 'Provena is watching your connected sources in the background.')
  rows.innerHTML =
    '<tr><td colspan="6"><div class="quiet-receipt">' +
    '<strong>' + esc(msg) + '</strong>' +
    '<span>' + esc(sub) + '</span>' +
    (totalEvaluated > 0 && currentTab === 'needs-attention'
      ? '<div><span class="quiet-receipt-pill">' + totalEvaluated.toLocaleString() + ' filtered quietly · 0 interruptions</span></div>'
      : '') +
    '</div></td></tr>'
  updateRowChrome()
}

async function loadTab(reset = false) {
  if (isLoading) return
  isLoading = true
  const sentinel = document.getElementById('sentinel')
  const moreWrap = document.getElementById('load-more-wrap')
  const moreBtn = document.getElementById('load-more-btn')
  if (sentinel) sentinel.textContent = reset ? 'Loading...' : ''
  if (moreBtn) moreBtn.disabled = true

  const url = new URL('/api/opportunities', location.origin)
  url.searchParams.set('tab', currentTab)
  url.searchParams.set('limit', '30')
  if (currentBookmark && !reset) {
    url.searchParams.set('bookmark', currentBookmark)
  }

  try {
    const res = await fetch(url)
    if (!res.ok) { showError('Could not load opportunities (HTTP ' + res.status + ').'); if (sentinel) sentinel.textContent = ''; isLoading = false; return }
    const data = await res.json()

    if (typeof data.activeSourceCount === 'number') activeSourceCount = data.activeSourceCount
    if (data.lastObservedAt) lastObservedAt = data.lastObservedAt
    if (data.counts) {
      tabCounts = Object.assign({}, tabCounts, data.counts)
      syncCountUI()
    }

    const rows = document.getElementById('opp-rows')
    if (!rows) { isLoading = false; return }

    if (reset && data.items.length === 0) {
      renderEmptyReceipt(rows)
      if (sentinel) sentinel.textContent = ''
      if (moreWrap) moreWrap.style.display = 'none'
      isLoading = false
      return
    }

    const table = rows.closest('table')
    if (table) table.classList.remove('is-empty')

    if (reset) {
      rows.innerHTML = ''
      itemMap.clear()
    }

    for (const item of data.items) {
      itemMap.set(item.id, item)
      const tr = document.createElement('tr')
      tr.dataset.oppId = item.id
      const isNew = item.userDecision === 'new' && currentTab === 'needs-attention'
      const isReceded = item.userDecision === 'dismissed'
      if (isNew) tr.className = 'opp-row-new'
      else if (isReceded) tr.className = 'opp-row-receded'
      const safeId = esc(item.id)
      const safeVerdict = esc(item.verdict)
      const safeStage = esc(item.stage)
      const roleCtx = esc(item.title + (item.companyName ? ' at ' + item.companyName : ''))
      const primaryActionHtml = item.stage === 'evaluated' || item.stage === 'considered'
        ? '<button type="button" class="btn-primary-sm" title="Decide to apply" aria-label="Decide to apply for ' + roleCtx + '" onclick="decideToApply(\\'' + safeId + '\\')">Decide to apply</button>'
        : item.stage === 'decided'
          ? '<button type="button" class="btn-primary-sm" title="Mark applied" aria-label="Mark applied for ' + roleCtx + '" onclick="markApplied(\\'' + esc(item.applicationId) + '\\', \\'' + safeId + '\\')">Mark applied</button>'
          : '<span class="badge ' + safeStage + '">' + esc(humanLabel(item.stage)) + '</span>'
      const tailActionHtml = currentTab === 'decided'
        ? '<button type="button" class="btn-quiet" title="Restore to Inbox" aria-label="Restore ' + roleCtx + ' to Inbox" onclick="setDecision(\\'' + safeId + '\\', \\'new\\')">Restore</button>'
        : '<button type="button" class="btn-quiet' + (item.userDecision === 'dismissed' ? ' active' : '') + '" title="Dismiss" aria-label="Dismiss ' + roleCtx + '" onclick="setDecision(\\'' + safeId + '\\', \\'dismissed\\')">Dismiss</button>'
      tr.innerHTML =
        '<td><span class="opp-title">' + esc(item.title) + '</span>' + (isNew ? '<span class="new-tag">NEW</span>' : '') + (item.companyName ? ' <span class="opp-meta">at ' + esc(item.companyName) + '</span>' : '') +
        '<div class="mobile-scores"><span>Fit ' + esc(item.profFit) + '</span><span>Personal ' + esc(item.personalFit) + '</span><span>Confidence ' + esc(item.evidenceCoverage) + '</span></div>' +
        '<a class="opp-link" href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer" aria-label="View original posting for ' + roleCtx + '">View Source</a></td>' +
        '<td><span class="badge ' + safeVerdict + '">' + esc(humanVerdict(item.verdict)) + '</span></td>' +
        '<td>' + esc(item.profFit) + '</td>' +
        '<td>' + esc(item.personalFit) + '</td>' +
        '<td>' + esc(item.evidenceCoverage) + '</td>' +
        '<td><div class="btn-group">' +
        primaryActionHtml +
        '<button type="button" data-why-btn="1" aria-expanded="false" title="Inspect deterministic evidence" aria-label="Inspect evidence for ' + roleCtx + '" onclick="toggleEvidence(\\'' + safeId + '\\')">Why</button>' +
        tailActionHtml +
        '</div></td>'
      tr.addEventListener('click', function() {
        const visible = Array.from(document.querySelectorAll('#opp-rows tr[data-opp-id]')).filter(r => r.style.display !== 'none')
        const idx = visible.indexOf(tr)
        if (idx >= 0) {
          selectedIdx = idx
          visible.forEach(function(r, i) { r.classList.toggle('opp-row-selected', i === selectedIdx) })
        }
      })
      rows.appendChild(tr)
    }

    currentBookmark = data.nextBookmark
    hasMore = !!data.nextBookmark
    if (sentinel) sentinel.textContent = ''
    if (moreWrap && moreBtn) {
      const shown = rows.querySelectorAll('tr[data-opp-id]').length
      const totalTab = tabCounts[currentTab] || shown
      moreWrap.style.display = hasMore ? 'block' : 'none'
      moreBtn.textContent = 'Load 30 more (' + shown + ' of ' + totalTab.toLocaleString() + ')'
      moreBtn.disabled = false
    }
    updateRowChrome()
    applyFilters()
    announceStatus(humanLabel(currentTab) + ': ' + data.items.length + ' loaded')
  } catch (e) {
    showError('Failed to load opportunities. Please retry.')
    if (sentinel) sentinel.textContent = ''
  } finally {
    isLoading = false
    if (moreBtn) moreBtn.disabled = false
  }
}

function removeRowWithFocus(id) {
  const row = document.querySelector('tr[data-opp-id="' + CSS.escape(id) + '"]')
  const ev = document.getElementById('ev-' + id)
  if (ev) ev.remove()
  if (!row) return
  row.remove()
  const rows = document.getElementById('opp-rows')
  const remaining = Array.from(document.querySelectorAll('#opp-rows tr[data-opp-id]')).filter(r => r.style.display !== 'none')
  if (rows && !remaining.length) {
    selectedIdx = -1
    renderEmptyReceipt(rows)
  } else {
    selectedIdx = selectedIdx < 0 ? 0 : Math.min(selectedIdx, remaining.length - 1)
    remaining.forEach(function(r, i) { r.classList.toggle('opp-row-selected', i === selectedIdx) })
    const btn = remaining[selectedIdx]?.querySelector('button')
    if (btn) btn.focus({ preventScroll: true })
  }
  updateRowChrome()
}

async function decideToApply(id) {
  showError('')
  const item = itemMap.get(id)
  const prev = item ? item.userDecision : 'new'
  const payload = { id }
  if (item && item.url) payload.url = item.url
  if (item && item.title) payload.notes = item.title + (item.companyName ? ' · ' + item.companyName : '')
  try {
    const res = await fetch('/api/opportunities/decide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) { showError('Could not decide to apply: ' + await res.text()); return }
    const data = await res.json()
    if (item && data.application) {
      item.stage = 'decided'
      item.userDecision = 'interested'
      item.applicationId = data.application.id
    }
    if (currentTab !== 'decided') {
      tabCounts[currentTab] = Math.max(0, (tabCounts[currentTab] || 0) - 1)
      tabCounts['decided'] = (tabCounts['decided'] || 0) + 1
      syncCountUI()
      removeRowWithFocus(id)
    } else {
      const row = document.querySelector('tr[data-opp-id="' + CSS.escape(id) + '"]')
      if (row && data.application) {
        const btn = row.querySelector('button[title="Decide to apply"]')
        if (btn) {
          btn.className = 'active'
          btn.title = 'Mark applied'
          btn.textContent = 'Mark applied'
          btn.setAttribute('onclick', "markApplied('" + esc(data.application.id) + "', '" + esc(id) + "')")
        }
      }
    }
    const createdAppId = data.application ? data.application.id : null
    showToast('Added to Applications' + (item ? ': ' + item.title : ''), function() {
      const ops = [
        fetch('/api/opportunities/decision', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, decision: prev || 'new' }),
        }),
      ]
      if (createdAppId) {
        ops.push(fetch('/api/applications/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: createdAppId }),
        }))
      }
      Promise.all(ops).then(function() { switchTab(currentTab) })
    }, { href: '/applications', label: 'Open Applications →' })
  } catch {
    showError('Network error while recording decision.')
  }
}

async function markApplied(applicationId, oppId) {
  showError('')
  try {
    const res = await fetch('/api/applications/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: applicationId, status: 'applied' }),
    })
    if (!res.ok) { showError('Could not mark applied: ' + await res.text()); return }
    if (currentTab !== 'decided') {
      tabCounts[currentTab] = Math.max(0, (tabCounts[currentTab] || 0) - 1)
      tabCounts['decided'] = (tabCounts['decided'] || 0) + 1
      syncCountUI()
      if (oppId) removeRowWithFocus(oppId)
    } else if (oppId) {
      const item = itemMap.get(oppId)
      if (item) item.stage = 'applied'
      const row = document.querySelector('tr[data-opp-id="' + CSS.escape(oppId) + '"]')
      const btn = row ? row.querySelector('button[title="Mark applied"]') : null
      if (btn) {
        const badge = document.createElement('span')
        badge.className = 'badge applied'
        badge.textContent = 'Applied'
        btn.replaceWith(badge)
      }
    }
    showToast('Marked as applied', function() {
      fetch('/api/applications/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: applicationId, status: 'ready' }),
      }).then(function() { switchTab(currentTab) })
    }, { href: '/applications', label: 'Open Applications →' })
  } catch {
    showError('Network error while updating application.')
  }
}

async function setDecision(id, decision) {
  showError('')
  const item = itemMap.get(id)
  const prev = item ? item.userDecision : 'new'
  try {
    const res = await fetch('/api/opportunities/decision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, decision }),
    })
    if (!res.ok) { showError('Could not save decision: ' + await res.text()); return }
    if ((decision === 'dismissed' || decision === 'interested') && currentTab !== 'decided') {
      const sourceTab = currentTab
      tabCounts[sourceTab] = Math.max(0, (tabCounts[sourceTab] || 0) - 1)
      tabCounts['decided'] = (tabCounts['decided'] || 0) + 1
      syncCountUI()
      removeRowWithFocus(id)
      const verb = decision === 'dismissed' ? 'Dismissed' : 'Saved to Decided'
      showToast(verb + (item ? ': ' + item.title : ''), function() {
        fetch('/api/opportunities/decision', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, decision: prev || 'new' }),
        }).then(function() { switchTab(currentTab) })
      })
    } else if (decision === 'new' && currentTab === 'decided') {
      const destTab = item && item.verdict === 'strong-candidate' ? 'needs-attention'
        : item && item.verdict === 'consider' ? 'worth-considering' : 'unresolved'
      tabCounts['decided'] = Math.max(0, (tabCounts['decided'] || 0) - 1)
      tabCounts[destTab] = (tabCounts[destTab] || 0) + 1
      syncCountUI()
      removeRowWithFocus(id)
      showToast('Restored to ' + humanLabel(destTab) + (item ? ': ' + item.title : ''), function() {
        fetch('/api/opportunities/decision', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, decision: prev || 'dismissed' }),
        }).then(function() { switchTab(currentTab) })
      })
    } else {
      if (item) item.userDecision = decision
      const row = document.querySelector('tr[data-opp-id="' + CSS.escape(id) + '"]')
      if (row) {
        row.classList.remove('opp-row-new')
        const saveBtn = row.querySelector('button[title="Save for later"]')
        if (saveBtn) saveBtn.classList.toggle('active', decision === 'interested')
      }
      showToast(decision === 'interested' ? 'Saved for later' : 'Updated decision')
    }
  } catch {
    showError('Network error while saving decision.')
  }
}

document.addEventListener('keydown', function(e) {
  if (e.target && e.target.getAttribute && e.target.getAttribute('role') === 'tab') {
    const tabs = Array.from(document.querySelectorAll('.tabs [role="tab"]'))
    const idx = tabs.indexOf(e.target)
    if (idx >= 0 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End')) {
      e.preventDefault()
      const nextIdx = e.key === 'ArrowRight' ? (idx + 1) % tabs.length
        : e.key === 'ArrowLeft' ? (idx - 1 + tabs.length) % tabs.length
        : e.key === 'Home' ? 0 : tabs.length - 1
      tabs[nextIdx].focus()
      tabs[nextIdx].click()
      return
    }
  }
  if (e.key === 'Escape') {
    document.querySelectorAll('.evidence-row').forEach(function(el) { el.remove() })
    document.querySelectorAll('button[data-why-btn]').forEach(function(btn) { btn.setAttribute('aria-expanded', 'false') })
    return
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
  const rows = Array.from(document.querySelectorAll('#opp-rows tr[data-opp-id]')).filter(r => r.style.display !== 'none')
  if (!rows.length) return
  if (e.key === 'j' || e.key === 'k') {
    e.preventDefault()
    selectedIdx = e.key === 'j' ? Math.min(rows.length - 1, selectedIdx + 1) : Math.max(0, selectedIdx - 1)
    rows.forEach(function(r, i) { r.classList.toggle('opp-row-selected', i === selectedIdx) })
    rows[selectedIdx].scrollIntoView({ block: 'nearest' })
    const btn = rows[selectedIdx].querySelector('button')
    if (btn) btn.focus({ preventScroll: true })
  } else if (selectedIdx >= 0 && rows[selectedIdx]) {
    const id = rows[selectedIdx].dataset.oppId
    const item = itemMap.get(id)
    if (e.key === 'e') toggleEvidence(id)
    else if (e.key === 'a') {
      if (item && item.stage === 'decided' && item.applicationId) markApplied(item.applicationId, id)
      else if (!item || item.stage === 'evaluated' || item.stage === 'considered') decideToApply(id)
    }
    else if (e.key === 'd') setDecision(id, currentTab === 'decided' ? 'new' : 'dismissed')
    else if (e.key === 'o' && item && item.url) window.open(item.url, '_blank', 'noopener,noreferrer')
  }
})

window.addEventListener('DOMContentLoaded', () => {
  switchTab('needs-attention')
})
</script>
</body>
</html>
`

    if (isRead && url.pathname === '/sources') {
      const initialSources = await getMergedSources(env)
      const hydrated = SOURCES_PAGE.replace(
        '<script>\nfunction esc(s)',
        `<script>window.__INITIAL_SOURCES__=${JSON.stringify(initialSources).replace(/</g, '\\u003c')};</script>\n<script>\nfunction esc(s)`
      )
      return htmlPageResponse(request, hydrated)
    }

    if (request.method === 'GET' && url.pathname === '/api/sources') {
      const fresh = url.searchParams.get('fresh') === '1'
      const sources = await getMergedSources(env, { fresh })
      return new Response(JSON.stringify({ sources }), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': fresh ? 'no-store' : 'public, max-age=15, stale-while-revalidate=60',
        },
      })
    }

    if (request.method === 'DELETE' && url.pathname === '/api/sources') {
      const token = url.searchParams.get('token')?.trim()
      if (!token) {
        return new Response(JSON.stringify({ error: 'Query parameter "token" is required' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      await deleteObservedSource(env, token)
      return new Response(JSON.stringify({ deleted: true, token }), {
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (request.method === 'PATCH' && url.pathname === '/api/sources') {
      try {
        const body = (await request.json()) as { token?: string; status?: string }
        const token = body.token?.trim()
        const status = body.status === 'Paused' ? 'Paused' : body.status === 'Watching' ? 'Watching' : null
        if (!token || !status) {
          return new Response(JSON.stringify({ error: 'Fields "token" and "status" ("Watching" | "Paused") are required' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        const updated = await updateObservedSourceStatus(env, token, status)
        return new Response(JSON.stringify({ updated: true, token, status, source: updated }), {
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'Invalid request' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        })
      }
    }

    if (isRead && (url.pathname === '/' || url.pathname === '/opportunities')) {
      return htmlPageResponse(request, OPPORTUNITIES_PAGE)
    }

    if (request.method === 'GET' && url.pathname === '/api/digest') {
      const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '10', 10) || 10, 1), 30)
      const format = (url.searchParams.get('format') || 'json').toLowerCase()
      const baseOrigin = url.origin
      const [attRes, consRes, sources] = await Promise.all([
        this.fetch(new Request(`${baseOrigin}/api/opportunities?tab=needs-attention&limit=${limit}`), env),
        this.fetch(new Request(`${baseOrigin}/api/opportunities?tab=worth-considering&limit=${limit}`), env),
        getMergedSources(env),
      ])
      const attData = attRes.ok ? (await attRes.json()) as any : { counts: {}, items: [], totalEvaluatedCount: 0 }
      const consData = consRes.ok ? (await consRes.json()) as any : { counts: {}, items: [], totalEvaluatedCount: 0 }
      const mapDigestItem = (item: any) => ({
        id: item.id,
        title: item.title || item.raw?.title || 'Untitled',
        company: item.company || item.raw?.company || null,
        url: item.url || item.raw?.url || null,
        verdict: item.verdict || item.recommendation || null,
        professionalFit: item.professionalFit ?? item.prof ?? null,
        personalFit: item.personalFit ?? item.pers ?? null,
        confidence: item.confidence ?? null,
      })
      const digest = {
        generatedAt: new Date().toISOString(),
        counts: attData.counts || consData.counts || {},
        totalEvaluated: attData.totalEvaluatedCount ?? consData.totalEvaluatedCount ?? 0,
        needsAttention: (attData.items || []).map(mapDigestItem),
        worthConsidering: (consData.items || []).map(mapDigestItem),
        activeSources: sources.filter(s => String(s.status || 'Watching').toLowerCase() !== 'paused').map(s => ({
          name: s.name,
          provider: s.provider,
          jobsObserved: s.jobsObserved,
        })),
      }

      if (format === 'markdown' || format === 'md') {
        const lines: string[] = [
          `# Provena Digest (${digest.generatedAt.slice(0, 10)})`,
          `- Needs attention: **${digest.counts['needs-attention'] ?? digest.needsAttention.length}**`,
          `- Worth considering: **${digest.counts['worth-considering'] ?? digest.worthConsidering.length}**`,
          `- Active sources: **${digest.activeSources.length}** · Total evaluated: **${digest.totalEvaluated}**`,
          '',
        ]
        if (digest.needsAttention.length > 0) {
          lines.push('## Needs Attention')
          for (const i of digest.needsAttention) {
            lines.push(`- [${i.title}](${i.url || '#'}) (${i.verdict ?? 'strong-candidate'})`)
          }
          lines.push('')
        }
        if (digest.worthConsidering.length > 0) {
          lines.push('## Worth Considering')
          for (const i of digest.worthConsidering) {
            lines.push(`- [${i.title}](${i.url || '#'}) (${i.verdict ?? 'consider'})`)
          }
        }
        return new Response(lines.join('\n'), {
          headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'public, max-age=30' },
        })
      }

      return new Response(JSON.stringify(digest), {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=30' },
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
              if (r === 'skip') return 'skip'
              if (r === 'abstain') return 'abstain'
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
            const allSources = await getMergedSources(env)
            const activeSourceCount = allSources.filter(s => String(s.status || 'Watching').toLowerCase() !== 'paused').length
            const latestRows = await sql<Array<{ latest: string | null }>>`
              SELECT MAX(evaluated_at)::text AS latest FROM current_opportunity_assessments WHERE profile_id = 'valentin'
            `
            const lastObservedAt = latestRows[0]?.latest ?? pageItems[0]?.evaluatedAt ?? null

            return new Response(JSON.stringify({
              tab,
              counts,
              items,
              nextBookmark,
              totalInTab: counts[tab] ?? items.length,
              totalEvaluatedCount,
              activeSourceCount,
              lastObservedAt,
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
          if (v === 'apply' || v === 'strong-candidate') return 'strong-candidate'
          if (v === 'consider') return 'consider'
          if (v === 'skip') return 'skip'
          if (v === 'abstain') return 'abstain'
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
            matchedCapabilities: Array.isArray(evAny.demonstrated) ? evAny.demonstrated.map((m: any) => m.capabilityName).filter(Boolean) : [],
            gaps: Array.isArray(evAny.gaps) ? evAny.gaps.map((g: any) => g.capabilityName).filter(Boolean) : [],
            rationale: evAny.assessment?.rationale || '',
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

        const allSources = await getMergedSources(env)
        const activeSourceCount = allSources.filter(s => String(s.status || 'Watching').toLowerCase() !== 'paused').length
        const lastObservedAt = opps.reduce<string | null>((latest, o) => {
          const ts = o?.evaluatedAt || o?.lastSeenAt || null
          if (!ts) return latest
          return !latest || ts > latest ? ts : latest
        }, null)

        return new Response(JSON.stringify({
          tab,
          counts,
          items: pageItems,
          nextBookmark: nextOffset < tabItems.length ? String(nextOffset) : null,
          totalInTab: tabItems.length,
          totalEvaluatedCount: classified.length,
          activeSourceCount,
          lastObservedAt,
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
        const body = (await request.json()) as { id?: string; platform?: string; url?: string; notes?: string }
        if (!body.id) return new Response('Missing id', { status: 400 })
        const base = await resolveOpportunityState(env, body.id)
        if (!base) return new Response('Opportunity not found', { status: 404 })
        const inferredPlatform = body.platform || (
          body.url
            ? (/greenhouse\.io/i.test(body.url) ? 'greenhouse'
              : /ashbyhq\.com/i.test(body.url) ? 'ashby'
              : /lever\.co/i.test(body.url) ? 'lever'
              : /linkedin\.com/i.test(body.url) ? 'linkedin'
              : /myworkdayjobs\.com/i.test(body.url) ? 'workday'
              : 'company-site')
            : 'other'
        )
        const repository = new KvApplicationRepository(env.PROVENA_KV)
        const existing = await repository.findByOpportunityId(body.id)
        const application = decideToApply(
          { ...base, ...(existing ? { application: existing } : {}) },
          {
            opportunityId: body.id,
            platform: inferredPlatform,
            ...(body.url ? { url: body.url } : {}),
            ...(body.notes ? { notes: body.notes } : {}),
          },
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

    if (isRead && url.pathname === '/applications') {
      return htmlPageResponse(request, APPLICATIONS_PAGE)
    }

    if (isRead && url.pathname === '/kit') {
      return htmlPageResponse(request, KIT_PAGE)
    }

    if (request.method === 'GET' && url.pathname === '/api/applications') {
      const applications = env.PROVENA_KV
        ? await new KvApplicationRepository(env.PROVENA_KV).list()
        : []
      const allowedTransitions: Record<string, string[]> = {}
      for (const fromStatus of APPLICATION_STATUSES) {
        const probe = { id: 'probe', platform: 'other', status: fromStatus, createdAt: '', updatedAt: '' } as any
        allowedTransitions[fromStatus] = APPLICATION_STATUSES.filter((toStatus) => {
          if (toStatus === fromStatus) return true
          try {
            if (toStatus === 'applied' && fromStatus === 'ready') { markApplied(probe); return true }
            transitionApplication(probe, toStatus)
            return true
          } catch {
            return false
          }
        })
      }
      return new Response(JSON.stringify({
        applications,
        summary: summarizeApplications(applications),
        statuses: APPLICATION_STATUSES,
        allowedTransitions,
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
        const updatedList = await repository.list()
        return new Response(JSON.stringify({ application: updated, summary: summarizeApplications(updatedList) }), {
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        return new Response(e instanceof Error ? e.message : 'Invalid request', { status: 409 })
      }
    }

    if (request.method === 'POST' && url.pathname === '/api/applications/delete') {
      try {
        if (!env.PROVENA_KV) return new Response('PROVENA_KV is not configured', { status: 503 })
        const body = (await request.json()) as { id?: string }
        if (!body.id) return new Response('Missing id', { status: 400 })
        const removed = await new KvApplicationRepository(env.PROVENA_KV).remove(body.id)
        if (!removed) return new Response('Application not found', { status: 404 })
        return new Response('ok', { status: 200 })
      } catch (e) {
        return new Response(e instanceof Error ? e.message : 'Invalid request', { status: 400 })
      }
    }

    if (request.method === 'POST' && url.pathname === '/api/opportunities/ingest-item') {
      try {
        const body = (await request.json()) as {
          title?: string
          company?: string
          url?: string
          description?: string
          location?: string
          source?: RawOpportunity['source']
        }
        if (!body.title || !body.description) {
          return new Response(JSON.stringify({ error: 'Title and description are required to save to Inbox.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          })
        }
        const now = new Date().toISOString()
        const resolvedUrl = body.url?.trim() || ('manual://evaluated/' + body.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48))
        const rawOpp: RawOpportunity = {
          source: body.source || 'manual',
          url: resolvedUrl,
          title: body.title.trim(),
          company: body.company?.trim() || undefined,
          location: body.location?.trim() || undefined,
          publishedAt: now,
          description: body.description,
        }
        const composedK = composeKnowledge(...PROMOTED_OPERATIONAL_KNOWLEDGE)
        const recognizer = new DeclarativeMarketRecognizer(composedK)
        const assessmentText = formatOpportunityForAssessment(rawOpp)
        const marketModel = recognizer.extractMarketRequirements(assessmentText)
        const resolved = resolveRequirements(marketModel, profile)
        const suffList = resolved.map(evaluateSufficiency)
        const profFit = projectProfessionalFit(suffList)
        const prefAssessments = assessPreferences(assessmentText, profile.preferenceSet)
        const persFit = projectPersonalFit(prefAssessments)
        const recCov = computeRecognitionCoverage(assessmentText, marketModel)
        const assessment = applyPolicy(profFit, persFit, recCov)
        const legacyEv = evaluateOpportunity(assessmentText, profile)
        const id = hashOpportunityKey(rawOpp)

        let stored = false
        if (env.DATABASE_URL) {
          const sql = postgres(env.DATABASE_URL, { max: 1 })
          try {
            const oppRepo = new PostgresMarketOpportunityRepository(sql)
            const postRepo = new PostgresMarketPostingRepository(sql)
            const modelStore = new PostgresMarketModelStore(sql)
            const assessmentRepo = new PostgresMarketAssessmentRepository(sql)
            const engine = new MarketIngestionEngine(oppRepo, postRepo, modelStore, recognizer)
            const sourceBoardId = String(rawOpp.source || 'manual')
            await engine.ingest([rawOpp], {
              now,
              marketKnowledgeVersion: composedK.version,
              recognitionOrder: 100,
              sourceType: sourceBoardId,
              sourceBoardId,
            })
            const externalId = rawOpp.externalId ?? rawOpp.url
            const oppDedupeKey = deriveOpportunityDedupeKey(rawOpp.company, sourceBoardId, externalId)
            const record = assessOpportunityDescription(oppDedupeKey, assessmentText, profile, recognizer, now)
            await assessmentRepo.saveAssessment(record)
            stored = true
          } finally {
            await sql.end()
          }
        }
        if (env.PROVENA_KV) {
          const repository = new KvOpportunityRepository(env.PROVENA_KV)
          const existing = await repository.findById(id)
          await repository.save({
            id,
            raw: rawOpp,
            firstSeenAt: existing?.firstSeenAt ?? now,
            lastSeenAt: now,
            active: true,
            evaluation: {
              ...legacyEv,
              marketModel,
              professionalFit: profFit,
              personalFit: persFit,
              recognitionCoverage: recCov,
              assessment,
            } as any,
            evaluatedAt: now,
            knowledgeVersion: composedK.version,
            userDecision: existing?.userDecision ?? 'new',
            createdAt: existing?.createdAt ?? now,
            updatedAt: now,
          })
          stored = true
        }

        return new Response(JSON.stringify({
          id,
          stored,
          verdict: assessment.recommendation,
          assessment,
          professionalFit: profFit,
          personalFit: persFit,
          recognitionCoverage: recCov,
          demonstrated: legacyEv.demonstrated,
          gaps: legacyEv.gaps,
        }), {
          status: stored ? 201 : 200,
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'Invalid request' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        })
      }
    }

    if (request.method === 'POST' && url.pathname === '/api/opportunities/ingest') {
      try {
        const body = (await request.json()) as { boardToken?: string; url?: string; provider?: JobBoardProvider }
        const parsed = parseJobBoardInput(body.url || body.boardToken || 'stripe', body.provider)
        const { boardToken, provider, canonicalUrl } = parsed

        // Public ATS board APIs (Greenhouse, Ashby, Lever, Workable, Recruitee) and RSS/Atom feeds
        // are known-safe domains whose boards can legitimately exceed the general SSRF-guard 2MB default cap.
        const source = provider === 'greenhouse'
          ? new GreenhousePublicSource(boardToken, { maxSizeBytes: 10 * 1024 * 1024 })
          : createBoardSource(provider, provider === 'rss' ? canonicalUrl : boardToken, { maxSizeBytes: 10 * 1024 * 1024 })
        const fetchedRawJobs = await source.fetchAllBoardJobs()
        await registerObservedSource(env, boardToken, fetchedRawJobs.length, provider, canonicalUrl)

        if (env.DATABASE_URL) {
          const sql = postgres(env.DATABASE_URL, { max: 5 })
          try {
            const oppRepo = new PostgresMarketOpportunityRepository(sql)
            const postRepo = new PostgresMarketPostingRepository(sql)
            const modelStore = new PostgresMarketModelStore(sql)
            const assessmentRepo = new PostgresMarketAssessmentRepository(sql)
            const composedK = composeKnowledge(...PROMOTED_OPERATIONAL_KNOWLEDGE)
            const recognizer = new DeclarativeMarketRecognizer(composedK)
            const modelCache = new Map<string, ReturnType<DeclarativeMarketRecognizer['extractMarketRequirements']>>()
            const cachedRecognizer = {
              extractMarketRequirements(text: string) {
                const hit = modelCache.get(text)
                if (hit) return hit
                const computed = recognizer.extractMarketRequirements(text)
                modelCache.set(text, computed)
                return computed
              },
            } as DeclarativeMarketRecognizer

            const engine = new MarketIngestionEngine(oppRepo, postRepo, modelStore, cachedRecognizer)
            const nowIso = new Date().toISOString()
            const ingestResult = await engine.ingest(fetchedRawJobs, {
              now: nowIso,
              marketKnowledgeVersion: composedK.version,
              recognitionOrder: 100,
              sourceType: provider,
              sourceBoardId: boardToken,
            })

            const ASSESS_CONCURRENCY = 10
            for (let i = 0; i < fetchedRawJobs.length; i += ASSESS_CONCURRENCY) {
              const batch = fetchedRawJobs.slice(i, i + ASSESS_CONCURRENCY)
              await Promise.all(batch.map(async (rawOpp) => {
                const externalId = rawOpp.externalId ?? rawOpp.url
                const oppDedupeKey = deriveOpportunityDedupeKey(rawOpp.company, boardToken, externalId)
                const assessmentText = formatOpportunityForAssessment(rawOpp)
                const record = assessOpportunityDescription(oppDedupeKey, assessmentText, profile, cachedRecognizer, nowIso)
                await assessmentRepo.saveAssessment(record)
              }))
            }

            return new Response(JSON.stringify({
              provider,
              boardToken,
              fetchedCount: fetchedRawJobs.length,
              newlyAddedCount: ingestResult.newlyAddedPostings,
              totalMemoryCount: ingestResult.totalIngested,
              dbDirect: true,
            }), {
              headers: { 'Content-Type': 'application/json' },
            })
          } finally {
            await sql.end()
          }
        }

        if (!env.PROVENA_KV) {
          return new Response(JSON.stringify({
            provider,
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
          raw => raw.source === provider && raw.company === boardToken,
          rawOpp => {
            const assessmentText = formatOpportunityForAssessment(rawOpp)
            const marketModel = recognizer.extractMarketRequirements(assessmentText)
            const resolved = resolveRequirements(marketModel, profile)
            const suffList = resolved.map(evaluateSufficiency)
            const profFit = projectProfessionalFit(suffList)
            const prefAssessments = assessPreferences(assessmentText, profile.preferenceSet)
            const persFit = projectPersonalFit(prefAssessments)
            const recCov = computeRecognitionCoverage(assessmentText, marketModel)
            const assessment = applyPolicy(profFit, persFit, recCov)
            const legacyEv = evaluateOpportunity(assessmentText, profile)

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
          provider,
          boardToken,
          fetchedCount: fetchedRawJobs.length,
          newlyAddedCount,
          totalMemoryCount: opportunities.length,
        }), {
          headers: { 'Content-Type': 'application/json' },
        })
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Ingestion failed'
        const hint = message.includes('404') ? ` — no public Greenhouse, Ashby, or Lever board found for that URL/token. Paste a full careers URL (boards.greenhouse.io/{token}, jobs.ashbyhq.com/{token}, jobs.lever.co/{token}) or pass provider + boardToken.` : ''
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

