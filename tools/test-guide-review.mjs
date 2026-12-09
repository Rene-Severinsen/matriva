import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import sharp from "sharp";
import pg from "pg";
import { assertSafeSmokeDatabase } from "./smoke-database.mjs";
import { assertGuideBbrContent } from "./guide-bbr-content.mjs";
import { detailImages, imageLabels, imagePoints, planGuideImages } from "./guide-house-image-plan.mjs";
import { presentGuideSection } from "../packages/shared/src/guide-presentation.ts";

const batch=JSON.parse(await readFile(new URL("../apps/api/content/guides/review-batch-v1.json",import.meta.url),"utf8"));
const images=JSON.parse(await readFile(new URL("../apps/api/content/guides/house-images-v2.json",import.meta.url),"utf8"));
const forbidden=/\bI (?:forår|vinter)\b|stabil fodfæste|se efter at opdage|Vurder om[^.]*ser normalt ud|BBR har identificeret husets varmekilde|principskits/i;
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");

test("guide copy respects BBR scope without inventing house facts or installation subtypes",()=>{
  assertGuideBbrContent(batch);
});

test("all 51 guide deliveries retain reviewed editorial scope and a specific image plan",()=>{
  assert.equal(batch.guides.length,51);assert.equal(new Set(batch.guides.map(g=>g.key)).size,51);
  assert.equal(batch.humanApproval,false);assert.equal(images.humanApproval,false);
  assert.equal(batch.guides.filter(g=>g.key.startsWith("foraar_")).length,19);
  assert.equal(batch.guides.filter(g=>g.key.startsWith("vinter_")).length,15);
  for(const guide of batch.guides){
    assert.ok(detailImages[guide.visualGroup]);assert.equal(guide.editorialStatus,"in_review");
    assert.equal(new Set(guide.sections.map(s=>s.section_key)).size,guide.sections.length);
    assert.deepEqual(guide.sections.map(s=>s.position),guide.sections.map((_,i)=>i));
    assert.ok(guide.sections.some(s=>s.section_type==="safety"));
    assert.equal(forbidden.test(JSON.stringify(guide.sections)),false,guide.key);
    if(guide.key!=="tjek_fuger_vaadrum")assert.ok(!/sikker|sikkert|sikkerhed/i.test(guide.summary),guide.key);
    const plan=planGuideImages(guide);if(plan.retainExistingAssets){assert.equal(guide.key,"tjek_fuger_vaadrum");continue}
    assert.ok(images.assets.some(a=>a.id===plan.cover),guide.key);
    if(guide.visualGroup!=="house")assert.ok(!/^house-/.test(plan.cover),`Task image must lead: ${guide.key}`);
    for(const id of [plan.cover,...plan.details])assert.ok(images.assets.some(a=>a.id===id)&&imageLabels[id],`${guide.key}: ${id}`);
    assert.equal(new Set([plan.cover,...plan.details]).size,plan.details.length+1,guide.key);
  }
});

test("guides use specific actions without the repeated boilerplate and per-step result checks",()=>{
  for(const guide of batch.guides){
    const visible=guide.sections.filter(s=>presentGuideSection({sectionType:s.section_type,sectionKey:s.section_key,content:s.content}).length);
    assert.ok(!visible.some(s=>["introduction","why_it_matters","preparation","common_mistakes","print_note"].includes(s.section_type)),guide.key);
    assert.equal(visible.filter(s=>s.section_type==="safety").length,1,guide.key);
    assert.equal(visible.filter(s=>s.section_type==="completion_check").length,1,guide.key);
    const steps=visible.filter(s=>s.section_type==="step");assert.ok(steps.length>=3,guide.key);
    for(const step of steps){assert.ok(step.content.body,guide.key);assert.ok(!step.content.check,guide.key)}
    const copy=visible.flatMap(s=>presentGuideSection({sectionType:s.section_type,sectionKey:s.section_key,content:s.content}).map(b=>b.text));
    assert.equal(new Set(copy).size,copy.length,`${guide.key}: do not repeat paragraphs`);
    assert.ok(!copy.includes(guide.summary),`${guide.key}: show the purpose once`);
    assert.doesNotMatch(copy.join(" "),/Aftal på forhånd, at du stopper|Hvert punkt er enten kontrolleret|Gå punkterne igennem ét ad gangen|Brug samme kontrolpunkter på skærm og i print/,guide.key);
    assert.deepEqual(guide.print.sectionOrder,visible.map(s=>s.section_key),`${guide.key}: print follows the concise reading order`);
  }
  for(const key of ["foraar_mekanisk_ventilation","service_elvarme","service_gasfyr","service_oliefyr","service_varmepumpe","varmeinstallation_eftersyn"]){
    const overview=batch.guides.find(g=>g.key===key).sections.find(s=>s.section_type==="overview").content;
    assert.match(overview.body,/forberedelse og opfølgning/);assert.notEqual(overview.difficulty,"Let");
  }
  const mortar=batch.guides.find(g=>g.key==="foraar_moertelfuger");
  assert.doesNotMatch(JSON.stringify(mortar.sections),/gaslugt|elarbejde|indregulering|konkrete model/);
});

