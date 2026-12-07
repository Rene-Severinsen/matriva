import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { z } from "zod";

import {
  evaluateMaintenanceApplicability,
  evaluateMaintenanceCatalogApplicability,
  legacyCompatibleApplicabilityRule,
  maintenanceCatalogItems
} from "../apps/api/src/maintenance-catalog.ts";
import { deriveMaintenanceHousingType } from "../apps/api/src/maintenance-housing-type.ts";
import { deriveBbrHeatingFacts } from "../apps/api/src/bbr-heating-facts.ts";
import { maintenanceRecommendationRules } from "../apps/api/src/generated/maintenance-recommendation-rules.ts";
import { guideContentSeeds } from "../apps/api/src/guide-content.ts";

const emptyState = { components: {}, facts: {} };

test("BBR primary heating and supplementary heat pump retain both applicable guides", () => {
  for (const [installation, fuel, expectedType, primaryComponent] of [
    ["1", null, "district_heating", "district_heating"],
    ["2", "7", "gas_boiler", "gas_boiler"],
    ["2", "3", "oil_boiler", "oil_boiler"]
  ]) {
    const derived = deriveBbrHeatingFacts(installation, fuel, "1");
    assert.equal(derived.heatingType, expectedType);
    assert.equal(derived.components[primaryComponent], "present");
    assert.equal(derived.components.heat_pump, "present");
    const state = { components: derived.components, facts: {} };
    for (const componentKey of [primaryComponent, "heat_pump", "heating_system"]) {
      assert.equal(evaluateMaintenanceApplicability({ type: "REQUIRES_COMPONENT", componentKey }, state).eligible, true);
    }
  }
});

test("BBR installation codes supply electric and central heating guide dependencies", () => {
  const electric = deriveBbrHeatingFacts("7", "1", "90");
  assert.equal(electric.heatingType, "electric_heating");
  assert.equal(electric.components.electric_heating, "present");
  assert.equal(electric.components.central_heating, "absent");
  for (const installation of ["2", "6"]) {
    assert.equal(deriveBbrHeatingFacts(installation, "4", "90").components.central_heating_source, "present");
  }
  for (const installation of ["1", "3", "5", "7", "8", "9"]) {
    assert.equal(deriveBbrHeatingFacts(installation, null, "90").components.central_heating_source, "absent");
  }
  const stove = deriveBbrHeatingFacts("3", "4", "90");
  assert.equal(stove.heatingType, null);
  assert.equal(stove.components.central_heating, "absent");
  assert.equal(stove.components.chimney, "present");
});

test("missing BBR data and heat pump subtype do not invent facts or remove supplementary heating", () => {
  assert.deepEqual(deriveBbrHeatingFacts(null, null, null), { heatingType: null, components: {} });
  assert.deepEqual(deriveBbrHeatingFacts("99", "7", "0"), { heatingType: null, components: {} });
  assert.equal(deriveBbrHeatingFacts("5", "1", "90").components.central_heating, "unknown");
  assert.equal(deriveBbrHeatingFacts("2", null, "0").components.gas_boiler, "unknown");
  assert.equal(deriveBbrHeatingFacts("2", "7", "0").components.heat_pump, undefined);
  assert.equal(deriveBbrHeatingFacts(null, null, "1").components.heat_pump, "present");
  assert.equal(deriveBbrHeatingFacts(null, null, "7").components.electric_heating, "present");
  assert.equal(deriveBbrHeatingFacts(null, null, "2").components.wood_stove, "present");
  assert.equal(deriveBbrHeatingFacts(null, null, "5").components.fireplace, "present");
  assert.equal(deriveBbrHeatingFacts("9", null, "1").components.heating_system, "present");
});

test("V1 catalog contains 50 unique canonical recommendations", () => {
  assert.equal(maintenanceCatalogItems.length, 50);
  assert.equal(new Set(maintenanceCatalogItems.map((item) => item.catalogKey)).size, 50);
});

test("generated maintenance rules are validated and current", () => {
  execFileSync(process.execPath, ["tools/generate-maintenance-rules.mjs", "--check"], { cwd: process.cwd(), stdio: "pipe" });
  assert.equal(Object.keys(maintenanceRecommendationRules).length, 50);
  for (const item of maintenanceCatalogItems) assert(maintenanceRecommendationRules[item.catalogKey]);
});

