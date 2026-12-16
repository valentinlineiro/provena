export const FONTS_HEAD =
  '<link rel="preconnect" href="https://fonts.googleapis.com">' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
  '<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">'

const BRAND_MARK_SVG =
  '<svg class="brand-mark" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
  '<rect width="24" height="24" rx="6" fill="currentColor"/>' +
  '<path d="M8.5 17V7H12.75C14.683 7 16 8.21 16 10.05C16 11.89 14.683 13.1 12.75 13.1H10.5V17H8.5ZM10.5 11.4H12.55C13.45 11.4 14 10.89 14 10.05C14 9.21 13.45 8.7 12.55 8.7H10.5V11.4Z" fill="#FFFFFF"/>' +
  '</svg>'

const SUN_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="4"/>' +
  '<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>' +
  '</svg>'

const MOON_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>' +
  '</svg>'

export function siteNav(section: 'story' | 'prepare' | 'evaluate' | 'opportunities' | 'sources' | 'applications', navClass = 'site'): string {
  const activeSection = section === 'story' ? 'opportunities' : section
  const link = (label: string, href: string, active: boolean) =>
    '<a' + (active ? ' class="active" aria-current="page"' : '') + ' href="' + href + '">' + label + '</a>'
  const sections = [
    { label: 'Inbox', href: '/', id: 'opportunities' as const },
    { label: 'Sources', href: '/sources', id: 'sources' as const },
    { label: 'Identity', href: '/cv', id: 'prepare' as const },
  ]
  return (
    '<nav class="' + navClass + '" aria-label="Primary">' +
    '<div class="nav-inner">' +
    '<div class="nav-left">' +
    '<div class="brand-group">' +
    BRAND_MARK_SVG +
    '<a class="brand" href="/">Provena</a>' +
    '</div>' +
    '<div class="links">' + sections.map(s => link(s.label, s.href, s.id === activeSection)).join('') + '</div>' +
    '</div>' +
    '<button class="theme-toggle" type="button" onclick="' +
    'var d=document.documentElement,' +
    'isDark=d.classList.contains(\'dark\')||(!d.classList.contains(\'light\')&&matchMedia(\'(prefers-color-scheme: dark)\').matches),' +
    'next=isDark?\'light\':\'dark\';' +
    'd.classList.remove(\'dark\',\'light\');d.classList.add(next);' +
    'this.setAttribute(\'aria-pressed\',String(next===\'dark\'));' +
    'try{localStorage.setItem(\'provena-theme\',next)}catch(e){}' +
    '" aria-label="Toggle dark mode" aria-pressed="false" title="Toggle dark mode">' +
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
    '<a class="skip-link" href="#main-content">Skip to main content</a>' +
    '<header class="app-header">' +
    siteNav(section, 'site-nav') +
    (pageHeaderHtml ? '<div class="header-band"><div class="header-band-inner">' + pageHeaderHtml + '</div></div>' : '') +
    '</header>' +
    '<main class="page">' +
    '<div class="page-content">' +
    '<span id="main-content" tabindex="-1"></span>' +
    pageContentHtml +
    '</div>' +
    '</main>' +
    '<footer class="site-footer"><div class="site-footer-inner">' +
    '<span>Provena · Rule-based evaluation · No AI guesswork</span>' +
    '<div class="footer-links">' +
    '<a href="/applications">Applications</a>' +
    '<a href="/kit">Application Kit</a>' +
    '<a href="https://github.com/valentinlineiro/provena#readme" target="_blank" rel="noopener noreferrer">Documentation</a>' +
    '</div>' +
    '</div></footer>' +
    '</div>' +
    '<script>' +
    '(function(){' +
    'var tb=document.querySelector(".theme-toggle");' +
    'if(tb){tb.setAttribute("aria-pressed",String(document.documentElement.classList.contains("dark")));}' +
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
  --font-sans: 'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  --c-page-bg: #f8fafc;
  --c-surface: #ffffff;
  --c-surface-hover: #f1f5f9;
  --c-surface-subtle: #f8fafc;
  --c-text: #0f172a;
  --c-text-muted: #475569;
  --c-text-faint: #526075;
  --c-border: #e2e8f0;
  --c-border-strong: #cbd5e1;

  --c-brand: #4f46e5;
  --c-accent-bg: #4f46e5;
  --c-accent-bg-hover: #4338ca;
  --c-accent-soft: #eef2ff;
  --c-accent-border: #c7d2fe;
  --c-accent-text: #4338ca;
  --c-white: #ffffff;

  --c-apply: #047857;
  --c-apply-bg: #ecfdf5;
  --c-apply-border: #a7f3d0;

  --c-consider: #b45309;
  --c-consider-bg: #fffbeb;
  --c-consider-border: #fde68a;

  --c-abstain: #6d28d9;
  --c-abstain-bg: #f5f3ff;
  --c-abstain-border: #ddd6fe;

  --c-danger: #be123c;
  --c-danger-bg: #fff1f2;
  --c-danger-border: #fecdd3;

  --shadow-xs: 0 1px 2px rgba(15, 23, 42, 0.04);
  --shadow-sm: 0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04);
  --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04);
  --shadow-sheet: 0 -12px 32px rgba(15, 23, 42, 0.16);
  --shadow-bar: 0 -2px 10px rgba(15, 23, 42, 0.08);
  --c-overlay: rgba(15, 23, 42, 0.45);

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 12px;
  --radius-pill: 9999px;
}

