# BBR-gennemgang af alle 51 vejledninger · 3. december 2026

Kontrolleret lokalt på `main` ved `5202c8ac76a9eccceb43c21491aa1051fa677916`
plus eksisterende lokale ændringer og denne rettelse. Kontrollen er udført før commit/push. Ingen QA- eller produktionsrelease,
TestFlight-distribution eller fysisk enhedstest er udført.

### Resultat og afgrænsning

Alle 51 guideversioner i [review-batchen](../../apps/api/content/guides/review-batch-v1.json)
er gennemgået: indledning, kontrolpunkter, forberedelse, sikkerhed, hjælpetekst,
printnoter, billedtekster/-plan og katalogkoblinger. Begge oprindelige guide-seeds
er dækket af de samme to biblioteksguider. Fem kladder er rettet; 46 andre
vejledninger er bevaret, herunder den publicerede vådrumsguide. Billedfiler og
billedplaceringer er uændrede.

`varmeinstallation_eftersyn` kræver den generelle `heating_system`-komponent.
Hele dens tekst bruger nu varmeinstallation frem for centralvarme, og den
forudsætter ikke radiatorer. Serviceguiderne for elvarme og varmepumpe påstår
ikke længere, at en registrering er foretaget på læserens bolig. Elvarmens
forberedelse forudsætter ikke vandbårne symptomer, varmepumpeguiderne ikke en
udedel, og facadeguiden ikke puds.

BBR kan dokumentere den registrerede installation, brændsel, materialer og visse
bygningsforhold. Koderne beskriver ikke model, servicehistorik, varmepumpens
luft-/vandtype, facadebehandling, konkrete mørtelfuger eller synlig tilstand.
Derfor bevares almindelige forbehold om disse forhold. Producentbilleder og
Matriva-huset er eksempler; de påstås ikke at vise brugerens konkrete bolig.

### Rettet BBR-grundlag for varmevejledninger

[Varmeafledningen](../../apps/api/src/bbr-heating-facts.ts) er udskilt fra
[den eksisterende synkronisering](../../apps/api/src/db.ts) og kontrolleret mod
[repositoryets BBR-kodelister](../../apps/api/src/public-data/codebooks.ts).

- Supplerende varmepumpe overskriver ikke længere den primære varmetype eller
  fjerner fyr/fjernvarme fra anbefalingsgrundlaget. Begge kan være relevante.
- Elvarme giver `electric_heating`, og installation 2/6 giver
  `central_heating_source`, som de eksisterende vinterguider kræver.
- Installation 3 er en ovn med skorsten; den udlægges ikke som centralvarme.
- En varmepumpe beviser ikke vandbåren varmefordeling. Ukendt primær installation
  og uoplyst supplerende varme bliver ikke til opdigtede forhold; positiv
  supplerende varme bevares også uden primærdata.
- Brugerens egne facts/komponenter har fortsat forrang. Katalogreglerne fra det
  godkendte workbook, API-skemaer, husadgang og entitlements er uændrede.

Ingen migration eller masseopdatering er kørt. Afledte varmeoplysninger dannes
via den eksisterende synkronisering ved senere facts-/kataloglæsning. Der er ikke
læst private husdata; tests bruger syntetiske kodekombinationer og redaktionelt
lokalt indhold. Ingen nye persondata, permissions, SDK'er, tracking, slette- eller
eksportkonsekvenser. iOS og Android modtager samme eksisterende API-format og tekst.

### Gentag tekstkontrollen

`npm run test:guide-bbr-content` kontrollerer guidekildens BBR-afgrænsning uden
lokal database eller billedkandidater. Fuld lokal tekstparitet kan kontrolleres med
`MATRIVA_GUIDE_BBR_DB_CHECK=true npm run test:guide-bbr-content`; denne del bruger
en read-only transaktion og de eksisterende guards for en loopback-dev/test-DB.

`npm run prepare:dev-guide-review` viser en kontrolleret lokal tekstimport uden
skrivning. `npm run prepare:dev-guide-review -- --apply` opdaterer kun kontrollerede
kladder eller kloner ændrede publicerede versioner. Kildehash og draft-status
kontrolleres i en transaktion. Eksisterende billedreferencer bevares, og værktøjet
skriver hverken bruger-/husdata, QA eller produktion. Tekstimport alene opretter
ikke de lokale billedkandidater og publicerer ingen guider.

