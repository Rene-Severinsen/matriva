# Gruppering af lokale leverancer og rettelse af to tests

René bestilte 7. december 2026 rettelse af de to testfejl fra gennemgangen af
ucommittede ændringer samt commit og push af hele leverancen i separate grupper.
Udgangspunktet var `main` / `a7118eb587265052c30eb6ad5a02d9a379ce859c`, 15 ændrede
tracked filer og 46 nye filer. De tidligere lokale leverancer er bevaret.

## Commitgrupper

| Gruppe | Commit | Indhold |
|---|---|---|
| Apple-historik | `2e8f3854f19edb3bc6b7c011381cc2b357a9d61a` | Transaktions-/miljøkontrol, audit før rå svar, fortsættelse, timeout, admin, additive API-felter, migration 0041 og tests |
| Guideassets og lokalt review | `bbcaa656a07d6d029a5f402477330305f74c078c` | Alle 30 billedkandidater, manifest, baselines, billedplan, lokale import-/reviewværktøjer, regression og dokumentation |
| Free-deling og testrettelser | `6b17d11a43d14d0727cc3daa416c9a2fc16b7090` | Åben Deling & adgang med PRO-information på Free, preview og de to testrettelser |
| Fælles dokumentation | Committen med dette notat | Compliance, kanonisk supportmanual, det historiske TestFlight-notat og denne samlede kontrol |

Package-scripts er fordelt mellem Apple- og guidecommitten. Den fælles
dokumentation er samlet efter de funktionelle commits. Git-historikken angiver
den endelige dokumentationscommit; dens eget ID indlejres ikke i filen.

## Testrettelser

`test-recommendation-applicability-v1.mjs` fastholder nu Find opgaver efter
opgavefiltrene inden for selve `MaintenanceScreen`. Den tidligere forventning
om rækken før filtrene stemte ikke med den allerede godkendte og committede UI.
Der er ikke flyttet på brugerfladen for at gøre testen grøn.

`smoke-house-invitation-entitlements.mjs` bruger `source='complimentary'` til den
syntetiske PRO-ejer. Den tidligere `source='admin'` blev afvist af den eksisterende
constraint fra migration 0038. Ingen databaseconstraint eller entitlementregel
er ændret. Testen gennemløber nu invitation via både ID og token, Free-modtagelse
og afvisning af en Free-brugers forsøg på at sende en invitation. Dens egne
syntetiske brugere og bolig ryddes op i den eksisterende cleanup.

## Verifikation den 7. december 2026

Efter testrettelserne bestod:

- `npm run test:recommendation-applicability`: **33/33**.
- `npm run test:house-invitation-entitlements`: **PASS**, lokal API og
  `matriva_dev`, syntetiske brugere og console-mail uden ekstern afsendelse.
- `npm run check`: **PASS**, inklusive secret-/afhængigheds-/BBR-/regelchecks,
  typecheck og lint.

Fokuschecks fra den umiddelbart forudgående gennemgang samme dag bestod også:
Apple-historik 7/7, syntetisk Apple-billing/audit 1/1 i lokal DEV,
guide-review 4/4 med læsning af alle 51 lokale guideversioner og billedprovenance,
mobil API-kompatibilitet 5/5, abonnementspræsentation 9/9 og guidepræsentation 3/3.
De 61 filer fra den gennemgang blev kontrolleret mod deres SHA-256 før
grupperingen og var uændrede. Kun de to tests samt dokumentationen er rettet
efter disse fokuschecks. Testresultaterne repræsenterer kodetilstanden i
`6b17d11`; den efterfølgende commit ændrer kun dokumentation.

Staged filgrupper og `git diff --check` er kontrolleret før hver commit.
Lokale Markdown-linkmål kontrolleres før dokumentationscommitten.
Repositoryet har ingen `.github`-workflows; push er ikke et bevis for CI eller
deployment. Remote-commit og eventuelle eksterne checks verificeres efter push
og registreres på [Trello #92](https://trello.com/c/FHJZZCUr).

## Release- og godkendelsesstatus

- Migration 0041 var allerede anvendt i lokal DEV før opgaven. Den er nu
  versionsstyret sammen med Apple-serverændringen. Ingen QA-/produktionsmigration
  eller nyt deployment er udført i denne opgave.
- Guidebillederne forbliver kandidater med afventende menneskelig/faglig
  godkendelse. De ni producentbilleder er fortsat alene til lokal review med
  uafklarede publiceringsrettigheder; se [guidevariantbeslutningen](../product/house-a-guide-variants.md).
- Den [kanoniske supportmanual](../product/driftshaandbog-og-supportmanual.md)
  er gennemgået og versionsstyret. Publicering til den aktive bot, kontrol af
  aktiv kildeversion og live bottests er fortsat ikke udført. Git-publicering
  dokumenterer ikke bottens aktive viden.
- [TestFlight 0.1.0 (25)](2026-12-03-testflight-release.md) blev bygget fra ren
  `a7118eb`. Disse nye commits indgår ikke i build 25. Ingen ny TestFlight-build
  eller fysisk iOS-/Android-test er udført ved denne Git-leverance.
