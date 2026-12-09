import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import pg from 'pg';
import {assertQaGuideTarget} from './qa-guide-review-policy.mjs';

const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const hash=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
const id=(prefix,key)=>`${prefix}_qareview_${hash(key).slice(0,32)}`;
const args=process.argv.slice(2), modes=['--capture','--apply','--approve','--publish','--verify'];
const selected=modes.filter(m=>args.includes(m));assert.ok(selected.length<=1,'Select a single operation.');
const mode=selected[0]??'--preview';
const snapshotPath=args.includes('--snapshot')?args[args.indexOf('--snapshot')+1]:null;
const url=assertQaGuideTarget(process.env);
const target=hash({host:url.hostname,port:url.port,database:url.pathname});
const batchBytes=await readFile(new URL('../apps/api/content/guides/review-batch-v1.json',import.meta.url));
const sourceHash=createHash('sha256').update(batchBytes).digest('hex');
assert.equal(sourceHash,'3f0d278ba7490430b77a3aa17f1acab07241d843359341ddd355baaee0207cc0','The authorized editorial source changed.');
const batch=JSON.parse(batchBytes);assert.equal(batch.guides.length,51);
const keys=batch.guides.map(g=>g.key),templateIds=batch.guides.map(g=>g.templateId);
const pool=new pg.Pool({connectionString:url.href}),c=await pool.connect();
const output={environment:'qa',mode,sourceHash};
const editorNote='QA-only editorial acceptance and publication explicitly requested by René Severinsen on 2026-12-09. External professional technical/safety validation is not asserted.';
const newVersionId=g=>id('gver',[batch.editorialRevision,g.key,sourceHash]);
async function fingerprint(sql,values=[]){return (await c.query(`select count(*)::int as count,md5(coalesce(string_agg(md5(to_jsonb(t)::text),'' order by md5(to_jsonb(t)::text)),'')) as checksum from (${sql}) t`,values)).rows[0];}
async function currentState(){
 const templates=(await c.query('select * from guide_templates where guide_key=any($1::text[]) order by guide_key',[keys])).rows;
 const ids=templates.map(t=>t.id);
 const versions=(await c.query('select * from guide_versions where guide_template_id=any($1::text[]) order by id',[ids])).rows;
 const vids=versions.map(v=>v.id);
 const state={templates,versions};
 for(const table of ['guide_sections','guide_version_assets','guide_version_tags','guide_search_terms','guide_version_print_metadata','guide_version_reviews'])state[table]=(await c.query(`select * from ${table} where guide_version_id=any($1::text[]) order by to_jsonb(${table})::text`,[vids])).rows;
 state.hotspots=(await c.query('select h.* from guide_hotspots h join guide_version_assets a on a.id=h.guide_version_asset_id where a.guide_version_id=any($1::text[]) order by h.id',[vids])).rows;
 state.catalog=(await c.query('select * from maintenance_catalog_items order by id')).rows.filter(r=>batch.guides.some(g=>g.catalog.some(c=>c.catalog_key===r.catalog_key&&c.catalog_version===r.catalog_version)));
 return {hash:hash(state),preservationTables:(await c.query("select tablename from pg_tables where schemaname='public' and (tablename in ('maintenance_tasks','maintenance_recommendations','maintenance_completions') or tablename like 'maintenance%history%' or tablename like 'maintenance_completion_%') order by tablename")).rows.map(r=>r.tablename),allCatalogIds:(await c.query('select id from maintenance_catalog_items order by id')).rows.map(r=>r.id),templates:templates.map(t=>({id:t.id,key:t.guide_key,current:t.current_published_version_id})),versionIds:vids,assetIds:state.guide_version_assets.map(a=>a.id),hotspotIds:state.hotspots.map(h=>h.id),catalog:state.catalog.map(r=>({id:r.id,key:r.catalog_key,version:r.catalog_version,template:r.guide_template_id,guideVersion:r.guide_version_id}))};
}
async function preservation(snapshot){
 const result={};
 result.versions=await fingerprint('select * from guide_versions where id=any($1::text[])',[snapshot.versionIds]);
 result.sections=await fingerprint('select * from guide_sections where guide_version_id=any($1::text[])',[snapshot.versionIds]);
 result.placements=await fingerprint('select * from guide_version_assets where id=any($1::text[])',[snapshot.assetIds]);
 result.hotspots=await fingerprint('select * from guide_hotspots where id=any($1::text[])',[snapshot.hotspotIds]);
 result.assets=await fingerprint("select to_jsonb(t)-'updated_at' as asset from guide_assets t");
 result.catalogRules=await fingerprint("select to_jsonb(t)-'guide_template_id'-'guide_version_id'-'updated_at' as rule from maintenance_catalog_items t where id=any($1::text[])",[snapshot.allCatalogIds]);
 const tables=snapshot.preservationTables?snapshot.preservationTables.map(tablename=>({tablename})):(await c.query("select tablename from pg_tables where schemaname='public' and (tablename in ('maintenance_tasks','maintenance_recommendations') or tablename like 'maintenance%history%') order by tablename")).rows;
 for(const {tablename} of tables){assert.match(tablename,/^maintenance_[a-z_]+$/);result[tablename]=await fingerprint(`select * from ${tablename}`);}
 return result;
}
async function latest(g){return (await c.query('select * from guide_versions where guide_template_id=$1 order by version_number desc limit 1',[g.templateId])).rows[0];}
async function sections(v){return (await c.query('select section_type,section_key,position,title,content from guide_sections where guide_version_id=$1 order by position',[v])).rows;}
async function imageContent(version){return (await c.query(`select a.guide_asset_id,a.placement,a.position,a.alt_text,a.caption,a.print_visible,
 coalesce((select jsonb_agg(jsonb_build_object('type',h.hotspot_type,'position',h.position,'x',h.x,'y',h.y,'title',h.title,'body',h.body,'detail',h.detail_guide_asset_id) order by h.position,h.id) from guide_hotspots h where h.guide_version_asset_id=a.id),'[]') as hotspots
 from guide_version_assets a where a.guide_version_id=$1 order by a.placement,a.position`,[version])).rows;}