test("composite applicability remains parseable by legacy mobile clients", () => {
  const legacyRuleSchema = z.discriminatedUnion("type", [
    z.object({ type: z.literal("UNIVERSAL") }),
    z.object({ type: z.literal("REQUIRES_COMPONENT"), componentKey: z.string(), excludesComponentKey: z.string().optional() }),
    z.object({ type: z.literal("EXCLUDES_COMPONENT"), componentKey: z.string() }),
    z.object({ type: z.literal("ENRICHED_BY_FACTS"), factKeys: z.array(z.string()) })
  ]);

  for (const item of maintenanceCatalogItems) {
    const compatible = legacyCompatibleApplicabilityRule(item.eligibilityRules);
    assert.doesNotThrow(() => legacyRuleSchema.parse(compatible), item.catalogKey);
    if (item.eligibilityRules.type === "REQUIRES_COMPONENT" && !item.eligibilityRules.componentKey) {
      assert.equal(compatible.componentKey, "__composite_dependency__");
    }
  }
  const db = readFileSync(new URL("../apps/api/src/db.ts", import.meta.url), "utf8");
  assert.match(db, /legacyCompatibleApplicabilityRule\(normalizeApplicabilityRule/);
});

test("existing guide-linked canonical keys remain stable", () => {
  const keys = new Set(maintenanceCatalogItems.map((item) => item.catalogKey));
  assert(keys.has("gutters_clean"));
  assert(keys.has("wetroom_joints_check"));
  for (const guide of guideContentSeeds) assert(keys.has(guide.catalogLink.catalogKey));
});

test("universal recommendations are relevant without house facts", () => {
  const smokeAlarm = maintenanceCatalogItems.find((item) => item.catalogKey === "smoke_alarm_check");
  assert(smokeAlarm);
  assert.equal(evaluateMaintenanceApplicability(smokeAlarm.eligibilityRules, emptyState).status, "relevant");
});

test("gas boiler and heat pump recommendations can coexist", () => {
  const gas = maintenanceCatalogItems.find((item) => item.catalogKey === "gas_boiler_service");
  assert(gas);
  const result = evaluateMaintenanceApplicability(gas.eligibilityRules, {
    components: { heat_pump: "present", gas_boiler: "present" },
    facts: { "bbr.heating.type": "heat_pump" }
  });
  assert.equal(result.status, "relevant");
  assert.equal(result.eligible, true);
  assert.equal(gas.eligibilityRules.type, "REQUIRES_COMPONENT");
  assert.equal("excludesComponentKey" in gas.eligibilityRules, false);
});

test("component-specific recommendations require positive evidence", () => {
  for (const componentKey of [
    "basement",
    "chimney",
    "gas_boiler",
    "oil_boiler",
    "heat_pump",
    "district_heating",
    "ventilation",
    "heat_recovery",
    "drainage"
  ]) {
    const result = evaluateMaintenanceApplicability(
      { type: "REQUIRES_COMPONENT", componentKey },
      { components: {}, facts: {} }
    );
    assert.equal(result.status, "not_relevant", `${componentKey} must not be recommended when unknown`);
    assert.equal(result.eligible, false, `${componentKey} must not be eligible when unknown`);

    const present = evaluateMaintenanceApplicability(
      { type: "REQUIRES_COMPONENT", componentKey },
      { components: { [componentKey]: "present" }, facts: {} }
    );
    assert.equal(present.status, "relevant", `${componentKey} must be relevant when present`);
    assert.equal(present.eligible, true, `${componentKey} must be eligible when present`);
  }
});

test("composite component requirements use strict all and any semantics", () => {
  const requiresAll = { type: "REQUIRES_COMPONENT", requiresAll: ["basement", "basement_ventilation"] };
  assert.equal(
    evaluateMaintenanceApplicability(requiresAll, { components: { basement: "present" }, facts: {} }).status,
    "not_relevant"
  );
  assert.equal(
    evaluateMaintenanceApplicability(requiresAll, {
      components: { basement: "present", basement_ventilation: "present" },
      facts: {}
    }).status,
    "relevant"
  );
  assert.equal(
    evaluateMaintenanceApplicability(requiresAll, {
      components: { basement: "present", basement_ventilation: "unknown" },
      facts: {}
    }).eligible,
    false
  );

  const requiresAny = { type: "REQUIRES_COMPONENT", requiresAny: ["wood_stove", "fireplace", "chimney"] };
  assert.equal(
    evaluateMaintenanceApplicability(requiresAny, { components: { fireplace: "present" }, facts: {} }).status,
    "relevant"
  );
  assert.equal(
    evaluateMaintenanceApplicability(requiresAny, { components: { chimney: "unknown" }, facts: {} }).status,
    "not_relevant"
  );
});

test("unknown enrichment data does not block relevant recommendations", () => {
  for (const factKey of ["gutters.material", "bbr.roof.material_code", "bbr.facade.material_code", "bbr.ground.sewer"]) {
    const result = evaluateMaintenanceApplicability(
      { type: "ENRICHED_BY_FACTS", factKeys: [factKey] },
      { components: {}, facts: {} }
    );
    assert.equal(result.status, "relevant", `${factKey} must remain relevant without enrichment`);
    assert.equal(result.eligible, true, `${factKey} must remain eligible without enrichment`);
  }
});

test("catalog dependency classifications protect installation-specific tasks", () => {
  const byKey = new Map(maintenanceCatalogItems.map((item) => [item.catalogKey, item]));
  for (const [catalogKey, componentKey] of [
    ["basement_damp_check", "basement"],
    ["district_heating_unit_check", "district_heating"],
    ["gas_boiler_service", "gas_boiler"],
    ["oil_boiler_service", "oil_boiler"],
    ["heat_pump_service", "heat_pump"],
    ["ventilation_filter_check", "ventilation"],
    ["heat_recovery_check", "heat_recovery"]
  ]) {
    const item = byKey.get(catalogKey);
    assert(item);
    assert.equal(item.eligibilityRules.type, "REQUIRES_COMPONENT");
    assert.equal(item.eligibilityRules.componentKey, componentKey);
  }
  const basementVentilation = byKey.get("basement_ventilation_check");
  assert(basementVentilation);
  assert.deepEqual(basementVentilation.eligibilityRules.requiresAll, ["basement", "basement_ventilation"]);
  const chimney = byKey.get("chimney_and_flashing_check");
  assert(chimney);
  assert.deepEqual(chimney.eligibilityRules.requiresAny, ["chimney", "wood_stove", "fireplace"]);
  assert.equal(byKey.get("smoke_alarm_check")?.eligibilityRules.type, "UNIVERSAL");
  assert.equal(byKey.get("wetroom_joints_check")?.eligibilityRules.type, "REQUIRES_COMPONENT");
});

test("housing type is derived from explicit BBR/public-data codes", () => {
  const data = (buildingUse, propertyType = null, unitHousingType = null) => ({
    selection: {
      primaryBuildingId: "b1",
      primaryBuildingStatus: "automatic_address_relation",
      primaryUnitId: unitHousingType ? "u1" : null,
      primaryUnitStatus: unitHousingType ? "automatic_unambiguous" : "not_found"
    },
    property: { propertyType: propertyType ? { code: propertyType } : null },
    productBuildings: [{
      bbrBuildingId: "b1",
      use: { code: buildingUse },
      units: unitHousingType ? [{ bbrUnitId: "u1", housingType: { code: unitHousingType } }] : []
    }]
  });

  assert.equal(deriveMaintenanceHousingType(data("120")), "villa");
  assert.equal(deriveMaintenanceHousingType(data("120", null, "1")), "villa");
  assert.equal(deriveMaintenanceHousingType(data("121")), "villa");
  assert.equal(deriveMaintenanceHousingType(data("122")), "villa");
  assert.equal(deriveMaintenanceHousingType(data("130")), "row_house");
  assert.equal(deriveMaintenanceHousingType(data("131")), "row_house");
  assert.equal(deriveMaintenanceHousingType(data("132")), "row_house");
  assert.equal(deriveMaintenanceHousingType(data("140")), "apartment");
  assert.equal(deriveMaintenanceHousingType(data("190", "3")), "apartment");
  assert.equal(deriveMaintenanceHousingType(data("510")), "summer_house");
  assert.equal(deriveMaintenanceHousingType(data("999")), "unknown");
});

test("housing conditional does not override absent component, but preserves possible for present component", () => {
  const item = maintenanceCatalogItems.find((candidate) => candidate.catalogKey === "heat_pump_service");
  assert(item);
  const absent = evaluateMaintenanceCatalogApplicability("heat_pump_service", item.eligibilityRules, {
    housingType: "apartment",
    components: { heat_pump: "absent" },
    facts: {}
  });
  assert.equal(absent.status, "not_relevant");
  assert.equal(absent.eligible, false);

  const present = evaluateMaintenanceCatalogApplicability("heat_pump_service", item.eligibilityRules, {
    housingType: "apartment",
    components: { heat_pump: "present" },
    facts: {}
  });
  assert.equal(present.status, "possible");
  assert.equal(present.eligible, false);
});

test("apartment housing gate excludes common-building recommendations but keeps unit recommendations", () => {
  const byKey = new Map(maintenanceCatalogItems.map((item) => [item.catalogKey, item]));
  const apartment = { housingType: "apartment", components: { roof: "present", wetroom: "present", central_heating: "present" }, facts: {} };
  for (const catalogKey of [
    "gutters_clean",
    "roof_flashings_visual_check",
    "facade_visual_check",
    "foundation_crack_check",
    "terrain_slope_check",
    "drain_inspection_check",
    "solar_panel_visual_check",
    "water_stopcock_check"
  ]) {
    const item = byKey.get(catalogKey);
    assert(item);
    const result = evaluateMaintenanceCatalogApplicability(catalogKey, item.eligibilityRules, apartment);
    assert.equal(result.status, "not_relevant", catalogKey);
    assert.equal(result.eligible, false, catalogKey);
  }
  for (const catalogKey of ["smoke_alarm_check", "visible_moisture_check", "wetroom_joints_check", "wetroom_drain_check", "electrical_panel_visual_check", "radiator_valves_check", "indoor_climate_check"]) {
    const item = byKey.get(catalogKey);
    assert(item);
    const result = evaluateMaintenanceCatalogApplicability(catalogKey, item.eligibilityRules, apartment);
    assert.equal(result.status, "relevant", catalogKey);
    assert.equal(result.eligible, true, catalogKey);
  }
});

test("villa keeps general building recommendations when optional component data is unknown", () => {
  const byKey = new Map(maintenanceCatalogItems.map((item) => [item.catalogKey, item]));
  for (const catalogKey of ["gutters_clean", "downpipes_check", "window_door_joints_check", "foundation_crack_check"]) {
    const item = byKey.get(catalogKey);
    assert(item);
    const result = evaluateMaintenanceCatalogApplicability(catalogKey, item.eligibilityRules, { housingType: "villa", components: {}, facts: {} });
    assert.equal(result.status, "relevant", catalogKey);
    assert.equal(result.eligible, true, catalogKey);
  }
});

test("unknown housing type does not apply an aggressive housing exclusion", () => {
  const gutters = maintenanceCatalogItems.find((item) => item.catalogKey === "gutters_clean");
  assert(gutters);
  const result = evaluateMaintenanceCatalogApplicability("gutters_clean", gutters.eligibilityRules, { housingType: "unknown", components: {}, facts: {} });
  assert.equal(result.status, "relevant");
  assert.equal(result.eligible, true);
  assert.match(result.reason, /Boligtype er ukendt/);
});

test("all relevant heating sources can coexist without cross-source exclusions", () => {
  const byKey = new Map(maintenanceCatalogItems.map((item) => [item.catalogKey, item]));
  const scenarios = [
    { district_heating: "present", wood_stove: "present" },
    { heat_pump: "present", gas_boiler: "present" },
    { heat_pump: "present", wood_stove: "present" },
    { district_heating: "present", heat_pump: "present" }
  ];
  for (const components of scenarios) {
    for (const [catalogKey, componentKey] of [
      ["district_heating_unit_check", "district_heating"],
      ["gas_boiler_service", "gas_boiler"],
      ["heat_pump_service", "heat_pump"],
      ["chimney_and_flashing_check", "wood_stove"]
    ]) {
      if (components[componentKey] !== "present") continue;
      const item = byKey.get(catalogKey);
      assert(item);
      const result = evaluateMaintenanceCatalogApplicability(catalogKey, item.eligibilityRules, { housingType: "villa", components, facts: {} });
      assert.equal(result.status, "relevant", `${catalogKey} in ${JSON.stringify(components)}`);
      assert.equal(result.eligible, true, `${catalogKey} in ${JSON.stringify(components)}`);
    }
  }
});

test("Ringstedgade-like house cannot receive basement or chimney recommendations", () => {
  const byKey = new Map(maintenanceCatalogItems.map((item) => [item.catalogKey, item]));
  const ringstedgade = {
    components: {
      basement: "absent",
      heating_system: "present",
      gas_boiler: "present",
      chimney: "unknown",
      supplementary_heating: "absent"
    },
    facts: {
      "bbr.heating.type": "natural_gas",
      "bbr.heating.supplementary": "absent"
    }
  };

  for (const catalogKey of ["basement_ventilation_check", "chimney_and_flashing_check"]) {
    const item = byKey.get(catalogKey);
    assert(item);
    const result = evaluateMaintenanceApplicability(item.eligibilityRules, ringstedgade);
    assert.equal(result.status, "not_relevant", `${catalogKey} must not be relevant for Ringstedgade`);
    assert.equal(result.eligible, false, `${catalogKey} must not be eligible for Ringstedgade`);
  }

  const universal = byKey.get("smoke_alarm_check");
  assert(universal);
  assert.equal(evaluateMaintenanceApplicability(universal.eligibilityRules, ringstedgade).status, "relevant");
});

test("unknown required heating data is not recommended", () => {
  const gas = maintenanceCatalogItems.find((item) => item.catalogKey === "gas_boiler_service");
  assert(gas);
  const result = evaluateMaintenanceApplicability(gas.eligibilityRules, emptyState);
  assert.equal(result.status, "not_relevant");
  assert.equal(result.eligible, false);
});

test("enrichment-dependent recommendations keep working without enrichment", () => {
  const roof = maintenanceCatalogItems.find((item) => item.catalogKey === "roof_surface_check");
  assert(roof);
  const result = evaluateMaintenanceApplicability(roof.eligibilityRules, emptyState);
  assert.equal(result.status, "relevant");
  assert.equal(result.eligible, true);
});

test("house enrichment is persisted as reusable house/component data", () => {
  const migration = readFileSync(new URL("../apps/api/src/migrations/0032_recommendation_applicability_house_facts_v1.sql", import.meta.url), "utf8");
  const db = readFileSync(new URL("../apps/api/src/db.ts", import.meta.url), "utf8");
  assert.match(migration, /create table if not exists house_facts/);
  assert.match(migration, /create table if not exists house_components/);
  assert.match(db, /upsertHouseFactForHouse/);
  assert.match(db, /upsertHouseComponentForHouse/);
});

test("BBR explicitly records zero basement area as absent without inventing unknown absence", () => {
  const db = readFileSync(new URL("../apps/api/src/db.ts", import.meta.url), "utf8");
  assert.match(db, /delete from house_facts where house_id = \$1 and source = 'bbr'/);
  assert.match(db, /delete from house_components where house_id = \$1 and source = 'bbr'/);
  assert.match(db, /basementAreas = buildings\.flatMap/);
  assert.match(db, /basementAreas\.some\(\(area\) => area > 0\) \? "present" : "absent"/);
  assert.match(db, /if \(basementAreas\.length > 0\)/);
});

test("catalog visibility is not gated by a recommendation-specific entitlement", () => {
  const server = readFileSync(new URL("../apps/api/src/server.ts", import.meta.url), "utf8");
  const db = readFileSync(new URL("../apps/api/src/db.ts", import.meta.url), "utf8");
  assert.match(server, /maintenance-catalog/);
  assert.match(db, /scope: "recommended" \| "all"/);
  assert.match(db, /where is_active/);
});

test("all catalog scope can display non-applicable entries without relabeling them as relevant", () => {
  const db = readFileSync(new URL("../apps/api/src/db.ts", import.meta.url), "utf8");
  const app = readFileSync(new URL("../apps/mobile/src/App.tsx", import.meta.url), "utf8");
  assert.match(db, /\.filter\(\(item\) => scope === "all" \|\| item\.relevance === "relevant"\)/);
  assert.match(app, /const scopedItems = scope === "recommended"/);
  assert.match(app, /: items;/);
  assert.match(app, /"Ikke relevant ud fra dine husdata"/);
});

test("existing task entitlements remain the activation authority", () => {
  const db = readFileSync(new URL("../apps/api/src/db.ts", import.meta.url), "utf8");
  assert.match(db, /assertLimit\(\s*"tasks\.maxActive"/s);
  assert.match(db, /t\.source = 'user_created'/);
  assert.match(db, /tasks\.maxActive.*null/s);
});

test("mobile maintenance keeps tasks and recommendation discovery in separate views", () => {
  const app = readFileSync(new URL("../apps/mobile/src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /title=\"Find opgaver\"/);
  assert.match(app, /onOpenAllRecommendations=\{\(\) => openMaintenanceView\("catalog", "main"\)\}/);
  assert.match(app, /onOpenItem=\{onOpenCatalogItem\}/);
  assert.match(app, /function FindTasksLinkRow/);
  assert.match(app, /onOpenFindTasks=\{\(\) => \{[\s\S]*setMaintenanceView\("catalog"\)/);
  const maintenanceScreenIndex = app.indexOf("function MaintenanceScreen(");
  const findTasksIndex = app.indexOf(
    '<FindTasksLinkRow onPress={onOpenAllRecommendations} />',
    maintenanceScreenIndex
  );
  const filtersIndex = app.indexOf('<View style={styles.maintenanceFilterGrid}>', maintenanceScreenIndex);
  const maintenanceScreenEnd = app.indexOf("\nfunction MaintenanceSection(", maintenanceScreenIndex);
  assert(filtersIndex > maintenanceScreenIndex && findTasksIndex > filtersIndex && findTasksIndex < maintenanceScreenEnd,
    "Find opgaver remains after the task filters within the maintenance screen");
  assert.doesNotMatch(app, /requestCatalogEnrichment/);
});

test("mobile maintenance keeps future deadline tasks out of the current season", () => {
  const app = readFileSync(new URL("../apps/mobile/src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /function isTaskInCurrentSeason\(task: MaintenanceTask\)/);
  assert.match(app, /task\.timing\.dueDate\.slice\(0, 4\) === todayDateOnly\(\)\.slice\(0, 4\)/);
  assert.match(app, /filter === "current" \|\| filter === "all"\) \{\s*return isTaskInCurrentSeason\(task\);/s);
});

test("mobile maintenance sorts undated tasks before ascending deadlines", () => {
  const app = readFileSync(new URL("../apps/mobile/src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /if \(!aDueDate && bDueDate\) \{\s*return -1;/s);
  assert.match(app, /const laterTasks = takeSectionTasks\(filteredTasks\)\.sort\(compareMaintenanceTasksByDueDate\)/);
  assert.match(app, /\)\.sort\(compareMaintenanceTasksByDueDate\)\s*\);\s*const laterTasks/s);
});

test("mobile recommendation detail uses optional inline house enrichment", () => {
  const app = readFileSync(new URL("../apps/mobile/src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /Om dit hus/);
  assert.match(app, /onSaveEnrichment=\{\(input\) => void saveCatalogEnrichment\(input\)\}/);
  assert.match(app, /Nu hvor opgaven er tilføjet, kan du udfylde oplysninger om dit hus/);
  assert.match(app, /Føj til Mine opgaver/);
  assert.doesNotMatch(app, /Har huset komponenten \$\{applicability\.componentKey\}/);
});

test("mobile catalog reflects an already activated recommendation task", () => {
  const app = readFileSync(new URL("../apps/mobile/src/App.tsx", import.meta.url), "utf8");
  assert.match(app, /task\.originCatalogKey === item\.catalogKey/);
  assert.match(app, /Allerede tilføjet til Mine opgaver/);
  assert.match(app, /Åbn i Mine opgaver/);
});

test("re-selecting an archived recommendation reopens the existing task", () => {
  const db = readFileSync(new URL("../apps/api/src/db.ts", import.meta.url), "utf8");
  assert.match(db, /set status = 'pending',[\s\S]*accepted_task_id = \$4/);
  assert.match(db, /set archived_at = null,[\s\S]*status = case when status = 'dismissed' then 'planned'/);
  assert.match(db, /existingTask\.archived_at/);
});
