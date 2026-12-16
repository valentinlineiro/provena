export const FONTS_HEAD =
  '<link rel="preconnect" href="https://fonts.googleapis.com">' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
  '<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">'

const BRAND_MARK_SVG =
  '<svg class="brand-mark" width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">' +
  '<rect x="1" y="1" width="4" height="4" rx="0.5" fill="currentColor"/>' +
  '<rect x="7" y="1" width="10" height="4" rx="0.5" fill="currentColor" opacity="0.45"/>' +
  '<rect x="1" y="7" width="4" height="4" rx="0.5" fill="#FFD400"/>' +
  '<rect x="7" y="7" width="10" height="4" rx="0.5" fill="currentColor"/>' +
  '<rect x="1" y="13" width="4" height="4" rx="0.5" fill="currentColor"/>' +
  '<rect x="7" y="13" width="6" height="4" rx="0.5" fill="currentColor" opacity="0.45"/>' +
  '</svg>'

const SUN_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="4"/>' +
  '<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>' +
  '</svg>'

const MOON_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">' +
  '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>' +
  '</svg>'

export function siteNav(section: 'story' | 'prepare' | 'evaluate' | 'opportunities' | 'sources' | 'applications', navClass = 'site'): string {
  const link = (label: string, href: string, active: boolean) =>
    '<a' + (active ? ' class="active"' : '') + ' href="' + href + '">' + label + '</a>'
  const sections = [
    { label: 'Story', href: '/', id: 'story' as const },
    { label: 'Identity', href: '/cv', id: 'prepare' as const },
    { label: 'Sources', href: '/sources', id: 'sources' as const },
    { label: 'Inbox', href: '/opportunities', id: 'opportunities' as const },
    { label: 'Applications', href: '/applications', id: 'applications' as const },
  ]
  return (
    '<nav class="' + navClass + '">' +
    '<div class="nav-inner">' +
    '<div class="brand-group">' +
    BRAND_MARK_SVG +
    '<a class="brand" href="/">Provena</a>' +
    '</div>' +
    '<div class="links">' + sections.map(s => link(s.label, s.href, s.id === section)).join('') + '</div>' +
    '<button class="theme-toggle" type="button" onclick="' +
    'var d=document.documentElement,' +
    'isDark=d.classList.contains(\'dark\')||(!d.classList.contains(\'light\')&&matchMedia(\'(prefers-color-scheme: dark)\').matches),' +
    'next=isDark?\'light\':\'dark\';' +
    'd.classList.remove(\'dark\',\'light\');d.classList.add(next);' +
    'try{localStorage.setItem(\'provena-theme\',next)}catch(e){}' +
    '" aria-label="Toggle dark mode" title="Toggle dark mode">' +
    '<span class="icon-sun">' + SUN_SVG + '</span><span class="icon-moon">' + MOON_SVG + '</span>' +
    '</button>' +
    '</div>' +
    '</nav>'
  )
}

// Runs before first paint so the page never flashes the wrong theme. Always
// sets an explicit dark/light class rather than relying on the prefers-
// color-scheme media query alone, so a manual toggle away from the system
// theme sticks instead of being overridden by that media query.
export const THEME_INIT_SCRIPT =
  '<script>(function(){try{' +
  'var t=localStorage.getItem("provena-theme");' +
  'var dark=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);' +
  'document.documentElement.classList.add(dark?"dark":"light")' +
  '}catch(e){}})()</script>'

