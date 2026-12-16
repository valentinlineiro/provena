import { buildApplicationKit, type ApplicationKitModel } from '@provena/core'
import { renderAppShell, APP_SHELL_CSS, THEME_INIT_SCRIPT, FONTS_HEAD } from './shell.js'
import profile from './profile.js'

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

// ── Application Kit (/kit) ───────────────────────────────────────────────────

const kit: ApplicationKitModel = buildApplicationKit(profile)

function kitField(label: string, value: string): string {
  const isEmpty = !value || !value.trim()
  return (
    '<div class="kit-field"' + (isEmpty ? ' data-empty="true"' : '') + '>' +
    '<div class="kit-label">' + esc(label) + '</div>' +
    '<div class="kit-value">' + (isEmpty ? '<span style="color:var(--c-text-faint);">—</span>' : esc(value)) + '</div>' +
    '<button class="kit-copy" type="button" data-default-label="Copy" aria-label="Copy ' + esc(label) + '"' + (isEmpty ? ' disabled' : '') + '>Copy</button>' +
    '</div>'
  )
}

const kitGroups: ReadonlyArray<{ title: string; fields: ReadonlyArray<readonly [string, string]> }> = [
  {
    title: 'Contact & Links',
    fields: [
      ['Full name', kit.fullName],
      ['Email', kit.email],
      ['Phone', kit.phone],
      ['Location', kit.location],
      ['LinkedIn', kit.linkedinUrl],
      ['GitHub', kit.githubUrl],
      ...Object.entries(kit.otherUrls),
    ],
  },
  {
    title: 'Positioning & Experience',
    fields: [
      ['Current title', kit.currentTitle],
      ['Summary (short, ≤280)', kit.shortSummary],
      ['Summary (long)', kit.longSummary],
      ['Technologies', kit.technologiesLine],
      ['Experience', kit.experienceLines.join('\n')],
      ['Total years', String(kit.totalYearsExperience)],
    ],
  },
  {
    title: 'Logistics & Preferences',
    fields: [
      ['Languages', kit.languagesLine],
      ['Work authorization', kit.workAuthorizationLine],
      ['Salary expectation', kit.salaryLine],
      ['Notice period', kit.noticePeriod],
      ['Remote preference', kit.remotePreference],
    ],
  },
]

const totalKitFields = kitGroups.reduce((acc, g) => acc + g.fields.length, 0)

