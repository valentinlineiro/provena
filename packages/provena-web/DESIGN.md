---
name: Provena Web — Gate Board
description: High-contrast live gate board design system for attention-preserving career operations.
colors:
  gate-ink: "#0b0d10"
  gate-slate: "#1c2127"
  steel-muted: "#525860"
  steel-faint: "#636a73"
  panel-ground: "#e6e8eb"
  record-surface: "#ffffff"
  surface-alt: "#f3f5f8"
  rule-border: "#cdd2d9"
  rule-border-strong: "#9fa7b2"
  signal-yellow: "#ffd400"
  signal-yellow-hover: "#f0c800"
  signal-yellow-tint: "#fffbeb"
  signal-yellow-border: "#e5be00"
  signal-amber-text: "#855a00"
  signal-teal: "#0f766e"
  signal-teal-bg: "#e6f4f1"
  signal-teal-border: "#99d6cb"
  verdict-danger: "#b91c1c"
  verdict-danger-bg: "#fef2f2"
  verdict-danger-border: "#fecaca"
  verdict-abstain: "#5b21b6"
  verdict-abstain-bg: "#f3e8ff"
  verdict-abstain-border: "#ddd6fe"
  dark-record-surface: "#14181f"
  dark-border: "#2a303a"
  dark-border-strong: "#434c59"
  dark-text: "#f1f4f8"
  dark-steel-muted: "#a6afb9"
  dark-steel-faint: "#8a94a0"
  dark-alert-tint: "#24200e"
  dark-alert-border: "#6e5c0a"
  dark-apply: "#5eead4"
  dark-apply-bg: "#102b28"
  dark-apply-border: "#1e4d47"
  dark-danger: "#fca5a5"
  dark-danger-bg: "#2a1416"
  dark-danger-border: "#5c2228"
  dark-abstain: "#d8b4fe"
  dark-abstain-bg: "#241636"
  dark-abstain-border: "#4c2d73"
typography:
  page-title:
    fontFamily: "'Archivo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  chapter-role:
    fontFamily: "'Archivo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  pass-value:
    fontFamily: "'Archivo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  brand-wordmark:
    fontFamily: "'Archivo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.1em"
  body:
    fontFamily: "'Archivo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  table-cell:
    fontFamily: "'Archivo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  section-heading:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.08em"
  field-label:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.08em"
  mono-data:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0em"
    fontFeature: "tnum"
  badge-label:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.75rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "0.04em"
  micro-tag:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.625rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.06em"
rounded:
  tag: "2px"
  sm: "3px"
  md: "4px"
  sheet: "6px 6px 0 0"
spacing:
  xs: "0.375rem"
  sm: "0.625rem"
  md: "1rem"
  lg: "1.25rem"
  xl: "1.5rem"
  page-inline: "clamp(1rem, 3vw, 2.25rem)"
  page-bottom: "3rem"
components:
  site-nav:
    backgroundColor: "{colors.gate-ink}"
    textColor: "{colors.dark-text}"
    height: "56px"
    padding: "0 clamp(1rem, 3vw, 2.25rem)"
  theme-toggle:
    backgroundColor: "{colors.gate-slate}"
    textColor: "#d8dee6"
    rounded: "{rounded.sm}"
    size: "36px"
  pass-strip:
    backgroundColor: "{colors.record-surface}"
    textColor: "{colors.gate-ink}"
    rounded: "{rounded.md}"
    padding: "0.9375rem 1.125rem"
  pass-segment-dark:
    backgroundColor: "{colors.gate-ink}"
    textColor: "{colors.dark-text}"
    padding: "0.9375rem 1.125rem"
  button-primary:
    backgroundColor: "{colors.gate-ink}"
    textColor: "{colors.record-surface}"
    typography: "{typography.section-heading}"
    rounded: "{rounded.sm}"
    padding: "0.5625rem 1rem"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.gate-slate}"
  button-primary-dark:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.gate-ink}"
    typography: "{typography.section-heading}"
    rounded: "{rounded.sm}"
    padding: "0.5625rem 1rem"
    height: "40px"
  button-secondary:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.gate-ink}"
    typography: "{typography.section-heading}"
    rounded: "{rounded.sm}"
    padding: "0.375rem 0.75rem"
    height: "32px"
  tab-button:
    backgroundColor: "{colors.record-surface}"
    textColor: "{colors.steel-muted}"
    typography: "{typography.table-cell}"
    rounded: "{rounded.sm}"
    padding: "0.5625rem 0.9375rem"
  tab-button-active:
    backgroundColor: "{colors.gate-ink}"
    textColor: "{colors.record-surface}"
  input-field:
    backgroundColor: "{colors.record-surface}"
    textColor: "{colors.gate-ink}"
    typography: "{typography.table-cell}"
    rounded: "{rounded.sm}"
    padding: "0.5625rem 0.75rem"
    height: "40px"
  badge-apply:
    backgroundColor: "{colors.signal-teal-bg}"
    textColor: "{colors.signal-teal}"
    typography: "{typography.badge-label}"
    rounded: "{rounded.tag}"
    padding: "0.3rem 0.65rem"
  badge-consider:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.gate-ink}"
    typography: "{typography.badge-label}"
    rounded: "{rounded.tag}"
    padding: "0.3rem 0.65rem"
  badge-abstain:
    backgroundColor: "{colors.verdict-abstain-bg}"
    textColor: "{colors.verdict-abstain}"
    typography: "{typography.badge-label}"
    rounded: "{rounded.tag}"
    padding: "0.3rem 0.65rem"
  badge-skip:
    backgroundColor: "{colors.verdict-danger-bg}"
    textColor: "{colors.verdict-danger}"
    typography: "{typography.badge-label}"
    rounded: "{rounded.tag}"
    padding: "0.3rem 0.65rem"
  tag-attention:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.gate-ink}"
    typography: "{typography.micro-tag}"
    rounded: "{rounded.tag}"
    padding: "0.125rem 0.375rem"
