import { build } from "esbuild";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const output = "/private/tmp/matriva-mobile-ui-review";
await mkdir(output, { recursive: true });
const native = join(process.cwd(), "tools/ui-review/native.tsx");
await build({ entryPoints: ["tools/ui-review/Review.tsx"], bundle: true, platform: "browser", format: "esm", outfile: `${output}/review.js`, jsx: "automatic", logOverride: { "import-is-undefined": "silent" }, define: { "process.env": "{}" }, loader: { ".png": "dataurl" }, plugins: [{ name: "native-ui-review", setup(builder) {
  builder.onLoad({ filter: /apps\/mobile\/src\/App\.tsx$/ }, async args => ({ contents: `${await readFile(args.path, "utf8")}\nexport { MoreScreen, SharingScreen, WelcomeScreen, DocumentsScreen, MaintenanceScreen, CompletionNoteModal, HouseDefaultCheckbox, TaskRow };`, loader: "tsx" }));
  builder.onResolve({ filter: /^(react-native|@expo\/vector-icons|@react-native-community\/datetimepicker)/ }, () => ({ path: native }));
  builder.onResolve({ filter: /^expo-|AppleSubscriptionScreen$/ }, args => ({ path: args.path, namespace: "ui-no-native" }));
  builder.onLoad({ filter: /.*/, namespace: "ui-no-native" }, () => ({ contents: "export default {expoConfig:{extra:{}}}; export const AppleSubscriptionScreen=()=>null; export const StatusBar=()=>null; export const setNotificationHandler=()=>{};" }));
} }] });
const html = `<!doctype html><html lang="da"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Matriva UI-kontrol</title><style>*{box-sizing:border-box}body{margin:0;font:16px system-ui;background:#fbf9f5;color:#202a3c}header{padding:18px;max-width:760px;margin:auto}header label{display:block;margin:10px 0}header output{display:block;padding:12px}button{cursor:pointer}header button,[role=alertdialog] button{min-height:44px;margin:6px;padding:8px}main{max-width:390px;padding:18px;margin:auto}html:has(a[href]){color-scheme:light}@media(prefers-color-scheme:dark){body{background:#222b3b;color:#f4efe6}}</style><body><script>if(new URLSearchParams(location.search).get("appearance")==="dark"){document.documentElement.style.colorScheme="dark";document.body.style.background="#222b3b";document.body.style.color="#f4efe6"}</script><div id="root"></div><script type="module" src="/review.js"></script></html>`;
const script = await readFile(`${output}/review.js`);
const server = createServer((request, response) => {
  const path = new URL(request.url, "http://127.0.0.1").pathname;
  if (request.method !== "GET" || !["/", "/review.js"].includes(path)) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, { "content-type": path === "/" ? "text/html; charset=utf-8" : "text/javascript", "cache-control": "no-store" });
  response.end(path === "/" ? html : script);
});
server.listen(4190, "127.0.0.1", () => console.log("UI review: http://127.0.0.1:4190 — synthetic data only; no API or native calls."));
