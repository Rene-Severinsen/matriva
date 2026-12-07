# Compliance

Development must follow `MATRIVA_RULESET.md`.

Feature work must account for privacy, security, permissions, App Store review readiness, Google Play review readiness, accessibility, error handling, data inventory, and documentation.

## Lokal mobil-UI-opdatering, 3. december 2026

Ændringen forbedrer kontrast, systemstyret lys/mørk tilstand, trykfelter,
tilgængelige labels og handlinger, formularfejl, navigation og beskyttelse af
ugemt indtastning. Der tilføjes ingen persondata, persistent lokal lagring,
API-felter, SDK'er, permissions, deling eller tracking. Eksisterende slette-,
retentions- og eksportregler påvirkes ikke. Hjælp åbner kun en mailkladde hos
brugerens mailklient og sender intet automatisk. Ingen diagnostik eller persondata
indsættes i mailen.

Lokal kontrol bruger syntetiske data og eksisterende kontrol-/bundlekommandoer.
Apple/Google review og fysisk iOS-/Android-tilgængelighed er ikke bevist af en
browserkontrol eller bundling. Se [UI-kontrakten](../architecture/mobile-ui.md).

## Lokal guide- og billinggennemgang, december 2026

Guidearbejdet tilføjer redaktionelt indhold og private guideillustrationer, ikke
nye bruger-/husdata, permissions, SDK'er eller tracking. Kladders manglende faglige
godkendelse vises eksplicit. Billedfejl har genforsøg med en tilgængelig knap.
Billeder har ingen tal eller markører; billedforklaringer står som almindelig
tekst ved billedet. Android har tilsvarende læseadfærd.

Efter Renés billedreview bruger de 50 ændrede kladder 21 genererede fotografiske
Matriva-husvarianter og 9 originale producentbilleder. Ingen eksterne billedkald
foretages i brugerens app; færdige filer leveres gennem den eksisterende private
storagegrænse. Kilde, producent/model, reference-checksums og reviewstatus gemmes
som redaktionel provenance. Producenternes publiceringstilladelse afventer;
kandidaterne er kun til lokal review. Ingen personlige boligbilleder er sendt
til billedgenerering; kun Matrivas eksisterende egne reference-assets bruges.

Apple-historikkens rå adgang bruger den eksisterende SUPER_ADMIN-grænse og audit.
Migration 0041 registrerer aktør, målbruger, miljø og oprindeligt transaktions-ID
for historik uden lokal billing-event. Ingen ekstra kopi af rå JWS opbevares;
aktør-/målbrugerens eksisterende slettekaskader er bevaret. Ingen ændring i StoreKit,
SecureStore eller entitlementregler. Native og butiksrettede slutkontroller er
fortsat krævet før release.

Se [verifikation og begrænsninger](../verification/2026-12-02-in-progress-dev-review.md)
og [lokal reviewprocedure](../operations/guide-review-local.md).