---

# Design System: Provena Web — Gate Board

<!-- impeccable:design-map -->
Name: Provena Web — Gate Board
Colors: primary: gate-ink #0b0d10; secondary: signal-teal #0f766e; neutral: gate-slate #1c2127; primary: signal-yellow #ffd400; primary: signal-yellow-hover #f0c800 (+35 more in the sidecar)
Fonts: Archivo (page-title, chapter-role, pass-value, brand-wordmark, body, table-cell); JetBrains Mono (section-heading, field-label, mono-data, badge-label, micro-tag)
Type sizes: page-title 1.5rem, chapter-role 1.375rem, pass-value 1.25rem, brand-wordmark 0.9375rem, body 0.9375rem, table-cell 0.875rem, section-heading 0.75rem, field-label 0.6875rem (+3 more in the frontmatter)
Spacing: xs 0.375rem, sm 0.625rem, md 1rem, lg 1.25rem, xl 1.5rem, page-inline clamp(1rem, 3vw, 2.25rem), page-bottom 3rem
Radius: tag 2px, sm 3px, md 4px, sheet 6px 6px 0 0
North Star: "The Live Gate Board"
Elevation:
- Subtle Badge Lift: 0 1px 2px rgba(0, 0, 0, 0.05)
- Document Paper Sheet: 0 8px 24px rgba(11, 13, 16, 0.08)
- Bottom Sheet Drawer: 0 -8px 28px rgba(0, 0, 0, 0.22)
- The Border-Over-Shadow Rule.
Don't:
- Don't apply `box-shadow` to work panels, tables, or `.pass-strip` containers; rely on 1px borders and `#e6e8eb` vs `#ffffff` tonal separation.
- Don't use pill radii (`9999px`) or circular status dots; keep tags and status squares at `2px`, controls at `3px`, and panels at `4px`.
- Don't tint zero-count pills, decided rows, or decorative headers with `#ffd400`; idle states must recede into neutral steel (`#525860` / `#636a73`).
- Don't hardcode light-only text or background colors inside route templates when a `--c-*` or `--gb-*` semantic token exists (except intentional always-dark anchors like `.site-nav`, `.pass-dark`, and `.chapter`).
- Don't introduce decorative gradients, marketing hero illustrations, or competing accent hues outside the four semantic verdict channels.
Do:
- Do reserve `#ffd400` strictly for active route underlines, `:focus-visible` outlines, `NEW` / `STALE` / `CONSIDER` tags, non-zero attention counts, and dark-mode primary CTAs.
- Do use `JetBrains Mono` with `font-variant-numeric: tabular-nums` for every metric, score, date, percentage, and uppercase field label.
- Do separate internal segments of `.pass-strip`, `.chapter`, `.compass`, and `.market-banner` with `1px dashed var(--c-border-strong)` while framing outer containers with `1px solid var(--c-border)`.
- Do maintain full light and dark token parity via the `--gb-*` and `--c-*` custom properties in `src/shell.ts` so `THEME_INIT_SCRIPT` switches cleanly without flashes.
- (+1 more)
Components (7): Top Navigation Bar, Segmented Pass Strip, Primary Button, Secondary Button, Triage Tab Bar, Text Input Field, Opportunity Ledger Row
Map: src/shell.ts
Full: .impeccable/design-full.md (read a section when you need its detail)
