# Matriva UI – lokal kontrol mod Apples HIG

Leverance bestilt af René 3. december 2026 efter UI-gennemgangen i chatten.
Grundlag: `main` ved `323b262fc6d6b5ec0c29218b6a818de42d16bb38` plus eksisterende
lokale ændringer og denne UI-opdatering. Ved denne første kontrol var ændringerne lokale og ucommittede.
Kontrollen omfattede hverken push, migration, QA-deployment, EAS-build,
TestFlight-distribution eller produktionsændring. Tidligere lokale guide-/billingændringer bevares.

## Leveret

1. Udført og standardbolig har 44 × 44-punkters trykfelter omkring de små
   symboler. Kompakte/fælles knapper og luk-handlinger er gjort større.
2. Opgavegemning venter på API-bekræftelse og beholder kladden ved fejl.
   Dokumentfejl vises i den aktive formular. En bekræftet skrivning forveksles
   ikke med fejl i efterfølgende genindlæsning.
3. Lyse og mørke semantiske farver har kontrolleret kontrast. Knaptekst er
   adskilt fra kortenes overfladefarve.
4. Vedligehold og Mere har hver sin valgte vejledning; opgavevejledninger
   skifter ikke hovedfane. Mit hus nulstilles ikke af faneskift. Tilbageknapper
   er placeret før skærmoverskrifter i de fælles overskriftsrækker.
5. Bundnavigation følger den eksisterende SafeAreaView gennem normalt layout.
   Brødtekst er større, overskriftsrækker ombrydes ved stor tekst, og
   dokumentkategorier bruger én kolonne ved smal skærm/større tekst.
6. Overskrifter, switches, filtre og ulæste beskeder har tydeligere semantik.
   Notifikationer tilbyder en eksplicit tilgængelig slettehandling med
   bekræftelse; swipe og langt tryk bevares.
7. Annullering beskytter ugemt dokument-/noteindtastning. Opgaveindtastning
   beskyttes ved tilbage, annullering og faneskift. Notemodalen kan scrolles
   og har egen tastaturbevidst scrollreference.
8. Alle normale appskærme og tilknyttede komponenter følger systemets lyse/mørke
   udseende på begge platforme. Styles genbruges pr. farvepalette.
9. Et tomt arkiv tilbyder første dokument; tom søgning tilbyder nulstilling.
   Hjælp åbner mailklienten med `hej@matriva.dk`, uden automatisk afsendelse.

Se [UI-kontrakten](../architecture/mobile-ui.md),
[notifikationskontrakten](../architecture/notifications-v1.md) og
[abonnementsskærmen](../architecture/subscription-screen.md).

## Udførte checks

| Kontrol | Resultat og afgrænsning |
|---|---|
| `npm run check` | Bestået: referenceforbud, secrets, BBR, vedligeholdelsesregler, alle workspaces' typecheck/lint |
| `npm run test:mobile-ui-contrast` | 2/2 bestået; 13 semantiske farvepar i hvert tema opfylder 4,5:1 |
| `npm run test:subscription-presentation` | 9/9 bestået |
| `npm run test:guide-presentation` | 3/3 bestået; godkendt vådrumsrækkefølge bevaret |
| `npm run preview:subscription` | Bestået; eksisterende køb-/administrationshandlinger i syntetiske Free/Pro-tilstande |
| `npm run bundle:mobile:ios` | Bestået, Expo/Hermes-export; intet EAS-/TestFlight-build |
| `npm run bundle:mobile:android` | Bestået, Expo/Hermes-export; intet distribueret Android-build |
| `git diff --check` | Bestået |
| Dokumentlinks | 16 relative links i de berørte kontrakter, compliance og manual valideret |

Browserkontrol på `npm run preview:mobile-ui`, kun syntetiske props og adaptere
for native primitiver:

- Regressionen bekræftede, at redigering bliver åben under ventende gemning,
  beholder ændret titel og viser fejl ved afvisning, samt afslutter efter
  bekræftet genforsøg. Annullering og “Fortsæt redigering” bevarede kladden;
  eksplicit kassering afsluttede den.
- Dokumentets førstegangshandling, kilde-/typevalg, synlig fejl i modalen,
  bevaret titel, kassér-beskyttelse og vellykket gemning blev afprøvet.
- Noten blev bevaret efter Annuller → Fortsæt redigering.
- Begge små kontrolsymbolers nominelle trykfelter målte cirka 44 × 44 i
  browseradapteren.
- Mørkt tema med tekstskalering 1,8 og målt viewportbredde 303 CSS-pixels viste
  én kategorikolonne og ingen vandret side-overflow. Dokumentoverskriften
  ombrød før tilføj-knappen; deres områder overlappede ikke.

