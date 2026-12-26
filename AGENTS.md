# BLISS — Agent Instructions

BlissOS is DIEV's artistic web platform for the BLISS® creative universe. Its three user-facing systems are Bliss98, Bliss Platinum and Bliss X; they share functional infrastructure while preserving distinct visual identities. Official names are defined in `docs/PROJECT_VISION.md` and `docs/DESIGN_SYSTEM.md`. Preserve internal theme IDs, code identifiers and persisted data when updating display labels. DIEV — Steve Jobs (CEO, Founder & Creative Director) holds final authority over direction, scope, approvals and phase closure. Jony Ive (Chief Design & Strategy Officer), Andy Hertzfeld (Lead Software Engineer) and Tim Cook (Cloudy, Chief Operating Officer) act within the responsibilities defined in `docs/DEVELOPMENT_STANDARDS.md`. Work only within the requested scope; agents must not advance phases automatically.

Use `docs/DEVELOPMENT_STANDARDS.md` as the authority for team responsibilities, methodology, policies, phase completion and the Internal Communication Protocol. Begin BLISS communications with the English `From`, `To` and `Subject` header and use optional fields only when relevant; do not invent approvals or responsibilities.

## Context Verification Policy

Current authorized checkout: `/Volumes/PortableSSD/BlissOS Project/BlissOS`. Verify each task's instructed path and Git root before operating; this reference does not authorize another copy.

- Consult original source files before making decisions based on previous work; use `docs/ROADMAP.md` as the canonical planning source.
- Verify the version and integrity of files used, including supplied Visual Labs, JSONs, assets, reports and architecture materials where applicable.
- Never fill missing information with assumptions or infer approvals, approved values, design decisions or completed phases.
- If essential context cannot be recovered safely, request the original file or context from DIEV. Do not implement work that depends on unavailable essential information.
- Apply this policy to code, documentation, design materials, assets, reports, architecture decisions and all other project materials.

## Context: read selectively

Do not load every document for every task. For a new phase, substantial change, audit or resumed session, consult the relevant sections of `docs/ROADMAP.md` and `docs/DEVELOPMENT_STANDARDS.md` before proceeding. For a small isolated fix, read applicable guidance and source code. Scope and dependencies can guide additional reading, but proportionality must not excuse skipping mandatory instructions or relevant approved decisions. Earlier conversation context does not replace checking current files. Use headings and targeted searches.

| Document | Consult when |
|---|---|
| `docs/DEVELOPMENT_STANDARDS.md` | Methodology, authority, implementation, debugging, testing and Simulation Method; consult relevant required sections for new phases, substantial changes or resumed work. |
| `docs/PROJECT_VISION.md` | Product direction, identity or a new feature |
| `docs/ROADMAP.md` | Phase boundaries, priorities, resuming work and approval status |
| `docs/ARCHITECTURE.md` | Shared components, registries, lifecycle, data and runtime integrations |
| `docs/DESIGN_SYSTEM.md` | UI, CSS, themes, assets and approved visual parameters |
| `docs/DECISIONS.md` | Prior decisions, regressions and reasons for existing behavior |
| `docs/TECHNICAL_DEBT.md` | Deferred issues and the phases assigned to resolve them |
| `docs/ADDING_GAMES.md` | Adding, removing or modifying game integrations |

Verify relevant claims against current source code. If documentation conflicts with code or a newer explicit instruction from DIEV, report the discrepancy and resolve it within the authorized scope; do not silently override an approved decision. If a document is missing, note it rather than inventing its contents. Do not treat examples or planned work as implemented features.

## Non-negotiable project rules

