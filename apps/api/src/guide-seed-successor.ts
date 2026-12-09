import type { Pool } from 'pg';

/** A later editorial version must not be relinked to the bootstrap seed. */
export async function isGuideSeedSuccessor(
  database: Pick<Pool, 'query'>,
  templateId: string,
  versionId: string,
  seedVersionId: string
): Promise<boolean> {
  const result = await database.query<{ found: boolean }>(
    `with recursive lineage as (
       select id, cloned_from_version_id, array[id] as visited
       from guide_versions where id=$1 and guide_template_id=$2
       union all
       select parent.id, parent.cloned_from_version_id, child.visited || parent.id
       from guide_versions parent join lineage child on parent.id=child.cloned_from_version_id
       where parent.guide_template_id=$2 and not parent.id=any(child.visited)
     ) select exists(select 1 from lineage where id=$3) as found`,
    [versionId, templateId, seedVersionId]
  );
  return result.rows[0]?.found === true;
}
