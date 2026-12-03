import assert from "node:assert/strict";

export function assertGuideBbrContent(batch) {
  assert.equal(batch.guides.length, 51);
  assert.equal(new Set(batch.guides.map(guide => guide.key)).size, 51);

  for (const guide of batch.guides) {
    const copy = JSON.stringify(guide.sections);
    assert.doesNotMatch(copy, /Brug denne guide, hvis boligen har centralvarme|som allerede er registreret for boligen/i, guide.key);
  }
  const heating = batch.guides.find(guide => guide.key === "varmeinstallation_eftersyn");
  // This catalog entry requires any heating system, so its prose cannot
  // narrow the task to central heating or radiator-based distribution.
  assert.equal(heating.catalog[0].eligibility_rules.componentKey, "heating_system");
  assert.doesNotMatch(JSON.stringify(heating.sections), /centralvarm|radiatorer/i);
  for (const key of ["service_varmepumpe", "vinter_varmepumpe"]) {
    assert.doesNotMatch(JSON.stringify(batch.guides.find(guide => guide.key === key).sections), /udedel/i, key);
  }
  const electricPreparation = batch.guides.find(guide => guide.key === "service_elvarme")
    .sections.find(section => section.section_key === "preparation");
  assert.doesNotMatch(JSON.stringify(electricPreparation), /trykfald|dryp/);
  assert.doesNotMatch(JSON.stringify(batch.guides.find(guide => guide.key === "foraar_facade_overflade").sections), /løs puds/);
}
