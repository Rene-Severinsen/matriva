# Korte vejledninger · 9. december 2026

## Opfølgning: overførsel, QA-godkendelse og publicering af tekster

René har nu udtrykkeligt bestilt de 51 tekstkladder overført, godkendt og
publiceret i **QA**. De tidligere afgrænsninger om kun lokal import nedenfor
beskriver tidligere faser og erstattes af denne efterfølgende indholdsleverance.
Godkendelsen registreres som Renés redaktionelle/driftsmæssige QA-accept;
der opfindes ingen eksterne faglige, tekniske eller sikkerhedsmæssige reviews.
Ingen produktions- eller botpublicering er bestilt.

### QA-inventar og konfliktafgrænsning

Read-only-inventaret viste kun to eksisterende QA-guides: publiceret tagrender
v1 med fire billeder og publiceret vådrum v1 med fem billeder. De gamle tekster,
billedplaceringer og hotspots bevares, og ændringer får nye versioner. De
øvrige 49 guider oprettes som tekstvejledninger uden lokale billedkandidater.
QA har 35 af kildefilens 51 katalogkoblinger. Første capture stoppede på den
første manglende post uden at skrive i databasen. Gennemgangen fandt 16
manglende katalogmetadata-poster (elvarmeservice og de 15 vinterguider).
Overførselsproceduren opretter netop disse fra den uændrede, godkendte kilde;
ingen eksisterende katalogregler, brugeropgaver eller historik omskrives.

Der er oprettet en separat dokumenteret QA-indholdsindgang med read-only
snapshot, fuldt kildehash, præcis QA-targetguard, advisory lock og særskilte
transaktioner til import, QA-accept og publicering. Den lokale importers guards
ændres ikke. Den eksisterende konfigurerede QA-serviceadgang er flyttet uændret
fra deploy-scriptet til en fælles loader med samme runtime-root-/servicechecks;
legitimationsoplysninger udskrives eller gemmes ikke. Et rent SSH-login har
ikke databasekonfigurationen; det ældre `run-first-smoke.sh` forventer password
på stdin og blev ikke kørt. Ingen ad hoc-procescredentialudtræk er udført.

### Forudsætning: bootstrap skal bevare en senere guideversion

Før overførslen blev en genstartsfejl identificeret: kataloglinkeren afviste
alle andre versioner end den oprindelige guide-seed, selv ved en senere version
af samme guide. Den accepterer nu kun efterfølgere, som gennem den gemte
`cloned_from_version_id`-kæde kan føres tilbage til samme seed og template.
Fremmede/ubeslægtede koblinger afvises fortsat. Oprindelige opgave-/historik-
referencer ændres ikke. Regressionstesten dækker direkte/flere efterfølgere,
forkert template, ubeslægtet version og cykelterminering i en lokal transaktion,
som rulles tilbage.

### Kontrol og udførelsesstatus

- QA-target-/hemmelighedsfejltests: **2/2 PASS**.
- Lokal bootstrap-efterfølgertest: **1/1 PASS**, alle scenarier ovenfor.
- Indledende QA-snapshot: read-only **PASS**, to versioner, 49 nye templates,
  16 manglende kildekatalogposter og fem eksisterende vådrumsbilleder.
- Kanonisk supportmanual er gennemgået: den skelner allerede kladder,
  faglig godkendelse og faktisk tilgængelighed. QA-accept er ikke en faglig
  certificering eller offentlig lancering; svarene er fortsat dækkende,
  så manualen og botten er uændrede.

### Faktisk QA-release og publicering

