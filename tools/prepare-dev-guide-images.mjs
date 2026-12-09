import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { assertSafeSmokeDatabase } from "./smoke-database.mjs";
import { imageBatchId, imageLabels, imagePoints, planGuideImages } from "./guide-house-image-plan.mjs";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const batch=JSON.parse(await readFile(join(root,"apps/api/content/guides/review-batch-v1.json"),"utf8"));
const manifest=JSON.parse(await readFile(join(root,"apps/api/content/guides/house-images-v2.json"),"utf8"));
const baselinePath=join(root,"apps/api/content/guides/house-image-baseline-v3.json");
const databaseUrl=process.env.DATABASE_URL??"postgresql://matriva:matriva_dev_password@127.0.0.1:56432/matriva_dev";
assertSafeSmokeDatabase(databaseUrl);
assert.ok([undefined,"local"].includes(process.env.MATRIVA_ENVIRONMENT));
assert.notEqual(process.env.NODE_ENV,"production");
assert.ok(!process.env.MATRIVA_STORAGE_ADAPTER||process.env.MATRIVA_STORAGE_ADAPTER==="local");
assert.equal(manifest.humanApproval,false);
const apply=process.argv.includes("--apply"),capture=process.argv.includes("--capture");
assert.ok(!(apply&&capture));
const storage=process.env.MATRIVA_ATTACHMENT_STORAGE_DIR??process.env.MATRIVA_OBJECT_STORAGE_DIR??join(root,"apps/api/var/objects");
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const hash=v=>createHash("sha256").update(Buffer.isBuffer(v)?v:JSON.stringify(canonical(v))).digest("hex");
const id=(prefix,value)=>`${prefix}_housev2_${hash(value).slice(0,32)}`;
const pool=new pg.Pool({connectionString:databaseUrl}),client=await pool.connect();
const plans=batch.guides.map(planGuideImages),snapshot=[],outcomes=[];
const before=capture?null:JSON.parse(await readFile(baselinePath,"utf8"));
async function imageState(version){
  return (await client.query(`select va.id,va.guide_asset_id,va.placement,va.position,va.caption,va.alt_text,
    coalesce((select jsonb_agg(jsonb_build_object('id',h.id,'position',h.position,'x',h.x,'y',h.y,'title',h.title,'body',h.body) order by h.position)
    from guide_hotspots h where h.guide_version_asset_id=va.id),'[]'::jsonb) as hotspots
    from guide_version_assets va where va.guide_version_id=$1 order by va.placement,va.position`,[version])).rows;
}
// Text revisions clone placement/hotspot IDs, while their content and asset
// references must remain identical to the approved photographic series.
async function retainedImageContent(version){
  return (await client.query(`select va.guide_asset_id,va.placement,va.position,va.caption,va.alt_text,va.print_visible,
    coalesce((select jsonb_agg(jsonb_build_object('type',h.hotspot_type,'position',h.position,'x',h.x,'y',h.y,
      'title',h.title,'body',h.body,'detailAsset',h.detail_guide_asset_id) order by h.position)
      from guide_hotspots h where h.guide_version_asset_id=va.id),'[]'::jsonb) as hotspots
    from guide_version_assets va where va.guide_version_id=$1 order by va.placement,va.position`,[version])).rows;
}
async function register(spec){
  const bytes=await readFile(join(root,spec.path));
  assert.equal(createHash("sha256").update(bytes).digest("hex"),spec.sha256,`Changed image ${spec.id}`);
  assert.ok(spec.visualReview==="candidate_pass"&&!spec.humanApproved);
  assert.ok(!spec.path.includes("review-v1"));
  const assetId=id("gasset",spec.id+spec.sha256),key=`house_review_v2_${spec.id.replaceAll("-","_")}_${spec.sha256.slice(0,12)}`;
  const storageKey=`local/guides/house-review-v2/${spec.id}-${spec.sha256}.webp`;
  const destination=join(storage,storageKey);await mkdir(dirname(destination),{recursive:true});
  try{await copyFile(join(root,spec.path),destination,constants.COPYFILE_EXCL)}catch(error){if(error.code!=="EEXIST")throw error;assert.equal(createHash("sha256").update(await readFile(destination)).digest("hex"),spec.sha256)}
  await client.query(`insert into guide_assets(id,asset_key,asset_type,storage_key,mime_type,size_bytes,width,height,checksum_sha256,source_type,alt_text,attribution,production_metadata)
    values($1,$2,'image',$3,'image/webp',$4,$5,$6,$7,$8,$9,$10,$11::jsonb) on conflict(asset_key) do nothing`,
    [assetId,key,storageKey,bytes.length,spec.width,spec.height,spec.sha256,spec.sourceType,imageLabels[spec.id],spec.attribution??null,JSON.stringify({...spec,batchId:imageBatchId,humanApproved:false,canonicalMaster:false})]);
  const row=(await client.query("select id,checksum_sha256 from guide_assets where asset_key=$1",[key])).rows[0];assert.deepEqual(row,{id:assetId,checksum_sha256:spec.sha256});return assetId;
}
try{
  await client.query(apply?"begin":"begin read only");
  if(apply)await client.query("select pg_advisory_xact_lock(hashtext('matriva-dev-guide-review-v1'))");
  for(const plan of plans){
    const guide=batch.guides.find(g=>g.key===plan.key);
    const current=(await client.query(`select gv.* from guide_templates gt join guide_versions gv on gv.guide_template_id=gt.id where gt.guide_key=$1 order by gv.version_number desc limit 1${apply?" for update of gv":""}`,[plan.key])).rows[0];assert.ok(current,plan.key);
    if(plan.retainExistingAssets){
      const source=(await client.query("select publication_status from guide_versions where id=$1",[guide.baseVersionId])).rows[0];
      assert.equal(source?.publication_status,"published","The approved image source must remain published.");
      assert.ok(current.id===guide.baseVersionId&&current.publication_status==="published" ||
        current.publication_status==="draft"&&current.cloned_from_version_id===guide.baseVersionId,
        "Only the published image source or its direct editorial draft may retain these assets.");
      assert.equal(hash(await retainedImageContent(current.id)),hash(await retainedImageContent(guide.baseVersionId)),
        "The existing wet-room images, captions, order and hotspots must remain intact.");
      outcomes.push({key:plan.key,result:current.publication_status==="published"?"published_unchanged":"cloned_images_preserved"});continue;
    }
    assert.equal(current.publication_status,"draft",plan.key);
    const sections=(await client.query("select section_type,section_key,position,title,content from guide_sections where guide_version_id=$1 order by position",[current.id])).rows;
    assert.equal(hash({title:current.title,summary:current.summary,sections}),hash({title:guide.title,summary:guide.summary,sections:guide.sections}),`Editorial changes in ${plan.key}`);
    const state=await imageState(current.id);
    if(capture){snapshot.push({key:plan.key,versionId:current.id,contentChecksum:current.content_checksum,imageStateHash:hash(state)});continue}
    const assets=[plan.cover,...plan.details].map(key=>{const spec=manifest.assets.find(a=>a.id===key);assert.ok(spec,`Missing ${key}`);return spec});
    const delivery=hash({plan,assets:assets.map(a=>a.sha256),points:assets.map(a=>imagePoints[a.id]??[])});
    const marker=`${imageBatchId}:${delivery}`;
    if(current.validation_summary?.startsWith(marker+" ")){
      const actual=(await client.query(`select a.checksum_sha256 from guide_version_assets va join guide_assets a on a.id=va.guide_asset_id where va.guide_version_id=$1 order by case when va.placement='cover' then 0 else 1 end,va.position`,[current.id])).rows.map(a=>a.checksum_sha256);
      assert.deepEqual(actual,assets.map(a=>a.sha256));assert.equal(current.validation_status,"in_review");outcomes.push({key:plan.key,result:"already_prepared"});continue;
    }
    const old=before.find(g=>g.key===plan.key);assert.ok(old);
    assert.equal(current.id,old.versionId);assert.equal(current.content_checksum,old.contentChecksum);assert.equal(hash(state),old.imageStateHash,`Images changed in ${plan.key}; do not overwrite a manual review.`);
    outcomes.push({key:plan.key,result:"replace_draft_images",images:assets.length});if(!apply)continue;
    await client.query("delete from guide_version_assets where guide_version_id=$1",[current.id]);
    for(let i=0;i<assets.length;i++){
      const spec=assets[i],assetId=await register(spec),placementId=id("gva",`${current.id}:${delivery}:${i}`);
      const caption=spec.sourceType==="ai_generated"?imageLabels[spec.id]:imageLabels[spec.id].replace(/ – producentens (?:produktbillede|foto)$/," – produkteksempel");
      await client.query(`insert into guide_version_assets(id,guide_version_id,guide_asset_id,placement,position,alt_text,caption,print_visible) values($1,$2,$3,$4,$5,$6,$7,true)`,[placementId,current.id,assetId,i===0?"cover":"step",i===0?0:i-1,imageLabels[spec.id],caption]);
      for(const [position,p] of (imagePoints[spec.id]??[]).entries())await client.query(`insert into guide_hotspots(id,guide_version_asset_id,hotspot_type,position,x,y,title,body) values($1,$2,'checkpoint',$3,$4,$5,$6,$7)`,[id("ghot",`${placementId}:${position}`),placementId,position,p.x,p.y,p.title,p.body]);
    }
    await client.query("update guide_versions set validation_status='in_review',validation_summary=$2,updated_at=now() where id=$1",[current.id,`${marker} Renés visuelle og den relevante faglige godkendelse afventer.`]);
  }
  await client.query(apply?"commit":"rollback");
  if(capture){await writeFile(baselinePath,JSON.stringify(snapshot,null,2)+"\n",{flag:"wx"});console.log(JSON.stringify({mode:"captured_read_only",guides:snapshot.length}))}
  else console.log(JSON.stringify({environment:"local",mode:apply?"applied_drafts_only":"preview",counts:outcomes.reduce((a,r)=>({...a,[r.result]:(a[r.result]??0)+1}),{})}));
}catch(error){await client.query("rollback");throw error}finally{client.release();await pool.end()}
