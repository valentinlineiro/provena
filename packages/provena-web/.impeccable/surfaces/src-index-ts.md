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
- **Proof:** Live deterministic evaluation outputs (`APPLY`, `CONSIDER`, `SKIP`, `ABSTAIN`), recognition coverage percentages, canonical YAML career compass facts, and real market observation source statuses.
- **Constraints:** Preserve all working routes, API endpoints, dark/light theme toggle (`localStorage` key `provena-theme`), container-query layout primitives (`.app-shell`, `.site-nav`, `.stack`, `.readable`, `.split-view`, `.action-bar`, `.bottom-sheet`), print styles on `/cv`, and existing test contracts.

## Direction contract

- **THESIS:** Provena is a calm, razor-sharp personal career workspace at the craft bar of Linear and Stripe Dashboard—replacing the heavy, rigid Gate Board aesthetic with quiet neutral surfaces, effortless scanning, and low-friction triage so only roles requiring human judgment stand out.
- **OWN-WORLD:** Crisp cool-slate ground (`#F8FAFC`), pure white elevated cards (`#FFFFFF`) framed by subtle 1px hairline borders (`#E2E8F0`) and soft ambient elevation, deep slate ink (`#0F172A` / `#475569` / `#64748B`), restrained indigo accent (`#4F46E5`, soft tint `#EEF2FF`) for active navigation, primary actions, and unacknowledged `NEW`/`CHANGED` cues, semantic verdict channels (emerald `#047857` for `APPLY`, amber `#B45309` for `CONSIDER`, slate-violet `#6D28D9` for `ABSTAIN`, rose `#BE123C` for `SKIP`), and full dark-mode parity (`#0B0F19` ground, `#111827` surface, `#1E293B` border, `#818CF8` indigo accent). Typography uses `Inter` for crisp UI hierarchy and body text with `JetBrains Mono` strictly for tabular numerals, coverage scores, timestamps, and dedupe keys.
- **STORY:** The visitor opens any route for a 2–5 minute check-in, immediately reads their calm summary metrics and prioritized Attention Inbox without visual noise, makes decisive `Interested` / `Dismiss` / `Inspect` actions or updates their canonical career record, and closes the tab knowing the rest of the market is handled deterministically.
- **FIRST VIEWPORT:** Slim white top navigation bar (`Provena` brand mark + 5 section links with soft `#EEF2FF` active pill + SVG theme toggle) over a `#F8FAFC` workspace; immediately below sits a clean page header with primary action buttons, a concise 4-column summary stat row (matching the chosen `canon.html` layout), and the route's primary card/list surface (Attention Inbox tabbed triage card, Story Compass & Evidence workspace, Sources ledger, Identity live CV studio, or Applications pipeline) visible above the fold.
- **FORM:** Chosen category standard (`canon`, "The usual", `canon.html`, `seed:83d96a40ef0dcf45`), executed at Linear + Stripe Dashboard craft fidelity without irony or smuggled quirk.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
