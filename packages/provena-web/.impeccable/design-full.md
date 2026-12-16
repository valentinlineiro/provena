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

## Overview

**Creative North Star: "The Live Gate Board"**

Provena Web treats career operations like an airport departure board and printed boarding pass: high-contrast, scannable in two seconds, and quiet until something actually changes. A full-width matte black header anchors every route above a cool steel-grey panel ground, framing crisp white record surfaces partitioned by hairline solid rules and dashed ticket perforations. Everything that is handled, deterministic, or already decided recedes into neutral ink and steel; only unacknowledged opportunities, stale follow-ups, and active focus states light up in signal yellow.

The system explicitly rejects noisy SaaS job-board feeds, marketing gradients, rounded pill-heavy cards, and generic indigo-grey documentation chrome. Because Provena exists to preserve human attention per correct decision, decoration is treated as visual debt: structure comes from crisp 1px borders, tabular numerals, uppercase monospace field labels, and disciplined color restraint.

**Key Characteristics:**
- Matte black top navigation bar (`#0b0d10`) with geometric 6-cell board mark and `#ffd400` active route underline.
- Segmented boarding-pass summary strips (`.pass-strip`) with dashed internal dividers and an optional dark terminal segment for downstream navigation.
- Strict signal-yellow (`#ffd400`) restraint reserved exclusively for active focus, `NEW` / `STALE` / `CONSIDER` states, and unacknowledged attention counts.
- Tabular monospace telemetry (`JetBrains Mono` with `tabular-nums`) paired with geometric sans-serif hierarchy (`Archivo`).
- Full light and dark theme parity persisted via `localStorage` (`provena-theme`) with zero pre-paint flash.

## Colors

An achromatic architectural palette of matte ink, cool steel, and crisp paper punctuated by a single high-visibility yellow signal channel and three restrained semantic verdict hues.

### Primary
- **Gate Ink** (`#0b0d10`): Primary dark structural anchor for the persistent top navigation bar, dark pass-strip terminal segments, the Current Chapter card, light-mode primary buttons, active light-mode tabs, and ink on Signal Yellow surfaces.
- **Signal Yellow** (`#ffd400`): High-visibility attention channel used strictly for active route underlines, keyboard `:focus-visible` rings, text `::selection`, `NEW` and `STALE` tags, `CONSIDER` verdict badges, non-zero "Needs Attention" count pills, and dark-mode primary action fills (hover `#f0c800`).
- **Signal Yellow Tint & Border** (`#fffbeb` / `#e5be00` light; `#24200e` / `#6e5c0a` dark): Subtle row highlighting for unacknowledged inbox rows (`.opp-row-new`), stale applications (`.stale`), and attention callouts, paired with **Signal Amber Text** (`#855a00` light, `#ffd400` dark) for WCAG-compliant text contrast.

### Secondary
- **Signal Teal** (`#0f766e` text, `#e6f4f1` bg, `#99d6cb` border; dark `#5eead4` / `#102b28` / `#1e4d47`): Semantic positive channel for `STRONG-CANDIDATE` / `APPLY` verdicts, `Interested` badges, `Watching` observation dots, ready Compass indicators, and healthy identity checks.
- **Verdict Danger** (`#b91c1c` text, `#fef2f2` bg, `#fecaca` border; dark `#fca5a5` / `#2a1416` / `#5c2228`): Semantic exclusion channel for `SKIP` verdicts and error accents.
- **Verdict Abstain** (`#5b21b6` text, `#f3e8ff` bg, `#ddd6fe` border; dark `#d8b4fe` / `#241636` / `#4c2d73`): Semantic uncertainty channel for `ABSTAIN` verdicts when market recognition coverage is insufficient.

### Neutral
- **Panel Ground** (`#e6e8eb` light; `#0b0d10` dark): Cool matte workspace backdrop behind all content panels.
- **Record Surface** (`#ffffff` light; `#14181f` dark): Crisp elevated surface for cards, tabular ledgers, header bands, and pass strips.
- **Surface Alt** (`#f3f5f8` light; `#1c2127` dark): Table header fills, row hover states, secondary button backgrounds, and neutral tag chips.
- **Gate Slate** (`#1c2127`): Light-mode primary button hover, dark-mode alternate surface, and `.theme-toggle` button fill.
- **Steel Muted & Faint** (`#525860` / `#636a73` light; `#a6afb9` / `#8a94a0` dark): Secondary descriptions, table metadata, and uppercase monospace field labels.
- **Rule Borders** (`#cdd2d9` / `#9fa7b2` light; `#2a303a` / `#434c59` dark): Standard 1px solid panel borders (`--c-border`) and stronger 1px borders for inputs, secondary buttons, and dashed pass-strip perforations (`--c-border-strong`).
- **Dark Primary Text** (`#f1f4f8`): High-contrast off-white ink on matte dark surfaces and throughout dark mode.

