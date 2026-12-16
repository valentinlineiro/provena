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

## Overview

**Creative North Star: "The Quiet Workspace"**

Provena Web is a calm, razor-sharp personal career workspace built at the craft bar of Linear and Stripe Dashboard. Every route opens onto a cool-slate ground (`#f8fafc` light, `#0b0f19` dark) anchored by a sticky white top navigation bar, pure white cards framed by crisp 1px hairline borders (`#e2e8f0`), and restrained ambient shadows. Information that is handled, deterministic, or already decided recedes into neutral slate ink so only unacknowledged opportunities, active navigation, and primary actions draw the eye.

The system replaces the earlier high-contrast Gate Board chrome (matte black header, signal yellow, dashed perforations, uppercase monospace headings) with quiet neutral surfaces, `Inter` for clean UI hierarchy, and `JetBrains Mono` reserved strictly for tabular data, scores, timestamps, URLs, and trace output. It rejects noisy job-board feeds, decorative gradients, and visual clutter so a senior practitioner can complete a 2–5 minute check-in with minimal attention cost.

**Key Characteristics:**
- Sticky white top navigation bar (`60px` height) with a `24px` rounded-square indigo `P` brand mark, soft `#eef2ff` active route pills, and an outline SVG theme toggle.
- Four-column responsive summary metric card grid (`.pass-strip`) with pure white `#ffffff` cards, `10px` radius, `1px` hairline borders, and subtle `--shadow-xs` elevation.
- Restrained indigo accent (`#4f46e5` light, `#6366f1` / `#818cf8` dark) reserved for active navigation, primary CTAs, focus rings, and unacknowledged `NEW` rows and counts.
- Four distinct semantic verdict channels (Emerald `APPLY`, Amber `CONSIDER`, Violet `ABSTAIN`, Rose `SKIP`) rendered as soft-tinted pill badges with matching 1px borders.
- Clean `Inter` UI typography paired with `JetBrains Mono` strictly for tabular numerals, coverage scores, ISO dates, source URLs, and code/JSON projections.
- Full light and dark theme parity persisted via `localStorage` (`provena-theme`) with zero pre-paint flash (`THEME_INIT_SCRIPT`).

## Colors

A quiet, high-legibility cool-slate neutral palette with one restrained indigo action accent and four distinct semantic verdict channels, mirrored with tuned translucent tints in dark mode.

### Primary
- **Restrained Indigo** (`#4f46e5`, `--c-brand` / `--c-accent-bg`): Primary CTA buttons, brand mark fill, `:focus-visible` outlines, caret color, and active non-zero attention count pills.
- **Indigo Deep** (`#4338ca`, `--c-accent-bg-hover` / `--c-accent-text`): Primary button hover state, active navigation link text, inline action links, and `NEW` tag text.
- **Indigo Soft Tint** (`#eef2ff`, `--c-accent-soft`): Active navigation pill background, highlighted summary card (`.pass-dark`), unacknowledged `.opp-row-new` row highlight, `NEW` tag fill, and `::selection` highlight.
- **Indigo Border** (`#c7d2fe`, `--c-accent-border`): 1px framing for `.pass-dark` cards, `.canonical-badge`, and `.new-tag`.
- **Dark Indigo** (`#6366f1` base, `#818cf8` hover, `#a5b4fc` text, `rgba(99, 102, 241, 0.14)` soft tint, `rgba(129, 140, 248, 0.32)` border): Dark-mode action and highlight equivalents (built `#6366f1` base with `#818cf8` hover for strong button contrast against `#ffffff` labels).

### Secondary (Semantic Verdicts)
- **Emerald Apply** (`#047857` text, `#ecfdf5` tint, `#a7f3d0` border; dark: `#34d399`, `rgba(16, 185, 129, 0.14)`, `rgba(52, 211, 153, 0.3)`): `strong-candidate` / `APPLY` verdicts, `interested` status, active source status pills, ready compass dot, and clipboard copy confirmation.
- **Amber Consider** (`#b45309` text, `#fffbeb` tint, `#fde68a` border; dark: `#fbbf24`, `rgba(245, 158, 11, 0.14)`, `rgba(251, 191, 36, 0.3)`): `consider` verdicts, `STALE` application rows and tags, warning compass dot, and `/cv` warning notices.
- **Violet Abstain** (`#6d28d9` text, `#f5f3ff` tint, `#ddd6fe` border; dark: `#c4b5fd`, `rgba(139, 92, 246, 0.14)`, `rgba(196, 181, 253, 0.3)`): `abstain` deterministic verdict badges where evidence coverage is insufficient.
- **Rose Skip** (`#be123c` text, `#fff1f2` tint, `#fecdd3` border; dark: `#fb7185`, `rgba(244, 63, 94, 0.14)`, `rgba(251, 113, 133, 0.3)`): `skip` verdicts and negative metric accents.

