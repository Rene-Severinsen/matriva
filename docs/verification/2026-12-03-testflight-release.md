# TestFlight · iOS 0.1.0 (25) · 3. december 2026

Status: **Tilgængelig for den eksisterende interne Testgruppe.**

Apple API bekræftede `processingState=VALID`, `internalState=IN_BETA_TESTING`
og `expired=false` den 3. december kl. 16:41 dansk tid. App Store Connect viste
derefter build 25 med gruppen **Testgruppe** og én invitation. En fysisk
installation eller funktionstest på en iPhone er ikke udført af denne kørsel.

[Build 25 i App Store Connect](https://appstoreconnect.apple.com/teams/3b33b94d-8414-4c62-9160-3b31ae3f7d9f/apps/6795626324/testflight/ios/c3e97f90-7757-4dc2-be9e-6d3651c9858a).
[Trello #35](https://trello.com/c/47vfvHKv).

## Kilde og miljø

- Kilde: pushet `main` / `a7118eb587265052c30eb6ad5a02d9a379ce859c`.
- Build kørt fra en ren, detached checkout af dette commit. Andre lokale
  ændringer i hovedarbejdskopien indgår ikke og er bevaret.
- Entry point: `npm run deploy:testflight`, implementeret i
  [deploy-testflight.mjs](../../tools/deploy-testflight.mjs).
- Profil: `testflight` i [eas.json](../../apps/mobile/eas.json), iOS / store.
- App: `dk.matriva.app`, Expo-projekt `5aaec5f2-9f31-470c-9fc3-ae4ba5054f22`.
- API: `https://api-qa.matriva.dk`, miljølabel `QA`.
- Version/build: `0.1.0 (25)`, automatisk øget fra 24 via EAS.
- Standalone-snapshot: `1c6fcd468bc059e48d2b6bd4aec5f9a60b2cc4d5`.

40 kilde-, asset- og profilfiler er sammenlignet byte for byte mellem den rene
kildecheckout og det indsendte snapshot; alle var identiske. Lokale miljøfiler
og credentials kopieres ikke til snapshot'et. EAS-miljønavnet var `production`
(standard for store-distribution), uden serverdefinerede plain-text/sensitive
variabler. De eksplicitte QA-værdier fra TestFlight-profilen blev indlæst, og
QA-adressen er også bekræftet i den færdige JavaScript-bundle.

## Build og Apple-indsendelse

| Trin | Verificeret resultat |
|---|---|
| EAS-build | `FINISHED`, afsluttet `2026-12-03T14:50:09.909Z` / kl. 15:50 dansk tid |
| Apple-indsendelse | `FINISHED`, uden fejl, afsluttet `2026-12-03T15:38:04.620Z` / kl. 16:38 dansk tid |
| Apple-behandling | `VALID`, ikke udløbet |
| Intern TestFlight | `IN_BETA_TESTING`; gruppen Testgruppe bekræftet i UI |
| Ekstern TestFlight | `READY_FOR_BETA_SUBMISSION`; ikke sendt til eksternt beta-review i denne opgave |

- EAS-build-id: `55bceacb-34f6-41f3-b914-5a91ae1dd208`.
  [Build og logs](https://expo.dev/accounts/joinitdk/projects/matriva/builds/55bceacb-34f6-41f3-b914-5a91ae1dd208).
- EAS-submission-id: `edde298b-7ce1-4235-879d-0cf0be07f003`.
  [Submission](https://expo.dev/accounts/joinitdk/projects/matriva/submissions/edde298b-7ce1-4235-879d-0cf0be07f003).
- Apple-build-id: `c3e97f90-7757-4dc2-be9e-6d3651c9858a`.

Deploy-scriptet afsluttede med exitkode 0 og ryddede sit midlertidige standalone-
projekt op. Der blev kun oprettet ét cloud-build og én Apple-indsendelse.

## Kontrol af den færdige appfil

- IPA-størrelse: 16.913.703 bytes.
- SHA-256: `e262c7cb952dc343be8b89b18a75dacaa4691c37572fea29539e0e9289d99cb4`.
- `CFBundleIdentifier=dk.matriva.app`, `CFBundleShortVersionString=0.1.0`,
  `CFBundleVersion=25`. Minimum iOS: 16.4.
- `ITSAppUsesNonExemptEncryption=false`.
- `codesign --verify --deep --strict`: PASS med systemets certifikatvalidering.
  Første kontrol i sandboxen kunne ikke etablere certifikattillid; samme
  uændrede app bestod med den nødvendige systemadgang. Ingen tillidsindstillinger
  eller sikkerhedskontroller er ændret eller omgået.
- Entitlements: `application-identifier=6DH786UWXC.dk.matriva.app`, team
  `6DH786UWXC`, `aps-environment=production`, `get-task-allow=false`.
- Native låseversioner kontrolleret: Expo `57.0.8`, expo-font `57.0.1`,
  expo-modules-core `57.0.7`, expo-modules-jsi `57.0.4`,
  expo-modules-autolinking `57.0.9`.
- QA `/health`: HTTP 200, `status=ok`, `service=matriva-api`. Dette er alene
  en health-kontrol, ikke en autentificeret funktionstest af QA.

## Håndterede hændelser

Første lokale forsøg stoppede ved en forbigående Expo GraphQL-forbindelsesfejl
før oprettelse af cloud-build. Det dokumenterede forløb blev genstartet fra samme
rene kildecommit og med de samme låste afhængigheder.

Apple afviste først live profilvalidering og TestFlight-gruppeopsætning med 403
på grund af en opdateret Apple Developer Program License Agreement. René
godkendte selv aftalen; Apple-kontoen bekræftede udstedt 29. oktober 2026 og
accepteret 3. december 2026. Et efterfølgende ASC API-kald bekræftede, at
adgangen var genoprettet. Ingen aftale er accepteret på Renés vegne af agenten.

Den oprindelige indsendelse stod derefter i Expos submitterkø og gennemførte
uden genoprettelse eller dubletupload. Apples faktiske modtagelse blev først
bekræftet som Processing i UI og derefter som VALID / IN_BETA_TESTING via API.

## Afgrænsning og resterende kontrol

- BBR-/guiderettelserne i API og guideindhold er **ikke deployed til QA** af
  denne opgave og bliver ikke frigivet gennem et nyt iOS-build alene.
- Ingen produktionsrelease eller ekstern TestFlight-beta-review er udført.
- Fysisk iOS-installation, login og funktionstest af appen afventer brugertest.
- Android er ikke bygget eller distribueret ved denne TestFlight-leverance.
- Ingen nye SDK'er, permissions eller persondataflows er tilføjet.
- Dette frigivelsesnotat dokumenterer releasen fra 3. december. Den efterfølgende
  [grupperede Git-leverance](2026-12-07-grouped-commits.md) ændrer ikke indholdet
  af build 25; en ny Git-commit er ikke en ny TestFlight-distribution.
