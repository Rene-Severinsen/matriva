# Otte Matriva-kort klar til lokal gennemgang

Grundlag: `main` ved `323b262fc6d6b5ec0c29218b6a818de42d16bb38` plus lokale,
ucommittede ændringer fra 2. december 2026. Ingen commit, push, QA-deployment,
TestFlight-distribution eller produktionsændring er udført.

## BBR-gennemgang · 3. december 2026

Den samlede kontrol af 51 vejledninger, rettelser og resultater er samlet i
[BBR-verifikationsnotatet](2026-12-03-guide-bbr-audit.md).

## Seneste rettelse: opgaven først og ingen tal på billederne

René præciserede, at talmarkørerne ikke var bestilt. De er nu fjernet helt
fra billederne i både mobilkomponenten og den lokale læsevisning. Relevante
forklaringer står som almindelig tekst ved billedet. Vådrumsguiden får ingen
tilføjede billednoter; dens godkendte tekster, billedfiler og billedtekster
er bevaret.

Billedplanen `house-a-guide-images-2026-12-02-v3` starter med selve opgaven.
Helhusbilleder bruges kun ved gennemgang af hele huset. Tagrender, nedløb,
fuger og andre komponenter vises tæt på. De 50 kladders korte beskrivelser
og 35 generiske indledninger er strammet op. Tagrendeguidens beskrivelse er
nu præcis “Gennemgang af tagrender og nedløb”. Konkrete sikkerhedsanvisninger
er bevaret i de relevante afsnit.

Visningen af vådrumsguidens eksisterende billedplaceringer er også rettet:
revne ved trin 1, brusenichens overgange ved trin 2, misfarvning ved trin 3
og intakt fuge ved resultatkontrollen. Sammen med introduktionsbilledet
vises alle fem godkendte billeder. En fælles præsentationsfunktion og en
regressionstest fastholder denne placering uden ændring af API-kontrakten.

Kontrol på den lokale, ucommittede tilstand den 2. december 2026:

- `npm run check` bestod. Guide-review og guide-præsentation bestod med
  henholdsvis 3 og 3 tests, inklusive den konkrete vådrumsregression.
- iOS- og Android-bundling bestod; ingen fysisk enhed er afprøvet.
- `test:house-a-bathroom-reference` validerede referencen og alle fem
  godkendte vådrumsfiler. Billedimportens slutkontrol rapporterede 50
  allerede klargjorte kladder og én uændret publiceret guide.
- Browserkontrol viste tagrende/nedløb som opgavebilleder, den præcise korte
  beskrivelse og nul billedknapper eller talmarkører. Vådrumsguidens fem
  billeder indlæste og fulgte trinnenes emner; ingen ekstra billednoter.
- Den smalle browservisning havde ingen vandret overflow og alle fem
  billeder indlæste. Dette er en browserkontrol af mobilkomponenten,
  ikke en native iOS-/Android-test.
- `git diff --check` og lokale dokumentlinks bestod.

Supportmanualen er v1.4 til lokal review. SHA-256:
`e3d0906488143c6633ea3a7d3f1ea65fc6f72db803ee32b50fbdc79186fcd20d`.
Aktiv bot er ikke opdateret; godkendelse, publicering og live bottests
afventer. Ingen commit, push eller deployment er udført.

De følgende afsnit dokumenterer tidligere lokale iterationer. Omtale af
principskitser, billedmarkører, modal og ældre manualversioner er historik;
denne seneste rettelse beskriver den aktive dev-visning.

## Tidligere visuel rettelse: realistiske materialer

Principskitserne nedenfor blev afvist og er **erstattet i alle 50 ændrede
guidekladder**. Den eksisterende publicerede vådrumsguide er bevaret. Aktiv
leverance: 21 fotografiske hus-/materialevarianter genereret med det indbyggede
imagegen-værktøj og 9 originale produkteksempler fra Nilan, DUKA, Redan, Vaillant,
Weishaupt, Danfoss, FireAngel og HWAM. De 30 leveringsbilleder fylder samlet
cirka 7,2 MB. Originale producentkilder, modeller, prompts, reference-checksums
og billedchecksums fremgår af
[billedmanifestet](../../apps/api/content/guides/house-images-v2.json).