### Neutral
- **Cool Slate Ground** (`#f8fafc`, `--c-page-bg`; dark: `#0b0f19`): Workspace canvas behind all elevated cards and tables.
- **Pure White Surface** (`#ffffff`, `--c-surface`; dark: `#111827`): Elevated cards, sticky top nav, tables, inputs, and secondary buttons.
- **Slate Hover** (`#f1f5f9`, `--c-surface-hover`; dark: `#1a2234`): Interactive hover background for nav links, secondary buttons, neutral pills, and capability tags.
- **Subtle Panel Tint** (`#f8fafc`, `--c-surface-subtle`; dark: `#0f1624`): Table headers (`th`), card footers (`.chapter-foot`, `.market-banner .header`, `.inbox-card-header`), row hover washes, and trace/pre blocks.
- **Deep Slate Ink** (`#0f172a`, `--c-text`; dark: `#f8fafc`): Headings, metric values, primary table titles, and active tab labels.
- **Slate Muted** (`#475569`, `--c-text-muted`; dark: `#94a3b8`): Subtitles, body copy, inactive nav/tab labels, and secondary metadata.
- **Slate Faint** (`#64748b`, `--c-text-faint`; dark: `#64748b`): Metric labels, table headers, timestamps, URLs, and dismissed badges.
- **Hairline Border** (`#e2e8f0`, `--c-border`; dark: `#1e293b`): Card frames, table row dividers, section dividers, and sticky nav bottom border.
- **Control Border** (`#cbd5e1`, `--c-border-strong`; dark: `#334155`): Form inputs, selects, textareas, and secondary buttons requiring stronger affordance.

### Named Rules
**The Indigo Attention Rule.** Indigo (`#4f46e5` / `#eef2ff`) is reserved for active navigation, primary actions, focus rings, and unacknowledged `NEW` attention items; decided or zero-count states must recede into neutral slate (`#475569` / `#f1f5f9`) so live decisions stand out immediately.

**The Four-Verdict Chromatic Separation Rule.** Protocol v1 deterministic outcomes map one-to-one to four soft-tinted hue families—Emerald for `strong-candidate`/`APPLY`, Amber for `consider`, Violet for `abstain`, and Rose for `skip`—never reusing verdict colors for generic navigation or decorative chrome.

## Typography

**UI & Body Font:** `Inter` (`'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`, weights 400–800) carries all navigation, headings, prose, form labels, and controls with tight negative tracking on headings and clean sentence-case labels.

**Data & Telemetry Font:** `JetBrains Mono` (`'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`, weights 400–600) is used strictly for tabular numerals, coverage scores, timestamps, ISO dates, source URLs, evaluation traces, and JSON/Markdown projections—never for prose headings or button labels.

### Hierarchy
- **Page Title** (`700`, `1.625rem`, `1.2` line-height, `-0.025em` tracking, `text-wrap: balance`): Route `h1` headings inside `.header-band`, paired with `0.9375rem` muted subtitles capped at `66ch`.
- **Stat Value** (`700`, `1.375rem`, `1.2` line-height, `-0.02em` tracking, `tabular-nums`): Primary numeric readouts inside `.pass-val` and `.market-banner .stat-val`.
- **Chapter Role** (`700`, `1.25rem`, `1.25` line-height, `-0.02em` tracking): Current role heading inside `.chapter` on `/`.
- **Brand Wordmark** (`700`, `0.9375rem`, `1` line-height, `-0.015em` tracking): Sentence-case `Provena` wordmark in `.site-nav`.
- **Body** (`400`, `0.9375rem`, `1.5` line-height, `68ch` max measure): Subtitles, Career Compass narratives, and capture text.
- **UI Control & Table Cell** (`500`–`600`, `0.875rem`, `1.5` line-height): Navigation links, tabs, form inputs, primary buttons (`600`), and table cells.
- **Section Heading** (`600`, `0.875rem`, `1.4` line-height, `-0.01em` tracking): Muted `h2` section titles on `/`.
- **Label & Meta** (`500`, `0.8125rem`, `1.4` line-height): `.pass-label`, `.pass-sub`, form `label`, `.kit-label`, `.opp-meta`, and compact secondary buttons.
- **Table Header** (`600`, `0.75rem`, `1.3` line-height): Sentence-case `th` headers in `.opp-table`, `.sources-table`, and `.app-table`.
- **Mono Data** (`JetBrains Mono`, `500`–`600`, `0.75rem`–`0.875rem`, `tabular-nums`): Opportunity fit/coverage columns (`.opp-table td:nth-child(3..5)`), `.count-pill`, `.source-num`, `.source-url`, `.date-cell`, `.experience .dates`, `.capture time`, `.card .trace`, and `pre` output.
- **Badge Label** (`800`, `0.75rem`, `1.2` line-height, `0.04em` tracking, uppercase): Protocol v1 verdict pills (`.badge`); inline `.new-tag` and `.stale-tag` use `600`, `0.6875rem`.

