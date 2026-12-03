import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { assertSafeSmokeDatabase } from "./smoke-database.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const batch = JSON.parse(await readFile(join(root,"apps/api/content/guides/review-batch-v1.json"),"utf8"));
const databaseUrl = process.env.DATABASE_URL ?? "postgresql://matriva:matriva_dev_password@127.0.0.1:56432/matriva_dev";
assertSafeSmokeDatabase(databaseUrl);
assert.ok([undefined,"local"].includes(process.env.MATRIVA_ENVIRONMENT), "Guide review preparation is local-only.");
assert.notEqual(process.env.NODE_ENV,"production", "Guide review preparation is not a production operation.");
assert.ok(!process.env.MATRIVA_STORAGE_ADAPTER || process.env.MATRIVA_STORAGE_ADAPTER === "local", "Use local object storage for local review.");
const apply = process.argv.includes("--apply");
const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value === "object"
  ? Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])) : value;
const hash = value => createHash("sha256").update(typeof value === "string" || Buffer.isBuffer(value) ? value : JSON.stringify(canonical(value))).digest("hex");
const id = (prefix,value) => `${prefix}_review_${hash(value).slice(0,32)}`;
const pool = new pg.Pool({connectionString:databaseUrl});
const client = await pool.connect();
const outcomes = [];

