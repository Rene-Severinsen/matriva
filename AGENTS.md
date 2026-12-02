# Matriva repository instructions

These instructions apply throughout the repository. Use them together with the linked product, architecture and operations documents.

## Project direction

- Treat this repository as the Matriva 2.0 clean-sheet codebase. Do not use the old prototype as its implementation basis.
- Follow [MATRIVA_RULESET.md](./MATRIVA_RULESET.md) for product, privacy, security, platform, and review requirements, and [MATRIVA_SCOPE_V1.md](./MATRIVA_SCOPE_V1.md) for V1 product scope.
- Preserve the documented architecture: one React Native/Expo app for iOS and Android, the Matriva API as the backend boundary, PostgreSQL as the source of truth, and backend-controlled entitlements. Firebase is prohibited for all purposes in this project; follow the explicit ban in the Hetzner backend rule in `MATRIVA_RULESET.md`. Any other proposed third-party backend requires the architecture decision described there.
- Read relevant architecture, operations, compliance, and decision documents before changing the behavior they describe. Update documentation when a change alters a documented contract or operational procedure.
- Keep [the AI bot operations and support manual](./docs/product/driftshaandbog-og-supportmanual.md) as the single canonical source for bot knowledge. Any change to user-facing features, Free/Pro limits or prices, launch availability, operations, or support flows must include a review and update of that manual when its answers or procedures are affected. Re-check claims against current code and approved operational sources; do not turn planned scope into availability promises. After an approved manual change, publish this exact file to the configured AI bot and verify the active version; do not maintain parallel bot copies.

## Working method and scope

- Identify the affected app screens, API routes, domain functions, database constraints, shared schemas, tests and documentation before editing. Search for existing solutions and reuse the established components, API client and domain logic.
- Make the smallest change that fulfills the request. Preserve existing behavior, data and design outside that scope. Keep unrelated refactoring, dependency upgrades and redesign out of the change.
- Use current code to establish implemented behavior and approved decisions to establish intended behavior. Several early README, scope and compliance notes describe an older foundation. When they disagree with later decisions or code, investigate and report the discrepancy before relying on them. A scope conflict requiring a new product decision must be resolved with René.
- Respect explicit read-only and documentation-only requests. During documentation-only work, validate the documentation without changing application code or runtime state.
- Diagnose failed checks or operations and complete independent work while resolving the cause. Preserve access, migration and deployment guards. Report a concrete blocker and remaining work when progress requires user input or an external change.

## Trello i det daglige arbejde