### Named Rules
**The Mono-for-Data-Only Rule.** `JetBrains Mono` with `font-variant-numeric: tabular-nums` is restricted to machine data—scores, counts, percentages, dates, URLs, and traces—while all headings, labels, navigation, and buttons stay in `Inter`.

## Layout

All routes share a centered `72rem` (`1152px`) container (`.nav-inner`, `.header-band-inner`, `.page-content`) with fluid inline padding (`clamp(1rem, 3vw, 2.25rem)`) and `3.5rem` bottom breathing room.

- **Container Queries:** `.page-content` establishes `container-type: inline-size; container-name: page;`. `.split-view` switches from vertical stack to horizontal row at `@container page (min-width: 54rem)`. `/cv` shows its `340px` `.cv-workspace-sidebar` at `@container page (min-width: 64rem)` and swaps to a sticky `.action-bar` + `.bottom-sheet` below `63.9375rem`. `.opp-table` hides secondary numeric columns (3–5) below `40rem` container width (and `640px` viewport).
- **Responsive Viewport Rules:** Below `720px`, `.site-nav` moves `.links` into a horizontally scrollable second row with a `1px` top border, and `.pass-strip` collapses to a 2-column grid. Below `44rem`, `.kit-field` stacks vertically.
- **Spacing Rhythm:** `0.375rem` tight control gaps, `0.625rem` form/action clusters, `0.875rem` metric card grid gap, `1.25rem` default `.stack` gap and card padding, `1.5rem` split-view and section spacing.
- **Print Support:** `/cv` hides `.app-header`, `.site-nav`, `.cv-action-bar`, `.cv-workspace-sidebar`, and `.bottom-sheet` under `@media print`, rendering `.cv-sheet` edge-to-edge without border or shadow.

## Elevation & Depth

Cards lift gently off the cool-slate `#f8fafc` ground through a combination of crisp 1px hairline borders (`#e2e8f0`) and soft, low-opacity ambient shadows—never heavy drop shadows or flat-only starkness.

### Shadow Vocabulary
- **Subtle Card Lift (`--shadow-xs`)**: `0 1px 2px rgba(15, 23, 42, 0.04)` (dark: `0 1px 2px rgba(0, 0, 0, 0.25)`) — Default elevation for metric cards (`.pass-seg`), ledger cards (`.inbox-card`, `.sources-ledger`, `.table-wrap`, `.kit-panel`), forms, `.header-btn`, and active `.tab-btn`.
- **Primary Anchor Lift (`--shadow-sm`)**: `0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)` (dark: `0 1px 3px rgba(0, 0, 0, 0.35)`) — Slightly elevated hero/anchor card (`.chapter` on `/`).
- **Document Paper Lift (`--shadow-md`)**: `0 4px 12px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04)` (dark: `0 8px 24px rgba(0, 0, 0, 0.45)`) — Printable `.cv-sheet` preview on `/cv` (intentionally white `#ffffff` with `#111827` ink in both themes).
- **Bottom Sheet Drawer**: `0 -12px 32px rgba(15, 23, 42, 0.16)` over an `rgba(15, 23, 42, 0.45)` backdrop with `backdrop-filter: blur(2px)` — Mobile `/cv` Projection Settings drawer.

### Named Rules
**The Hairline-Plus-Whisper Rule.** Every card surface combines a `1px solid var(--c-border)` hairline border with `--shadow-xs` (or `--shadow-sm` for primary anchors) so boundaries stay razor-sharp in both light and dark themes without muddy elevation.

## Shapes

A tiered, restrained corner-radius scale separates small interactive controls from nested items, primary containers, and semantic pills:

- **Controls (`--radius-sm`, `6px`):** Buttons, nav links, theme toggle, tab buttons, form inputs, selects, textareas, `.trace` boxes, and `pre` blocks.
- **Secondary Cards (`--radius-md`, `10px`):** `.pass-seg` metric cards, `.experience` items, `.capture` notes, `.cv-sheet`, `.canonical-banner`, and `.ok` status banners.
- **Primary Containers (`--radius-lg`, `12px`):** `.inbox-card`, `.chapter`, `.compass`, `.market-banner`, `.composer`, `.eval-panel`, `.card`, `.sources-ledger`, `.sync-bar`, `.table-wrap`, `.add-form`, `.kit-panel`, and `.cv-workspace-sidebar`.
- **Bottom Sheet (`16px 16px 0 0`):** Top corners of `.bottom-sheet` mobile drawer.
- **Pills & Status Indicators (`--radius-pill`, `9999px`):** Verdict `.badge` chips, `.count-pill`, `.new-tag`, `.stale-tag`, `.status-pill`, `.status-dot`, `.tag` capability chips, `.quick button`, and `.compass .status::before` / `.market-banner .pulse` dots.

## Components

### Top Navigation Bar (`.site-nav`)
A sticky, full-width white header (`60px` min-height, `border-bottom: 1px solid var(--c-border)`, `z-index: 30`) that stays calm and unobtrusive above every route.
- **Anatomy:** Left group pairs the `24px × 24px` rounded-square (`rx="6"`) indigo `P` brand mark and `Provena` wordmark with 5 route links (`Story`, `Identity`, `Sources`, `Inbox`, `Applications`); right side holds the `36px × 36px` outline SVG theme toggle.
- **States:** Inactive links use `--c-text-muted` (`#475569`); hover shifts to `--c-surface-hover` (`#f1f5f9`) and `--c-text`; active route renders as a soft indigo pill (`--c-accent-soft` `#eef2ff` fill, `--c-accent-text` `#4338ca` text, weight `600`, `6px` radius). `:focus-visible` shows a `2px solid var(--c-brand)` outline (`2px` offset).

### Summary Metric Card Grid (`.pass-strip`)
A 4-column responsive grid (`grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr))`, `0.875rem` gap) surfacing calm route telemetry above the fold.
- **Anatomy:** Each `.pass-seg` card uses `--c-surface`, `1px solid var(--c-border)`, `10px` radius, `--shadow-xs`, and `1rem 1.125rem` padding with a `0.8125rem` faint label, `1.375rem` bold tabular value, and `0.8125rem` muted caption.
- **Variants:** `.pass-seg.pass-dark` (highlighted downstream action card) uses `--c-accent-soft` fill and `--c-accent-border` with an indigo `.pass-link` CTA. Value modifiers: `.accent-apply` (`--c-apply`), `.accent-alert` (`--c-consider`), `.accent-danger` (`--c-danger`).

### Primary Button (`.btn-primary`, `.header-btn.primary`, `#copy-all`, form submit)
A crisp indigo action button for primary route commitments (`+ Connect Source`, `Add application`, `Evaluate`, `Copy all`).
- **Shape & Color:** `6px` radius, `40px` min-height (`38px` in compact headers, `44px` full-width in forms), `0.5625rem 1rem` padding, `--c-accent-bg` (`#4f46e5`) fill, `--c-white` text, `0.875rem` weight `600` `Inter`.
- **States:** Hover deepens to `--c-accent-bg-hover` (`#4338ca`, dark `#818cf8`) over `140ms ease`; focus uses `2px solid var(--c-brand)`.

### Secondary Button (`.btn-sync`, `.kit-copy`, `.header-btn`, `.btn-group button`)
A quiet bordered button for table actions, clipboard copies, and triage controls (`Interested`, `Dismiss`, `Inspect`, `Sync`).
- **Shape & Color:** `6px` radius, `32px` min-height (`38px` for `.header-btn`), `0.375rem 0.75rem` padding, `--c-surface` background, `1px solid var(--c-border-strong)`, `--c-text`, `0.8125rem` weight `500`.
- **States:** Hover tints to `--c-surface-hover` with `--c-text-faint` border. `.btn-group button.active` fills with `--c-accent-bg` and `--c-white`. `.kit-copy.copied` transitions to emerald (`--c-apply-bg` / `--c-apply-border` / `--c-apply`).