@media (prefers-color-scheme: dark) {
  :root:not(.light) {
    --c-page-bg: #0b0f19;
    --c-surface: #111827;
    --c-surface-hover: #1a2234;
    --c-surface-subtle: #0f1624;
    --c-text: #f8fafc;
    --c-text-muted: #94a3b8;
    --c-text-faint: #94a3b8;
    --c-border: #1e293b;
    --c-border-strong: #334155;

    --c-brand: #6366f1;
    --c-accent-bg: #6366f1;
    --c-accent-bg-hover: #818cf8;
    --c-accent-soft: rgba(99, 102, 241, 0.14);
    --c-accent-border: rgba(129, 140, 248, 0.32);
    --c-accent-text: #a5b4fc;
    --c-white: #ffffff;

    --c-apply: #34d399;
    --c-apply-bg: rgba(16, 185, 129, 0.14);
    --c-apply-border: rgba(52, 211, 153, 0.3);

    --c-consider: #fbbf24;
    --c-consider-bg: rgba(245, 158, 11, 0.14);
    --c-consider-border: rgba(251, 191, 36, 0.3);

    --c-abstain: #c4b5fd;
    --c-abstain-bg: rgba(139, 92, 246, 0.14);
    --c-abstain-border: rgba(196, 181, 253, 0.3);

    --c-danger: #fb7185;
    --c-danger-bg: rgba(244, 63, 94, 0.14);
    --c-danger-border: rgba(251, 113, 133, 0.3);

    --shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.25);
    --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.35);
    --shadow-md: 0 8px 24px rgba(0, 0, 0, 0.45);
    --shadow-sheet: 0 -12px 32px rgba(0, 0, 0, 0.55);
    --shadow-bar: 0 -2px 10px rgba(0, 0, 0, 0.4);
    --c-overlay: rgba(0, 0, 0, 0.65);
  }
}

