import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import pg from "pg";
import { assertGuideBbrContent } from "./guide-bbr-content.mjs";
import { assertSafeSmokeDatabase } from "./smoke-database.mjs";

const batch = JSON.parse(await readFile(new URL("../apps/api/content/guides/review-batch-v1.json", import.meta.url), "utf8"));

test("all guide copy respects known BBR facts and unknown installation details", () => {
  assertGuideBbrContent(batch);
});

test("all 51 local guide versions match the reviewed editorial source", {
  skip: process.env.MATRIVA_GUIDE_BBR_DB_CHECK !== "true"
}, async () => {
  const databaseUrl = process.env.DATABASE_URL ?? "postgresql://matriva:matriva_dev_password@127.0.0.1:56432/matriva_dev";
  assertSafeSmokeDatabase(databaseUrl);
  const pool = new pg.Pool({ connectionString: databaseUrl });
  const client = await pool.connect();
  try {
    await client.query("begin read only");
    const versions = (await client.query(`select distinct on (gt.id)
      gt.guide_key, gv.id, gv.title, gv.summary
      from guide_templates gt join guide_versions gv on gv.guide_template_id=gt.id
      where gt.guide_key=any($1::text[]) order by gt.id, gv.version_number desc`,
    [batch.guides.map(guide => guide.key)])).rows;
    assert.equal(versions.length, 51);
    for (const version of versions) {
      const expected = batch.guides.find(guide => guide.key === version.guide_key);
      assert.equal(version.title, expected.title, version.guide_key);
      assert.equal(version.summary, expected.summary, version.guide_key);
      const sections = (await client.query(`select section_type, section_key, position, title, content
        from guide_sections where guide_version_id=$1 order by position`, [version.id])).rows;
      assert.deepEqual(sections, expected.sections, version.guide_key);
    }
    await client.query("rollback");
  } finally {
    client.release();
    await pool.end();
  }
});
