// Read-only review of explicitly selected editorial guides and synthetic billing UI.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { guidesResponseSchema } from "@matriva/shared";
import { assertSafeSmokeDatabase } from "./smoke-database.mjs";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const output="/private/tmp/matriva-dev-review";
const reviewApiUrl=new URL(process.env.MATRIVA_DEV_REVIEW_API_URL??"http://127.0.0.1:4000");
assert.ok(reviewApiUrl.protocol==="http:"&&["127.0.0.1","localhost","[::1]"].includes(reviewApiUrl.hostname)&&!reviewApiUrl.username&&!reviewApiUrl.password&&reviewApiUrl.pathname==="/"&&!reviewApiUrl.search&&!reviewApiUrl.hash,"Guide review requires a local HTTP API origin.");
const baseUrl=reviewApiUrl.origin;
process.env.DATABASE_URL ??= "postgresql://matriva:matriva_dev_password@127.0.0.1:56432/matriva_dev";
assertSafeSmokeDatabase(process.env.DATABASE_URL);
assert.ok(!process.env.MATRIVA_ENVIRONMENT || process.env.MATRIVA_ENVIRONMENT === "local", "The review server is local-only.");
assert.notEqual(process.env.NODE_ENV,"production");
const {pool,createSessionForUser}=await import("../apps/api/src/db.ts");
const batch=JSON.parse(await readFile(join(root,"apps/api/content/guides/review-batch-v1.json"),"utf8"));
const allowedKeys=new Set(batch.guides.map(guide=>guide.key));
const suffix=randomUUID().replaceAll("-","").slice(0,20);
const userId=`usr_devreview_${suffix}`;
const assets=new Map();
let guides;
await mkdir(join(output,"assets"),{recursive:true});
try {
  await pool.query("insert into users(id,email) values($1,$2)",[userId,`dev-review-${suffix}@fixture.invalid`]);
  const session=await createSessionForUser(userId);
  const headers={authorization:`Bearer ${session.accessToken}`,"x-matriva-guide-preview":"true"};
  const response=await fetch(`${baseUrl}/v1/guides`,{headers});
  assert.equal(response.status,200,"The local API must be running with explicit guide preview enabled.");
  const adminPath = `${baseUrl}/v1/admin/users/${encodeURIComponent(userId)}/billing-events`;
  assert.equal((await fetch(adminPath)).status,401,"Anonymous admin access must be denied.");
  assert.equal((await fetch(adminPath,{headers})).status,403,"An ordinary member must not see the admin billing view.");
  assert.equal((await fetch(`${baseUrl}/v1/admin/users/${encodeURIComponent(userId)}/apple-notification-history`,{headers})).status,403,"An ordinary member must not call Apple history.");
  const payload=guidesResponseSchema.parse(await response.json());
  guides=payload.guides.filter(guide=>allowedKeys.has(guide.key));
  assert.equal(guides.length,51,"The API must expose all 51 prepared guide versions in local preview.");
  let deniedChecked=false;
  for(const guide of guides) for(const asset of guide.version.assets) {
    if(!assets.has(asset.assetKey)) {
      assert.ok(asset.contentPath.startsWith("/v1/guides/assets/"));
      const source=await fetch(`${baseUrl}${asset.contentPath}`,{headers});
      assert.equal(source.status,200,`Guide asset delivery failed: ${asset.assetKey}`);
      const type=source.headers.get("content-type")?.split(";")[0];
      assert.ok(["image/png","image/webp","image/jpeg","image/avif","image/svg+xml"].includes(type));
      const name=`${assets.size}.asset`,bytes=Buffer.from(await source.arrayBuffer());
      assert.ok(bytes.length>0);
      await writeFile(join(output,"assets",name),bytes);
      assets.set(asset.assetKey,{path:`/assets/${name}`,file:join(output,"assets",name),type});
      if(!deniedChecked && asset.assetKey.startsWith("house_review_v2_")) {
        const unprivileged=await fetch(`${baseUrl}${asset.contentPath}`,{headers:{authorization:headers.authorization}});
        assert.equal(unprivileged.status,404,"Draft images must require the explicit local preview guard.");
        const anonymous=await fetch(`${baseUrl}${asset.contentPath}`,{headers:{"x-matriva-guide-preview":"true"}});
        assert.equal(anonymous.status,401,"Anonymous preview must not grant image access.");
        deniedChecked=true;
      }
    }
    asset.contentPath=assets.get(asset.assetKey).path;
  }
  assert.ok(deniedChecked);
  await pool.query("insert into user_roles(user_id,role,provisioned_by) values($1,'SUPER_ADMIN','scoped_dev_review_test')",[userId]);
  const audit = await fetch(adminPath,{headers});
  assert.equal(audit.status,200,"The existing SUPER_ADMIN boundary must permit the scoped test admin.");
  assert.equal((await audit.json()).events.length,0,"A fresh synthetic user must have no purchases.");

} finally {
  // Only this randomly named synthetic user is removed. No user/house reset occurs.
  await pool.query("delete from users where id=$1 and email=$2",[userId,`dev-review-${suffix}@fixture.invalid`]);
  await pool.end();
}
const manual=await readFile(join(root,"docs/product/driftshaandbog-og-supportmanual.md"),"utf8");
await build({entryPoints:[join(root,"tools/dev-review/Review.tsx")],bundle:true,format:"esm",platform:"browser",jsx:"automatic",outfile:join(output,"review.js"),plugins:[{name:"review-only",setup(builder){
  builder.onResolve({filter:/^react-native$/},()=>({path:join(root,"tools/dev-review/native.tsx")}));
  builder.onResolve({filter:/^@review-data$/},()=>({path:"data",namespace:"review-data"}));
  builder.onLoad({filter:/.*/,namespace:"review-data"},()=>({contents:JSON.stringify({guides,manual}),loader:"json"}));
}}]});
const css=`body{margin:0;background:#f3f6f4;color:#173e34;font:15px/1.6 system-ui,-apple-system,sans-serif}button,input,select{font:inherit}button{cursor:pointer}h1,h2,h3,p{margin-top:0}.review-header{max-width:1180px;margin:auto;padding:36px 28px 20px;display:flex;justify-content:space-between;align-items:center;gap:24px}.review-header small{letter-spacing:.16em;color:#527263}.review-header h1{font-size:38px;line-height:1.2;margin:5px 0}.review-header p{margin:0;color:#66766d}.review-badge{background:#e5eedc;border:1px solid #bdcfa9;padding:9px 16px;border-radius:28px;white-space:nowrap}.review-nav{display:flex;gap:10px;max-width:1180px;margin:0 auto;padding:0 28px;flex-wrap:wrap}.review-nav button{min-height:44px;background:white;border:1px solid #d5e0d8;border-radius:12px;padding:8px 18px;color:#214b3a}.review-nav button[aria-pressed=true]{background:#174e3d;color:#fff}.review-disclosure{max-width:1124px;margin:18px auto 28px;padding:0 28px;color:#657369;font-size:13px}.review-guides{max-width:1180px;margin:0 auto;display:grid;grid-template-columns:300px minmax(0,1fr);gap:30px;padding:0 28px 48px;align-items:start}.review-guides aside{display:grid;gap:6px;max-height:80vh;overflow:auto;position:sticky;top:15px;padding-right:10px}.review-guides aside input{width:100%;padding:10px;border:1px solid #bdcfc2;border-radius:9px;margin-bottom:12px}.review-guides aside button{border:1px solid #dce5de;background:white;color:#234839;border-radius:10px;padding:11px 13px;text-align:left;min-height:48px}.review-guides aside button[aria-pressed=true]{background:#e3efdf;border-color:#76a184}.review-guides aside small{display:block;color:#6b7b70;font-size:12px}.review-guide{background:#fff;border:1px solid #dce5de;border-radius:22px;padding:28px;max-width:760px;min-width:0}.review-guide h2{font-size:28px;line-height:1.3;margin:10px 0}.review-guide>small{font-size:11px;letter-spacing:.13em;color:#66836c}.review-draft{padding:14px 18px;background:#fff3dc;border-radius:12px;margin:18px 0}.review-draft p{margin:0}.review-section{border-top:1px solid #e8eee8;margin-top:24px;padding-top:20px}.review-section h3{font-size:20px;margin-bottom:10px}.review-section p{color:#4b6153;line-height:1.75}.review-subscription{max-width:500px;margin:0 auto;padding:0 24px 50px}.review-subscription>select{display:block;width:100%;padding:10px;border-radius:10px;border:1px solid #c5d5c9;margin:6px 0 16px}.review-phone{max-width:414px;margin:auto}.review-example{font-size:13px;background:#e8eee2;border-radius:10px;padding:12px 16px;color:#4a6654}.review-billing,.review-manual{max-width:1124px;margin:auto;padding:0 28px 50px}.review-manual pre{white-space:pre-wrap;background:white;border:1px solid #d5e0d8;border-radius:18px;padding:28px;font:14px/1.8 ui-monospace,monospace}.review-billing .detail-panel{width:100%}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #a6c078;outline-offset:3px}@media(max-width:760px){.review-header{padding:24px 18px;align-items:flex-start;flex-direction:column;gap:14px}.review-nav{padding:0 18px}.review-guides{grid-template-columns:1fr;padding:0 18px}.review-guides aside{position:static;max-height:230px}.review-guide{padding:20px}.review-header h1{font-size:32px}.review-badge{white-space:normal}}`;
const html=`<!doctype html><html lang="da"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Matriva · lokal dev-gennemgang</title><link rel="stylesheet" href="/review.css"><style>${css}</style><div id="root"></div><script type="module" src="/review.js"></script></html>`;
const routes=new Map([["/",{body:Buffer.from(html),type:"text/html; charset=utf-8"}],...await Promise.all(["review.js","review.css"].map(async name=>[`/${name}`,{body:await readFile(join(output,name)),type:name.endsWith("js")?"text/javascript":"text/css"}]))]);
for(const asset of assets.values()) routes.set(asset.path,{body:await readFile(asset.file),type:asset.type});
const server=createServer((request,response)=>{
  const url=new URL(request.url??"/","http://127.0.0.1");
  const content=routes.get(url.pathname);
  if(request.method!=="GET" || !content){response.writeHead(404);response.end("Not found");return;}
  response.writeHead(200,{"content-type":content.type,"cache-control":"no-store","x-content-type-options":"nosniff"});response.end(content.body);
});
server.listen(4180,"127.0.0.1",()=>console.log(JSON.stringify({reviewUrl:"http://127.0.0.1:4180",guides:guides.length,verifiedPrivateAssets:assets.size,deniedAccessChecks:"anonymous, ordinary member and draft images denied; scoped admin accepted",billing:"synthetic UI examples; real flow tested separately",mutations:"no product mutations; temporary scoped user removed"})));
