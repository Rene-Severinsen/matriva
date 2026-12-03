type ComponentStatus = "present" | "absent" | "unknown";

/** BBR installation, fuel and supplementary heating describe separate facts. */
export function deriveBbrHeatingFacts(
  installationCode: string | null,
  sourceCode: string | null,
  supplementaryCode: string | null
) {
  let heatingType: string | null = null;
  if (installationCode === "5") heatingType = "heat_pump";
  else if (installationCode === "1") heatingType = "district_heating";
  else if (installationCode === "2" && sourceCode === "7") heatingType = "gas_boiler";
  else if (installationCode === "2" && sourceCode === "3") heatingType = "oil_boiler";
  else if (["2", "6"].includes(installationCode ?? "")) heatingType = "central_heating";
  else if (installationCode === "7") heatingType = "electric_heating";
  else if (installationCode === "9") heatingType = "none";

  const components: Record<string, ComponentStatus> = {};
  const installation = installationCode ?? "";
  const knownInstallation = ["1", "2", "3", "5", "6", "7", "8", "9"].includes(installationCode ?? "");
  const knownSupplement = ["1", "2", "3", "4", "5", "6", "7", "10", "80"].includes(supplementaryCode ?? "");
  if (knownInstallation) {
    components.heating_system = installationCode === "9"
      ? supplementaryCode === "90" ? "absent" : "unknown" : "present";
    components.district_heating = installationCode === "1" ? "present" : "absent";
    components.central_heating_source = ["2", "6"].includes(installation) ? "present" : "absent";
    // A heat pump can heat air or water. BBR does not establish radiators.
    components.central_heating = ["1", "2", "6"].includes(installation)
      ? "present" : installationCode === "5" ? "unknown" : "absent";
    components.gas_boiler = heatingType === "gas_boiler" ? "present"
      : ["2", "6"].includes(installation) ? "unknown" : "absent";
    components.oil_boiler = heatingType === "oil_boiler" ? "present"
      : ["2", "6"].includes(installation) ? "unknown" : "absent";
  }
  // An unspecified supplementary value is not proof of absence. Positive
  // supplementary evidence must also survive missing primary installation data.
  for (const [componentKey, primaryCode, supplementaryValue] of [
    ["heat_pump", "5", "1"],
    ["electric_heating", "7", "7"]
  ] as const) {
    if (installationCode === primaryCode || supplementaryCode === supplementaryValue) {
      components[componentKey] = "present";
    } else if (knownInstallation && (knownSupplement || supplementaryCode === "90")) {
      components[componentKey] = "absent";
    }
  }
  if (knownSupplement) components.heating_system = "present";
  if (installationCode === "3" || ["2", "5"].includes(supplementaryCode ?? "")) components.chimney = "present";
  if (supplementaryCode === "2") components.wood_stove = "present";
  if (supplementaryCode === "5") components.fireplace = "present";
  return { heatingType, components };
}