René har godkendt huset som udgangspunkt, der må få opgavespecifikke tilføjelser
som skorsten og kælder. En senere korrektion præciserer kravet om reel rumdybde
og sammenhængende geometri. Fem billedkandidater er frasorteret, herunder den
afviste sokkel med en tynd væg uden rumdybde, et spejlvendt hus og en ukorrekt
genereret radiatortilslutning. Rettede billeder bruger konsistent facadeprojektion;
radiatormotivet bruger producentens faktiske foto. Se
[guidevariantbeslutningen](../product/house-a-guide-variants.md).

De tre opdaterede guide-regressioner bestod med kontrol af alle 51 guider,
30 billedfilers integritet/provenance og de aktive kladders præcise billedplan.
`test:house-a-canonical-renders` bekræfter uændrede, godkendte A01–A05.
Maskinelle filchecks beviser ikke alene korrekt pixelgeometri. Renés visuelle
godkendelse og relevant faglig kontrol af kandidaterne afventer. Producenternes
offentlige videreudgivelsestilladelse er ikke verificeret; de bruges alene lokalt.

Supportmanualen er nu v1.3, lokal til review. Aktiv bot er ikke opdateret.
De 35 kladder med den forældede tekstnote om principskitser er rettet til
Matriva-huset og produkteksempler. Den endelige billedimport rapporterer
50 allerede klargjorte kladder og én uændret publiceret guide. Det lokale API
leverer alle 51 guider og 35 forskellige billedfiler inklusive vådrumsguidens
eksisterende materiale. Anonym adgang, almindelig brugers adminadgang og
billedadgang uden preview-header er afvist som forventet.
Browseren er kontrolleret efter genbygning: den korrigerede sokkel og dens
kontrolpunktsmodal, kældervariant med DUKA-rist, Danfoss-radiatorfoto og FireAngel
kuliltealarm blev indlæst uden billedfejl. Den gamle skitsetekst er væk fra
de kontrollerede kladder. `npm run check` bestod på den endelige kode.
Resten af rapporten dokumenterer den oprindelige dev-leverance; tidligere
skitseomtaler beskriver derfor det nu erstattede billedsæt.

## #72 Efterårsvejledninger

Alle 16 aktive efterårsopgaver har nu en guidekobling i lokal DEV. Den manglende
“Efterårstjek af huset” er tilføjet som kladde. Eksisterende tekstguider har
fået billedmateriale og hotspots i kladdeversioner; publiceret historik bevares.

## #76 Vinter og forår

De 15 vinter- og 19 forårsvejledninger er genbrugt og redigeret. De har nu
illustrationer, separate kontrolpunkter, printmetadata og eksplicit
`in_review`-status. Ingen ny faglig godkendelse er påstået.

## #77 Tekstoptimering

Alle 51 seneste guideleverancer indgår i versioneret indhold. 35 tekster er
omskrevet med konkrete observationer, normal betjening, sikker adgang og
opfølgning. Fejl om “I forår”, “I vinter”, “stabil fodfæste” og om skader “ser
normalt ud” er fjernet fra de seneste versioner. Præsentationen viser nu instruktion før resultatkontrol,
uafhængigt af PostgreSQL JSONB-nøglernes rækkefølge. De gamle publicerede versioner
er uændrede som historik. De 16 publicerede versioners tekst/checksum blev
sammenlignet før og efter import og var identiske.

## #78 Abonnementslayout

“Fornyes” kræver bekræftet automatisk fornyelse og en fremtidig fornyelsesdato.
Ellers vises adgangsperioden. Gratis PRO bruger sin egen varighed, også hvis der
findes gamle Apple-oplysninger. Expo Go og Android indlæser ikke expo-iap;
native iOS-køb bevarer den eksisterende verificerede StoreKit-kæde.