### Named Rules
- **The Signal Yellow Restraint Rule.** Signal Yellow (`#ffd400`) is an attention interrupt, never ambient branding; if a row or count is already decided or zero, it must return to neutral steel or panel ink so unacknowledged items retain instant pop-out contrast.
- **The Matte Header Anchor Rule.** The top navigation bar stays matte `#0b0d10` in both light and dark modes so route identity and the `#ffd400` active underline never shift across theme toggles.
- **The Four-Verdict Chromatic Separation Rule.** Deterministic Protocol v1 outcomes map one-to-one to distinct hue families—Teal for `STRONG-CANDIDATE`/`APPLY`, Signal Yellow for `CONSIDER`, Purple for `ABSTAIN`, and Red for `SKIP`—never reusing Teal or Red for generic decorative UI.

## Typography

**Display & UI Font:** `'Archivo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` (weights 400–800). Grotesque, engineered letterforms that stay crisp in dense tables and tight headings without editorial flourish.

**Label & Tabular Mono Font:** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (weights 400–700). Used for every uppercase field label, section header, button label, verdict badge, timestamp, and numeric score so columns align vertically like a departure schedule.

### Hierarchy
- **Page Title** (`Archivo`, 700, `1.5rem`, line-height `1.2`, tracking `-0.02em`): Route `h1` inside `.header-band`, paired with a muted `0.9375rem` subtitle capped at `66ch`.
- **Chapter Role** (`Archivo`, 700, `1.375rem`, line-height `1.2`, tracking `-0.02em`): Hero role title inside the dark Current Chapter anchor card on `/`.
- **Pass Value** (`Archivo`, 700, `1.25rem`, line-height `1.2`, tracking `-0.01em`, `tabular-nums`): Primary numeric readouts inside `.pass-strip` segments and `.market-banner` stat boxes.
- **Brand Wordmark** (`Archivo`, 800, `0.9375rem`, line-height `1`, tracking `0.1em`, uppercase): `PROVENA` wordmark inside `.site-nav`.
- **Body** (`Archivo`, 400, `0.9375rem`, line-height `1.5`): Narrative copy, Career Compass summaries, and form prose (`.prose` capped at `68ch`).
- **Table Cell** (`Archivo`, 400/600/700, `0.875rem`, line-height `1.5`): Opportunity titles (`0.9375rem` bold), source names, and ledger body cells.
- **Section Heading** (`JetBrains Mono`, 600, `0.75rem`, uppercase, tracking `0.08em`): `.gb-section-title`, route `h2` headings, and button text (`700` on primary CTAs, `0.06em` tracking).
- **Field Label** (`JetBrains Mono`, 600, `0.6875rem`, uppercase, tracking `0.08em`): `.pass-label`, table column headers (`th`), form `<label>`, and `.kit-label`.
- **Mono Data** (`JetBrains Mono`, 600, `0.8125rem`, `tabular-nums`): Fit scores, coverage percentages, observed job counts, and ISO dates.
- **Badge Label** (`JetBrains Mono`, 800, `0.75rem`, uppercase, tracking `0.04em`): Verdict badges (`.badge`, `.verdict` at `1rem` on `/evaluate`).
- **Micro Tag** (`JetBrains Mono`, 700, `0.625rem`, uppercase, tracking `0.06em`): Inline `NEW` and `STALE` alert tags.

### Named Rules
- **The Tabular Ledger Rule.** Every score, count, percentage, and date inside `.pass-val`, `.gb-mono`, `.source-num`, `.date-cell`, and opportunity table columns 3–5 must apply `font-variant-numeric: tabular-nums` so numbers scan vertically without jitter.

## Layout

All routes share a full-height flex column (`.app-shell`) containing a fixed-chrome `.app-header` (`.site-nav` + `.header-band`) and a centered `.page` workspace. Both `.nav-inner`, `.header-band-inner`, and `.page-content` share a `76rem` (`1216px`) maximum width with fluid inline gutters (`clamp(1rem, 3vw, 2.25rem)`). `.page-content` establishes a CSS containment context (`container-type: inline-size; container-name: page`) so layouts adapt to container width rather than relying solely on viewport breakpoints.