export const KIT_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${FONTS_HEAD}
${THEME_INIT_SCRIPT}
<title>Provena — Application Kit</title>
<style>
${APP_SHELL_CSS}
.kit-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.25rem;
}
.kit-back {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--c-text-muted);
  text-decoration: none;
}
.kit-back:hover { color: var(--c-text); text-decoration: underline; }
.kit-group { margin-bottom: 1.5rem; }
.kit-group-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--c-text-muted);
  margin-bottom: 0.625rem;
}
.kit-panel {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  overflow: hidden;
}
.kit-field {
  display: grid;
  grid-template-columns: 13.5rem 1fr auto;
  gap: 1rem;
  align-items: start;
  padding: 0.9375rem 1.25rem;
  border-bottom: 1px solid var(--c-border);
  transition: background 140ms ease;
}
.kit-field:last-child { border-bottom: none; }
.kit-field:hover { background: var(--c-surface-subtle); }
.kit-label {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--c-text-faint);
  padding-top: 0.2rem;
}
.kit-value {
  font-size: 0.9rem;
  line-height: 1.5;
  color: var(--c-text);
  white-space: pre-wrap;
  word-break: break-word;
}
.kit-copy {
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  padding: 0.375rem 0.75rem;
  min-height: 36px;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
}
.kit-copy:hover { background: var(--c-surface-hover); border-color: var(--c-text-faint); }
.kit-copy:disabled { opacity: 0.45; cursor: not-allowed; }
.kit-copy.copied {
  background: var(--c-apply-bg);
  border-color: var(--c-apply-border);
  color: var(--c-apply);
}
#copy-all {
  background: var(--c-accent-bg);
  color: var(--c-white);
  border-color: var(--c-accent-bg);
  padding: 0.5rem 1rem;
  min-height: 40px;
  font-weight: 600;
}
#copy-all:hover { background: var(--c-accent-bg-hover); }
@media (max-width: 44rem) {
  .kit-field { grid-template-columns: 1fr; gap: 0.375rem; }
  .kit-copy { justify-self: start; margin-top: 0.25rem; min-height: 44px; padding: 0.5rem 0.875rem; }
}
</style>
</head>
<body>
${renderAppShell(
  'applications',
  '<div class="page-header">' +
  '<a class="sub-back" href="/applications">← Applications</a>' +
  '<h1>Application Kit</h1>' +
  '<p class="subtitle">Copy-paste values for application forms, derived from your <a href="/cv" style="color:var(--c-accent-text);text-decoration:underline;">canonical Identity</a>.</p>' +
  '</div>',
  '<div class="readable">' +
  '<div id="kit-error" class="inline-alert" role="alert" style="display:none;"></div>' +
  '<div class="kit-toolbar">' +
  '<span style="font-size:0.8125rem;color:var(--c-text-faint);">Use Copy on any field, or Copy all.</span>' +
  '<button class="kit-copy" id="copy-all" type="button" data-default-label="Copy all" aria-label="Copy all application kit fields">Copy all</button>' +
  '</div>' +
  kitGroups.map((g) =>
    '<section class="kit-group"><h2 class="kit-group-title">' + esc(g.title) + '</h2>' +
    '<div class="kit-panel">' + g.fields.map(([label, value]) => kitField(label, value)).join('') + '</div></section>'
  ).join('') +
  '<div id="kit-toast" class="toast-bar" role="status" aria-live="polite" style="display:none;"></div>' +
  '</div>'
)}
<script>
let kitToastTimer = null
function showKitToast(msg) {
  const el = document.getElementById('kit-toast')
  if (!el) return
  clearTimeout(kitToastTimer)
  el.textContent = msg
  el.style.display = 'flex'
  kitToastTimer = setTimeout(() => { el.style.display = 'none' }, 2200)
}
const kitResetTimers = new WeakMap()
document.addEventListener('click', async (e) => {
  const btn = e.target && e.target.closest && e.target.closest('.kit-copy')
  if (!btn || btn.disabled) return
  const errEl = document.getElementById('kit-error')
  if (errEl) errEl.style.display = 'none'
  let text
  let fieldName = 'all fields'
  if (btn.id === 'copy-all') {
    text = Array.from(document.querySelectorAll('.kit-field:not([data-empty="true"])')).map((f) =>
      f.querySelector('.kit-label').textContent + ': ' + f.querySelector('.kit-value').textContent
    ).join('\\n')
  } else {
    text = btn.previousElementSibling.textContent
    const lbl = btn.parentElement && btn.parentElement.querySelector('.kit-label')
    if (lbl) fieldName = lbl.textContent
  }
  try {
    await navigator.clipboard.writeText(text)
    const defaultLabel = btn.dataset.defaultLabel || 'Copy'
    btn.textContent = 'Copied'
    btn.classList.add('copied')
    showKitToast('Copied ' + fieldName + ' to clipboard')
    clearTimeout(kitResetTimers.get(btn))
    kitResetTimers.set(btn, setTimeout(() => { btn.textContent = defaultLabel; btn.classList.remove('copied') }, 1200))
  } catch {
    if (errEl) {
      errEl.textContent = 'Clipboard permission blocked — select and copy the field text manually.'
      errEl.style.display = 'block'
    }
  }
})
</script>
</body>
</html>
`

// ── Applications dashboard (/applications) ───────────────────────────────────

export const APPLICATIONS_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${FONTS_HEAD}
${THEME_INIT_SCRIPT}
<title>Provena — Applications</title>
<style>
${APP_SHELL_CSS}
.header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: center;
  justify-content: space-between;
}
.header-kit-link {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.875rem;
  font-weight: 500;
  padding: 0.5rem 0.875rem;
  min-height: 40px;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
  text-decoration: none;
  box-shadow: var(--shadow-xs);
  transition: border-color 140ms ease, background 140ms ease;
}
.header-kit-link:hover { border-color: var(--c-text-faint); background: var(--c-surface-hover); }
.add-form {
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
  padding: 1rem 1.125rem;
  margin-bottom: 1.25rem;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
}
.add-form select, .add-form input {
  font-family: var(--font-sans);
  font-size: 0.875rem;
  padding: 0.5625rem 0.75rem;
  min-height: 40px;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
}
.add-form select { min-width: 9rem; font-weight: 500; }
.add-form input[name="url"] { flex: 1.4; min-width: 14rem; }
.add-form input[name="notes"] { flex: 1; min-width: 11rem; }
.add-form button {
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 600;
  padding: 0.5625rem 1.125rem;
  min-height: 40px;
  border: 1px solid var(--c-accent-bg);
  border-radius: var(--radius-sm);
  background: var(--c-accent-bg);
  color: var(--c-white);
  cursor: pointer;
  transition: background 140ms ease;
}
.add-form button:hover { background: var(--c-accent-bg-hover); }
.add-form-caption {
  width: 100%;
  font-size: 0.8125rem;
  color: var(--c-text-faint);
}
.app-filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}
.app-filter-pills {
  display: inline-flex;
  gap: 0.25rem;
}
.app-filter-pill {
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  padding: 0.375rem 0.75rem;
  min-height: 36px;
  border: 1px solid var(--c-border);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text-muted);
  cursor: pointer;
}
.app-filter-pill.active {
  background: var(--c-accent-soft);
  color: var(--c-accent-text);
  border-color: var(--c-accent-border);
  font-weight: 600;
}
.table-wrap {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  overflow-x: auto;
}
.app-table {
  width: 100%;
  border-collapse: collapse;
}
.app-table th, .app-table td {
  padding: 0.8125rem 1rem;
  text-align: left;
  font-size: 0.875rem;
  border-bottom: 1px solid var(--c-border);
  vertical-align: middle;
}
.app-table tbody tr:last-child td { border-bottom: none; }
.app-table th {
  background: var(--c-surface-subtle);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--c-text-faint);
}
.app-table tbody tr:hover td { background: var(--c-surface-subtle); }
.app-table tr.stale td { background: var(--c-consider-bg); }
.app-table tr.stale:hover td { background: var(--c-consider-bg); }
.stale-tag {
  display: inline-block;
  font-size: 0.75rem;
  font-weight: 600;
  background: var(--c-consider-bg);
  color: var(--c-consider);
  border: 1px solid var(--c-consider-border);
  padding: 0.125rem 0.5rem;
  border-radius: var(--radius-pill);
  margin-left: 0.5rem;
  vertical-align: middle;
}
.platform-cell {
  font-size: 0.875rem;
  font-weight: 600;
}
.platform-cell a { color: var(--c-text); text-decoration: none; }
.platform-cell a:hover { color: var(--c-accent-text); text-decoration: underline; }
.app-sub {
  display: block;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--c-text-faint);
  text-transform: capitalize;
  margin-top: 0.125rem;
}
.app-table select, .app-table input {
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  padding: 0.375rem 0.5625rem;
  min-height: 36px;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
  max-width: 100%;
}
.app-table input.action { min-width: 11rem; width: 100%; }
.date-cell { font-family: var(--font-mono); font-size: 0.8125rem; font-variant-numeric: tabular-nums; color: var(--c-text-muted); }
.btn-del {
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  padding: 0.375rem 0.625rem;
  min-height: 36px;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text-muted);
  cursor: pointer;
}
.btn-del:hover { color: var(--c-danger); border-color: var(--c-danger-border); background: var(--c-danger-bg); }
.btn-del.confirming { color: var(--c-danger); border-color: var(--c-danger-border); background: var(--c-danger-bg); font-weight: 600; }
.del-group { display: inline-flex; gap: 0.375rem; align-items: center; }
.empty {
  padding: 3rem 1.5rem;
  text-align: center;
  color: var(--c-text-muted);
  font-size: 0.9rem;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
}
@media (max-width: 640px) {
  .app-table thead { display: none; }
  .app-table, .app-table tbody, .app-table tr, .app-table td { display: block; width: 100%; }
  .app-table tr { padding: 0.875rem 1rem; border-bottom: 1px solid var(--c-border); }
  .app-table tr:last-child { border-bottom: none; }
  .app-table td { padding: 0.35rem 0; border-bottom: none; }
  .app-table td[data-label]::before {
    content: attr(data-label);
    display: block;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--c-text-faint);
    margin-bottom: 0.2rem;
  }
  .app-table select, .app-table input, .btn-del { width: 100%; min-height: 44px; }
  .del-group { display: flex; width: 100%; }
}
</style>
</head>
<body>
${renderAppShell(
  'applications',
  '<div class="page-header">' +
  '<a class="sub-back" href="/">← Attention Inbox</a>' +
  '<div class="header-actions">' +
  '<div><h1>Applications</h1>' +
  '<p class="subtitle">Track active applications from decision to outcome.</p></div>' +
  '<a class="header-kit-link" href="/kit">Application Kit →</a>' +
  '</div>' +
  '</div>',
  '<div id="app-error" class="inline-alert" role="alert" style="display:none;"></div>' +
  '<form class="add-form" id="add-form" onsubmit="return addApplication(event)">' +
  '<div class="add-form-caption">Provide a role/company note, a job post URL, or both.</div>' +
  '<select name="platform" id="platform-select" aria-label="Application platform"></select>' +
  '<input name="url" type="url" placeholder="Job post URL" aria-label="Job post URL">' +
  '<input name="notes" placeholder="Role &amp; company" aria-label="Role and company">' +
  '<button type="submit">Add application</button>' +
  '</form>' +
  '<div class="app-filter-bar">' +
  '<div class="app-filter-pills" role="group" aria-label="Filter applications">' +
  '<button type="button" class="app-filter-pill active" aria-pressed="true" id="filter-active" onclick="setAppFilter(\'active\')">Active</button>' +
  '<button type="button" class="app-filter-pill" aria-pressed="false" id="filter-closed" onclick="setAppFilter(\'closed\')">Closed</button>' +
  '<button type="button" class="app-filter-pill" aria-pressed="false" id="filter-all" onclick="setAppFilter(\'all\')">All</button>' +
  '</div>' +
  '<p id="summary" style="font-size:0.8125rem;color:var(--c-text-muted);"></p>' +
  '</div>' +
  '<p style="font-size:0.75rem;color:var(--c-text-faint);margin:-0.25rem 0 0.75rem;">Applications with no updates for 21+ days are marked STALE. Only valid next statuses are enabled in each row.</p>' +
  '<div id="app-list"><div class="empty">Loading applications…</div></div>' +
  '<div id="app-toast" class="toast-bar" role="status" aria-live="polite" style="display:none;"></div>'
)}
<script>
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}
function humanLabel(s) {
  return String(s || '').replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase())
}
let STATUSES = []
let ALLOWED_TRANSITIONS = {}
let appFilter = 'active'
let appToastTimer = null
let pendingDeleteId = null
let lastData = null
const CLOSED_STATUSES = new Set(['rejected', 'withdrawn', 'ghosted', 'accepted', 'declined'])
async function parseErrorText(res) {
  const txt = await res.text()
  try {
    const parsed = JSON.parse(txt)
    if (parsed && typeof parsed.error === 'string') return parsed.error
  } catch {}
  return txt || ('HTTP ' + res.status)
}
function setAppFilter(next) {
  appFilter = next
  document.querySelectorAll('.app-filter-pill').forEach((btn) => {
    const active = btn.id === 'filter-' + next
    btn.classList.toggle('active', active)
    btn.setAttribute('aria-pressed', String(active))
  })
  if (lastData) render(lastData)
}
function showAppError(msg) {
  const el = document.getElementById('app-error')
  if (!el) return
  if (!msg) { el.style.display = 'none'; el.textContent = ''; return }
  el.textContent = msg
  el.style.display = 'block'
}
function showAppToast(msg) {
  const el = document.getElementById('app-toast')
  if (!el) return
  clearTimeout(appToastTimer)
  el.textContent = msg
  el.style.display = 'flex'
  appToastTimer = setTimeout(() => { el.style.display = 'none' }, 3000)
}
async function load(restoreFocus) {
  const list = document.getElementById('app-list')
  try {
    const res = await fetch('/api/applications')
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const data = await res.json()
    STATUSES = data.statuses || []
    ALLOWED_TRANSITIONS = data.allowedTransitions || {}
    const sel = document.getElementById('platform-select')
    sel.innerHTML = (data.platforms || []).map((p) => '<option value="' + esc(p) + '">' + esc(humanLabel(p)) + '</option>').join('')
    lastData = data
    render(data)
    if (restoreFocus && restoreFocus.id && restoreFocus.field) {
      const target = list.querySelector('[data-app-id="' + CSS.escape(restoreFocus.id) + '"][data-field="' + CSS.escape(restoreFocus.field) + '"]')
      if (target && typeof target.focus === 'function') target.focus()
    }
  } catch (err) {
    const sumEl = document.getElementById('summary')
    if (sumEl) sumEl.textContent = ''
    const sel = document.getElementById('platform-select')
    if (!sel.options.length) {
      sel.innerHTML = ['greenhouse', 'ashby', 'lever', 'linkedin', 'direct', 'other']
        .map((p) => '<option value="' + p + '">' + esc(humanLabel(p)) + '</option>').join('')
    }
    list.innerHTML = '<div class="empty">Unable to load applications right now. Check your connection or <a href="/applications" style="color:var(--c-accent-text);font-weight:600;">retry</a>.</div>'
  }
}
function render(data) {
  const activeCount = data.summary.active.length
  const nextCount = data.summary.nextActions.length
  const staleCount = data.summary.stale.length
  const waitingCount = data.summary.waitingOnMe.length
  const sumEl = document.getElementById('summary')
  if (sumEl) {
    const parts = [activeCount + ' active']
    if (nextCount > 0) parts.push(nextCount + ' next action' + (nextCount === 1 ? '' : 's'))
    if (staleCount > 0) parts.push(staleCount + ' stale (>21d)')
    if (waitingCount > 0) parts.push(waitingCount + ' waiting on you')
    sumEl.textContent = data.applications.length ? parts.join(' · ') : ''
  }
  const filteredApps = data.applications.filter((a) => {
    const isClosed = CLOSED_STATUSES.has(a.status)
    if (appFilter === 'active') return !isClosed
    if (appFilter === 'closed') return isClosed
    return true
  })
  const stale = new Set(data.summary.stale.map((s) => s.id))
  const list = document.getElementById('app-list')
  if (!data.applications.length) {
    list.innerHTML = '<div class="empty">No applications yet — add your first one above or decide to apply from your Attention Inbox.</div>'
    return
  }
  if (!filteredApps.length) {
    list.innerHTML = '<div class="empty">No ' + esc(appFilter) + ' applications. <button type="button" class="btn-del" style="margin-left:0.5rem;" onclick="setAppFilter(\\'all\\')">Show all (' + data.applications.length + ')</button></div>'
    return
  }
  list.innerHTML = '<div class="table-wrap"><table class="app-table"><thead><tr>' +
    '<th>Application</th><th>Status</th><th>Next action</th><th>Due</th><th>Applied</th><th></th>' +
    '</tr></thead><tbody>' +
    filteredApps.map((a) => {
      const titleText = a.notes || humanLabel(a.platform)
      const subText = a.notes ? humanLabel(a.platform) : ''
      const isConfirm = pendingDeleteId === a.id
      const allowed = Array.isArray(ALLOWED_TRANSITIONS[a.status]) ? new Set([a.status, ...ALLOWED_TRANSITIONS[a.status]]) : null
      return '<tr' + (stale.has(a.id) ? ' class="stale"' : '') + '>' +
        '<td class="platform-cell">' + (a.url
          ? '<a href="' + esc(a.url) + '" target="_blank" rel="noopener noreferrer">' + esc(titleText) + '</a>'
          : esc(titleText)) +
        (stale.has(a.id) ? '<span class="stale-tag">STALE</span>' : '') +
        (subText ? '<span class="app-sub">' + esc(subText) + '</span>' : '') +
        '</td>' +
        '<td data-label="Status"><select data-app-id="' + esc(a.id) + '" data-field="status" aria-label="Status for ' + esc(titleText) + '" onchange="updateApplication(\\'' + esc(a.id) + '\\', {status: this.value}, \\'status\\')">' +
        STATUSES.map((s) => '<option value="' + esc(s) + '"' + (s === a.status ? ' selected' : '') + (allowed && !allowed.has(s) ? ' disabled' : '') + '>' + esc(humanLabel(s)) + '</option>').join('') +
        '</select></td>' +
        '<td data-label="Next action"><input class="action" data-app-id="' + esc(a.id) + '" data-field="nextAction" aria-label="Next action for ' + esc(titleText) + '" value="' + esc(a.nextAction) + '" placeholder="Add next step..." ' +
        'onchange="updateApplication(\\'' + esc(a.id) + '\\', {nextAction: this.value}, \\'nextAction\\')"></td>' +
        '<td data-label="Due"><input type="date" data-app-id="' + esc(a.id) + '" data-field="nextActionDue" aria-label="Due date for ' + esc(titleText) + '" value="' + esc(a.nextActionDue) + '" ' +
        'onchange="updateApplication(\\'' + esc(a.id) + '\\', {nextActionDue: this.value}, \\'nextActionDue\\')"></td>' +
        '<td data-label="Applied" class="date-cell">' + esc(a.appliedAt ? String(a.appliedAt).slice(0, 10) : '—') + '</td>' +
        '<td>' + (isConfirm
          ? '<div class="del-group"><button type="button" class="btn-del confirming" data-del-confirm="' + esc(a.id) + '" onclick="deleteApplication(\\'' + esc(a.id) + '\\')">Confirm?</button><button type="button" class="btn-del" onclick="cancelDelete(\\'' + esc(a.id) + '\\')">Cancel</button></div>'
          : '<button type="button" class="btn-del" data-del-trigger="' + esc(a.id) + '" aria-label="Remove ' + esc(titleText) + '" onclick="requestDelete(\\'' + esc(a.id) + '\\')">Remove</button>') +
        '</td>' +
        '</tr>'
    }).join('') +
    '</tbody></table></div>'
}
function requestDelete(id) {
  pendingDeleteId = id
  if (lastData) {
    render(lastData)
    const confirmBtn = document.querySelector('[data-del-confirm="' + CSS.escape(id) + '"]')
    if (confirmBtn) confirmBtn.focus()
  }
}
function cancelDelete(id) {
  pendingDeleteId = null
  if (lastData) {
    render(lastData)
    if (id) {
      const triggerBtn = document.querySelector('[data-del-trigger="' + CSS.escape(id) + '"]')
      if (triggerBtn) triggerBtn.focus()
    }
  }
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && pendingDeleteId) {
    const id = pendingDeleteId
    cancelDelete(id)
  }
})
function updateSummaryLine(data) {
  const sumEl = document.getElementById('summary')
  if (!sumEl || !data || !data.summary) return
  const activeCount = data.summary.active.length
  const nextCount = data.summary.nextActions.length
  const staleCount = data.summary.stale.length
  const waitingCount = data.summary.waitingOnMe.length
  const parts = [activeCount + ' active']
  if (nextCount > 0) parts.push(nextCount + ' next action' + (nextCount === 1 ? '' : 's'))
  if (staleCount > 0) parts.push(staleCount + ' stale (>21d)')
  if (waitingCount > 0) parts.push(waitingCount + ' waiting on you')
  sumEl.textContent = data.applications.length ? parts.join(' · ') : ''
}
async function updateApplication(id, patch, field) {
  showAppError('')
  showAppToast('Saving…')
  try {
    const res = await fetch('/api/applications/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ id }, patch)),
    })
    if (!res.ok) {
      showAppError('Could not update application: ' + await parseErrorText(res))
      if (field === 'status') load({ id, field })
      return
    }
    const data = await res.json()
    if (lastData && data.application) {
      const idx = lastData.applications.findIndex((a) => a.id === id)
      if (idx >= 0) lastData.applications[idx] = data.application
      if (data.summary) lastData.summary = data.summary
      updateSummaryLine(lastData)
      if (field === 'status') render(lastData)
    }
    showAppToast('Saved')
    if (field === 'status') {
      const target = document.querySelector('[data-app-id="' + CSS.escape(id) + '"][data-field="status"]')
      if (target) target.focus()
    }
  } catch {
    showAppError('Network error while updating application. Your text was preserved — try again.')
  }
}
async function deleteApplication(id) {
  showAppError('')
  pendingDeleteId = null
  try {
    const res = await fetch('/api/applications/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (!res.ok) { showAppError('Could not remove application: ' + await parseErrorText(res)); return }
    showAppToast('Application removed')
    load()
  } catch {
    showAppError('Network error while removing application.')
  }
}
async function addApplication(e) {
  e.preventDefault()
  showAppError('')
  const form = e.target
  const urlVal = form.url.value.trim()
  const notesVal = form.notes.value.trim()
  if (!urlVal && !notesVal) {
    showAppError('Add a role/company note or a job post URL before submitting.')
    form.notes.focus()
    return false
  }
  const btn = form.querySelector('button[type="submit"]')
  const origText = btn ? btn.textContent : ''
  if (btn) { btn.disabled = true; btn.textContent = 'Adding…' }
  try {
    const res = await fetch('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        platform: form.platform.value,
        url: urlVal || undefined,
        notes: notesVal || undefined,
      }),
    })
    if (!res.ok) { showAppError('Could not add application: ' + await parseErrorText(res)); return false }
    form.reset()
    showAppToast('Application added')
    load()
  } catch {
    showAppError('Network error while adding application.')
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = origText }
  }
  return false
}
load()
</script>
</body>
</html>
`