## #82 Apple-hændelsesflow

Den eksisterende admin-tidslinje er bevaret og gennemgået med det faktiske
panel og syntetiske hændelser i browseren: detaljer, filtre, ældre hændelser og
fortolkede/rå felter. Lokale signerede transaktionstests gennemløber backend,
entitlements, fejl, dubletter, forældede events og rå auditdata. Rå signerede
payloads er ikke lagt i denne rapport eller Trello.

## #84 Årsabonnement

Måneds-/årsvalg anvender det valgte produkt. Den lokale regression gennemløber
et signeret årskøb, gentaget synkronisering, opsigelse med fortsat adgang,
fornyelse og udløb. UI-valget “Årligt” og tilhørende tekst er afprøvet i den
faktiske præsentationskomponent. Dette er ikke et køb hos Apple Sandbox.

## #85 Apples leveringshistorik

Serveren kontrollerer bruger/transaktion/miljø og registrerer rå læsning før
returnering. Migration 0041 udvider den eksisterende audit uden at kopiere rå
historik til endnu et lager. Fortsættelse er bundet til bruger og filtre, bruger
fast tidsvindue og Apples dokumenterede query-token. Browserens faktiske panel
er afprøvet med to sider og filterændring; API-/auditkontroller er særskilt testet.

## #86 Supportmanual

Den kanoniske manual er opdateret til version 1.2 og vises uændret i
dev-læsevisningen. Den beskriver kladder, principskitser, kontrolpunkter og
abonnementsdatoer med bevarede pris-/launchforbehold. Renés godkendelse,
publicering til faktisk bot/Gem og de 17 live bottestscenarier afventer.

## Kontrol og praktiske grænser

- `npm run check`, API-build og admin-build bestod lokalt.
- `test:subscription-presentation`, `test:apple-notification-history`,
  `test:apple-billing-timeline`, `test:guide-review`, `test:guide-presentation`,
  `test:mobile-api-compatibility` og `test:entitlements-contract` dækker de
  berørte kontrakter og fejl. Alle 32 tests bestod (9 + 7 + 1 + 3 + 2 + 5 + 5).
- Det lokale API har leveret alle 51 guider og 51 forskellige billedfiler til
  læsevisningen. Uautoriseret billed-/adminadgang afvises.
- Browserkontrol omfatter billedmodal, måneds-/årsvalg, ukendt/bekræftet
  fornyelse, Android-adgangsvisning, Apple-detaljer, filtre og fortsættelse.
  Ved den kontrollerede smalle viewport var der ingen vandret overflow.
- iOS- og Android-bundling (`bundle:mobile:ios` / `bundle:mobile:android`)
  bestod som statisk kontrol. Det er ikke en native-device-kørsel.
- Ingen nye permissions, SDK'er, tracking, offentlige delingslinks eller
  personlige boligdata er tilføjet. Billing-audit indeholder aktør, målbruger,
  miljø og oprindeligt transaktions-ID og bevarer eksisterende slettekaskader.
- Fysisk iOS/Android, native StoreKit, rigtig Apple-produktkonfiguration og
  aktiv bot er ikke verificeret. Simulatoråbning fejlede i computerstyringen;
  bundling er ikke sidestillet med en native kørsel.

[Lokal procedure og reviewvisning](../operations/guide-review-local.md).

Åbn [den lokale dev-gennemgang](http://127.0.0.1:4180), mens `npm run dev:review`
kører. Siden er en læsevisning af de berørte komponenter og data; den erstatter
ikke en native app- eller StoreKit-test.

Trello: [#72](https://trello.com/c/84whf51K), [#76](https://trello.com/c/gEMjNaNE),
[#77](https://trello.com/c/Rmrt9jHA), [#78](https://trello.com/c/0WB455td),
[#82](https://trello.com/c/iqKfDoOJ), [#84](https://trello.com/c/8sD3Qkkv),
[#85](https://trello.com/c/AUGU4Lf9), [#86](https://trello.com/c/VVvIZwfK).