- **Spacing Rhythm:** Built on a tight `0.25rem` / `0.375rem` operational scale—`0.375rem` between chips and tabs, `0.625rem` between form controls, `1rem` inside tables and forms, `1.25rem` vertical stack rhythm (`--stack-gap`) and `.pass-strip` separation, `1.5rem` split-view column gaps, and `3rem` bottom breathing room on `.page`.
- **Split-View & Studio Thresholds:** `.split-view` stacks vertically on narrow containers and switches to a horizontal row at `@container page (min-width: 54rem)`. On `/cv`, the 340px `.cv-workspace-sidebar` collapses into a sticky `.cv-action-bar` + slide-up `.bottom-sheet` below `@container page (max-width: 63.9375rem)` while the live `.cv-sheet` scales proportionally (`scale(min(1, calc((100vw - 3rem) / 800)))`).
- **Responsive Table & Strip Rules:**
  - Below `720px` viewport: `.site-nav .links` wraps to a second row with `40px` touch targets; `.pass-strip` locks to a 2-column grid with dashed cross-dividers, and an odd final segment spans full width.
  - Below `640px` viewport or `@container page (max-width: 40rem)`: `.opp-table` hides secondary metric columns (Prof Fit, Personal Fit, Evidence) so Opportunity, Verdict, and Action remain legible without horizontal cramping.
  - Below `44rem` viewport: `.kit-field` collapses from a 3-column grid (`13.5rem 1fr auto`) into a single column with a left-aligned Copy button.
- **Print Styles (`/cv`):** `@media print` strips `.app-header`, `.site-nav`, `.cv-workspace-sidebar`, `.cv-action-bar`, and `.bottom-sheet`, resets `body` to pure `#ffffff`, and renders `.cv-sheet` at unscaled `display: contents` with no border or shadow for clean PDF export.

## Elevation & Depth

Gate Board is deliberately flat and architectural. Depth is communicated by tonal contrast between the cool `#e6e8eb` panel ground and crisp `#ffffff` record surfaces (or `#0b0d10` ground and `#14181f` surfaces in dark mode), framed by 1px structural borders rather than floating shadows.

**Shadow Vocabulary:**
- **Subtle Badge Lift** (`0 1px 2px rgba(0, 0, 0, 0.05)`): Applied only to `.badge` verdict chips in the Attention Inbox so dense status cells separate cleanly from tinted rows.
- **Document Paper Sheet** (`0 8px 24px rgba(11, 13, 16, 0.08)`): Applied exclusively to `.cv-sheet` on `/cv` to distinguish the physical printable resume artifact from the surrounding app workspace.
- **Bottom Sheet Drawer** (`0 -8px 28px rgba(0, 0, 0, 0.22)`): Applied to the mobile `.bottom-sheet` modal above its `rgba(11, 13, 16, 0.55)` overlay.

### Named Rules
- **The Border-Over-Shadow Rule.** Work panels, tables, and pass strips never use `box-shadow`; separation comes from 1px `#cdd2d9` borders (`#2a303a` in dark mode) against the contrasting panel ground.

## Shapes

Corner radii are razor-tight and technical, evoking stamped tickets and machined bezels rather than soft consumer cards:
- **Micro & Status (`2px`):** `.badge`, `.verdict`, `.new-tag`, `.stale-tag`, `.canonical-badge`, `.tag`, `.pill`, `.source-provider`, `.count-pill`, and square status indicators (`.status-dot`, `.pulse`, `.compass .status::before`)—always crisp `2px` squares, never circles.
- **Interactive Controls (`3px`, `--radius-sm`):** Buttons, text inputs, selects, textareas, `.tab-btn`, `.theme-toggle`, `.check label`, and inline `.meta` / `.ok` callouts.
- **Structural Containers (`4px`, `--radius-md`):** `.pass-strip`, `.gb-panel`, `.chapter`, `.compass`, `.market-banner`, `.opp-table`, `.table-wrap`, `.sources-ledger`, `.kit-panel`, `.cv-workspace-sidebar`, and `.eval-panel`.
- **Modal Drawer (`6px 6px 0 0`):** Top corners of `.bottom-sheet` only.
- **Perforated Dividers:** External container edges use `1px solid var(--c-border)`; internal logical splits—between `.pass-seg` cells, `.market-banner` stat boxes, `.chapter-top` and `.chapter-foot`, Compass `.fact` blocks, and `/evaluate` card sections—use `1px dashed var(--c-border-strong)` (or `#323946` on dark cards).