Dette er lokal komponentkontrol, ikke autentificeret API-/QA-runtime eller native
skærmlæser-/tastatur-/gesturetest. Ingen API, database, privat fil, push,
mailafsendelse eller butik blev kaldt fra UI-fixturen.

## Entydig lokal version

SHA-256 af de kontrollerede hovedkilder:

| Fil | SHA-256 |
|---|---|
| `apps/mobile/src/App.tsx` | `e1ab418c0057d42b51b6109970438bd661217f7af96005c4b9a8d82335d7fa61` |
| `apps/mobile/src/theme.ts` | `f563568a203f506e17689d6c9e8ce914a704ccea9d1ad25dd20d977a1ef332ac` |
| `apps/mobile/src/useTheme.ts` | `0cae692f4156c9a67f280baca4c721b358effb81589609b07aa9585c85478c66` |
| `apps/mobile/src/screens/SubscriptionView.tsx` | `4d61e685dba5ba829b355f159b72e81cc0f9ef9d2805d763ba0f6c63ec2f0ec0` |

Bundlefiler under `/private/tmp/matriva-dev-bundle-{ios,android}`:

- iOS: `index-a695e2acd200dd178e0b856c5ac5780c.hbc`.
- Android: `index-2f5e8ea7beadc0f53f1a4f7386475a15.hbc`.

## Resterende kontrol og publicering

Fysisk iOS/Android, VoiceOver/TalkBack, tastatur, native safe areas, ændring af
systemudseende mens appen er åben, tabletvinduer, autentificeret QA og de
eksisterende native StoreKit-forløb afventer. Følg enhedsmatricen i UI-kontrakten.
Ingen platform/build er distribueret, og ingen ny brugerbekræftet test er noteret.

[Den kanoniske supportmanual](../product/driftshaandbog-og-supportmanual.md) er
revideret til lokal version 1.5. SHA-256:
`9057b6b674903cb46f458d42ada453289bb552e22ddb0b2f7c99c9cc7abaa62e`.
Publicering til aktiv Gemini Gem/website-bot og aktiv versionskontrol afventer
identificeret, skrivbar adgang til den konfigurerede vidensbase. Ingen parallel
botkilde eller offentlig tilgængelighed er oprettet eller påstået.

Trello: [grafisk design](https://trello.com/c/Wzl8cVx8).

## Efterfølgende implementering af Husets journal

Renés godkendte [designoplæg](../design/mobiloplaeg/index.html) og den
[reviderede velkomst](../design/mobiloplaeg/velkomst.png) er nu omsat til den
fælles mobilapp. Kontrollen gælder lokalt, ucommittet arbejde på main over
`323b262fc6d6b5ec0c29218b6a818de42d16bb38`. SHA-256 for den kontrollerede
App.tsx er `f58c0b8344e0545ff6adab813b90ccdc6a9575bbd361d37c371f2666cb03def1`.

- `npm run check` og `git diff --check` gennemført.
- `npm run test:mobile-ui-contrast` gennemført med 19 kontrastpar i hvert tema.
  `npm run test:subscription-presentation` gennemført med 9 tests,
  `npm run preview:subscription` med kontrol af abonnementsstatusser og
  `npm run test:guide-presentation` med 3 tests.
- `npm run bundle:mobile:ios` og `npm run bundle:mobile:android` eksporterede
  Hermes-bundlerne `index-a5a0fa97aebf69be32df15c9d244cdc5.hbc` og
  `index-867265649f8f2772a3ee8f6f87100ebf.hbc`.
- Mit hus blev visuelt kontrolleret i den aktive iPhone Air-simulator under
  lokal udvikling. Velkomstkomponentens originale foto på 853 × 1844 pixels,
  skalering, titel og handlinger blev kontrolleret i browseradapteren. Et
  separat SE-forsøg nåede systemdialogen til åbning af Expo Go.
- Browseradapteren gennemførte opgavekontrollen med gemmefejl, genforsøg og
  kassering i lys visning og mørk visning med forstørret tekst. Et syntetisk
  dokument blev tilføjet, og både udvidet mappeliste og filtre blev åbnet.
- Fuld visuel rundgang på fysiske iOS-/Android-enheder, VoiceOver/TalkBack,
  native køb og distribution afventer. Supportmanual 1.6 er lokal.

## Afsluttende kontrol af Mere, 3. december 2026

På iPhone Air-simulatoren viste Mere profilnavnet under Profil, højrestillede
pile, to grupper af menupunkter og Log ud inden for skærmen ved den testede
tekststørrelse. Den lokale komponentvisning blev kontrolleret med og uden
adgang til deling. René godkendte efterfølgende designet og bestilte commit og push.
