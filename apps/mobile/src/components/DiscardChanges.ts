import { Alert } from "react-native";

export function confirmDiscardChanges(hasChanges: boolean, discard: () => void) {
  if (!hasChanges) {
    discard();
    return;
  }
  Alert.alert("Kassér ændringer?", "Du har ændringer, som ikke er gemt.", [
    { text: "Fortsæt redigering", style: "cancel" },
    { text: "Kassér ændringer", style: "destructive", onPress: discard }
  ]);
}