- SSOT and DRY: reuse authoritative registries, shared contracts and components. Keep legitimate runtime-specific behavior in adapters. Do not add parallel catalogs or duplicate defaults.
- Before creating asset directories, adding, moving, renaming, consolidating, deleting or replacing assets, consult `docs/ASSET_GUIDELINES.md`; preserve SSOT, semantic ownership and non-regression.
- Preserve approved design, behavior, stable IDs, user data, saves, history and preferences. Do not perform unrelated refactors, delete uncertain legacy code or advance phases automatically.
- Simulation Method: for precision visual work, extract real markup, styles and assets read-only; implement approved parameters only after DIEV's direction. Do not redesign approved interfaces without authorization.
- Recurring visual defects: evaluate Visual Lab escalation immediately; after a second unsuccessful correction, stop speculative changes and follow `docs/DEVELOPMENT_STANDARDS.md` §4.1. A Visual Lab approval is not product acceptance.
- Evidence-based debugging: identify the actual failing layer, distinguish hypotheses from confirmed causes, and avoid repeating speculative fixes.
- **Browser Testing Policy:** use only isolated virtual browsers or headless automation. Never use Computer Use/CUA on the user's physical/local desktop, enumerate its windows, capture its desktop, control its mouse or keyboard, interact with its open windows or steal focus. If isolated testing is unavailable, perform static checks and leave manual validation to DIEV. Use isolated test data; never submit synthetic scores to production leaderboards.
- **Visual Validation Policy:** do not perform visual validation, screenshot comparison, or visual browser inspection unless DIEV explicitly requests it. DIEV performs the final visual review. Functional automation and static checks may still be run when authorized; report them separately.
- Before creating a new Aqua control for Bliss X, consult `docs/AQUA_UI_KIT.md` and reuse its canonical `aqua-ui-*` class, structure and behavior API when applicable. Preserve app-specific materials and do not migrate existing controls without phase authorization.
- **Aqua geometry rules:** honor Geometry Invariance—Light/Dark and Active/Inactive may change surface styling but preserve approved geometry unless a functional state requires otherwise. Controls placed in an Aqua titlebar use the opt-in `aqua-ui-titlebar-chrome` variant; content controls keep their normal approved Aqua Kit finish.
- Read-only tasks must not change files (including docs), rebuild bundles or update cache identifiers.
- For source changes, use the existing project build/check workflow where applicable: `node scripts/build-js-bundle.mjs`, syntax checks for modified JavaScript and bundle, cache version update when needed, and `git diff --check`. Report what was actually tested; static checks are not functional validation.

## Universal Floating Dialog Policy

- BLISS-owned dialogs should use reusable, nonmodal floating surfaces by default so other apps remain interactive; avoid full-desktop blocking backdrops.
- Reuse the approved floating-dialog/Window Manager infrastructure and theme system. Migrate consumers gradually only within an authorized scope; do not build a parallel dialog stack or convert menus, tooltips, and selectors into dialogs.
- Destructive actions still require an explicit user decision. Nonmodal presentation must never auto-confirm, drop, or bypass a pending destructive confirmation.
- Browser-native and third-party runtime dialogs are outside BLISS control; identify those separately and do not promise to replace them.

## Documentation is part of the change

For implementation tasks, update only affected documents in the same change when behavior, architecture, approved design, decisions, integration procedures or technical debt materially change. Do not rewrite unrelated sections, duplicate entire reports or update documents merely to appear thorough.

- `ROADMAP.md`: distinguish planned, implemented, awaiting validation and approved. A successful build does not mean a phase is approved. Record DIEV's explicit approval when supplied.
- `ARCHITECTURE.md` / `ADDING_GAMES.md`: keep contracts and procedures aligned with actual source.
- `DESIGN_SYSTEM.md` / `DECISIONS.md`: record approved visual parameters and durable decisions, including rationale and relevant references.
- `TECHNICAL_DEBT.md`: record deferred issues with stable ID, priority, evidence, destination phase and completion criteria. Revisit at the assigned phase; do not resolve unrelated debt without authorization.
- The universal Aqua controls, Light/Dark values and shared interaction contract are documented in `docs/AQUA_UI_KIT.md`; update that guide when the approved kit contract changes.
- The Aqua Game Window Shell is scoped to independent game windows in the Aqua subtheme. Derive actions from runtime capabilities and existing adapters; do not duplicate relocated controls, listeners, or per-instance state.
- `PROJECT_VISION.md` / `DEVELOPMENT_STANDARDS.md`: change only when DIEV approves a change in direction or standing rules.

When documentation updates are outside the authorized scope (including read-only tasks), report what should be updated instead. Keep this file concise; place detailed knowledge in the appropriate document, not here. If new standing instructions are needed, propose them for approval.

In the final report, identify modified source and documentation files, tests actually run, remaining limitations and pending approval. Mention documentation changes that remain necessary, if any.
