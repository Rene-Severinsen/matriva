import { useEffect, useRef, useState } from "react";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { AppState, Platform } from "react-native";
import type { MatrivaApiClient } from "@matriva/api-client";
import type { Entitlements } from "@matriva/shared";
import { SubscriptionView } from "./SubscriptionView";

type Props = {
  apiClient: MatrivaApiClient; entitlements: Entitlements;
  onEntitlementsChanged: (value: Entitlements) => void; onBack: () => void;
};

export function AppleSubscriptionScreen(props: Props) {
  // Expo Go has no StoreKit module. Load it only inside a compatible iOS build.
  // Android continues to show backend access without offering unimplemented billing.
  if (Platform.OS === "ios" && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient) {
    const { AppleStoreSubscriptionScreen } = require("./AppleStoreSubscriptionScreen") as typeof import("./AppleStoreSubscriptionScreen");
    return <AppleStoreSubscriptionScreen {...props} />;
  }
  return <AccessOnlySubscriptionScreen {...props} />;
}

function AccessOnlySubscriptionScreen({ apiClient, entitlements, onEntitlementsChanged, onBack }: Props) {
  const [current, setCurrent] = useState(entitlements);
  const [checking, setChecking] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "yearly">("monthly");
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const request = useRef(0);
  const changed = useRef(onEntitlementsChanged);
  changed.current = onEntitlementsChanged;
  useEffect(() => { setCurrent(entitlements); }, [entitlements]);
  async function refresh() {
    const revision = ++request.current;
    setChecking(true);
    try {
      const result = await apiClient.getAppBootstrap();
      if (request.current === revision) { setCurrent(result.entitlements); changed.current(result.entitlements); setMessage(null); }
    } catch {
      if (request.current === revision) setMessage({ text: "Adgangen kunne ikke opdateres. Den senest hentede status vises. Prøv igen, når forbindelsen er tilbage.", error: true });
    } finally { if (request.current === revision) setChecking(false); }
  }
  useEffect(() => {
    void refresh();
    const listener = AppState.addEventListener("change", state => { if (state === "active") void refresh(); });
    return () => { request.current += 1; listener.remove(); };
  }, [apiClient]);
  return <SubscriptionView entitlements={current} monthlyPrice={undefined} yearlyPrice={undefined}
    selectedPlan={selectedPlan} onSelectPlan={setSelectedPlan} ios={Platform.OS === "ios"} storeSupported={false}
    connected={false} checking={checking} verified={!checking && !message} busy={false} message={message}
    onBack={onBack} onBuy={() => {}} onRestore={() => {}} onManage={() => {}}
    onRefresh={() => void refresh()} onRetryStore={() => {}} />;
}