:root.dark {
  --c-page-bg: #0b0f19;
  --c-surface: #111827;
  --c-surface-hover: #1a2234;
  --c-surface-subtle: #0f1624;
  --c-text: #f8fafc;
  --c-text-muted: #94a3b8;
  --c-text-faint: #94a3b8;
  --c-border: #1e293b;
  --c-border-strong: #334155;

  --c-brand: #6366f1;
  --c-accent-bg: #6366f1;
  --c-accent-bg-hover: #818cf8;
  --c-accent-soft: rgba(99, 102, 241, 0.14);
  --c-accent-border: rgba(129, 140, 248, 0.32);
  --c-accent-text: #a5b4fc;
  --c-white: #ffffff;

  --c-apply: #34d399;
  --c-apply-bg: rgba(16, 185, 129, 0.14);
  --c-apply-border: rgba(52, 211, 153, 0.3);

  --c-consider: #fbbf24;
  --c-consider-bg: rgba(245, 158, 11, 0.14);
  --c-consider-border: rgba(251, 191, 36, 0.3);

  --c-abstain: #c4b5fd;
  --c-abstain-bg: rgba(139, 92, 246, 0.14);
  --c-abstain-border: rgba(196, 181, 253, 0.3);

  --c-danger: #fb7185;
  --c-danger-bg: rgba(244, 63, 94, 0.14);
  --c-danger-border: rgba(251, 113, 133, 0.3);

  --shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.25);
  --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.35);
  --shadow-md: 0 8px 24px rgba(0, 0, 0, 0.45);
  --shadow-sheet: 0 -12px 32px rgba(0, 0, 0, 0.55);
  --shadow-bar: 0 -2px 10px rgba(0, 0, 0, 0.4);
  --c-overlay: rgba(0, 0, 0, 0.65);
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
  -moz-osx-font-smoothing: grayscale;
  caret-color: var(--c-brand);
}
::selection { background: var(--c-accent-soft); color: var(--c-accent-text); }
:focus-visible { outline: 2px solid var(--c-brand); outline-offset: 2px; }
a { color: inherit; text-underline-offset: 0.2em; }
p { text-wrap: pretty; }
h1, h2, h3 { text-wrap: balance; }
.mono-num { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.app-shell { display: flex; flex-direction: column; min-height: 100vh; background: var(--c-page-bg); }
.skip-link {
  position: absolute;
  left: -9999px;
  top: 0.5rem;
  z-index: 200;
  padding: 0.5rem 0.875rem;
  background: var(--c-accent-bg);
  color: var(--c-white);
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: var(--radius-sm);
  text-decoration: none;
}
.skip-link:focus { left: 0.75rem; }
.sub-back {
  display: inline-block;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--c-text-muted);
  text-decoration: none;
  margin-bottom: 0.5rem;
}
.sub-back:hover { color: var(--c-text); text-decoration: underline; }
.site-footer {
  border-top: 1px solid var(--c-border);
  background: var(--c-surface-subtle);
  margin-top: auto;
}
.site-footer-inner {
  width: 100%;
  max-width: 72rem;
  margin: 0 auto;
  padding: 1rem var(--space-page-inline);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem 1rem;
  font-size: 0.8125rem;
  color: var(--c-text-faint);
}
.site-footer-inner a { color: var(--c-text-muted); text-decoration: none; font-weight: 500; }
.site-footer-inner a:hover { color: var(--c-accent-text); text-decoration: underline; }
.footer-links { display: inline-flex; flex-wrap: wrap; gap: 1rem; align-items: center; }
.app-header { padding: 0; }