## Components

### Top Navigation Bar (`.site-nav`)
A full-width matte `#0b0d10` departure-board header (`min-height: 56px`, `1px solid #242a33` bottom border) housing the 18×18 geometric 6-cell SVG brand mark (with cell `[0,1]` lit in `#ffd400`), uppercase `PROVENA` wordmark, 5 section links (`Story`, `Identity`, `Sources`, `Inbox`, `Applications`), and the 36×36 `.theme-toggle` button (`#1c2127` fill, `#303742` border, `3px` radius, hover `#262d36`).
- **States:** Inactive links `#9ba4b0` with `3px solid transparent` bottom border; hover `#ffffff` (`150ms ease`); active link `#ffffff`, weight `700`, `border-bottom-color: #ffd400`; keyboard focus `2px solid #ffd400` outline with `2px` offset.

### Segmented Pass Strip (`.pass-strip`)
The signature Gate Board telemetry banner placed immediately below `.header-band` on `/opportunities`, `/sources`, `/applications`, and `/kit`.
- **Anatomy:** Responsive CSS grid (`repeat(auto-fit, minmax(11rem, 1fr))`), `var(--c-surface)` background, `1px solid var(--c-border)`, `4px` radius, `margin-bottom: 1.25rem`.
- **Segments:** Each `.pass-seg` (`padding: 0.9375rem 1.125rem`, `border-right: 1px dashed var(--c-border-strong)`) stacks `.pass-label`, `.pass-val` (optionally colored `.accent-alert`, `.accent-apply`, or `.accent-danger`), and `.pass-sub`. The optional final `.pass-seg.pass-dark` switches to `#0b0d10` background with `#9ba4b0` labels, `#ffffff` value, and a `#ffd400` uppercase `.pass-link` CTA.

### Buttons (Primary, Secondary, Sync, Quick Prompts)
Crisp, rectangular `3px`-radius actions set in uppercase `JetBrains Mono` (`0.75rem`–`0.8125rem`, `0.05em`–`0.06em` tracking).
- **Primary (`button`, `.btn-primary`, `#copy-all`):** `min-height: 40px` (`44px` on full-width Story/Evaluate CTAs), `padding: 0.5625rem 1rem`; light mode `#0b0d10` fill / `#ffffff` text (hover `#1c2127`); dark mode `#ffd400` fill / `#0b0d10` text (hover `#f0c800`).
- **Secondary (`.btn-secondary`, `.btn-sync`, `.kit-copy`, `.btn-group button`, `.header-kit-link`):** `min-height: 32px`–`38px`, `padding: 0.375rem 0.75rem`, `var(--c-surface)` or `var(--c-surface-hover)` fill, `1px solid var(--c-border-strong)` border; hover darkens border to `var(--c-text)`. `.kit-copy.copied` flashes `#ffd400` fill with `#0b0d10` text for 1200ms.
- **Inverted Dark-Card Action (`.chapter .continue`):** `#ffffff` fill, `#0b0d10` text, hover `#e6e8eb`, `min-height: 40px`.

### Triage Tabs & Count Pills (`.tabs`, `.tab-btn`, `.count-pill`)
Inline filter controls above the Attention Inbox ledger (`gap: 0.375rem`, `margin-bottom: 0.875rem`).
- **Anatomy:** `Archivo` `0.875rem` semibold, `padding: 0.5625rem 0.9375rem`, `3px` radius, `1px solid var(--c-border)`, `var(--c-surface)` fill.
- **States:** Active tab flips to `#0b0d10` fill / `#ffffff` text in light mode and `#ffd400` fill / `#0b0d10` text in dark mode. Embedded `.count-pill` (`2px` radius, mono `0.75rem`, `tabular-nums`) stays neutral unless `.has-items` is active on `Needs Attention` (`> 0`), which lights up `#ffd400` with `#0b0d10` ink.

### Tabular Ledgers (`.opp-table`, `.sources-table`, `.app-table`, `.kit-panel`)
Full-width operational tables wrapped in `var(--c-surface)` with `1px solid var(--c-border)` and `4px` radius.
- **Anatomy:** Uppercase mono `th` headers (`0.6875rem`, `var(--c-surface-hover)` fill), `0.75rem`–`0.875rem` vertical and `1rem` horizontal cell padding, `1px solid var(--c-border)` row dividers, `var(--c-surface-hover)` row hover.
- **Attention & Recession States:** Unacknowledged inbox rows (`.opp-row-new`) and stale applications (`.stale`) receive `var(--gb-alert-tint)` row fill plus an inline `NEW` or `STALE` `#ffd400` micro-tag. Dismissed or decided rows (`.opp-row-receded`) drop to `opacity: 0.62`.

