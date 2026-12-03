import { useColorScheme } from "react-native";
import { darkTheme, theme, type MatrivaTheme } from "./theme";

/** Use the system appearance on both platforms, including changes while open. */
export function createThemedStyles<Styles>(createStyles: (palette: MatrivaTheme) => Styles) {
  const cache = new Map<MatrivaTheme, Styles>();
  return function useThemedStyles() {
    const isDark = useColorScheme() === "dark";
    const palette = isDark ? darkTheme : theme;
    if (!cache.has(palette)) cache.set(palette, createStyles(palette));
    const styles = cache.get(palette)!;
    return { theme: palette, styles, isDark };
  };
}