export function renderAppShell(
  section: 'story' | 'prepare' | 'evaluate' | 'opportunities' | 'sources' | 'applications',
  pageHeaderHtml: string,
  pageContentHtml: string
): string {
  return (
    '<div class="app-shell">' +
    '<header class="app-header">' +
    siteNav(section, 'site-nav') +
    (pageHeaderHtml ? '<div class="header-band"><div class="header-band-inner">' + pageHeaderHtml + '</div></div>' : '') +
    '</header>' +
    '<main class="page">' +
    '<div class="page-content">' +
    pageContentHtml +
    '</div>' +
    '</main>' +
    '</div>' +
    '<script>' +
    '(function(){' +
    'const s=new Set([location.pathname]);' +
    'function p(a){' +
    'const h=a.getAttribute("href");' +
    'if(!h||s.has(h)||a.classList.contains("active"))return;' +
    's.add(h);' +
    'fetch(h,{priority:"low"}).catch(function(){});' +
    '}' +
    'document.addEventListener("pointerenter",function(e){if(e.target&&e.target.closest&&e.target.closest(".site-nav a:not(.active)"))p(e.target.closest(".site-nav a:not(.active)"));},true);' +
    'document.addEventListener("focusin",function(e){if(e.target&&e.target.closest&&e.target.closest(".site-nav a:not(.active)"))p(e.target.closest(".site-nav a:not(.active)"));},true);' +
    'document.addEventListener("touchstart",function(e){if(e.target&&e.target.closest&&e.target.closest(".site-nav a:not(.active)"))p(e.target.closest(".site-nav a:not(.active)"));},{passive:true,capture:true});' +
    '})();' +
    '</script>'
  )
}

