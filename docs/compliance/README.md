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