### Semantic Verdict Badges & Status Indicators
Uppercase `JetBrains Mono` status tokens with `2px` radius and 1px semantic borders:
- `strong-candidate` / `interested`: Signal Teal tint, text, and border.
- `consider`: Solid Signal Yellow (`#ffd400`) fill with `#0b0d10` ink and `#e5be00` border.
- `abstain`: Verdict Abstain purple tint, text, and border.
- `skip`: Verdict Danger red tint, text, and border.
- `applied`: Matte `#0b0d10` fill, `#ffffff` text, `#242a33` border.
- `dismissed`: Neutral `var(--c-surface-hover)` fill, `var(--c-text-faint)` text, `var(--c-border)` border.
- **Live Observation Status (`.status-pill`, `.pulse`):** `7px` or `0.5rem` square `2px`-radius Teal dot beside mono status text.

### Form Inputs, Action Bar & Bottom Sheet
- **Inputs (`input`, `select`, `textarea`):** `min-height: 40px` (`44px` on `/evaluate` URL bar), `padding: 0.5625rem 0.75rem`, `3px` radius, `1px solid var(--c-border-strong)`, `var(--c-surface)` fill, `var(--c-text)` ink, `#ffd400` focus outline.
- **Sticky Action Bar (`.action-bar`):** Sticky bottom bar with `color-mix(in srgb, var(--c-page-bg) 95%, transparent)` and `backdrop-filter: blur(8px)`, reverting to static flow at `@container page (min-width: 54rem)`.
- **Bottom Sheet (`.bottom-sheet`):** Fixed bottom drawer (`max-height: 85vh`, `6px 6px 0 0` radius, `220ms cubic-bezier(0.22, 1, 0.36, 1)` slide) for narrow-screen `/cv` Projection Settings.

### Current Chapter & Career Compass Cards (`.chapter`, `.compass`, `.market-banner`)
- **Current Chapter (`.chapter`):** Matte `#0b0d10` anchor card with `#242a33` border, `1px dashed #323946` divider between `.chapter-top` and `.chapter-foot` (`#14181f` footer fill), and high-contrast white `.continue` button.
- **Career Compass & Market Activity (`.compass`, `.market-banner`):** Standard `var(--c-surface)` `4px`-radius cards using dashed internal dividers (`.fact`, `.stat-box`) and square status indicators.

## Do's and Don'ts

### Do:
- **Do** reserve `#ffd400` strictly for active route underlines, `:focus-visible` outlines, `NEW` / `STALE` / `CONSIDER` tags, non-zero attention counts, and dark-mode primary CTAs.
- **Do** use `JetBrains Mono` with `font-variant-numeric: tabular-nums` for every metric, score, date, percentage, and uppercase field label.
- **Do** separate internal segments of `.pass-strip`, `.chapter`, `.compass`, and `.market-banner` with `1px dashed var(--c-border-strong)` while framing outer containers with `1px solid var(--c-border)`.
- **Do** maintain full light and dark token parity via the `--gb-*` and `--c-*` custom properties in `src/shell.ts` so `THEME_INIT_SCRIPT` switches cleanly without flashes.
- **Do** respect `@media (prefers-reduced-motion: reduce)` (`0.01ms !important` transitions) and `@media print` rules on `/cv`.

### Don't:
- **Don't** apply `box-shadow` to work panels, tables, or `.pass-strip` containers; rely on 1px borders and `#e6e8eb` vs `#ffffff` tonal separation.
- **Don't** use pill radii (`9999px`) or circular status dots; keep tags and status squares at `2px`, controls at `3px`, and panels at `4px`.
- **Don't** tint zero-count pills, decided rows, or decorative headers with `#ffd400`; idle states must recede into neutral steel (`#525860` / `#636a73`).
- **Don't** hardcode light-only text or background colors inside route templates when a `--c-*` or `--gb-*` semantic token exists (except intentional always-dark anchors like `.site-nav`, `.pass-dark`, and `.chapter`).
- **Don't** introduce decorative gradients, marketing hero illustrations, or competing accent hues outside the four semantic verdict channels.