export const APP_SHELL_CSS = `
:root {
  --space-page-inline: clamp(1rem, 3vw, 2.25rem);
  --font-sans: 'Archivo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  --gb-ink: #0b0d10;
  --gb-slate: #1c2127;
  --gb-steel: #525860;
  --gb-steel-soft: #636a73;
  --gb-panel: #e6e8eb;
  --gb-surface: #ffffff;
  --gb-surface-alt: #f3f5f8;
  --gb-border: #cdd2d9;
  --gb-border-strong: #9fa7b2;

  --gb-alert: #ffd400;
  --gb-alert-ink: #0b0d10;
  --gb-alert-tint: #fffbeb;
  --gb-alert-border: #e5be00;
  --gb-alert-text: #855a00;

  --gb-apply: #0f766e;
  --gb-apply-bg: #e6f4f1;
  --gb-apply-border: #99d6cb;

  --gb-danger: #b91c1c;
  --gb-danger-bg: #fef2f2;
  --gb-danger-border: #fecaca;

  --gb-abstain: #5b21b6;
  --gb-abstain-bg: #f3e8ff;
  --gb-abstain-border: #ddd6fe;

  --c-page-bg: var(--gb-panel);
  --c-surface: var(--gb-surface);
  --c-surface-hover: var(--gb-surface-alt);
  --c-text: var(--gb-ink);
  --c-text-muted: var(--gb-steel);
  --c-text-faint: var(--gb-steel-soft);
  --c-border: var(--gb-border);
  --c-border-strong: var(--gb-border-strong);
  --c-brand: var(--gb-ink);
  --c-accent-bg: var(--gb-ink);
  --c-accent-bg-hover: var(--gb-slate);
  --c-white: #ffffff;
  --radius-sm: 3px;
  --radius-md: 4px;
}

@media (prefers-color-scheme: dark) {
  :root:not(.light) {
    --gb-panel: #0b0d10;
    --gb-surface: #14181f;
    --gb-surface-alt: #1c2127;
    --gb-border: #2a303a;
    --gb-border-strong: #434c59;
    --gb-steel: #a6afb9;
    --gb-steel-soft: #8a94a0;

    --gb-alert-tint: #24200e;
    --gb-alert-border: #6e5c0a;
    --gb-alert-text: #ffd400;

    --gb-apply: #5eead4;
    --gb-apply-bg: #102b28;
    --gb-apply-border: #1e4d47;

    --gb-danger: #fca5a5;
    --gb-danger-bg: #2a1416;
    --gb-danger-border: #5c2228;

    --gb-abstain: #d8b4fe;
    --gb-abstain-bg: #241636;
    --gb-abstain-border: #4c2d73;

    --c-page-bg: var(--gb-panel);
    --c-surface: var(--gb-surface);
    --c-surface-hover: var(--gb-surface-alt);
    --c-text: #f1f4f8;
    --c-text-muted: var(--gb-steel);
    --c-text-faint: var(--gb-steel-soft);
    --c-border: var(--gb-border);
    --c-border-strong: var(--gb-border-strong);
    --c-brand: #f1f4f8;
    --c-accent-bg: #ffd400;
    --c-accent-bg-hover: #f0c800;
    --c-white: #0b0d10;
  }
}

:root.dark {
  --gb-panel: #0b0d10;
  --gb-surface: #14181f;
  --gb-surface-alt: #1c2127;
  --gb-border: #2a303a;
  --gb-border-strong: #434c59;
  --gb-steel: #a6afb9;
  --gb-steel-soft: #8a94a0;

  --gb-alert-tint: #24200e;
  --gb-alert-border: #6e5c0a;
  --gb-alert-text: #ffd400;

  --gb-apply: #5eead4;
  --gb-apply-bg: #102b28;
  --gb-apply-border: #1e4d47;

  --gb-danger: #fca5a5;
  --gb-danger-bg: #2a1416;
  --gb-danger-border: #5c2228;

  --gb-abstain: #d8b4fe;
  --gb-abstain-bg: #241636;
  --gb-abstain-border: #4c2d73;

  --c-page-bg: var(--gb-panel);
  --c-surface: var(--gb-surface);
  --c-surface-hover: var(--gb-surface-alt);
  --c-text: #f1f4f8;
  --c-text-muted: var(--gb-steel);
  --c-text-faint: var(--gb-steel-soft);
  --c-border: var(--gb-border);
  --c-border-strong: var(--gb-border-strong);
  --c-brand: #f1f4f8;
  --c-accent-bg: #ffd400;
  --c-accent-bg-hover: #f0c800;
  --c-white: #0b0d10;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
html { color-scheme: light; }
html.dark { color-scheme: dark; }
body {
  font-family: var(--font-sans);
  background: var(--c-page-bg);
  color: var(--c-text);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  caret-color: var(--c-text);
}
::selection { background: var(--gb-alert); color: var(--gb-alert-ink); }
:focus-visible { outline: 2px solid var(--gb-alert); outline-offset: 2px; }
a { color: inherit; text-underline-offset: 0.2em; }

.app-shell { display: flex; flex-direction: column; min-height: 100vh; background: var(--c-page-bg); }
.app-header { padding: 0; }

.site-nav {
  background: #0b0d10;
  color: #f1f4f8;
  border-bottom: 1px solid #242a33;
}
.site-nav .nav-inner {
  width: 100%;
  max-width: 76rem;
  margin: 0 auto;
  padding: 0 var(--space-page-inline);
  min-height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem;
}
.site-nav .brand-group {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  flex-shrink: 0;
}
.site-nav .brand-mark { display: block; color: #f1f4f8; flex-shrink: 0; }
.site-nav .brand {
  display: block;
  font-weight: 800;
  font-size: 0.9375rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #ffffff;
  text-decoration: none;
}
.site-nav .links {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 0.25rem 1.5rem;
}
.site-nav .links a {
  display: inline-flex;
  align-items: center;
  min-height: 56px;
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: #9ba4b0;
  text-decoration: none;
  border-bottom: 3px solid transparent;
  transition: color 150ms ease, border-color 150ms ease;
}
.site-nav .links a:hover { color: #ffffff; }
.site-nav .links a.active {
  color: #ffffff;
  font-weight: 700;
  border-bottom-color: #ffd400;
}
.theme-toggle {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  min-height: 36px;
  margin: 0;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #1c2127;
  color: #d8dee6;
  border: 1px solid #303742;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 150ms ease, color 150ms ease, border-color 150ms ease;
}
.theme-toggle:hover { background: #262d36; color: #ffffff; border-color: #4b5563; }
.theme-toggle .icon-moon { display: none; }
:root.dark .theme-toggle .icon-sun { display: none; }
:root.dark .theme-toggle .icon-moon { display: inline-flex; }
.theme-toggle .icon-sun { display: inline-flex; }

.header-band {
  background: var(--c-surface);
  border-bottom: 1px solid var(--c-border);
}
.header-band-inner {
  width: 100%;
  max-width: 76rem;
  margin: 0 auto;
  padding: 1.5rem var(--space-page-inline) 1.375rem;
}
.page-header h1, .hero h1 {
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
  color: var(--c-text);
}
.page-header .subtitle, .hero .subtitle {
  color: var(--c-text-muted);
  font-size: 0.9375rem;
  margin-top: 0.375rem;
  max-width: 66ch;
}

.page { flex: 1; padding: 1.5rem var(--space-page-inline) 3rem; color: var(--c-text); }
.page-content { container-type: inline-size; container-name: page; width: 100%; max-width: 76rem; margin: 0 auto; }
.stack { display: flex; flex-direction: column; gap: var(--stack-gap, 1.25rem); }
.readable { width: 100%; margin-inline: auto; }
.prose { max-width: 68ch; }
.split-view { display: flex; flex-direction: column; gap: 1.5rem; }
.split-view > * { flex: 1; min-width: 0; }
@container page (min-width: 54rem) {
  .split-view { flex-direction: row; align-items: flex-start; }
  .action-bar { position: static; background: none; backdrop-filter: none; padding: 0; border: none; }
}
.action-bar {
  position: sticky;
  bottom: 0;
  background: color-mix(in srgb, var(--c-page-bg) 95%, transparent);
  backdrop-filter: blur(8px);
  padding: 0.75rem var(--space-page-inline);
  z-index: 10;
  border-top: 1px solid var(--c-border);
}
.bottom-sheet {
  position: fixed;
  inset: auto 0 0 0;
  background: var(--c-surface);
  border-top: 1px solid var(--c-border-strong);
  border-radius: 6px 6px 0 0;
  padding: 1.5rem;
  max-height: 85vh;
  overflow-y: auto;
  z-index: 100;
  box-shadow: 0 -8px 28px rgba(0, 0, 0, 0.22);
  transform: translateY(100%);
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}
.bottom-sheet.open { transform: translateY(0); }
.bottom-sheet-overlay {
  position: fixed;
  inset: 0;
  background: rgba(11, 13, 16, 0.55);
  z-index: 99;
  opacity: 0;
  pointer-events: none;
  transition: opacity 200ms ease-out;
}
.bottom-sheet-overlay.open { opacity: 1; pointer-events: auto; }

/* Segmented Gate Board pass strip */
.pass-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  margin-bottom: 1.25rem;
}
.pass-seg {
  padding: 0.9375rem 1.125rem;
  border-right: 1px dashed var(--c-border-strong);
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}
.pass-seg:last-child { border-right: none; }
.pass-seg.pass-dark {
  background: #0b0d10;
  color: #f1f4f8;
  border-right: none;
}
.pass-seg.pass-dark .pass-label { color: #9ba4b0; }
.pass-seg.pass-dark .pass-sub { color: #9ba4b0; }
.pass-label {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--c-text-faint);
  margin-bottom: 0.25rem;
}
.pass-val {
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
  color: var(--c-text);
  line-height: 1.2;
}
.pass-seg.pass-dark .pass-val { color: #ffffff; }
.pass-val.accent-alert { color: var(--gb-alert-text); }
.pass-val.accent-apply { color: var(--gb-apply); }
.pass-val.accent-danger { color: var(--gb-danger); }
.pass-sub {
  font-size: 0.8125rem;
  color: var(--c-text-muted);
  margin-top: 0.2rem;
}
.pass-link {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #ffd400;
  text-decoration: none;
  margin-top: 0.35rem;
}
.pass-link:hover { text-decoration: underline; }

.gb-mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
.gb-panel {
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-md);
}
.gb-section-title {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--c-text-muted);
  margin-bottom: 0.625rem;
}

@media (max-width: 720px) {
  .site-nav .nav-inner { flex-wrap: wrap; padding-top: 0.625rem; padding-bottom: 0.5rem; gap: 0.5rem 1rem; }
  .site-nav .links { order: 3; width: 100%; gap: 0.25rem 1rem; border-top: 1px solid #1f242c; padding-top: 0.25rem; }
  .site-nav .links a { min-height: 40px; font-size: 0.8125rem; }
  .pass-strip { grid-template-columns: repeat(2, 1fr); }
  .pass-seg { border-right: none; border-bottom: 1px dashed var(--c-border-strong); }
  .pass-seg:nth-child(odd) { border-right: 1px dashed var(--c-border-strong); }
  .pass-seg:nth-last-child(-n+2) { border-bottom: none; }
  .pass-seg:last-child:nth-child(odd) { grid-column: 1 / -1; border-right: none; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
`