.site-nav {
  background: var(--c-surface);
  color: var(--c-text);
  border-bottom: 1px solid var(--c-border);
  position: sticky;
  top: 0;
  z-index: 30;
}
.site-nav .nav-inner {
  width: 100%;
  max-width: 72rem;
  margin: 0 auto;
  padding: 0 var(--space-page-inline);
  min-height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.site-nav .nav-left {
  display: flex;
  align-items: center;
  gap: 2rem;
  min-width: 0;
}
.site-nav .brand-group {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  flex-shrink: 0;
}
.site-nav .brand-mark {
  display: block;
  color: var(--c-brand);
  flex-shrink: 0;
}
.site-nav .brand {
  display: block;
  font-weight: 700;
  font-size: 0.9375rem;
  letter-spacing: -0.015em;
  color: var(--c-text);
  text-decoration: none;
}
.site-nav .links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
}
.site-nav .links a {
  display: inline-flex;
  align-items: center;
  padding: 0.4375rem 0.75rem;
  border-radius: var(--radius-sm);
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--c-text-muted);
  text-decoration: none;
  transition: background 150ms ease, color 150ms ease;
}
.site-nav .links a:hover {
  color: var(--c-text);
  background: var(--c-surface-hover);
}
.site-nav .links a.active {
  background: var(--c-accent-soft);
  color: var(--c-accent-text);
  font-weight: 600;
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
  background: var(--c-surface);
  color: var(--c-text-muted);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 150ms ease, color 150ms ease, border-color 150ms ease;
}
.theme-toggle:hover {
  background: var(--c-surface-hover);
  color: var(--c-text);
  border-color: var(--c-border-strong);
}
.theme-toggle .icon-moon { display: none; }
:root.dark .theme-toggle .icon-sun { display: none; }
:root.dark .theme-toggle .icon-moon { display: inline-flex; }
.theme-toggle .icon-sun { display: inline-flex; }

.header-band {
  background: transparent;
}
.header-band-inner {
  width: 100%;
  max-width: 72rem;
  margin: 0 auto;
  padding: 2rem var(--space-page-inline) 0.5rem;
}
.page-header h1, .hero h1 {
  font-size: 1.625rem;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.2;
  color: var(--c-text);
}
.page-header .subtitle, .hero .subtitle {
  color: var(--c-text-muted);
  font-size: 0.9375rem;
  margin-top: 0.375rem;
  max-width: 66ch;
}

.page { flex: 1; padding: 1.25rem var(--space-page-inline) 3.5rem; color: var(--c-text); }
.page-content { container-type: inline-size; container-name: page; width: 100%; max-width: 72rem; margin: 0 auto; }
.stack { display: flex; flex-direction: column; gap: var(--stack-gap, 1.25rem); }
.readable { width: 100%; margin-inline: auto; }
.prose { max-width: 68ch; }
.split-view { display: flex; flex-direction: column; gap: 1.5rem; }
.split-view > * { flex: 1; min-width: 0; }
.action-bar {
  position: sticky;
  bottom: 0;
  background: color-mix(in srgb, var(--c-page-bg) 92%, transparent);
  backdrop-filter: blur(8px);
  padding: 0.75rem var(--space-page-inline);
  z-index: 10;
  border-top: 1px solid var(--c-border);
}
@container page (min-width: 54rem) {
  .split-view { flex-direction: row; align-items: flex-start; }
  .action-bar { position: static; background: none; backdrop-filter: none; padding: 0; border: none; }
}
.bottom-sheet {
  position: fixed;
  inset: auto 0 0 0;
  background: var(--c-surface);
  border-top: 1px solid var(--c-border);
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  padding: 1.5rem;
  max-height: 85vh;
  overflow-y: auto;
  z-index: 100;
  box-shadow: var(--shadow-sheet);
  transform: translateY(100%);
  visibility: hidden;
  pointer-events: none;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 220ms;
}
.bottom-sheet.open {
  transform: translateY(0);
  visibility: visible;
  pointer-events: auto;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0s;
}
.bottom-sheet-overlay {
  position: fixed;
  inset: 0;
  background: var(--c-overlay);
  backdrop-filter: blur(2px);
  z-index: 99;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity 200ms ease-out, visibility 0s linear 200ms;
}
.bottom-sheet-overlay.open {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transition: opacity 200ms ease-out, visibility 0s linear 0s;
}
@container page (min-width: 64rem) {
  .bottom-sheet, .bottom-sheet-overlay { display: none !important; }
}