Runtime og indholdsprocedure er committed/pushet som
[`73702a796fb0fa920223aa37ee42d3d9c2f1aa04`](https://github.com/Rene-Severinsen/matriva/commit/73702a796fb0fa920223aa37ee42d3d9c2f1aa04).
Fuldt remote-SHA og ren main blev verificeret. GitHub-connectoren fandt ingen
push-workflowkørsler eller commit-statuschecks for dette SHA.
`npm run check` bestod samlet; guide-review **6/6**, guide-BBR inklusive lokal
DB **2/2** og guidepræsentation **4/4** bestod. 15 lokale dokumentlinks/anchors,
shell-/scriptsyntaks og `git diff --check` bestod også.

Den kanoniske `npm run deploy:qa` gennemførte med **exit 0** før importen:
API-build-checksum matchede, QA-proces `28709` → `44033`, health `ok`, og de
krævede migrationer var anvendt. Derefter blev et nyt read-only snapshot taget
mod det aktuelle QA-indhold; det ældre snapshot blev ikke overskrevet.
Snapshotfilerne ligger kun under `/private/tmp`, indeholder redaktionelle
identifikatorer/kontrolsummer og ingen credentials eller persondata.

Følgende separate transaktioner bestod med det endelige QA-snapshot og uændret
kildehash `3f0d278ba7490430b77a3aa17f1acab07241d843359341ddd355baaee0207cc0`:

- **Import: 51/51.** 49 nye templates, nye versioner af tagrender/vådrum,
  16 manglende katalogmetadata-poster og ni kopierede QA-billedplaceringer.
  Ingen nye billedfiler og ingen lokale billedkandidater overført.
- **QA-accept: 51/51.** `validation_status=approved`, én redaktionel
  QA-acceptregistrering pr. version med den eksisterende SUPER_ADMIN som aktør
  og Renés udtrykkelige instruks som grundlag. Ekstern faglig validering
  påstås ikke; ingen opdigtede safety-/technical-/visual-reviews.
- **Publicering: 51/51.** `publication_status=published`, aktuel versionspointer
  og append-only publiceringsaudit pr. guide. De oprindelige publicerede
  tagrende-/vådrumsversioner forblev publicerede og uændrede som historik.
- **DB-/API-verifikation: 51/51.** Titel, resumé og samtlige sektioner matcher
  kildefilen. API'et vælger de nye publicerede versioner uden preview-header.
  Ni eksisterende billedfiler returnerede HTTP 200 med billedindhold; anonym
  adgang blev korrekt afvist med 401. Den midlertidige session til den
  eksisterende admin blev fjernet efter kontrollen.
- **Bevaring: PASS** i alle faser. Gamle versions-/sektionsrækker,
  billedplaceringer, hotspotindhold og assetmetadata er bevaret. De 50
  oprindelige katalogposters regler samt `maintenance_tasks` og
  `maintenance_recommendations` matcher snapshotkontrolsummerne. Kun guidekoblinger og deres audit er ændret;
  katalogets normale `updated_at` og assetsynkroniseringens `updated_at` er
  udeladt af de respektive indholdskontrolsummer.
  `maintenance_completions` var ikke medtaget i det oprindelige snapshots
  checksumliste; der påstås derfor ikke en særskilt før/efter-checksum for
  afslutningshistorikken. Proceduren skriver ikke til denne tabel. Efter
  gennemgangen er fremtidige snapshots udvidet til eksplicit at medtage
  completions og deres eventuelle undertabeller; gamle snapshots kontrolleres
  fortsat præcis mod deres oprindeligt registrerede tabeller.

Efter publiceringen blev **samme runtimecommit** deployet/genstartet igen
gennem den kanoniske QA-procedure for at afprøve bootstrap med de faktiske nye
katalogkoblinger: **exit 0**, proces `44033` → `48294`, build-checksum og health
bestod. Herefter bestod fuldt DB/API-match **51/51**, alle ni billedfiler,
afvist anonym adgang og bevaringskontrol igen. Genstartsfejlen er dermed også
afprøvet mod de publicerede QA-data, ikke kun i den lokale regressionstest.
Afsluttende read-only capture viste 51 templates, 53 versioner (inklusive de
to gamle), 51 katalogkoblinger og ingen manglende kildekatalogposter. Den
udvidede snapshotkontrol bestod capture og genverifikation af det oprindelige
release-snapshot; de to QA-policytests bestod igen.

Det generelle deployscripts valgfrie adminanalytics-/task-clusterkontrol var
ikke aktiveret med token. Den særskilte indholdsverifikation ovenfor udførte
derimod den faktiske autentificerede guide-/billedkontrol. Ingen fysisk native
iOS-/Android-test eller ny mobilbuild/TestFlight-distribution er udført.

Leverancen er nu **In QA env** på [Trello](https://trello.com/c/Rmrt9jHA).
De 49 nye guider er tekst-only i QA; de to eksisterende billedserier bevares.
Eksternt fagligt review og evt. senere billed-/produktionsrelease er fortsat
særskilte opgaver. Der er ikke udført botpublicering, reset eller produktion.
Dette efterfølgende resultatnotat indgår i et særskilt dokumentationscommit;
API-runtimefilerne er uændrede siden `73702a7`; den lokale snapshotkontrol
for fremtidige kørsler har ovenstående supplerende historikdækning.

Forløbet bruger den dokumenterede QA-indholdsprocedure i
[Hetzner-guiden](../../infra/hetzner/README.md#qa-guide-content).

## Opfølgning: checkfejl, kontrast og godkendt QA-release

René har efter den lokale levering bestilt rettelse af de to konstaterede
begrænsninger, nye kontroller, opdatering af dette notat/Trello og derefter
commit, push og deployment til Hetzner. Han har udtrykkeligt præciseret **QA**;
der er fortsat ingen produktionsrelease eller guide-/botpublicering bestilt.
De tidligere lokal-/ucommittet-angivelser nedenfor beskriver den første
kontrolfase. Guidekildens checksum er fortsat uændret.

### Rettet eksisterende checkfejl

Den historiske rapport `2026-12-07-grouped-commits.md:42` omtaler nu
afhængighedschecks uden den formulering, som referencescanneren afviser.
Kun rapportens ordlyd er rettet; scanner, undtagelser og dependencies er
uændrede. **Hele `npm run check` består**, inklusive referencescan, secret-scan,
BBR-kodebøger, offentlig dataparitet, vedligeholdelsesregler, typecheck og lint.

### Rettet kontrast i lokal læsevisning

Guideområdet har en fast hvid baggrund. Browseradapterens nye
`ReviewColorScheme`-context giver derfor netop guideområdet mobilens eksisterende
lyse palette. De øvrige reviewfaner følger fortsat deres eksisterende temavalg.
Den native app, dens temaer og `GuideIllustration.tsx` er uændrede på både iOS og
Android. Ingen API-kontrakt, database, permissions, SDK, priser eller
persondatabehandling er ændret af disse to rettelser. Den kanoniske
supportmanual er fortsat dækkende og uændret.

`npm run dev:review` er genstartet efter rettelsen mod preview-API på port 4001
med mail/push deaktiveret. Eksport af 51 guider og 35 private filer samt de
eksisterende adgangschecks består. Browseren rapporterer mørkt systemtema,
men guidebilledteksterne er nu `#615E58` og noterne `#202A3C` på hvidt.
Tagrendeguidens fulde forløb er gennemgået visuelt. Alle 51 guider er valgt
igen: alle 80 billedplaceringer indlæst, intet vandret artikel-overflow og
mindste målte kontrast for billedkomponenternes tekst **6,46:1** (krav 4,5:1).
Ingen browserwarnings/-errors. Vådrumsv2 viser fortsat fem billeder uden ekstra
noter eller markører. Ingen fysisk native enhedstest er udført.

Genkørte kontroller efter rettelsen:

- `npm run check`: **PASS**, samlet pipeline.
- `npm run test:guide-review`: **6/6 PASS**, inklusive lokal database.
- `MATRIVA_GUIDE_BBR_DB_CHECK=true npm run test:guide-bbr-content`: **2/2 PASS**,
  herunder fuldt tekstmatch for alle 51 kladder.
- `npm run test:guide-presentation`: **4/4 PASS**.
- `npm run test:mobile-ui-contrast`: **2/2 PASS**, eksisterende lys/mørk palette.
- `npm run prepare:dev-guide-images`: **PASS**, read-only; 50 allerede
  klargjort og én kladde med bevarede vådrumsbilleder. Ingen billedimport.
- 20 lokale dokumentlinks/anchors i fem ændrede dokumenter og
  `git diff --check`: **PASS** før commit.

### Commit, push og faktisk QA-deployment

Leverancen (13 filer) er committed og pushet til `origin/main` som
[`79d48cd85a50c2a5e9f65dce08c47263d9b201e7`](https://github.com/Rene-Severinsen/matriva/commit/79d48cd85a50c2a5e9f65dce08c47263d9b201e7).
Det fulde SHA blev verificeret med `git ls-remote`; checkoutet var rent og
matchede `origin/main`. GitHub-connectoren fandt ingen push-workflowkørsler
eller commit-statuschecks for dette SHA. Der findes ingen `.github`-workflowmappe
i dette checkout; ingen manglende CI-kørsel beskrives som et fejlet check.

`npm run deploy:qa` er kørt gennem den kanoniske procedure og afsluttet med
**exit 0** den 9. december 2026 for samme commit:

- Deploypreflight, hele `npm run check`, shared/API-client/API-build og
  guide-asset-delivery-kontrollen bestod.
- Eksisterende repositoryaktiver blev synkroniseret idempotent til QA S3.
  Scriptet sprang de publicerede tagrende-/vådrumsversioners billedplaceringer
  over som immutable; WebP-varianter blev kontrolleret/klargjort.
- API-runtime blev overført til `/usr/home/b9kady/matriva-qa` via den
  dokumenterede SSH-konfiguration. Lokal og remote API-build-checksum matchede.
- Den præcist identificerede QA-proces blev genstartet via host-supervisor:
  PID `73771` → `28709`. Runtime root og serviceidentitet blev kontrolleret.
- <https://api-qa.matriva.dk/health> rapporterede `ok` efter genstart.
  Runtimeverifikationen bekræftede migrationer 0030, 0031, 0037 og 0038.
- `QA_ADMIN_ACCESS_TOKEN` var ikke til rådighed i kørslen. Den valgfrie
  autentificerede kontrol af guideanalytics, billedlevering og task-clusters
  blev derfor **ikke udført** (`guideAnalytics.verified=false`).

Dette efterfølgende notat registrerer deployment af ovenstående kodecommit og
indgår i et særskilt dokumentationscommit; det ændrer ingen runtimefiler.
Ingen reset, guide-/botpublicering, TestFlight eller produktionsændring er kørt.

### Releaseafgrænsning

`npm run deploy:qa` overfører API-runtime og repositoryets guideaktiver,
men ikke review-batchens tekstkladder til QA-databasen eller den lokale
læsevisning til en offentlig webadresse. De 51 forkortede tekster er derfor
verificeret som **lokale kladder**, indtil en særskilt QA-indholdsprocedure er
godkendt og udført. Ingen eksisterende miljøguard udvides i denne leverance.
Trello-kortet forbliver **In dev env** for selve guideleverancen med separat
registrering af den udførte runtime-deployment til QA.

## Leverance og grundlag

René har bestilt omskrivning af alle vejledninger efter de tre gennemgåede
før/efter-eksempler. Alle 51 er læst og redigeret i kildefilens rækkefølge.
Udgangspunkt: ren main, commit 0f388ce5afc5323c1bc48c4a63538a1d0be9e4e5.
Dette notat gælder lokale ucommittede kildeændringer og den efterfølgende
verificerede import til `matriva_dev`. Kladderne vises i den lokale læsevisning;
der er ikke udgivet en app eller publiceret vejledninger.

- [Guidekilde](../../apps/api/content/guides/review-batch-v1.json): revision
  `concise-guides-2026-12-09`, SHA-256 `3f0d278ba7490430b77a3aa17f1acab07241d843359341ddd355baaee0207cc0`.
- [Godkendt redaktionel retning og skabelon](../product/matriva-anbefalinger-og-vejledninger-beslutningsrecap.md#4-vejledningernes-korte-skabelon).
- [Lokal klargøring](../operations/guide-review-local.md).

## Resultat og afgrænsning

Synlig tekst er reduceret fra 26.935 til 6.340 ord
(ca. 76 %). Optællingen bruger den eksisterende præsentationsfunktion og
medregner titel, resumé, synlige overskrifter, labels og brødtekst. Billedtekster
og skjulte redaktionelle metadata indgår ikke. Der er ikke indført en maksimal
ordgrænse eller forkortet ved blot at skjule eksisterende tekst i visningen.

Formålet vises én gang i resuméet. Hver guide har et kort overblik,
udstyrslinje, konkrete trin, ét resultat og relevante forbehold samlet før
handlingerne. Gentagne hvorfor-afsnit, kontrol efter hvert trin, generiske
forberedelser, fejltekster og printnoter er fjernet. Servicevejledninger
præciserer, at tiden gælder boligejerens forberedelse og opfølgning.

Katalogkoblinger, BBR-regler, sæsoner, gentagelsesintervaller, standardmetadata,
søgeord og billedfiler er sammenlignet med udgangspunktet og bevaret. Titelrettelser
normaliserer imperativet til “Kontrollér”. Der er ingen ændringer i appskærme,
API-ruter, delte skemaer, databaseconstraints, migrationer, adgang, priser eller
persondata. iOS og Android bruger fortsat samme eksisterende præsentationskode.

Den oprindelige vådrumsversion og de oprindelige bootstrap-seeds omskrives ikke.
Importværktøjet skal klone publiceret tekst til en ny kladde og kopiere alle fem
billeder og hotspotdata. Billedimporten er tilpasset til at acceptere den direkte
tekstkladde, når indhold, billedtekster, rækkefølge og hotspotreferencer er
identiske med den publicerede billedkilde. Det gamle billedbaselineformat og
importens miljø- og samtidighedsguards er bevaret.

## Redaktionel kontrol af emnegrænser

- Facade, sokkel, tag og terræn: kun synlige tegn og dokumentation. Ingen
  generelle gas-/el-/modeltekster; relevante afstands-, højde- og gravegrænser
  er bevaret. Nye eller ændrede revner og vedvarende fugt kræver vurdering.
- Ventilation: producentens brugerhandlinger, filtertype og stopanvisning er
  bevaret; kontrol udvides ikke til indregulering eller åbning af tekniske dele.
- Varme: generelt eftersyn forudsætter ikke centralvarme. Elvarme har ingen
  gas- eller vandbårne fejlsymptomer. Varmepumper forudsætter ikke en bestemt
  type eller udformning. Service udføres fortsat af relevant fagperson.
- Gas, olie og el: akutte faresignaler og relevante handlinger er samlet kort.
  Gasvejledninger bevarer oplysningen om at undgå kontakter og åben ild.
- Brønde, tagrender og frost: ingen nedstigning eller dækselåbning; relevant
  stigeadgang ved rensning bevares. Hanens slutstilling følger modellens egen
  frostprocedure frem for en generel ordre om at lukke alle hanetyper.
- Vådrum: tre trin passer fortsat til revne-, hjørne- og misfarvningsbillederne;
  intakt-resultatet vises sidst. Synlige fuger dokumenterer ikke skjult tæthed.
- Alarmer: forskellige formål, manualens testknap og nødprocedure ved reel alarm
  er bevaret. Ingen test med ild eller gas.

Dette er en redaktionel gennemgang; ingen fagperson har godkendt revisionen.
`humanApproval=false` og `editorialStatus=in_review` er bevaret.

## Supportmanual

Den [kanoniske supportmanual](../product/driftshaandbog-og-supportmanual.md),
især afsnit 7 og versionshistorikken, er gennemgået. De gældende svar om
vejledninger, billedvisning, BBR, kladder og grænsen for fagligt arbejde er
fortsat dækkende. Der loves ikke en bestemt lang struktur. Derfor er manualen
uændret, og denne redaktionelle ændring kræver ingen ny botkilde.

## Afsluttende lokal databasekontrol

Fortsættelsen den 9. december 2026 er udført på samme `main`-commit og med
samme kildefil/checksum som ovenfor. De eksisterende ni ændrede filer og dette
notat er bevaret. Ingen guidekilde eller importguard er genskabt eller omgået.

Det første preview i sandboxen gav fortsat `connect EPERM`. Godkendt
eksekvering med adgang til den lokale TCP-port 56432 løste adgangsbegrænsningen;
PostgreSQL-login og SQL er derefter verificeret. Docker-socketen var ikke
nødvendig, og ingen filrettigheder eller databasekonfiguration er ændret.

- `npm run prepare:dev-guide-review`: **PASS**, read-only preview med
  `update_draft=50`, `create_draft=1`. Ingen kildehash-/samtidighedskonflikter.
- `npm run prepare:dev-guide-review -- --apply`: **PASS**, samme 50 kladder
  opdateret og én ny kladde oprettet i én transaktion.
- Afsluttende tekstpreview: **PASS**, `already_prepared=51`.
- `npm run prepare:dev-guide-images`: **PASS**, udelukkende read-only;
  `already_prepared=50`, `cloned_images_preserved=1`. Ingen ny baseline,
  billedimport, billedgenerering eller udskiftning.
- `npm run test:guide-review`: **6/6 PASS**, inklusive alle 51 DB-kladder,
  BBR, konkrete risikogrænser og billedproveniens.
- `MATRIVA_GUIDE_BBR_DB_CHECK=true npm run test:guide-bbr-content`:
  **2/2 PASS**, inklusive fuldt match af titel, resumé og samtlige sektioner
  for alle 51 kladder. Genkørt efter API-opstart og previeweksport: **PASS**.
- `npm run test:guide-presentation`: **4/4 PASS**.

Vådrumsguiden er nu `v2`, `draft` / `in_review`, ID
`gver_review_19c783a878053618e13e0106b42d6f54`, direkte klonet fra den fortsat
publicerede `gver_tjek_fuger_vaadrum_v1`. Alle fem billeder, billedtekster,
placeringer og fire hotspots er bevaret i den nye kladde.

En særskilt read-only før/efter-kontrol beregnede kun kontrolsummer og antal;
ingen brugerdata blev udskrevet eller lagt i repositoryet. Umiddelbart efter
importen var alle 55 tabeller uden for de redigerede guidetabeller identiske.
De 16 publicerede guideversioner og deres 255 sektioner var identiske.
Alle 84 oprindelige billedplaceringer og deres hotspots er også kontrolleret
identiske efter previeweksporten. Der er tilføjet fem placeringer og fire
hotspots til vådrumskladden; eksisterende billedobjekter er uændrede.

API-opstartens eksisterende `syncMaintenanceCatalogItems()` opdaterer
`updated_at` og seed-felter for 50 katalogposter. Derfor ændrede katalogtabellens
samlede checksum sig efter API-opstarten, mens alle de øvrige 54 kontrollerede
tabeller fortsat var identiske. Antallet er fortsat 66 katalogposter; alle 50
seed-reglers felter matcher den uændrede kilde i
`apps/api/src/maintenance-catalog.ts`. Importens egen før/efter-kontrol viste
ingen katalogændring. Der er ikke ændret opgaveregler i kildekoden, og
brugeropgaver/-data er uændrede. Ingen nye migrationer var udestående (39/39
allerede anvendt); ingen reset eller oprydning er kørt.

## Lokal læsevisning og visuel kontrol

Der var ingen lyttende API-/reviewproces på port 4000, 4001 eller 4180 ved
kontrollen. Den dokumenterede separate preview-API blev startet på
`127.0.0.1:4001` med `MATRIVA_GUIDE_PREVIEW_ENABLED=true`, lokalt miljø,
`MATRIVA_MAIL_TRANSPORT=disabled` og `MATRIVA_PUSH_ENABLED=false`. Herefter
blev `npm run dev:review` startet med
`MATRIVA_DEV_REVIEW_API_URL=http://127.0.0.1:4001` og samme mail-/pushgrænser.

Læsevisningen på <http://127.0.0.1:4180> eksporterede **51 guider og 35 private
billedfiler via API'et**. Den eksisterende negative adgangskontrol bestod:
anonym adminadgang 401, almindelig brugers adminadgang 403, kladdebillede uden
preview-header 404 og anonym billedadgang 401. Afgrænset syntetisk adminadgang
bestod. Den midlertidige syntetiske bruger/session blev fjernet efter eksport;
bevaringskontrollen viste uændrede bruger-/sessiontabeller. Notifikationsjobbet
rapporterede `created=0`; mail og push var deaktiveret.

I browseren blev alle 51 guider valgt og kontrolleret i den renderede visning:
alle viste kladdestatus, alle **80 billedplaceringer** var indlæst, og ingen
guideartikel havde vandret overflow ved den aktuelle desktopbredde.
Browseren registrerede ingen warnings eller errors. Fuldsidevisninger af
vådrum, mørtelfuger, varmeinstallation og tagrender blev gennemgået visuelt;
efterårsguidens oversigt og forsidebillede blev også kontrolleret. Vådrumsversion
2 viser overblik, revne ved trin 1, bruseniche ved trin 2, misfarvning ved trin 3
og intakt fuge ved resultatet, uden billedmarkører eller ekstra billednoter.
Dette er browserkontrol af den dokumenterede lokale læsevisning, ikke native
iOS-/Android- eller fysisk enhedstest.

**Eksisterende visuel begrænsning:** I browserens aktuelle mørke farveskema
bruger mobilens billedkomponent lyse billedtekster/noter, mens læsevisningens
artikel har hvid baggrund. Det giver lav kontrast, bl.a. ved mørtelfuger og
tagrender (`#CDC7BC` / `#F4EFE6` på hvidt). Hovedtekst og billeder vises, men
billednoterne er vanskelige at læse. `GuideIllustration.tsx`, temaet og
læsevisningens styling er uændrede i denne leverance. Forholdet skal håndteres
særskilt; denne kontrol er ikke en generel visuel tilgængelighedsgodkendelse.

## Særskilt kontrol af den eksisterende checkfejl

`npm run check` er genkørt og stopper fortsat i referencescanneren på
`docs/verification/2026-12-07-grouped-commits.md:42`. Den gamle rapport nævner
scannerens forbudte navn i en liste over tidligere beståede checks.
Samme linje findes i `HEAD`, filen har ingen lokal diff, og scannerens regler
gælder også rapporttekst. Fejlen skyldes dermed den eksisterende formulering;
der er ikke fundet en ny afhængighed i guideleverancen. Rapporten og scanneren
er uændrede, og den samlede pipeline rapporteres fortsat **FAIL**.

Resten af pipelinekommandoerne er genkørt særskilt og består: secret-scan,
BBR-kodebøger, offentlig dataparitet, vedligeholdelsesregler, typecheck og lint
i alle workspaces. De 17 lokale dokumentlinks/anchors i de fire ændrede
dokumenter og `git diff --check` består. Ingen guards er svækket for at opnå
resultatet.

## Leverancestatus og resterende review

Den bestilte lokale kladdeimport og DB-/browserkontrol er udført. Læsevisningen
er tilgængelig på <http://127.0.0.1:4180>, og
[Trello-kortet](https://trello.com/c/Rmrt9jHA) er opdateret til **In dev env** med
denne lokale, ucommittede leverance og de to særskilte begrænsninger ovenfor.
Renés redaktionelle godkendelse, relevant faglig kontrol, producentrettigheder
og enhedstest afventer fortsat. `humanApproval=false` bevares. Ingen commit,
push, TestFlight, QA-/produktionsdeployment, guide- eller botpublicering.

## Tidligere verifikation før databaseadgang

- `npm run test:guide-bbr-content`: statisk BBR-test PASS, valgfri DB-test SKIP.
- `npm run test:guide-presentation`: 4/4 PASS, herunder den faktiske nye
  vådrumsteksts billedtilknytning.
- `npm run test:guide-review`: 5/6 PASS, herunder BBR, alle 51 strukturer,
  opgavespecifikke risikogrænser og billedproveniens; DB-delen er blokeret
  af `connect EPERM 127.0.0.1:56432`.
- `npm run prepare:dev-guide-review` (read-only): samme EPERM før læsning af
  databasen. Ingen import med `--apply` er udført; intet runtimeindhold er ændret.
- `npm run check`: stoppede i scanner for forbudte referencer på den uændrede
  `docs/verification/2026-12-07-grouped-commits.md:42`. Det er en reference i
  et tidligere kontrolnotat, ikke en ny afhængighed. Øvrige delchecks er kørt
  særskilt.
- Secret-scan, BBR-kodebøger, offentlig dataparitet og vedligeholdelsesregler:
  PASS. Syntaxkontrol af ændrede import-/billedværktøjer: PASS.
- `npm run typecheck` og `npm run lint`: PASS i alle workspaces, inklusive
  fælles iOS-/Android-kode. Ingen native build eller enhedstest er udført.
- 17 lokale dokumentlinks og anchors samt `git diff --check`: PASS.

Når databaseadgangen er tilgængelig: Kør tekstimportens preview og
`npm run prepare:dev-guide-review -- --apply`, dernæst
`npm run prepare:dev-guide-images` som read-only billedkontrol,
`npm run test:guide-review` og den valgfrie DB-kontrol beskrevet i
[lokal gennemgang](../operations/guide-review-local.md). Genstart derefter
læsevisningen. Kontrollér de faktiske kladder og billeder på skærm, herunder
vådrumsserien. Der er ikke udført browser-, native-, QA- eller produktionskontrol.
Ingen commit, push, deployment, guidepublicering eller botpublicering.

### Opfølgende forbindelsesdiagnose

René bekræftede, at Docker kører. Read-only kontrol viser, at Dockers proces
lytter på TCP-port 56432, som også er den dokumenterede dev-port i
`docker-compose.dev.yml` (56432 → 5432). Direkte TCP-forbindelsesforsøg til
både `127.0.0.1:56432` og `[::1]:56432` afvises med `EPERM` på `connect`, før
PostgreSQL-login eller SQL kan udføres. `docker ps` afvises desuden med
`permission denied` på den lokale Docker-socket.

Det understøtter, at denne sessions kørselsbegrænsninger blokerer adgangen.
Containerens PostgreSQL-health og login er ikke verificeret, da adgang til
både TCP og Docker-API afvises. Der er ikke ændret filrettigheder, Docker,
databasekonfiguration eller sessionsrettigheder. Import kræver adgang fra
eksekveringssessionen til den eksisterende lokale TCP-port; Docker-socketadgang
er ikke nødvendig for selve tekstimporten.

## Alle vejledninger i gennemgået rækkefølge

| Nr. | Vejledning | Før, ord | Efter, ord |
| --- | --- | ---: | ---: |
| 1 | Vurder facade og overfladebehandling (`foraar_facade_overflade`) | 516 | 114 |
| 2 | Kontrollér facade for revner og skader (`foraar_facade_revner`) | 513 | 112 |
| 3 | Kontrollér fundament for revner (`foraar_fundament`) | 514 | 108 |
| 4 | Forårstjek af huset (`foraar_huset`) | 496 | 134 |
| 5 | Kontrollér ventilation i kælder (`foraar_kaelderventilation`) | 492 | 106 |
| 6 | Service på mekanisk ventilation (`foraar_mekanisk_ventilation`) | 504 | 126 |
| 7 | Kontrollér mørtelfuger i facade (`foraar_moertelfuger`) | 506 | 118 |
| 8 | Kontrollér mos og belægninger på tag (`foraar_mos_tag`) | 524 | 115 |
| 9 | Efterse skorsten og inddækning (`foraar_skorsten_inddaekning`) | 505 | 109 |
| 10 | Efterse solceller visuelt (`foraar_solceller`) | 500 | 110 |
| 11 | Efterse tagfladen (`foraar_tagflade`) | 499 | 105 |
| 12 | Kontrollér tag og inddækninger (`foraar_tag_inddaekninger`) | 496 | 107 |
| 13 | Efterse samlinger i tagrender (`foraar_tagrendesamlinger`) | 507 | 101 |
| 14 | Kontrollér udendørs el (`foraar_udendoers_el`) | 510 | 110 |
| 15 | Kontrollér udendørs vandhane (`foraar_udendoers_vandhane`) | 513 | 116 |
| 16 | Kontrollér varmegenvinding (`foraar_varmegenvinding`) | 504 | 104 |
| 17 | Skift ventilationsfiltre (`foraar_ventilationsfiltre`) | 502 | 116 |
| 18 | Rens ventilationsriste (`foraar_ventilationsriste`) | 498 | 101 |
| 19 | Efterse fuger omkring vinduer og døre (`foraar_vinduesfuger`) | 504 | 102 |
| 20 | Klargør udendørs vandinstallationer til frost (`frostklargoer_udendoers_vand`) | 648 | 147 |
| 21 | Kontrollér fjernvarmeunit (`kontroller_fjernvarmeunit`) | 542 | 126 |
| 22 | Kontrollér nedløbsrør (`kontroller_nedloebsroer`) | 624 | 156 |
| 23 | Kontrollér terræn og afvanding nær huset (`kontroller_terraen_afvanding`) | 622 | 127 |
| 24 | Kontrollér terrænets fald fra huset (`kontroller_terraenets_fald`) | 592 | 126 |
| 25 | Kontrollér vinduestætninger (`kontroller_vinduestaetninger`) | 604 | 141 |
| 26 | Rens tagrender (`rens_tagrender`) | 570 | 169 |
| 27 | Rens udendørs afløbsriste (`rens_udendoers_afloebsriste`) | 609 | 149 |
| 28 | Service på elvarmeanlæg (`service_elvarme`) | 524 | 135 |
| 29 | Service på gasfyr (`service_gasfyr`) | 519 | 154 |
| 30 | Service på oliefyr (`service_oliefyr`) | 498 | 147 |
| 31 | Service på varmepumpe (`service_varmepumpe`) | 527 | 145 |
| 32 | Test radiatorventiler (`test_radiatorventiler`) | 569 | 144 |
| 33 | Tjek fuger i vådrum (`tjek_fuger_vaadrum`) | 510 | 141 |
| 34 | Få varmeinstallationen efterset (`varmeinstallation_eftersyn`) | 548 | 164 |
| 35 | Kontrollér isdannelse ved tagrender, nedløb og afløbsveje (`vinter_afloeb_is`) | 518 | 120 |
| 36 | Følg op på centralvarmeanlæg under frost (`vinter_centralvarme`) | 509 | 118 |
| 37 | Følg op på elvarmeanlæg under frost (`vinter_elvarme`) | 518 | 125 |
| 38 | Følg op på fjernvarmeunit under frost (`vinter_fjernvarmeunit`) | 499 | 107 |
| 39 | Følg op på gasfyr under frost (`vinter_gasfyr`) | 521 | 117 |
| 40 | Vintertjek af huset (`vinter_huset`) | 509 | 120 |
| 41 | Kontrollér ildsted og skorsten før eller under vinterbrug (`vinter_ildsted`) | 524 | 127 |
| 42 | Kontrollér kuliltealarm og røgalarm (`vinter_kulilte_alarm`) | 521 | 120 |
| 43 | Følg op på oliefyr under frost (`vinter_oliefyr`) | 508 | 123 |
| 44 | Kontrollér sne- og isbelastning på tag og udhæng (`vinter_tag_sne`) | 532 | 120 |
| 45 | Kontrollér udendørs belysning og adgangsforhold i mørke og glat føre (`vinter_udendoers_adgang`) | 506 | 119 |
| 46 | Kontrollér frostpåvirkede vandrør og installationer (`vinter_vandinstallationer`) | 505 | 117 |
| 47 | Følg op på varmepumpe under frost (`vinter_varmepumpe`) | 511 | 114 |
| 48 | Kontrollér huset efter storm, frost eller kraftigt snevejr (`vinter_vejrligsskade`) | 528 | 134 |
| 49 | Kontrollér ventilation og kondens i vinterperioden (`vinter_ventilation_kondens`) | 516 | 109 |
| 50 | Vurder dræn og brønde (`vurder_draen_broende`) | 587 | 137 |
| 51 | Efterårstjek af huset (`efteraar_huset`) | 514 | 128 |
