---
name: Provena Web — Quiet Workspace
description: Calm, high-clarity personal career workspace design system for attention-preserving market observation and triage.
colors:
  page-bg: "#f8fafc"
  surface: "#ffffff"
  surface-hover: "#f1f5f9"
  surface-subtle: "#f8fafc"
  ink-primary: "#0f172a"
  ink-muted: "#475569"
  ink-faint: "#64748b"
  border-hairline: "#e2e8f0"
  border-strong: "#cbd5e1"
  indigo-brand: "#4f46e5"
  indigo-hover: "#4338ca"
  indigo-soft: "#eef2ff"
  indigo-border: "#c7d2fe"
  verdict-apply: "#047857"
  verdict-apply-bg: "#ecfdf5"
  verdict-apply-border: "#a7f3d0"
  verdict-consider: "#b45309"
  verdict-consider-bg: "#fffbeb"
  verdict-consider-border: "#fde68a"
  verdict-abstain: "#6d28d9"
  verdict-abstain-bg: "#f5f3ff"
  verdict-abstain-border: "#ddd6fe"
  verdict-danger: "#be123c"
  verdict-danger-bg: "#fff1f2"
  verdict-danger-border: "#fecdd3"
  dark-page-bg: "#0b0f19"
  dark-surface: "#111827"
  dark-surface-hover: "#1a2234"
  dark-surface-subtle: "#0f1624"
  dark-ink-primary: "#f8fafc"
  dark-ink-muted: "#94a3b8"
  dark-ink-faint: "#64748b"
  dark-border: "#1e293b"
  dark-border-strong: "#334155"
  dark-indigo-brand: "#6366f1"
  dark-indigo-hover: "#818cf8"
  dark-indigo-soft: "rgba(99, 102, 241, 0.14)"
  dark-indigo-border: "rgba(129, 140, 248, 0.32)"
  dark-indigo-text: "#a5b4fc"
  dark-verdict-apply: "#34d399"
  dark-verdict-apply-bg: "rgba(16, 185, 129, 0.14)"
  dark-verdict-apply-border: "rgba(52, 211, 153, 0.3)"
  dark-verdict-consider: "#fbbf24"
  dark-verdict-consider-bg: "rgba(245, 158, 11, 0.14)"
  dark-verdict-consider-border: "rgba(251, 191, 36, 0.3)"
  dark-verdict-abstain: "#c4b5fd"
  dark-verdict-abstain-bg: "rgba(139, 92, 246, 0.14)"
  dark-verdict-abstain-border: "rgba(196, 181, 253, 0.3)"
  dark-verdict-danger: "#fb7185"
  dark-verdict-danger-bg: "rgba(244, 63, 94, 0.14)"
  dark-verdict-danger-border: "rgba(251, 113, 133, 0.3)"
typography:
  page-title:
    fontFamily: "'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  stat-value:
    fontFamily: "'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  chapter-role:
    fontFamily: "'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  brand-wordmark:
    fontFamily: "'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.015em"
  body:
    fontFamily: "'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  ui-control:
    fontFamily: "'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "0em"
  section-heading:
    fontFamily: "'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  label:
    fontFamily: "'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
  table-header:
    fontFamily: "'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0em"
  mono-data:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
    fontFeature: "tnum"
  badge-label:
    fontFamily: "'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "0.04em"
rounded:
  sm: "6px"
  md: "10px"
  lg: "12px"
  sheet: "16px 16px 0 0"
  pill: "9999px"
spacing:
  xs: "0.375rem"
  sm: "0.625rem"
  md: "0.875rem"
  lg: "1.25rem"
  xl: "1.5rem"
  page-inline: "clamp(1rem, 3vw, 2.25rem)"
  page-bottom: "3.5rem"
components:
  site-nav:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    height: "60px"
    padding: "0 clamp(1rem, 3vw, 2.25rem)"
  nav-link-active:
    backgroundColor: "{colors.indigo-soft}"
    textColor: "{colors.indigo-hover}"
    typography: "{typography.ui-control}"
    rounded: "{rounded.sm}"
    padding: "0.4375rem 0.75rem"
  theme-toggle:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.sm}"
    size: "36px"
  stat-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "1rem 1.125rem"
  stat-card-highlight:
    backgroundColor: "{colors.indigo-soft}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "1rem 1.125rem"
  button-primary:
    backgroundColor: "{colors.indigo-brand}"
    textColor: "{colors.surface}"
    typography: "{typography.ui-control}"
    rounded: "{rounded.sm}"
    padding: "0.5625rem 1rem"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.indigo-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0.375rem 0.75rem"
    height: "32px"
  tab-button:
    backgroundColor: "transparent"
    textColor: "{colors.ink-muted}"
    typography: "{typography.ui-control}"
    rounded: "{rounded.sm}"
    padding: "0.4375rem 0.875rem"
  tab-button-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.ui-control}"
    rounded: "{rounded.sm}"
    padding: "0.5625rem 0.75rem"
    height: "40px"
  badge-apply:
    backgroundColor: "{colors.verdict-apply-bg}"
    textColor: "{colors.verdict-apply}"
    typography: "{typography.badge-label}"
    rounded: "{rounded.pill}"
    padding: "0.3rem 0.65rem"
  badge-consider:
    backgroundColor: "{colors.verdict-consider-bg}"
    textColor: "{colors.verdict-consider}"
    typography: "{typography.badge-label}"
    rounded: "{rounded.pill}"
    padding: "0.3rem 0.65rem"
  badge-abstain:
    backgroundColor: "{colors.verdict-abstain-bg}"
    textColor: "{colors.verdict-abstain}"
    typography: "{typography.badge-label}"
    rounded: "{rounded.pill}"
    padding: "0.3rem 0.65rem"
  badge-skip:
    backgroundColor: "{colors.verdict-danger-bg}"
    textColor: "{colors.verdict-danger}"
    typography: "{typography.badge-label}"
    rounded: "{rounded.pill}"
    padding: "0.3rem 0.65rem"
  tag-new:
    backgroundColor: "{colors.indigo-soft}"
    textColor: "{colors.indigo-hover}"
    rounded: "{rounded.pill}"
    padding: "0.125rem 0.5rem"
