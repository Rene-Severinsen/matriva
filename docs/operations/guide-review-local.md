# Lokal gennemgang af vejledninger

Leverancen `dev-review-2026-12-02` med tekstrevisionen
`concise-guides-2026-12-09` er et redaktionelt review, som René skal kunne
gennemgå i dev. Det oprindelige batch-ID bevares, så importen fortsat kan
genkende sine eksisterende kladder. Den publicerer ingen vejledninger,
botviden, app eller API.

## Kilder og afgrænsning

- [Review-batch](../../apps/api/content/guides/review-batch-v1.json) indeholder
  de seneste tekster, katalogkoblinger, metadata og forventet kildeversion for
  51 vejledninger efter den
  [korte skabelon](../product/matriva-anbefalinger-og-vejledninger-beslutningsrecap.md#4-vejledningernes-korte-skabelon),
  herunder efterårsguiden. Alle tekster er til gennemgang, også den nye
  vådrumskladde. Tidligere publicerede versioner ændres ikke.
- Renés billedreview afviste principskitserne. Den aktive billedleverance er
  [House A-billedmanifestet](../../apps/api/content/guides/house-images-v2.json):
  21 genererede fotografiske hus-/materialevarianter og 9 originale
  produkteksempler fra producenter. Hotspotdata gemmes separat, men vises ikke
  som tal eller markører. Forklaringer er almindelig tekst ved billedet.
- [Guidevariantbeslutningen](../product/house-a-guide-variants.md) tillader
  relevante tilføjelser som skorsten og kælder, men kræver fysisk sammenhængende
  rum og geometri. Grundmodellens godkendte A01–A05 bevares.
- [Prompts](../../tools/guide-house-image-prompts.mjs), reference-checksums,
  model/kilde for produkter, billedchecksums og fem afviste kandidaters
  begrundelser bevarer provenancen. Kun de 30 manifestbilleder bruges i de
  ændrede kladder bortset fra vådrumsguidens eksisterende fotoserie.
  Producenternes publiceringstilladelse er endnu ikke
  verificeret; disse kandidater er alene til lokal dev-gennemgang.
- Eksisterende godkendte guidebilleder genbruges. Publicerede guideversioner,
  deres aktuelle pointere og tidligere task-/historikreferencer bevares.
  Vådrumsguidens ændrede tekst oprettes i en ny kladde med kopi af den
  publicerede versions fem billeder, billedtekster og hotspotdata.
- Ændrede og nye versioner er `draft` / `in_review`. Der indsættes ingen
  opdigtede reviewregistreringer eller menneskelige godkendelser.

## Forberedelse i dev

Start den eksisterende PostgreSQL-container. Kør fra repositoryroden:

```sh
npm run prepare:dev-guide-review
npm run prepare:dev-guide-review -- --apply
npm run prepare:dev-guide-images -- --capture # kun første gang; bevar eksisterende baseline
npm run prepare:dev-guide-images
npm run prepare:dev-guide-images -- --apply
npm run test:guide-review
```

Uden `--apply` er kommandoen read-only. Med `--apply` accepterer den kun en
loopback-database med navnet `matriva_dev` eller `matriva_test`, lokalt miljø
og lokal object storage. QA og produktion afvises. Der bruges én
databasetransaktion og en advisory lock. Hver eksisterende version kontrolleres
mod kildens hash, eller mod en uændret kladde fra samme værktøj. Andre samtidige
redaktionelle ændringer skal afklares før import; de overskrives ikke.

Publicerede versioner klones ved ændringer. Kun kontrollerede kladders indhold
redigeres. Billedfiler har checksum-baserede, immutable objektnøgler og kopieres
med kontrol af allerede eksisterende filer. Værktøjet sletter ingen objekter og
ændrer ingen bruger-, hus- eller dokumentdata. En fejl ruller DB-transaktionen
tilbage; nye billedobjekter beholdes til et sikkert genforsøg.

Forbered billedbaseline én gang med `npm run prepare:dev-guide-images -- --capture`
efter tekstforberedelsen og før den første billedudskiftning. Det gemmer
redaktionelle billedreferencer og en hash fra en read-only DB-transaktion.
`--capture` nægter at overskrive en eksisterende baseline. Ved en ren
tekstrevision genbruges den eksisterende billedleverance; der optages ikke en
ny baseline. Billedimporten kræver
samme lokale miljø/storage-guards, uændret tekst og uændrede billedreferencer
eller sin egen allerede klargjorte leverance. Den aktuelle billedrækkefølge er
v3 med sin egen baseline; v2-baselinen bevares. Opgavens motiv vises først, og
et generelt husfoto bruges kun til egentlige husgennemgange. Kun kladders placements/hotspots
udskiftes. Ingen billedobjekter eller publicerede guideversioner slettes.

En gentagelse af samme leverance er idempotent. Eksisterende katalogregler
overskrives ikke. Manglende katalogkoblinger registreres med eksisterende audit;
en ukendt aktør udgives ikke for at være en menneskelig redaktør.

## Visning og adgang

```sh
MATRIVA_ENVIRONMENT=local MATRIVA_PUSH_ENABLED=false MATRIVA_MAIL_TRANSPORT=disabled MATRIVA_GUIDE_PREVIEW_ENABLED=true npm run dev:api
npm run dev:admin
MATRIVA_ENVIRONMENT=local MATRIVA_PUSH_ENABLED=false MATRIVA_MAIL_TRANSPORT=disabled npm run dev:review
```

- API: `http://127.0.0.1:4000`
- Admin: `http://127.0.0.1:5173/admin/guides`, med almindeligt SUPER_ADMIN-login.
- Lokal læsevisning: `http://127.0.0.1:4180`.

Hvis port 4000 bruges af en lokal API uden kladdevisning, kan en separat preview
startes uden at ændre den eksisterende proces:

```sh
PORT=4001 HOST=127.0.0.1 MATRIVA_ENVIRONMENT=local MATRIVA_PUSH_ENABLED=false MATRIVA_MAIL_TRANSPORT=disabled MATRIVA_GUIDE_PREVIEW_ENABLED=true npm run dev:api
MATRIVA_DEV_REVIEW_API_URL=http://127.0.0.1:4001 MATRIVA_ENVIRONMENT=local MATRIVA_PUSH_ENABLED=false MATRIVA_MAIL_TRANSPORT=disabled npm run dev:review
```

`MATRIVA_DEV_REVIEW_API_URL` accepterer kun en lokal HTTP-origin uden sti,
loginoplysninger eller query-parametre. Både API og læsevisning bruger fortsat
de eksisterende lokale database- og preview-guards.

Læsevisningen bruger de faktiske komponenter `SubscriptionView`,
`GuideIllustration` og `BillingAuditPanel`. Vejledninger og alle viste billedfiler
hentes gennem det lokale API med en afgrænset syntetisk testbruger, som fjernes
efter eksport. Den kontrollerer også afvist anonym adgang, afvist almindelig
bruger på admin-ruter og afvist billedadgang uden preview-header. En afgrænset
syntetisk admin bruges kun til kontrol af den eksisterende SUPER_ADMIN-grænse.
Ingen legitimationsoplysninger gemmes i læsevisningen. Kun repositoryets
redaktionelle guideleverance og den præcise kanoniske manual medtages.

Den godkendte vådrumsserie viser alle fem placeringer: overblik, revne,
bruseniche/hjørner, misfarvning og intakt resultat. `inline`-kontekst vises
mellem første og næste trinbillede, og `after` vises ved resultatkontrollen.
Guide 02 får hverken tal, billedmarkører eller ekstra annotationstekst.
Billedimporten accepterer både den publicerede billedkilde og dens direkte
tekstkladde, når billeder, billedtekster, rækkefølge og hotspotindhold er
identiske. Den udskifter ikke vådrumsserien.

Betalingsdata og priser i læsevisningen er tydeligt markerede eksempler. De kan
ikke købe, kontakte Apple eller ændre produktdata. Det er en gennemgang af
komponenterne i browseren, ikke dokumentation for et fysisk native-device-test.
Kommandoen lytter kun på loopback og udstiller ingen generel fil- eller API-proxy.

Guideområdet har en fast lys baggrund og bruger derfor eksplicit mobilens lyse
tema til billedtekster og billednoter, også når browserens systemtema er mørkt.
Afgrænsningen ligger i browseradapteren; den native apps systemtema og de øvrige
reviewfaners temavalg ændres ikke.

Mobilens normale login og SecureStore bevares. For at se kladder skal både
API'ets `MATRIVA_GUIDE_PREVIEW_ENABLED=true` og mobilens
`EXPO_PUBLIC_MATRIVA_GUIDE_PREVIEW=true` være sat i et godkendt ikke-produktionsmiljø.
Billedforespørgsler bruger samme eksplicitte preview-header og session som
guidekald. Expo Go viser adgang og måneds-/årsvalg uden falske priser eller køb;
StoreKit kræver det eksisterende native iOS-build. Android tilbyder fortsat
ingen Google Play-køb.

## Kontrol mod BBR

Den samlede gennemgang af 51 vejledninger den 3. december 2026 findes i
[verifikationsnotatet](../verification/2026-12-02-in-progress-dev-review.md).
Tekster må ikke modsige kendt varmeinstallation eller materiale, og generiske
bibliotekstekster må ikke opfinde en registrering på læserens bolig. BBR afgør
ikke producentmodel, tilstand eller alle detaljer om varmefordeling og overflader.

Efter en tekstrettelse genkøres tekstforberedelsen og `npm run test:guide-review`.
Testen sammenligner alle 51 lokale guideversioners fulde sektionsindhold med
review-batchen. Eksisterende billedplaceringer og den tidligere publicerede
vådrumsversion bevares; den nye vådrumstekst kontrolleres som kladde.
En allerede åben læsevisning indeholder en eksport fra opstartstidspunktet;
genstart `npm run dev:review` for at vise de nye tekster og den aktuelle manual.

## Efter gennemgang

Renés review af dev er ikke en QA-/produktionsrelease eller automatisk faglig
certificering. Registrér konkret redaktionelt, teknisk, sikkerheds- og visuelt
review med kildeversion, ansvarlig og resultat. Publicering sker først gennem
den eksisterende kontrollerede lifecycle efter den relevante godkendelse.

QA-overførsel af indhold bruger den særskilte, godkendte
[QA-indholdsprocedure](../../infra/hetzner/README.md#qa-guide-content). Dette
lokale værktøj kan fortsat ikke bruges til at skrive til QA. API-kode/migrationer følger
den [kanoniske QA-procedure](../../infra/hetzner/README.md).

Den [kanoniske supportmanual](../product/driftshaandbog-og-supportmanual.md)
skal godkendes og derefter publiceres som præcis samme fil til den aktive bot.
Aktiv kildeversion og manualens 17 bottestscenarier skal verificeres der.