test("shortened copy retains the concrete limits for gas, electricity, heights, wells and wet rooms",()=>{
  const copy=key=>JSON.stringify(batch.guides.find(g=>g.key===key).sections);
  for(const key of ["service_gasfyr","vinter_gasfyr"]){
    assert.match(copy(key),/gaslugt/i);assert.match(copy(key),/elektriske kontakter/);assert.match(copy(key),/åben ild/);
  }
  assert.match(copy("foraar_solceller"),/spændingsførende i dagslys/);
  assert.match(copy("foraar_solceller"),/berør ikke kabler/i);
  assert.match(copy("rens_tagrender"),/tør, stabil stige/);assert.match(copy("rens_tagrender"),/Flyt stigen/);
  assert.match(copy("vurder_draen_broende"),/Gå aldrig ned i en brønd/);
  assert.match(copy("vinter_kulilte_alarm"),/Brug aldrig ild eller gas/);
  assert.match(copy("vinter_kulilte_alarm"),/nødprocedure ved reel alarm/);
  assert.match(copy("tjek_fuger_vaadrum"),/ikke vådrummets skjulte tæthed/);
  assert.match(copy("frostklargoer_udendoers_vand"),/stilling, anvisningen kræver/);
});

test("photographic candidates have intact provenance; rejected geometry and diagrams are excluded",async()=>{
  assert.equal(images.assets.length,30);assert.equal(images.assets.filter(a=>a.sourceType==="ai_generated").length,21);
  assert.equal(images.assets.filter(a=>a.sourceKind==="manufacturer_image").length,9);
  const hashes=new Set();
  for(const asset of images.assets){
    const bytes=await readFile(new URL("../"+asset.path,import.meta.url));assert.equal(hash(bytes),asset.sha256,asset.id);
    const info=await sharp(bytes).metadata();assert.equal(info.format,"webp");assert.equal(info.width,asset.width);assert.equal(info.height,asset.height);
    assert.ok(!asset.path.includes("review-v1"));assert.equal(asset.humanApproved,false);assert.equal(asset.technicalApproval,"pending");
    if(asset.reference)assert.equal(hash(await readFile(new URL("../"+asset.reference.path,import.meta.url))),asset.reference.sha256);
    if(asset.sourceKind==="manufacturer_image"){
      assert.equal(new URL(asset.sourceUrl).protocol,"https:");assert.ok(asset.manufacturer&&asset.model);
      assert.equal(asset.rightsStatus,"publication_permission_unverified");assert.equal(asset.useScope,"local_dev_review_only");
    }
    hashes.add(asset.sha256);
    for(const point of imagePoints[asset.id]??[]){assert.ok(point.x>0&&point.x<1&&point.y>0&&point.y<1);assert.ok(point.title&&point.body)}
  }
  assert.equal(hashes.size,30);assert.equal(images.rejected.length,5);
  assert.ok(images.rejected.some(r=>r.name==="foundation-v1"));assert.ok(!images.assets.some(a=>a.id==="radiator"));
});

test("local drafts use only the planned new private images and preserve published content",async()=>{
  const databaseUrl=process.env.DATABASE_URL??"postgresql://matriva:matriva_dev_password@127.0.0.1:56432/matriva_dev";assertSafeSmokeDatabase(databaseUrl);
  const pool=new pg.Pool({connectionString:databaseUrl}),client=await pool.connect();
  try{
    await client.query("begin read only");
    const latest=await client.query(`select distinct on(gt.id) gt.id,gt.guide_key,gv.id as version_id,gv.publication_status,gv.validation_status
      from guide_templates gt join guide_versions gv on gv.guide_template_id=gt.id where gt.guide_key=any($1::text[]) order by gt.id,gv.version_number desc`,[batch.guides.map(g=>g.key)]);
    assert.equal(latest.rows.length,51);
    for(const guide of latest.rows){
      const plan=planGuideImages(batch.guides.find(g=>g.key===guide.guide_key));
      assert.equal(guide.publication_status,"draft");assert.equal(guide.validation_status,"in_review");
      const sections=(await client.query("select section_type,section_key,position,title,content from guide_sections where guide_version_id=$1 order by position",[guide.version_id])).rows;
      assert.deepEqual(sections,batch.guides.find(g=>g.key===guide.guide_key).sections,`${guide.guide_key}: local copy must match the reviewed source`);
      assert.equal(forbidden.test(JSON.stringify(sections)),false,guide.guide_key);
      const assets=(await client.query(`select a.asset_key,a.asset_type,a.storage_key,a.checksum_sha256,va.caption from guide_version_assets va join guide_assets a on a.id=va.guide_asset_id
        where va.guide_version_id=$1 order by case when va.placement='cover' then 0 else 1 end,va.position`,[guide.version_id])).rows;
      assert.ok(assets.length>=1);assert.ok(assets.every(a=>!/^https?:/.test(a.storage_key)));
      if(!plan.retainExistingAssets){
        assert.deepEqual(assets.map(a=>a.checksum_sha256),[plan.cover,...plan.details].map(id=>images.assets.find(a=>a.id===id).sha256),guide.guide_key);
        assert.ok(assets.every(a=>a.asset_key.startsWith("house_review_v2_")&&a.asset_type==="image"&&!/principskitse/i.test(a.caption)));
      }else{
        const source=batch.guides.find(g=>g.key===guide.guide_key);
        const published=(await client.query("select publication_status from guide_versions where id=$1",[source.baseVersionId])).rows[0];
        assert.equal(published?.publication_status,"published");
        const originalAssets=(await client.query(`select a.asset_key,a.asset_type,a.storage_key,a.checksum_sha256,va.caption from guide_version_assets va join guide_assets a on a.id=va.guide_asset_id
          where va.guide_version_id=$1 order by case when va.placement='cover' then 0 else 1 end,va.position`,[source.baseVersionId])).rows;
        assert.deepEqual(assets,originalAssets,"The new wet-room draft must retain the published images.");
      }
    }
    const gaps=await client.query("select catalog_key from maintenance_catalog_items where is_active and season in ('autumn','winter','spring') and guide_template_id is null");assert.deepEqual(gaps.rows,[]);
    await client.query("rollback");
  }finally{client.release();await pool.end()}
});