async function copyExistingAssets(fromVersion,toVersion) {
  const placements = await client.query("select * from guide_version_assets where guide_version_id=$1 order by position",[fromVersion]);
  for(const placement of placements.rows) {
    const placementId = id("gva",`${toVersion}:${placement.id}`);
    await client.query(`insert into guide_version_assets
      (id,guide_version_id,guide_asset_id,placement,position,alt_text,caption,print_visible)
      values($1,$2,$3,$4,$5,$6,$7,$8)`,[placementId,toVersion,placement.guide_asset_id,placement.placement,placement.position,placement.alt_text,placement.caption,placement.print_visible]);
    const hotspots = await client.query("select * from guide_hotspots where guide_version_asset_id=$1",[placement.id]);
    for(const hotspot of hotspots.rows) await client.query(`insert into guide_hotspots
      (id,guide_version_asset_id,hotspot_type,position,x,y,title,body,detail_guide_asset_id)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[id("ghot",`${placementId}:${hotspot.id}`),placementId,hotspot.hotspot_type,hotspot.position,hotspot.x,hotspot.y,hotspot.title,hotspot.body,hotspot.detail_guide_asset_id]);
  }
}

try {
  await client.query(apply ? "begin" : "begin read only");
  if(apply) await client.query("select pg_advisory_xact_lock(hashtext('matriva-dev-guide-review-v1'))");
  for(const guide of batch.guides) {
    const result = await client.query(`select id,version_number,title,summary,publication_status,content_checksum,validation_summary
      from guide_versions where guide_template_id=$1 order by version_number desc limit 1${apply ? " for update" : ""}`,[guide.templateId]);
    const current = result.rows[0];
    const currentSections = current ? (await client.query("select section_type,section_key,position,title,content from guide_sections where guide_version_id=$1 order by position",[current.id])).rows : [];
    const currentHash = current ? hash({title:current.title,summary:current.summary,sections:currentSections}) : null;
    const targetHash = hash({title:guide.title,summary:guide.summary,sections:guide.sections});
    const deliveryHash = hash({targetHash,visualGroup:guide.visualGroup,batchId:batch.batchId});
    const assetCount = current ? (await client.query("select count(*)::int as count from guide_version_assets where guide_version_id=$1",[current.id])).rows[0].count : 0;
    if(current?.content_checksum === deliveryHash && currentHash === targetHash && assetCount >= 1) {
      outcomes.push({key:guide.key,result:"already_prepared",version:current.version_number}); continue;
    }
    if(current?.publication_status === "published" && currentHash === targetHash && assetCount >= 2) {
      outcomes.push({key:guide.key,result:"published_content_preserved",version:current.version_number}); continue;
    }
    const managedDraft = current?.publication_status === "draft" && current.content_checksum === hash({targetHash:currentHash,visualGroup:guide.visualGroup,batchId:batch.batchId});
    if(current) assert.ok(managedDraft || current.id === guide.baseVersionId && currentHash === guide.baseHash,
      `Guide ${guide.key} changed after the editorial snapshot. Review the current draft before applying.`);
    outcomes.push({key:guide.key,result:current?.publication_status === "draft" ? "update_draft" : "create_draft",version:current?.publication_status === "draft" ? current.version_number : (current?.version_number??0)+1});
    if(!apply) continue;
    await client.query("insert into guide_templates(id,guide_key) values($1,$2) on conflict(guide_key) do nothing",[guide.templateId,guide.key]);
    const versionId = current?.publication_status === "draft" ? current.id : id("gver",`${guide.key}:${deliveryHash}`);
    if(versionId !== current?.id) {
      await client.query(`insert into guide_versions
        (id,guide_template_id,version_number,title,summary,publication_status,validation_status,cloned_from_version_id)
        values($1,$2,$3,$4,$5,'draft','in_review',$6)`,[versionId,guide.templateId,(current?.version_number??0)+1,guide.title,guide.summary,current?.id??null]);
      if(current) await copyExistingAssets(current.id,versionId);
    }
    const locked = await client.query("select publication_status from guide_versions where id=$1 for update",[versionId]);
    assert.equal(locked.rows[0]?.publication_status,"draft","Only draft content may be edited.");
    await client.query(`update guide_versions set title=$2,summary=$3,search_text=$4,validation_status='in_review',
      validation_summary=$5,content_checksum=$6,updated_at=now() where id=$1`,
      [versionId,guide.title,guide.summary,`${guide.title} ${guide.summary} ${JSON.stringify(guide.sections.map(s=>s.content))}`,
        current?.validation_summary?.startsWith("house-a-guide-images-") ? current.validation_summary : `${batch.batchId}: redaktionel, teknisk og visuel godkendelse afventer Renés gennemgang.`,deliveryHash]);
    await client.query("delete from guide_sections where guide_version_id=$1",[versionId]);
    for(const section of guide.sections) await client.query(`insert into guide_sections
      (id,guide_version_id,section_type,section_key,position,title,content) values($1,$2,$3,$4,$5,$6,$7::jsonb)`,
      [id("gsec",`${versionId}:${section.section_key}`),versionId,section.section_type,section.section_key,section.position,section.title,JSON.stringify(section.content)]);
    await client.query("delete from guide_version_tags where guide_version_id=$1",[versionId]);
    for(const tag of guide.tags) {
      await client.query("insert into guide_tags(id,tag_key,label,tag_type) values($1,$2,$3,$4) on conflict(tag_key) do nothing",[id("gtag",tag.tag_key),tag.tag_key,tag.label,tag.tag_type]);
      await client.query("insert into guide_version_tags(guide_version_id,guide_tag_id) select $1,id from guide_tags where tag_key=$2",[versionId,tag.tag_key]);
    }
    await client.query("delete from guide_search_terms where guide_version_id=$1",[versionId]);
    for(const term of guide.terms) await client.query(`insert into guide_search_terms(id,guide_version_id,term,term_type,weight)
      values($1,$2,$3,$4,$5) on conflict(guide_version_id,term) do nothing`,[id("gterm",`${versionId}:${term.term}`),versionId,term.term,term.term_type,term.weight]);
    await client.query(`insert into guide_version_print_metadata
      (guide_version_id,print_title,print_subtitle,footer_text,show_hotspot_legend,section_order)
      values($1,$2,$3,$4,true,$5::jsonb) on conflict(guide_version_id) do update set
      print_title=excluded.print_title,print_subtitle=excluded.print_subtitle,footer_text=excluded.footer_text,
      show_hotspot_legend=true,section_order=excluded.section_order,updated_at=now()`,[versionId,guide.print.title,guide.print.subtitle,guide.print.footer,JSON.stringify(guide.print.sectionOrder)]);
    for(const catalog of guide.catalog) {
      await client.query(`insert into maintenance_catalog_items
        (id,catalog_key,catalog_version,title,short_description,season,recommended_period,default_recurrence_interval,priority,eligibility_rules,disclaimer_class,is_active)
        values($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10::jsonb,$11,$12) on conflict(catalog_key,catalog_version) do nothing`,
        [id("mcat",catalog.catalog_key),catalog.catalog_key,catalog.catalog_version,catalog.title,catalog.short_description,catalog.season,JSON.stringify(catalog.recommended_period),catalog.default_recurrence_interval,catalog.priority,JSON.stringify(catalog.eligibility_rules),catalog.disclaimer_class,catalog.is_active]);
      const row = (await client.query("select id,guide_template_id,guide_version_id from maintenance_catalog_items where catalog_key=$1 and catalog_version=$2 for update",[catalog.catalog_key,catalog.catalog_version])).rows[0];
      assert.ok(!row.guide_template_id || row.guide_template_id === guide.templateId, `Guide link conflict for ${catalog.catalog_key}`);
      // Keep current published references and existing task snapshots intact.
      if(!row.guide_template_id) {
        await client.query("update maintenance_catalog_items set guide_template_id=$2,guide_version_id=$3,updated_at=now() where id=$1",[row.id,guide.templateId,versionId]);
        await client.query(`insert into maintenance_guide_link_audit_log(catalog_item_id,catalog_key,catalog_version,guide_template_id,guide_version_id,action)
          values($1,$2,$3,$4,$5,'linked')`,[row.id,catalog.catalog_key,catalog.catalog_version,guide.templateId,versionId]);
      }
    }
  }
  await client.query(apply ? "commit" : "rollback");
  console.log(JSON.stringify({environment:"local",mode:apply?"applied_drafts_only":"preview",batch:batch.batchId,counts:outcomes.reduce((acc,row)=>({...acc,[row.result]:(acc[row.result]??0)+1}),{}),...(process.argv.includes("--verbose") ? {guides:outcomes} : {})},null,2));
} catch(error) { await client.query("rollback"); throw error; }
finally {client.release();await pool.end();}
