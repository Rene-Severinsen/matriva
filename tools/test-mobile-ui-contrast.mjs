import assert from "node:assert/strict";
import test from "node:test";
import { theme, darkTheme } from "../apps/mobile/src/theme.ts";

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}
for (const [name, palette] of [["light", theme], ["dark", darkTheme]]) {
  test(`${name}: normal text, buttons, selected filters and feedback meet 4.5:1`, () => {
    for (const [foreground, background] of [
      ["text", "background"], ["text", "surface"], ["muted", "background"],
      ["muted", "surface"], ["onPrimary", "primary"], ["onPrimary", "primaryPressed"],
      ["primary", "primarySoft"], ["primary", "background"], ["accent", "background"], ["accent", "surface"],
      ["text", "folderPaper"], ["subtle", "folderPaper"], ["text", "folderBlue"], ["subtle", "folderBlue"], ["error", "errorSoft"],
      ["warningText", "warningSoft"], ["onError", "error"], ["heroText", "hero"], ["heroMuted", "hero"]
    ]) {
      assert.ok(contrast(palette[foreground], palette[background]) >= 4.5, `${name}: ${foreground}/${background} is ${contrast(palette[foreground], palette[background]).toFixed(2)}:1`);
    }
  });
}