### Segmented Tab Bar (`.inbox-card-header` + `.tabs`)
A horizontally scrollable tab strip housed inside the subtle `#f8fafc` header of `.inbox-card` for semantic Attention Inbox filtering (`Needs Attention`, `Worth Considering`, `Unresolved`, `Decided`).
- **Anatomy:** `.tab-btn` uses `0.4375rem 0.875rem` padding, `6px` radius, `0.875rem` weight `500`, transparent background, paired with a monospace tabular `.count-pill` (`9999px` radius).
- **States:** Hover darkens text to `--c-text`; `.tab-btn.active` lifts onto `--c-surface` with `1px solid var(--c-border)` and `--shadow-xs`. `.count-pill.has-items` illuminates in `--c-accent-bg` with `--c-white` text; zero/passive counts stay neutral `--c-surface-hover`.

### Verdict & Status Pills (`.badge`, `.new-tag`, `.stale-tag`, `.status-pill`)
Pill-shaped (`9999px` radius) semantic tokens communicating deterministic Protocol v1 verdicts and live attention cues without visual noise.
- **Verdicts (`.badge`):** `0.3rem 0.65rem` padding, `0.75rem` weight `800` uppercase, `0.04em` tracking, soft-tinted background + matching 1px border across `.strong-candidate`, `.consider`, `.abstain`, `.skip`, `.interested`, `.applied` (solid indigo), and `.dismissed` (neutral).
- **Inline Cues:** `.new-tag` (`--c-accent-soft` / `--c-accent-text` / `--c-accent-border`), `.stale-tag` (`--c-consider-bg` / `--c-consider` / `--c-consider-border`), and `.status-pill` (`--c-apply-bg` with a `6px` circular `.status-dot`).

### Form Inputs & Selects (`input`, `select`, `textarea`)
Clean, accessible fields with stronger control borders (`--c-border-strong`) so interactive targets separate clearly from `--c-border` card frames.
- **Shape & Color:** `6px` radius, `40px` min-height (`34px` inside dense application table cells, `44px` on `/evaluate` URL bar), `0.5625rem 0.75rem` padding, `--c-surface` background, `--c-text`, `0.875rem` `Inter`, paired with `0.8125rem` weight `500` labels.

### Attention Inbox Ledger Card (`.inbox-card` + `.opp-table`)
The signature workspace container pairing the `.tabs` header with a scannable tabular opportunity ledger (`12px` radius, `1px solid var(--c-border)`, `--shadow-xs`).
- **Anatomy:** `th` uses `--c-surface-subtle` background and `0.75rem` weight `600` `--c-text-faint` text; columns 3–5 (`Prof Fit`, `Pers Fit`, `Evidence`) render in `JetBrains Mono` with `tabular-nums`.
- **Row States:** Hover applies `--c-surface-subtle`; unacknowledged `.opp-row-new` rows tint with `--c-accent-soft` and show an inline `NEW` pill; already-decided `.opp-row-receded` rows recede to `opacity: 0.62`.

## Do's and Don'ts

### Do:
- Do use `Inter` for all headings, labels, navigation, buttons, and body copy, reserving `JetBrains Mono` (`tabular-nums`) strictly for numeric metrics, scores, dates, URLs, and code/trace blocks.
- Do reserve `--c-brand` / `--c-accent-soft` (`#4f46e5` / `#eef2ff`) for active route pills, primary buttons, `:focus-visible` outlines, non-zero attention counts, and unacknowledged `NEW` rows.
- Do frame every card with `1px solid var(--c-border)` plus `--shadow-xs` (`--shadow-sm` for primary anchors, `--shadow-md` for `.cv-sheet`), and use `1px solid var(--c-border-strong)` on interactive inputs and secondary buttons.
- Do maintain full light and dark parity exclusively through the `--c-*`, `--shadow-*`, and `--radius-*` custom properties in `src/shell.ts` so `THEME_INIT_SCRIPT` switches cleanly without flashes.
- Do preserve `@media (prefers-reduced-motion: reduce)` (`0.01ms !important` transitions), container queries on `.page-content`, and `@media print` rules on `/cv`.

### Don't:
- Don't reintroduce Gate Board chrome—no matte black sticky headers, signal-yellow fills, dashed internal ticket dividers, or uppercase monospace section headings.
- Don't use decorative gradients, marketing hero illustrations, or competing accent hues outside indigo and the four semantic verdict channels.
- Don't highlight zero-count pills, decided rows, or idle states in indigo; already-decided rows must recede (`opacity: 0.62`) and zero counts must stay neutral slate.
- Don't hardcode light-only colors inside route templates when a `--c-*` token exists (the sole intentional exception is `.cv-sheet`, which remains white paper `#ffffff` / `#111827` for print fidelity).
- Don't omit `font-variant-numeric: tabular-nums` on any numeric metric, score, count, or ISO date column.
