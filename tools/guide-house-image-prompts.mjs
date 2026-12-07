import { readFile } from "node:fs/promises";
// The production manifest preserves the exact prompts of the selected candidates.
const manifest = JSON.parse(await readFile(new URL("../apps/api/content/guides/house-images-v2.json",import.meta.url),"utf8"));
export const houseImagePrompts = manifest.assets.filter(asset=>asset.sourceType === "ai_generated").map(asset=>({id:asset.id,reference:asset.reference,prompt:asset.prompt}));
