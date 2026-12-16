---
version: 1
slug: "src-index-ts"
primary_target: "src/index.ts"
related_targets: ["src/shell.ts","src/application-pages.ts"]
---

# Provena Web App Surface Brief

- **Scope:** Full redesign of `packages/provena-web` across all routes (`/`, `/cv`, `/sources`, `/opportunities`, `/applications`, `/kit`, and `/evaluate`).
- **Mode:** Operate
- **Audience:** Senior technical practitioners using Provena daily or weekly to maintain their canonical career identity, monitor market sources, triage high-signal opportunities, and track applications with minimal attention cost.
- **Job:** Preserve human attention per correct decision ("Helping to look less") by making career readiness, deterministic verdicts, and changed/unseen opportunities scannable in seconds.
- **Proof:** Live deterministic evaluation outputs (`APPLY`, `CONSIDER`, `SKIP`), recognition coverage percentages, canonical YAML career compass facts, and real market observation source statuses.
- **Constraints:** Preserve all working routes, API endpoints, dark/light theme toggle (`localStorage` key `provena-theme`), container-query layout primitives (`.app-shell`, `.site-nav`, `.stack`, `.readable`, `.split-view`, `.action-bar`, `.bottom-sheet`), print styles on `/cv`, and existing test contracts.

## Direction contract

- **THESIS:** Provena is a calm, high-contrast live gate board for career decisions—refusing the noisy SaaS job-board feed and generic VitePress indigo-grey chrome so only newly surfaced or changed roles claim visual attention until acknowledged.
- **OWN-WORLD:** Matte ink header (`#0B0D10`), cool panel ground (`#E6E8EB`), crisp white record surfaces (`#FFFFFF`) with dashed segment dividers and 1px `#CDD2D9` rules, signal yellow (`#FFD400` with `#0B0D10` ink) reserved strictly for active route focus and unacknowledged/changed states, deep signal teal (`#0F766E`) for `APPLY`/ready states, and full dark-mode parity (`#0B0D10` / `#14181F` / `#1C2127`). Typography pairs `Archivo` for crisp UI hierarchy with `JetBrains Mono` for uppercase field labels, tabular numerals, timestamps, and dedupe keys.
- **STORY:** The visitor opens any route, reads their current career readiness or attention queue in two seconds from the segmented summary strip, acts on only the highlighted unacknowledged opportunities or career evidence items, and closes the tab knowing the rest of the market is handled deterministically.
- **FIRST VIEWPORT:** Full-width matte `#0B0D10` top navigation bar (`Provena` wordmark + geometric board mark, 5 section links with `#FFD400` active underline, SVG theme toggle) over a `#E6E8EB` workspace; immediately below sits a segmented pass-style summary strip with dashed dividers showing live state, followed by the route's primary work area (Story split-view with Career Compass & Evidence, Attention Inbox tabbed triage board with persistent `#FFD400` new/changed badges, Sources ledger, Identity live CV studio, or Applications pipeline) with the primary action visible above the fold.
- **FORM:** Chosen catalog challenger `vernacular-ephemera-boarding-pass-and-gate-board` (Gate Board), competitive challenger in the direction roll (`seed:6169d31926bf3a56`), adapted strictly to Operate mode's four world contributions (type, palette, density, segmented pass strip + persistent change-alert state).
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