Brug [Matriva i Trello](https://trello.com/b/263eZCMd/matriva) ved hver projektopgave, også når René kun beskriver arbejdet i chatten. Trello viser prioritet og faktisk arbejdsstatus. Produktbeslutninger, tekniske aftaler og driftsprocedurer vedligeholdes i repositoryet.

1. Find det relevante kort på hele tavlen ved opgavestart. Genbrug et eksisterende kort med samme leverance. Mangler det, opret ét med mål, acceptkriterier og kendte afhængigheder. Respektér udtrykkelige read-only-begrænsninger, også for Trello. Kontrollér at opgaven tilhører Matriva, før kortet oprettes.
2. Brug **Backlog** til fremtidigt arbejde og **Sprint backlog** til prioriterede, afgrænsede opgaver. Når René beder om næste opgave, vælg det øverste relevante, startklare kort i **Sprint backlog**. Flyt til **In progress**, når arbejdet begynder.
3. Hold kortets beskrivelse og eventuelle tjeklister ajour, og registrér væsentlige fremskridt og beslutninger. Ved en reel blokering angives hvad der mangler, hvem eller hvad der kan afklare det, og næste skridt. Tavlen har ingen særskilt blokeret-liste, så blokeringen beskrives på kortet ved den senest verificerede status.
4. Flyt til **In dev env**, når leverancen er implementeret og kontrolleret lokalt. Registrér de udførte checks og deres faktiske resultater samt resterende QA. En dokumentations- eller analyseleverance kan markeres færdig her, når dens acceptkriterier er verificeret. Angiv at leverancen er lokal, hvis den endnu ikke er committed eller udgivet.
5. Flyt til **In QA env** efter faktisk QA-deployment og verificering af leverancen dér. Angiv commit eller anden entydig versionsreference, miljø, testresultater og udestående kontrol. For mobilændringer angives også platform og buildnummer samt om buildet er bygget, distribueret via TestFlight eller afprøvet på en enhed. Registrér brugerens testresultater som brugerbekræftede med dato og kendt testmiljø.
6. Flyt til **In production** efter verificeret produktionsrelease gennem en godkendt procedure. Markér først en feature færdig, når acceptkriterierne og de relevante krav i `MATRIVA_RULESET.md` er opfyldt. En kortflytning giver ingen tilladelse til commit, push, migration eller deployment. Følg fortsat repositoryets godkendelses- og miljøkrav.
7. Før afslutning, opdatér kortet med leverancen, relevante checks, dokumenthenvisninger, eventuelle commit-/build-/releaselinks og resterende arbejde. Genlæs kortet og kontrollér den faktiske placering og status. Link til kortet i slutrapporten. Hvis Trello er utilgængelig, fortsæt det mulige projektarbejde og oplys den konkrete begrænsning og den opdatering, der stadig mangler.

## Repository and change safety

- Inspect `git status` and the current branch before editing. Preserve unrelated user changes; do not overwrite or discard them.
- Do not commit, push, or deploy unless the user explicitly asks for that action.
- Never commit secrets. Do not put secrets in source, documentation, tests, fixtures, logs, generated output, or `EXPO_PUBLIC_*` variables. Use local environment configuration or hosting secret configuration.
- Read secret-bearing configuration or private data only when a specific, authorized check requires it. Keep values out of tool output, screenshots and artifacts. Use configured access paths and the documented scripts; an ad hoc inspection must not extract credentials from running processes or `/proc`.
- Treat database resets and data cleanup as destructive operations. Follow [docs/operations/local-qa-reset.md](./docs/operations/local-qa-reset.md), including its exact environment and confirmation guards. There is no production reset procedure.

## API, identity and house access

- The mobile app uses `packages/api-client` and contracts in `packages/shared` to call the Matriva API. Upstream integrations and credentials remain behind the API. Read [the mobile API compatibility contract](./docs/architecture/mobile-api-compatibility.md) before changing shared schemas or responses. Preserve supported installed app versions through additive fields or a documented staged transition, and run the relevant compatibility regression tests.
- Preserve backend-owned magic links, hashed single-use tokens, rotating sessions and SecureStore-backed mobile credentials. Derive the authenticated actor server-side. Follow [the authentication decision](./docs/decisions/ADR-0008-native-authentication-with-magic-links.md) before changing login or recovery.
- Authorize every house-scoped read and write through active house membership, including documents, photos, tasks, history and direct resource URLs. Follow [the property and membership decision](./docs/decisions/ADR-0013-property-identity-and-house-memberships.md). Legacy creator/owner fields and knowledge of a resource ID do not grant access. Keep member identities private during claims and onboarding.
- Use the existing backend `SUPER_ADMIN` boundary for admin operations. Validate inputs and resource relationships on the server, including nested resources and file access.
- Evaluate plans, limits and usage on the backend using the existing entitlement logic. Preserve atomic limit enforcement under concurrent requests, access to retained data after downgrade and the distinction between sending and accepting invitations. Read [the entitlement decision](./docs/decisions/ADR-0014-entitlement-configuration-and-enforcement-v1.md) and [the billing contract](./docs/architecture/apple-billing-support-timeline.md) for affected changes. Signed, verified store events govern billing access.

## Integrations, files and privacy

- Use the existing storage boundary for uploads and downloads. QA and production require private S3-compatible storage as described in [the Hetzner operations guide](./infra/hetzner/README.md). Validate file input, protect download access and preserve object references. Confirm database and object-storage recovery coverage separately before a destructive operation affecting both.
- Use synthetic test data where possible. Keep private documents, personal data, login links, session tokens and signed billing payloads out of general logs, analytics and fixtures. Follow the existing guarded billing audit flow for raw evidence.
- Preserve signature validation, idempotency, retries and transaction boundaries in billing and other integrations. Account for repeated, delayed and out-of-order events. Keep external delivery outside business transactions where the existing outbox model requires it.
- Read [the notification contract](./docs/architecture/notifications-v1.md) before changing reminders, push registration or delivery. Preserve opt-in, preferences and deduplication. Use an explicitly authorized test recipient when a check sends mail or push.
- For BBR changes, preserve source meanings, user-owned data and existing usable snapshots when upstream data is unavailable. Follow [the architecture overview](./docs/architecture/README.md) and the affected BBR mapping documents and checks.

## UI, native platforms and review

- Reuse existing mobile components and `apps/mobile/src/theme.ts`, and the corresponding conventions for admin and website. Keep empty, loading, offline and error states usable. Check readable text, accessibility labels, text scaling, contrast and touch targets.
- Assess every mobile change for both iOS and Android. Document necessary platform differences and their fallback or equivalent behavior. Native features require the appropriate development build and device checks, as described in the affected feature contract.
- Follow `MATRIVA_RULESET.md` for SDK and permission decisions, data and permission inventories, privacy impact and Apple/Google review notes. Billing SDKs require explicit approval. Review account deletion, data retention and export implications when handling new personal data.

## Database and migrations

- The API uses PostgreSQL and numbered SQL files under `apps/api/src/migrations/`. `migrateDatabase()` in `apps/api/src/db.ts` applies these in sorted filename order and records applied names in `schema_migrations`.
- This repository has no Prisma schema or Prisma migration workflow. Do not invent or document Prisma commands for it.
- Before adding a migration, inspect the current migration sequence, relevant data and constraints, and all affected runtime code. Make migrations safe for existing data and document any required data transition. Do not rewrite migration history or reset a database to make a migration pass.
- Keep QA and production databases separate from local development/test databases. Do not apply a migration to QA or production, or perform a reset there, without the user's explicit request for that operation.

## Checks, QA, and deployment

- Use commands defined in the root `package.json`; do not invent check or deployment commands. `npm run check` is the repository check pipeline. Run focused checks relevant to a change; do not claim runtime verification from static checks alone.
- Select validation by risk and scope. Exercise normal entry points, existing data, denied access and relevant failure or concurrency cases for behavior changes. Add or update a regression test when needed to catch the concrete defect or fulfill a contract. Documentation-only work requires content and link checks; run code checks when the documentation change affects a code-enforced rule.
- Record the exact commit or local state and environment tested. Distinguish static checks, local runtime, authenticated QA and physical-device tests. Record user-reported tests with their source and known environment. A health response or successful build covers only the checks actually performed.
- The documented canonical QA deployment is `npm run deploy:qa`, implemented by `infra/hetzner/deploy-qa.sh`. Read [infra/hetzner/README.md](./infra/hetzner/README.md) before any QA operation. The script itself requires a clean checkout on `main` or a detached checkout whose commit matches `origin/main`, runs checks/builds and runtime verification, and refuses when `RESET_CONFIRM` is set.
- A QA deployment is a real remote change and requires an explicit user request. The QA script does not commit or push Git changes.
- No production deployment entrypoint or CI/CD workflow is documented in this repository. Do not infer one from the QA process or claim a production deployment is available; first locate and verify the actual approved procedure.
- QA runtime verification is available as `npm run verify:qa-runtime`; its required variables and optional authenticated checks are documented in `infra/hetzner/README.md`.
- Mobile distribution uses `npm run deploy:testflight`, implemented by `tools/deploy-testflight.mjs`. Inspect the script and `apps/mobile/eas.json` before an authorized run. Verify the API target, source state, platform, version/build and build/submission result. The current TestFlight profile targets QA. A completed EAS build, Apple submission, tester availability and an on-device test are separate results to verify as relevant.

## Git, documentation and completion

- Before an authorized commit, inspect staged and unstaged changes and include only the intended deliverable. A request to commit/push includes both operations unless René limits it. After push, verify the remote branch and full commit ID.
- Use the connected GitHub tools to inspect actual CI runs when workflows exist, and verify their commit, event and result. Missing CLI authentication alone does not establish missing connector access. Report absent runs separately from failed runs or an access error. Do not infer a production pipeline from a push or a successful QA release.
- Update the relevant documentation when behavior, data, access, contracts or operations change, and review the canonical support manual as required above. Record a pending publication or verification step when the configured bot cannot be updated through available access.
- Before completion, compare the deliverable with the request and acceptance criteria, finish authorized remaining steps and verify the Trello update. The final report states the result, relevant checks, actual release state and remaining work or limitations, and links to the card and changed files.

## Existing technical safeguards

- `npm run check` runs the Firebase dependency/reference prohibition check, secret scan, BBR checks, maintenance-rule check, typecheck, and lint pipeline as defined in `package.json`.
- QA deployment preflight and runtime checks are enforced by `infra/hetzner/deploy-qa.sh` and `tools/verify-qa-runtime.mjs`.
- Reset scripts have their own environment, database, and confirmation guards. Read the specific script and the operations guide before invoking them; dry-run or preview modes do not authorize write mode.