---

# Design System: Provena Web — Quiet Workspace

<!-- impeccable:design-map -->
Name: Provena Web — Quiet Workspace
Colors: primary: indigo-brand #4f46e5; primary: indigo-soft #eef2ff; neutral: page-bg #f8fafc; neutral: surface #ffffff; neutral: ink-primary #0f172a; secondary: verdict-apply #047857; secondary: verdict-consider #b45309; secondary: verdict-abstain #6d28d9; secondary: verdict-danger #be123c (+42 more in the sidecar)
Fonts: Figtree (page-title, stat-value, chapter-role, brand-wordmark, body, ui-control, section-heading, label, table-header, badge-label); JetBrains Mono (mono-data — strictly numerals, scores, dates, URLs, traces)
Type sizes: page-title 1.625rem, stat-value 1.375rem, chapter-role 1.25rem, brand-wordmark 0.9375rem, body 0.9375rem, ui-control 0.875rem, section-heading 0.875rem, label 0.8125rem (+3 more in the frontmatter)
Spacing: xs 0.375rem, sm 0.625rem, md 0.875rem, lg 1.25rem, xl 1.5rem, page-inline clamp(1rem, 3vw, 2.25rem), page-bottom 3.5rem
Radius: sm 6px, md 10px, lg 12px, sheet 16px 16px 0 0, pill 9999px
North Star: "The Quiet Workspace"
Elevation:
- Subtle Card Lift (--shadow-xs): 0 1px 2px rgba(15, 23, 42, 0.04)
- Primary Anchor Lift (--shadow-sm): 0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)
- Document Paper Lift (--shadow-md): 0 4px 12px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04)
- Bottom Sheet Drawer: 0 -12px 32px rgba(15, 23, 42, 0.16)
- The Hairline-Plus-Whisper Rule.
Don't:
- Don't reintroduce Gate Board chrome—no matte black sticky headers, signal-yellow fills, dashed internal ticket dividers, or uppercase monospace section headings.
- Don't use decorative gradients, marketing hero illustrations, or competing accent hues outside indigo and the four semantic verdict channels.
- Don't highlight zero-count pills, decided rows, or idle states in indigo; already-decided rows must recede (`opacity: 0.62`) and zero counts must stay neutral slate.
- Don't hardcode light-only colors inside route templates when a `--c-*` token exists (the sole intentional exception is `.cv-sheet`, which remains white paper `#ffffff` / `#111827` for print fidelity).
- Don't omit `font-variant-numeric: tabular-nums` on any numeric metric, score, count, or ISO date column.
Do:
- Do use `Figtree` for all headings, labels, navigation, buttons, and body copy, reserving `JetBrains Mono` (`tabular-nums`) strictly for numeric metrics, scores, dates, URLs, and code/trace blocks.
- Do reserve `--c-brand` / `--c-accent-soft` (`#4f46e5` / `#eef2ff`) for active route pills, primary buttons, `:focus-visible` outlines, non-zero attention counts, and unacknowledged `NEW` rows.
- Do frame every card with `1px solid var(--c-border)` plus `--shadow-xs` (`--shadow-sm` for primary anchors, `--shadow-md` for `.cv-sheet`), and use `1px solid var(--c-border-strong)` on interactive inputs and secondary buttons.
- Do maintain full light and dark parity exclusively through the `--c-*`, `--shadow-*`, and `--radius-*` custom properties in `src/shell.ts` so `THEME_INIT_SCRIPT` switches cleanly without flashes.
- (+1 more)
Components (8): Top Navigation Bar, Summary Metric Card Grid, Primary Button, Secondary Button, Segmented Tab Bar, Verdict & Status Pills, Text Input Field, Attention Inbox Ledger Card
Map: src/shell.ts
Full: .impeccable/design-full.md (read a section when you need its detail)
