import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { GuideAsset } from "@matriva/shared";
import { createThemedStyles } from "../useTheme";

export function GuideIllustration({ asset, apiBaseUrl, accessToken, previewDrafts = false, showAnnotations = true }: {
  asset: GuideAsset; apiBaseUrl: string; accessToken: string | null; previewDrafts?: boolean; showAnnotations?: boolean;
}) {
  const { theme, styles } = useStyles();
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [aspectRatio, setAspectRatio] = useState(1.5);
  useEffect(() => { setState("loading"); setAspectRatio(1.5); }, [asset]);
  return <View style={styles.stack}>
    <View testID="guide-image-frame" style={styles.frame}>
      <Image key={`${asset.assetKey}:${attempt}`} accessibilityLabel={asset.altText ?? "Vejledningens illustration"}
        source={{ uri: `${apiBaseUrl}${asset.contentPath}`, headers: {
          ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
          ...(previewDrafts ? { "x-matriva-guide-preview": "true" } : {})
        } }}
        resizeMode="contain" style={[styles.image, { aspectRatio }]} onLoad={event => {
          const { width, height } = event.nativeEvent.source;
          if (width > 0 && height > 0) setAspectRatio(width / height);
          setState("ready");
        }} onError={() => setState("error")} />
      {state === "loading" ? <View style={styles.overlay}><ActivityIndicator color={theme.primaryPressed} accessibilityLabel="Indlæser illustration" /></View> : null}
    </View>
    {state === "error" ? <View accessibilityLiveRegion="polite" style={styles.error}><Text style={styles.body}>Illustrationen kunne ikke indlæses. Kontrollér forbindelsen, og prøv igen.</Text><Pressable accessibilityRole="button" onPress={() => { setState("loading"); setAttempt(value => value + 1); }} style={styles.action}><Text style={styles.link}>Prøv igen</Text></Pressable></View> : null}
    {asset.caption ? <Text style={styles.caption}>{asset.caption}</Text> : null}
    {showAnnotations && state === "ready" && asset.hotspots.length > 0 ? <View testID="guide-image-notes" style={styles.notes}>
      {asset.hotspots.map(hotspot => <View key={hotspot.id} style={styles.note}><Text style={styles.noteTitle}>{hotspot.title}</Text><Text style={styles.body}>{hotspot.body}</Text></View>)}
    </View> : null}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  stack: { gap: 8 }, frame: { position: "relative", borderRadius: 16, overflow: "hidden", backgroundColor: theme.surface },
  image: { width: "100%" }, overlay: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, alignItems: "center", justifyContent: "center" },
  caption: { color: theme.muted, fontSize: 13, lineHeight: 19 }, notes: { gap: 10 }, note: { gap: 3 },
  noteTitle: { color: theme.text, fontSize: 16, fontWeight: "600" },
  error: { padding: 14, gap: 8, backgroundColor: theme.warningSoft, borderRadius: 12 }, body: { color: theme.text, fontSize: 16, lineHeight: 25 },
  action: { minHeight: 44, justifyContent: "center", alignItems: "center", paddingHorizontal: 12 }, link: { color: theme.primaryPressed, fontSize: 16, fontWeight: "600" }
}));