Den lokale billedgennemgang og læsevisning har deres eget igangværende arbejde.
BBR-leverancen indeholder guidekilden, tekstimporten og varmeafledningen.

### Kontrolresultater

- `npm run check`: PASS efter rettelse af en tuple-typingfejl i den nye helper.
- `npm run test:guide-review`: 4/4 PASS. Alle 51 lokale guideversioners fulde
  sektionsindhold svarer til review-batchen; eksisterende billeder og publiceret
  vådrumsindhold bevares.
- `npm run test:guide-presentation`: 3/3 PASS.
- `npm run test:mobile-api-compatibility`: 5/5 PASS.
- `npm run test:recommendation-applicability`: 32/33 PASS, inklusive alle tre nye
  varme-regressionstests. Den eksisterende test “mobile maintenance keeps tasks
  and recommendation discovery in separate views” forventer et link over
  filtrene. Det allerede ændrede mobile layout placerer linket nederst. Denne
  tekst-/BBR-rettelse ændrer hverken det layout eller testens positionskrav.
- `npm run dev:review`: API-preview på separat loopback-port 4001 leverede
  alle 51 guider og 35 private billedfiler. Anonym adgang, almindelig brugers
  adminadgang og billedadgang uden preview-header blev afvist; syntetisk admin
  blev accepteret. Den midlertidige syntetiske testbruger blev fjernet.
  [Læsevisningen](http://127.0.0.1:4180) er startet med de opdaterede tekster
  og den præcise manual v1.7. Den eksisterende API på port 4000 er bevaret.
- `git diff --check`, lokale dokumentlinks og præcis dækning af alle 51 guide-
  nøgler i nedenstående tabel: PASS.
- Lokal tekstimport: fem kontrollerede kladder opdateret; senere varmepumpe-
  præcisering opdaterede kun samme kladde. Den publicerede version er bevaret.

Supportmanualen er v1.7 til lokal gennemgang. Godkendelse, publicering af den
præcise kanoniske fil til aktiv bot og kontrol af den aktive version afventer.
QA-/produktionsverifikation og fysisk iOS-/Android-test er ikke udført.

Review-batch SHA-256: `a59e3f83f90c039f3a5b2db4bd6a15e3bd4465120337fc42252adb58de37d3e7`.

### Kontrol af det afgrænsede commit

BBR-leverancen er stage'et separat fra andet igangværende arbejde og kopieret
fra Git-indexet til en isoleret checkout. `npm run check`, guide-præsentation
(3/3) og mobilens API-kompatibilitet (5/5) bestod også her. Anbefalingstesten gav samme 32/33-resultat, inklusive de tre
beståede nye varmetests og den uændrede layouttest, der fejler på det eksisterende
layout. Guidekildens statiske BBR-test bestod; dens valgfrie DB-test blev sprunget
over i den isolerede checkout og bestod særskilt 2/2 med lokal DB-kontrol.

### Gennemgang pr. vejledning

| Guide | BBR-forhold eller kildegrænse | Vurdering |
|---|---|---|
| `foraar_facade_overflade` | Ydervægsmateriale; overfladebehandling ukendt | Rettet: forudsætter ikke længere puds. |
| `foraar_facade_revner` | Ydervægsmateriale | Generel synlig kontrol uden bestemt facademateriale. |
| `foraar_fundament` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `foraar_huset` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `foraar_kaelderventilation` | Kælderareal; ventilation kræver separat komponent | Kælder og ventilation vurderes særskilt; ingen automatisk slutning om ventilation fra kælderareal. |
| `foraar_mekanisk_ventilation` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `foraar_moertelfuger` | Ydervægsmateriale; konkrete fuger ukendt | Afgrænset til synlige mørtelfuger; materialekoden beviser ikke eksponerede fuger. |
| `foraar_mos_tag` | Tagmateriale | Materialeneutral observation; ingen antagelse om tegl, asbestindhold eller bæreevne. |
| `foraar_skorsten_inddaekning` | Varmeinstallation/supplerende varme kan vise skorsten | Ingen påstand om bestemt ildsted, brændsel eller skorstenstilstand. |
| `foraar_solceller` | Solvarme er forskelligt fra solceller | Solceller kræver separat komponent; solvarmekoden bruges ikke som bevis. |
| `foraar_tagflade` | Tagmateriale | Materialeneutral observation; ingen antagelse om tegl, asbestindhold eller bæreevne. |
| `foraar_tag_inddaekninger` | Tagmateriale | Materialeneutral observation; ingen antagelse om tegl, asbestindhold eller bæreevne. |
| `foraar_tagrendesamlinger` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `foraar_udendoers_el` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `foraar_udendoers_vandhane` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `foraar_varmegenvinding` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `foraar_ventilationsfiltre` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `foraar_ventilationsriste` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `foraar_vinduesfuger` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `frostklargoer_udendoers_vand` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `kontroller_fjernvarmeunit` | Varmeinstallation, opvarmningsmiddel og supplerende varme | Korrekt afgrænset til installationstypen; model og tilstand opfindes ikke. |
| `kontroller_nedloebsroer` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `kontroller_terraen_afvanding` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `kontroller_terraenets_fald` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `kontroller_vinduestaetninger` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `rens_tagrender` | Tagmateriale er forskelligt fra tagrendemateriale | Ingen slutning om tagrendens materiale fra BBR-tagmateriale. |
| `rens_udendoers_afloebsriste` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `service_elvarme` | Varmeinstallation, opvarmningsmiddel og supplerende varme | Rettet: ingen opdigtet registrering eller vandbårne fejlsymptomer. |
| `service_gasfyr` | Varmeinstallation, opvarmningsmiddel og supplerende varme | Korrekt afgrænset til installationstypen; model og tilstand opfindes ikke. |
| `service_oliefyr` | Varmeinstallation, opvarmningsmiddel og supplerende varme | Korrekt afgrænset til installationstypen; model og tilstand opfindes ikke. |
| `service_varmepumpe` | Varmeinstallation, opvarmningsmiddel og supplerende varme | Rettet: ingen opdigtet registrering eller forudsat udedel. |
| `test_radiatorventiler` | Varmeinstallation, opvarmningsmiddel og supplerende varme | Radiatorkontrol; BBR beskriver ikke antallet eller typen af radiatorventiler. |
| `tjek_fuger_vaadrum` | Vådrumssignal fra badeforhold/-antal | Godkendt tekst og alle fem billedplaceringer uændrede. |
| `varmeinstallation_eftersyn` | Varmeinstallation, opvarmningsmiddel og supplerende varme | Rettet: generelt eftersyn af varmeinstallation; ingen centralvarme-/radiatorforudsætning. |
| `vinter_afloeb_is` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `vinter_centralvarme` | Varmeinstallation, opvarmningsmiddel og supplerende varme | Korrekt afgrænset til installationstypen; model og tilstand opfindes ikke. |
| `vinter_elvarme` | Varmeinstallation, opvarmningsmiddel og supplerende varme | Korrekt afgrænset til installationstypen; model og tilstand opfindes ikke. |
| `vinter_fjernvarmeunit` | Varmeinstallation, opvarmningsmiddel og supplerende varme | Korrekt afgrænset til installationstypen; model og tilstand opfindes ikke. |
| `vinter_gasfyr` | Varmeinstallation, opvarmningsmiddel og supplerende varme | Korrekt afgrænset til installationstypen; model og tilstand opfindes ikke. |
| `vinter_huset` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `vinter_ildsted` | Supplerende varme kan vise brændeovn/pejs | Ingen slutning om servicehistorik eller sikker drift. |
| `vinter_kulilte_alarm` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `vinter_oliefyr` | Varmeinstallation, opvarmningsmiddel og supplerende varme | Korrekt afgrænset til installationstypen; model og tilstand opfindes ikke. |
| `vinter_tag_sne` | Tagmateriale | Materialeneutral observation; ingen antagelse om tegl, asbestindhold eller bæreevne. |
| `vinter_udendoers_adgang` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `vinter_vandinstallationer` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `vinter_varmepumpe` | Varmeinstallation, opvarmningsmiddel og supplerende varme | Rettet: forudsætter ikke en bestemt varmepumpetype. |
| `vinter_vejrligsskade` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `vinter_ventilation_kondens` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
| `vurder_draen_broende` | Afløbsforhold er forskelligt fra konkrete dræn | Dræn kræver separat komponent; kun synlige forhold omtales. |
| `efteraar_huset` | Generel kontrol; ingen specifik BBR-egenskab påstås | Bevaret. Synlig tilstand og konkret udførelse skal kontrolleres lokalt. |