async function match(g,v){assert.ok(v,g.key);assert.equal(v.id,newVersionId(g),g.key+': unexpected latest version');assert.equal(v.title,g.title,g.key);assert.equal(v.summary,g.summary,g.key);assert.deepEqual(await sections(v.id),g.sections,g.key+': full source match');assert.deepEqual(await imageContent(v.id),v.cloned_from_version_id?await imageContent(v.cloned_from_version_id):[],g.key+': preserve existing QA images and hotspots');}
async function copyImages(from,to){
 const assets=(await c.query('select * from guide_version_assets where guide_version_id=$1 order by placement,position',[from])).rows;
 for(const a of assets){const aid=id('gva',[to,a.id]);await c.query('insert into guide_version_assets(id,guide_version_id,guide_asset_id,placement,position,alt_text,caption,print_visible) values($1,$2,$3,$4,$5,$6,$7,$8)',[aid,to,a.guide_asset_id,a.placement,a.position,a.alt_text,a.caption,a.print_visible]);
 const hotspots=(await c.query('select * from guide_hotspots where guide_version_asset_id=$1',[a.id])).rows;
 for(const h of hotspots)await c.query('insert into guide_hotspots(id,guide_version_asset_id,hotspot_type,position,x,y,title,body,detail_guide_asset_id) values($1,$2,$3,$4,$5,$6,$7,$8,$9)',[id('ghot',[aid,h.id]),aid,h.hotspot_type,h.position,h.x,h.y,h.title,h.body,h.detail_guide_asset_id]);}
 return assets.length;
}
let sessionToken,sessionCleanup;
try {
 await c.query(['--preview','--capture','--verify'].includes(mode)?'begin isolation level repeatable read read only':'begin');
 if(!['--preview','--capture','--verify'].includes(mode)){
  assert.ok(snapshotPath,'A captured QA snapshot is mandatory.');
  await c.query("select pg_advisory_xact_lock(hashtext('matriva-qa-guide-review-v1'))");
  await c.query('select id from guide_templates where guide_key=any($1::text[]) order by id for update',[keys]);
  await c.query('select id from guide_versions where guide_template_id=any($1::text[]) order by id for update',[templateIds]);
 }
 const actor=(await c.query("select u.id from users u join user_roles r on r.user_id=u.id where lower(u.email)=$1 and r.role='SUPER_ADMIN'",[(process.env.QA_GUIDE_ACTOR_EMAIL??'rene@joinit.dk').toLowerCase()])).rows[0];
 assert.ok(actor,'The approving existing SUPER_ADMIN account is required; no account or role is provisioned.');
 if(['--preview','--capture'].includes(mode)){
  const state=await currentState();const snapshot={target,sourceHash,state,preservation:await preservation(state),capturedAt:new Date().toISOString()};
  const existing=state.templates.length;
  output.existingTemplates=existing;output.newTemplates=51-existing;output.existingVersions=state.versionIds.length;
  output.catalogRows=state.catalog.length;
  output.newSourceCatalogRows=[];for(const g of batch.guides)for(const link of g.catalog){const row=state.catalog.find(r=>r.key===link.catalog_key&&r.version===link.catalog_version);if(!row){output.newSourceCatalogRows.push(link.catalog_key);continue;}assert.ok(!row.template||row.template===g.templateId,`Conflicting guide link ${g.key}`);}
  const wet=batch.guides.find(g=>g.key==='tjek_fuger_vaadrum');const wetVersion=await latest(wet);
  output.wetRoomImages=(await c.query('select count(*)::int as n from guide_version_assets where guide_version_id=$1',[wetVersion?.id])).rows[0].n;assert.equal(output.wetRoomImages,5);
  if(mode==='--capture'){assert.ok(snapshotPath);await writeFile(snapshotPath,JSON.stringify(snapshot,null,2)+'\n',{flag:'wx',mode:0o600});output.snapshot=snapshotPath;}
 }else {
  assert.ok(snapshotPath);const snapshot=JSON.parse(await readFile(snapshotPath,'utf8'));assert.equal(snapshot.target,target);assert.equal(snapshot.sourceHash,sourceHash);
  if(mode==='--apply'){
   assert.equal((await currentState()).hash,snapshot.state.hash,'QA content changed since the captured snapshot.');
   let copiedImages=0,newCatalogRows=0;
   for(const g of batch.guides){
    const old=await latest(g);const existingTemplate=(await c.query('select id from guide_templates where guide_key=$1',[g.key])).rows[0];assert.ok(!existingTemplate||existingTemplate.id===g.templateId,'Template identity conflict');
    await c.query('insert into guide_templates(id,guide_key) values($1,$2) on conflict(guide_key) do nothing',[g.templateId,g.key]);
    const v=newVersionId(g);await c.query("insert into guide_versions(id,guide_template_id,version_number,title,summary,search_text,publication_status,validation_status,validation_summary,content_checksum,created_by_user_id,cloned_from_version_id) values($1,$2,$3,$4,$5,$6,'draft','in_review',$7,$8,$9,$10)",[v,g.templateId,(old?.version_number??0)+1,g.title,g.summary,`${g.title} ${g.summary} ${JSON.stringify(g.sections)}`,'QA transfer; approval pending. External professional review not asserted.',sourceHash,actor.id,old?.id??null]);
    if(old)copiedImages+=await copyImages(old.id,v);
    for(const s of g.sections)await c.query('insert into guide_sections(id,guide_version_id,section_type,section_key,position,title,content) values($1,$2,$3,$4,$5,$6,$7::jsonb)',[id('gsec',[v,s.section_key]),v,s.section_type,s.section_key,s.position,s.title,JSON.stringify(s.content)]);
    for(const t of g.tags){await c.query('insert into guide_tags(id,tag_key,label,tag_type) values($1,$2,$3,$4) on conflict(tag_key) do nothing',[id('gtag',t.tag_key),t.tag_key,t.label,t.tag_type]);await c.query('insert into guide_version_tags(guide_version_id,guide_tag_id) select $1,id from guide_tags where tag_key=$2',[v,t.tag_key]);}
    for(const t of g.terms)await c.query('insert into guide_search_terms(id,guide_version_id,term,term_type,weight) values($1,$2,$3,$4,$5) on conflict(guide_version_id,term) do nothing',[id('gterm',[v,t.term]),v,t.term,t.term_type,t.weight]);
    await c.query('insert into guide_version_print_metadata(guide_version_id,print_title,print_subtitle,footer_text,show_hotspot_legend,section_order) values($1,$2,$3,$4,true,$5::jsonb)',[v,g.print.title,g.print.subtitle,g.print.footer,JSON.stringify(g.print.sectionOrder)]);
    for(const link of g.catalog){
     const inserted=await c.query(`insert into maintenance_catalog_items(id,catalog_key,catalog_version,title,short_description,season,recommended_period,default_recurrence_interval,priority,eligibility_rules,disclaimer_class,is_active)
      values($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10::jsonb,$11,$12) on conflict(catalog_key,catalog_version) do nothing`,[id('mcat',[link.catalog_key,link.catalog_version]),link.catalog_key,link.catalog_version,link.title,link.short_description,link.season,JSON.stringify(link.recommended_period),link.default_recurrence_interval,link.priority,JSON.stringify(link.eligibility_rules),link.disclaimer_class,link.is_active]);newCatalogRows+=inserted.rowCount;
     const row=(await c.query('select * from maintenance_catalog_items where catalog_key=$1 and catalog_version=$2 for update',[link.catalog_key,link.catalog_version])).rows[0];assert.ok(row);assert.ok(!row.guide_template_id||row.guide_template_id===g.templateId);
     await c.query('update maintenance_catalog_items set guide_template_id=$2,guide_version_id=$3,updated_at=now() where id=$1',[row.id,g.templateId,v]);
     await c.query("insert into maintenance_guide_link_audit_log(catalog_item_id,catalog_key,catalog_version,guide_template_id,guide_version_id,action,actor_user_id) values($1,$2,$3,$4,$5,'linked',$6)",[row.id,row.catalog_key,row.catalog_version,g.templateId,v,actor.id]);}
   }
   output.newSourceCatalogRows=newCatalogRows;output.importedDrafts=51;output.copiedQaImagePlacements=copiedImages;output.newImageFiles=0;
  }
  if(mode==='--approve'||mode==='--publish'){
   for(const g of batch.guides){const v=await latest(g);await match(g,v);
    const link=(await c.query('select 1 from maintenance_catalog_items where guide_template_id=$1 and guide_version_id=$2 limit 1',[g.templateId,v.id])).rowCount;assert.equal(link,1,g.key+': required recommendation link');
    if(mode==='--approve'){
     assert.equal(v.publication_status,'draft');assert.equal(v.validation_status,'in_review');
     await c.query("insert into guide_version_reviews(id,guide_version_id,reviewer_user_id,review_scope,decision,note) values($1,$2,$3,'editorial','approved',$4)",[id('grev',[v.id,sourceHash,'qa-acceptance']),v.id,actor.id,editorNote]);
     await c.query("update guide_versions set validation_status='approved',validation_summary=$2,updated_at=now() where id=$1",[v.id,editorNote]);
    }else{
     assert.equal(v.validation_status,'approved',g.key+': approval required');assert.equal(v.publication_status,'draft');
     const reviews=(await c.query("select 1 from guide_version_reviews where guide_version_id=$1 and reviewer_user_id=$2 and review_scope='editorial' and decision='approved' and note=$3",[v.id,actor.id,editorNote])).rowCount;assert.equal(reviews,1,'Exact QA approval is required');
     await c.query("update guide_versions set publication_status='published',published_by_user_id=$2,published_at=now(),updated_at=now() where id=$1",[v.id,actor.id]);
     await c.query('update guide_templates set current_published_version_id=$2,updated_at=now() where id=$1',[g.templateId,v.id]);
     await c.query("insert into guide_status_audit_log(guide_template_id,guide_version_id,from_status,to_status,action,actor_user_id,metadata) values($1,$2,'draft','published','guide_published',$3,$4::jsonb)",[g.templateId,v.id,actor.id,JSON.stringify({scope:'qa_only',sourceHash,authorization:editorNote,externalProfessionalValidation:false})]);
    }
   }
   output[mode==='--approve'?'approvedForQa':'publishedToQa']=51;
  }
  for(const g of batch.guides){const v=await latest(g);await match(g,v);if(mode==='--verify'){assert.equal(v.publication_status,'published');assert.equal(v.validation_status,'approved');const pointer=(await c.query('select current_published_version_id from guide_templates where id=$1',[g.templateId])).rows[0];assert.equal(pointer.current_published_version_id,v.id);}}
  assert.deepEqual(await preservation(snapshot.state),snapshot.preservation,'Existing QA text, images, catalogue rules or task/history data changed.');
  output.fullTextMatches=51;output.existingDataPreserved=true;
 }
 await c.query(['--preview','--capture','--verify'].includes(mode)?'rollback':'commit');
 if(mode==='--verify'){
  // Use the existing session helper and real SUPER_ADMIN; clean up this exact session.
  const db=await import('../apps/api/src/db.ts');
  try {const session=await db.createSessionForUser(actor.id);sessionToken=session.accessToken;sessionCleanup=async()=>{await db.pool.query('delete from auth_sessions where user_id=$1 and access_token_hash=$2',[actor.id,createHash('sha256').update(sessionToken).digest('hex')]);};
   const headers={authorization:`Bearer ${sessionToken}`};const base='https://api-qa.matriva.dk';
   const anonymous=await fetch(base+'/v1/guides');assert.equal(anonymous.status,401);
   const response=await fetch(base+'/v1/guides',{headers});assert.equal(response.status,200);const payload=await response.json();const imagePaths=new Set();
   for(const g of batch.guides){const runtime=payload.guides.find(r=>r.key===g.key);assert.ok(runtime,g.key);assert.equal(runtime.version.id,newVersionId(g));assert.equal(runtime.version.title,g.title);assert.equal(runtime.version.summary,g.summary);assert.equal(runtime.version.publicationStatus,'published');
    assert.deepEqual(runtime.version.sections.map(s=>({section_type:s.sectionType,section_key:s.sectionKey,position:s.position,title:s.title,content:s.content})),g.sections,g.key+': runtime full text match');
    for(const a of runtime.version.assets)imagePaths.add(a.contentPath);
   }
   for(const path of imagePaths){const asset=await fetch(base+path,{headers});assert.equal(asset.status,200,path);assert.match(asset.headers.get('content-type'),/^image\//);assert.ok((await asset.arrayBuffer()).byteLength>100);}
   output.runtimeMatches=51;output.existingQaImageFilesDelivered=imagePaths.size;output.anonymousAccessDenied=true;
  }finally{if(sessionCleanup)await sessionCleanup();await db.pool.end();}
 }
 console.log(JSON.stringify(output,null,2));
}catch(error){try{await c.query('rollback')}catch{};console.error(JSON.stringify({environment:'qa',mode,error:error instanceof assert.AssertionError?error.message:error.code??'operation_failed'}));process.exitCode=1;}
finally{c.release();await pool.end()}
