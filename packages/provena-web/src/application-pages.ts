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
  return (
    '<div class="kit-field">' +
    '<div class="kit-label">' + esc(label) + '</div>' +
    '<div class="kit-value">' + esc(value) + '</div>' +
    '<button class="kit-copy" type="button">Copy</button>' +
    '</div>'
  )
}

const kitFields: ReadonlyArray<readonly [string, string]> = [
  ['Full name', kit.fullName],
  ['Email', kit.email],
  ['Phone', kit.phone],
  ['Location', kit.location],
  ['LinkedIn', kit.linkedinUrl],
  ['GitHub', kit.githubUrl],
  ...Object.entries(kit.otherUrls),
  ['Current title', kit.currentTitle],
  ['Summary (short, ≤280)', kit.shortSummary],
  ['Summary (long)', kit.longSummary],
  ['Technologies', kit.technologiesLine],
  ['Experience', kit.experienceLines.join('\n')],
  ['Total years', String(kit.totalYearsExperience)],
  ['Languages', kit.languagesLine],
  ['Work authorization', kit.workAuthorizationLine],
  ['Salary expectation', kit.salaryLine],
  ['Notice period', kit.noticePeriod],
  ['Remote preference', kit.remotePreference],
]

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
  margin-bottom: 1rem;
}
.kit-back {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--c-text-muted);
  text-decoration: none;
}
.kit-back:hover { color: var(--c-text); text-decoration: underline; }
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
  min-height: 32px;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
}
.kit-copy:hover { background: var(--c-surface-hover); border-color: var(--c-text-faint); }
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
  min-height: 38px;
  font-weight: 600;
}
#copy-all:hover { background: var(--c-accent-bg-hover); }
@media (max-width: 44rem) {
  .kit-field { grid-template-columns: 1fr; gap: 0.375rem; }
  .kit-copy { justify-self: start; margin-top: 0.25rem; }
}
</style>
</head>
<body>
${renderAppShell(
  'prepare',
  '<div class="page-header">' +
  '<h1>Application Kit</h1>' +
  '<p class="subtitle">Copy-paste values for application forms, generated from your canonical identity.</p>' +
  '</div>',
  '<div class="readable">' +
  '<div class="pass-strip">' +
  '<div class="pass-seg"><div class="pass-label">Identity Owner</div><div class="pass-val">' + esc(kit.fullName) + '</div><div class="pass-sub">' + esc(kit.currentTitle) + '</div></div>' +
  '<div class="pass-seg"><div class="pass-label">Prepared Fields</div><div class="pass-val">' + kitFields.length + '</div><div class="pass-sub">Ready for clipboard</div></div>' +
  '<div class="pass-seg"><div class="pass-label">Experience</div><div class="pass-val">' + esc(String(kit.totalYearsExperience)) + ' yrs</div><div class="pass-sub">' + esc(kit.location) + '</div></div>' +
  '<div class="pass-seg pass-dark"><div class="pass-label">Source of Truth</div><div class="pass-val">Canonical YAML</div><a class="pass-link" href="/cv">Open Identity Studio →</a></div>' +
  '</div>' +
  '<div class="kit-toolbar">' +
  '<a class="kit-back" href="/applications">← Applications</a>' +
  '<button class="kit-copy" id="copy-all" type="button">Copy all</button>' +
  '</div>' +
  '<div class="kit-panel">' +
  kitFields.map(([label, value]) => kitField(label, value)).join('') +
  '</div>' +
  '</div>'
)}
<script>
document.addEventListener('click', async (e) => {
  const btn = e.target && e.target.closest && e.target.closest('.kit-copy')
  if (!btn) return
  let text
  if (btn.id === 'copy-all') {
    text = Array.from(document.querySelectorAll('.kit-field')).map((f) =>
      f.querySelector('.kit-label').textContent + ': ' + f.querySelector('.kit-value').textContent
    ).join('\\n')
  } else {
    text = btn.previousElementSibling.textContent
  }
  await navigator.clipboard.writeText(text)
  const old = btn.textContent
  btn.textContent = 'Copied'
  btn.classList.add('copied')
  setTimeout(() => { btn.textContent = old; btn.classList.remove('copied') }, 1200)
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
.add-form input[name="url"] { flex: 1.4; min-width: 15rem; }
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
  padding: 0.8125rem 1.125rem;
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
  font-size: 0.6875rem;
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
  text-transform: capitalize;
}
.platform-cell a { color: var(--c-text); text-decoration: none; }
.platform-cell a:hover { color: var(--c-accent-text); text-decoration: underline; }
.app-table select, .app-table input {
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  padding: 0.375rem 0.5625rem;
  min-height: 34px;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-text);
  max-width: 100%;
}
.app-table input.action { min-width: 12rem; width: 100%; }
.date-cell { font-family: var(--font-mono); font-size: 0.8125rem; font-variant-numeric: tabular-nums; color: var(--c-text-muted); }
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
</style>
</head>
<body>
${renderAppShell(
  'applications',
  '<div class="page-header">' +
  '<div class="header-actions">' +
  '<div><h1>Applications</h1>' +
  '<p class="subtitle">Track each application from ready to outcome — next actions and stale follow-ups surface here.</p></div>' +
  '<a class="header-kit-link" href="/kit">Application Kit →</a>' +
  '</div>' +
  '</div>',
  '<div class="pass-strip" id="summary">' +
  '<div class="pass-seg"><div class="pass-label">Active</div><div class="pass-val" id="sum-active">–</div><div class="pass-sub">In-flight applications</div></div>' +
  '<div class="pass-seg"><div class="pass-label">Next actions</div><div class="pass-val accent-apply" id="sum-next">–</div><div class="pass-sub">Scheduled follow-ups</div></div>' +
  '<div class="pass-seg"><div class="pass-label">Stale &gt;21d</div><div class="pass-val accent-alert" id="sum-stale">–</div><div class="pass-sub">Needs check-in</div></div>' +
  '<div class="pass-seg"><div class="pass-label">Waiting on me</div><div class="pass-val" id="sum-waiting">–</div><div class="pass-sub">Requires your reply</div></div>' +
  '</div>' +
  '<form class="add-form" id="add-form" onsubmit="return addApplication(event)">' +
  '<select name="platform" id="platform-select" aria-label="Application platform"></select>' +
  '<input name="url" type="url" placeholder="Job post URL (optional)" aria-label="Job post URL">' +
  '<input name="notes" placeholder="Notes (optional)" aria-label="Notes">' +
  '<button type="submit">Add application</button>' +
  '</form>' +
  '<div id="app-list"><div class="empty">Loading applications…</div></div>'
)}
<script>
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}
let STATUSES = []
async function load() {
  const list = document.getElementById('app-list')
  try {
    const res = await fetch('/api/applications')
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const data = await res.json()
    STATUSES = data.statuses || []
    const sel = document.getElementById('platform-select')
    sel.innerHTML = (data.platforms || []).map((p) => '<option value="' + esc(p) + '">' + esc(p) + '</option>').join('')
    render(data)
  } catch (err) {
    document.getElementById('sum-active').textContent = '0'
    document.getElementById('sum-next').textContent = '0'
    document.getElementById('sum-stale').textContent = '0'
    document.getElementById('sum-waiting').textContent = '0'
    const sel = document.getElementById('platform-select')
    if (!sel.options.length) {
      sel.innerHTML = ['greenhouse', 'ashby', 'lever', 'linkedin', 'direct', 'other']
        .map((p) => '<option value="' + p + '">' + p + '</option>').join('')
    }
    list.innerHTML = '<div class="empty">Unable to load applications right now. Check your connection or <a href="/applications" style="color:var(--c-accent-text);font-weight:600;">retry</a>.</div>'
  }
}
function render(data) {
  document.getElementById('sum-active').textContent = data.summary.active.length
  document.getElementById('sum-next').textContent = data.summary.nextActions.length
  document.getElementById('sum-stale').textContent = data.summary.stale.length
  document.getElementById('sum-waiting').textContent = data.summary.waitingOnMe.length
  const stale = new Set(data.summary.stale.map((s) => s.id))
  const list = document.getElementById('app-list')
  if (!data.applications.length) {
    list.innerHTML = '<div class="empty">No applications yet — add your first one above or decide to apply from your Attention Inbox.</div>'
    return
  }
  list.innerHTML = '<div class="table-wrap"><table class="app-table"><thead><tr>' +
    '<th>Platform</th><th>Status</th><th>Next action</th><th>Due</th><th>Applied</th>' +
    '</tr></thead><tbody>' +
    data.applications.map((a) =>
      '<tr' + (stale.has(a.id) ? ' class="stale"' : '') + '>' +
      '<td class="platform-cell">' + (a.url
        ? '<a href="' + esc(a.url) + '" target="_blank" rel="noopener noreferrer">' + esc(a.platform) + '</a>'
        : esc(a.platform)) + (stale.has(a.id) ? '<span class="stale-tag">STALE</span>' : '') + '</td>' +
      '<td><select aria-label="Status" onchange="updateApplication(\\'' + esc(a.id) + '\\', {status: this.value})">' +
      STATUSES.map((s) => '<option value="' + esc(s) + '"' + (s === a.status ? ' selected' : '') + '>' + esc(s) + '</option>').join('') +
      '</select></td>' +
      '<td><input class="action" aria-label="Next action" value="' + esc(a.nextAction) + '" placeholder="none" ' +
      'onchange="updateApplication(\\'' + esc(a.id) + '\\', {nextAction: this.value})"></td>' +
      '<td><input type="date" aria-label="Due date" value="' + esc(a.nextActionDue) + '" ' +
      'onchange="updateApplication(\\'' + esc(a.id) + '\\', {nextActionDue: this.value})"></td>' +
      '<td class="date-cell">' + esc(a.appliedAt ? String(a.appliedAt).slice(0, 10) : '—') + '</td>' +
      '</tr>'
    ).join('') +
    '</tbody></table></div>'
}
async function updateApplication(id, patch) {
  const res = await fetch('/api/applications/update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.assign({ id }, patch)),
  })
  if (!res.ok) { alert(await res.text()); load(); return }
  load()
}
async function addApplication(e) {
  e.preventDefault()
  const form = e.target
  const res = await fetch('/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      platform: form.platform.value,
      url: form.url.value || undefined,
      notes: form.notes.value || undefined,
    }),
  })
  if (!res.ok) { alert(await res.text()); return false }
  form.reset()
  load()
  return false
}
load()
</script>
</body>
</html>
`
