# Mobilens UI og tilgængelighed

Den lokale ændring fra 3. december 2026 følger Apples Human Interface Guidelines
inden for den eksisterende fælles React Native/Expo-app. Den tilføjer ingen
backendfelter, migrationer, SDK'er, permissions, tracking eller rettigheder.
StoreKit, sessions, medlemsadgang, private filer og backendens entitlements er
uændrede. Android har samme funktioner og fejlhåndtering; køb er fortsat kun
tilgængeligt i den eksisterende native iOS-købsflade.

## Husets journal

[Det godkendte mobiloplæg](../design/mobiloplaeg/index.html) og
[velkomstskitsen](../design/mobiloplaeg/velkomst.png) er de visuelle referencer.
Velkomstskærmen viser hele det eksisterende `welcome-hero.png` med `contain`.
På andre skærmproportioner udfylder en uskarp gengivelse af samme foto kanterne.
Safe area og rulning beskytter titlen og handlingerne ved større systemtekst.

Overblik og Mit hus bruger den valgte boligs private foto og adresse. Uden foto
får adressen en blækblå flade. Vedligehold adskiller aktive opgaver og historik.
En opgave med en konkret frist får dato i margenen, mens en sæsonopgave beholder
sin sæsonangivelse. Forbedringer ordnes efter afslutningsdato og historik efter
udførelsesmåned. Guidens titel, foto og arbejdsafsnit følger hinanden i læseretningen.
Arkivet viser rapporter og manualer/garantier først. De øvrige mapper kan foldes
ud, og valgt mappe forbliver synlig, når listen foldes sammen. De seneste filer
sorteres efter oprettelsestid. Kontoflader, dialoger og notifikationer deler
samme typografi, linjer og lyse/mørke overflader.

Mere åbner direkte med sin egen titel. Profilrækken viser brugerens gemte
visningsnavn, og en højrepil markerer hver række, der kan åbnes. Log ud ligger
centreret efter sidste menupunkt. Klokken findes fortsat på de øvrige faner.

## Udseende og layout

`src/theme.ts` definerer lyse og mørke semantiske farver. `src/useTheme.ts`
bygger komponenternes styles ud fra `useColorScheme`, så ændringer i systemets
udseende slår igennem uden genstart på både iOS og Android. Knappers tekstfarve
er adskilt fra kortenes baggrundsfarve. Foto/illustrationer bevares; logoer kan
tones, og velkomstfotoet dæmpes i mørk tilstand.

Bundmenuen indgår i det normale layout inden for appens eksisterende native
SafeAreaView. Den bruger ingen antaget bundafstand på 34 punkter. Læseindhold
har en maksimal bredde, overskrifts-/handlingsrækker kan ombrydes, og dokumenters
kategorier skifter til én kolonne ved smal skærm eller større systemtekst.
React Natives tekstskalering er bevaret. Vigtig brødtekst er 17 punkter.

Udført-knappen og standardboligens checkbox har 44 × 44-punkters trykfelter
omkring de eksisterende mindre symboler. Fælles sekundære/kompakte knapper,
standalone luk-handlinger og dokumentets tilbageknap har mindst 44 punkters
højde. Overskrifter har en overskriftsrolle; switches og filtre beskriver deres
funktion og valg. Notifikationsklokken angiver antal ulæste, og beskeder tilbyder
en eksplicit tilgængelig slettehandling med bekræftelse. Swipe og langt tryk er
bevaret. Native VoiceOver/TalkBack skal fortsat prøves på enheder.

## Gemning, fejl og ugemte ændringer

Opgaveredigering venter på API-bekræftelse og beholder kladden med en synlig
genforsøgsbesked ved fejl. Tilbage, annullering og faneskift beskytter ændret
opgaveindtastning; navigation er blokeret under gemning. Dokumentformularen
viser API-/filfejl inde i modalen og rydder først kladden efter succes.
Annullering af dokument og note kræver bekræftelse ved ugemt indtastning.
Notemodalen kan scrolles og bruger platformens eksisterende tastaturtilpasning.

En bekræftet API-skrivning behandles som gemt, også hvis efterfølgende
genindlæsning af oversigten fejler. Serverens returnerede opgave/dokument
opdaterer den lokale liste; en separat besked forklarer opdateringsfejlen.
Brugeren skal ikke genindsende et allerede gemt dokument.

Faneskift nulstiller ikke Mit hus. Vedligehold og Mere har hver sin valgte
vejledning; læsning af en opgaves vejledning flytter ikke brugeren til Mere.
Tilbage i en vejledning fører til dens oprindelige visning.

Et tomt dokumentarkiv tilbyder at tilføje det første dokument. En tom søgning
tilbyder at nulstille søgning og filtre. Mere → Hjælp åbner mailklienten med
`hej@matriva.dk` som modtager, uden beskedindhold og uden automatisk afsendelse.
Kan mailklienten ikke åbnes, vises kontaktadressen i en dialog.

## Kontrol og releasegrænse

- `npm run check` er den samlede statiske kontrol.
- `npm run test:mobile-ui-contrast` kontrollerer 19 farvepar i hvert tema mod
  kontrastmålet 4,5:1 for små tekster.
- `npm run preview:mobile-ui` viser velkomsten, Mere samt de faktiske dokument-, opgave- og
  notekomponenter med syntetiske data på `http://127.0.0.1:4190`. **Kør regression**
  kontrollerer ventende/fejlet/bekræftet opgavegemning og kassér-beskyttelse.
  Visningen bruger browseradaptere for native primitiver og kalder ingen API,
  database, filvælger, mailklient, push eller butik.
- `npm run preview:subscription`, `npm run test:subscription-presentation` og
  `npm run test:guide-presentation` kontrollerer de eksisterende præsentationer.
- `npm run bundle:mobile:ios` og `npm run bundle:mobile:android` kontrollerer
  Expo-/Hermes-bundling. De bygger/distribuerer ikke et TestFlight-build.

Før release skal begge platforme afprøves fysisk med lys/mørk tilstand, ændring
af udseende mens appen er åben, stor tekst, VoiceOver/TalkBack, tastatur,
netværksfejl og de eksisterende køb-/restore-forløb. iOS skal omfatte en lille
skærm uden home indicator og en skærm med safe-area-bund; tablet skal kontrolleres
med varierende vinduesbredde. Browseradapteren kan ikke bevise native layout,
skærmlæserfokus, native swipe eller StoreKit-adfærd.

Kilder: [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility),
[Layout](https://developer.apple.com/design/human-interface-guidelines/layout),
[Typography](https://developer.apple.com/design/human-interface-guidelines/typography),
[Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars),
[Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback),
[Modality](https://developer.apple.com/design/human-interface-guidelines/modality),
[Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
og [VoiceOver](https://developer.apple.com/design/human-interface-guidelines/voiceover).
