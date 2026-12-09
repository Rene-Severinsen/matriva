import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import pg from 'pg';
import {isGuideSeedSuccessor} from '../apps/api/src/guide-seed-successor.ts';
import {assertSafeSmokeDatabase} from './smoke-database.mjs';
test('seed links accept only descendants of the same guide and terminate on cycles',async()=>{
 const url=process.env.DATABASE_URL??'postgresql://matriva:matriva_dev_password@127.0.0.1:56432/matriva_dev';assertSafeSmokeDatabase(url);
 const pool=new pg.Pool({connectionString:url}),c=await pool.connect();const suffix=randomUUID().replaceAll('-','');
 const t=`guide_${suffix}`,other=`guide_other_${suffix}`,seed=`gver_seed_${suffix}`,child=`gver_child_${suffix}`,grand=`gver_grand_${suffix}`,unrelated=`gver_other_${suffix}`;
 try {await c.query('begin');await c.query('insert into guide_templates(id,guide_key) values($1,$1),($2,$2)',[t,other]);
 await c.query("insert into guide_versions(id,guide_template_id,version_number,title) values($1,$2,1,'seed'),($3,$2,2,'child'),($4,$2,3,'grand'),($5,$6,1,'other')",[seed,t,child,grand,unrelated,other]);
 await c.query('update guide_versions set cloned_from_version_id=$1 where id=$2',[seed,child]);await c.query('update guide_versions set cloned_from_version_id=$1 where id=$2',[child,grand]);
 assert.equal(await isGuideSeedSuccessor(c,t,grand,seed),true);assert.equal(await isGuideSeedSuccessor(c,t,child,seed),true);
 assert.equal(await isGuideSeedSuccessor(c,t,unrelated,seed),false);assert.equal(await isGuideSeedSuccessor(c,other,grand,seed),false);
 await c.query('update guide_versions set cloned_from_version_id=$1 where id=$2',[grand,seed]);assert.equal(await isGuideSeedSuccessor(c,t,grand,unrelated),false);
 } finally {await c.query('rollback');c.release();await pool.end()}
});