/* Summary metric cards */
.pass-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 0.875rem;
  margin-bottom: 1.5rem;
}
.pass-seg {
  padding: 1rem 1.125rem;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
}
.pass-seg.pass-dark {
  background: var(--c-accent-soft);
  border-color: var(--c-accent-border);
}
.pass-seg.pass-dark .pass-label { color: var(--c-accent-text); }
.pass-seg.pass-dark .pass-val { color: var(--c-text); }
.pass-seg.pass-dark .pass-sub { color: var(--c-text-muted); }
.pass-label {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--c-text-faint);
  margin-bottom: 0.375rem;
}
.pass-val {
  font-size: 1.375rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--c-text);
  line-height: 1.2;
}
.pass-val.accent-alert { color: var(--c-consider); }
.pass-val.accent-apply { color: var(--c-apply); }
.pass-val.accent-danger { color: var(--c-danger); }
.pass-sub {
  font-size: 0.8125rem;
  color: var(--c-text-faint);
  margin-top: 0.25rem;
}
.pass-link {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--c-accent-text);
  text-decoration: none;
  margin-top: 0.5rem;
}
.pass-link:hover { text-decoration: underline; }

/* Inline alert & toast primitives */
.inline-alert {
  padding: 0.75rem 1rem;
  border-radius: var(--radius-md);
  font-size: 0.875rem;
  font-weight: 500;
  background: var(--c-danger-bg);
  color: var(--c-danger);
  border: 1px solid var(--c-danger-border);
  margin-bottom: 1rem;
}
.toast-bar {
  position: fixed;
  bottom: 1.25rem;
  right: 1.25rem;
  z-index: 120;
  display: flex;
  align-items: center;
  gap: 0.875rem;
  padding: 0.75rem 1rem;
  background: var(--c-text);
  color: var(--c-surface);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  font-size: 0.875rem;
  font-weight: 500;
}
.toast-bar button {
  width: auto;
  min-height: 32px;
  margin: 0;
  padding: 0.25rem 0.625rem;
  background: var(--c-accent-bg);
  color: var(--c-white);
  border: none;
  border-radius: var(--radius-sm);
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
}

@media (max-width: 720px) {
  .site-nav .nav-inner { flex-wrap: wrap; padding-top: 0.5rem; padding-bottom: 0.5rem; gap: 0.5rem 1rem; }
  .site-nav .nav-left { display: contents; }
  .site-nav .links {
    order: 3;
    width: 100%;
    flex-wrap: nowrap;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    gap: 0.25rem;
    border-top: 1px solid var(--c-border);
    padding-top: 0.375rem;
  }
  .site-nav .links::-webkit-scrollbar { display: none; }
  .site-nav .links a { padding: 0.5rem 0.625rem; min-height: 44px; font-size: 0.875rem; white-space: nowrap; flex-shrink: 0; }
  .theme-toggle { width: 44px; height: 44px; min-height: 44px; }
  .header-band-inner { padding-top: 1.375rem; }
  .pass-strip { grid-template-columns: repeat(2, 1fr); }
  .pass-strip > .pass-seg:last-child:nth-child(odd) { grid-column: 1 / -1; }
}
@media (max-width: 480px) {
  .site-nav .links { gap: 0.125rem; justify-content: space-between; }
  .site-nav .links a { padding: 0.5rem 0.4375rem; font-size: 0.8125rem; }
}
@media (pointer: coarse) {
  .theme-toggle { width: 44px; height: 44px; min-height: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  .bottom-sheet {
    transform: none;
    opacity: 0;
    transition: opacity 120ms ease, visibility 0s linear 120ms;
  }
  .bottom-sheet.open {
    opacity: 1;
    transition: opacity 120ms ease, visibility 0s linear 0s;
  }
  .bottom-sheet-overlay {
    transition: opacity 120ms ease, visibility 0s linear 120ms;
  }
  .bottom-sheet-overlay.open {
    transition: opacity 120ms ease, visibility 0s linear 0s;
  }
}
`
