/** Current on-disk schema; old snapshots are migrated once and then written atomically. */
export const SAVE_SCHEMA_VERSION=3 as const;

/** Retired identifiers are accepted only while loading an existing save. */
export const isRetiredDaoPath=(path:unknown)=>path==='御兽'||path==='驯兽'||path==='beast';
export function migrateRetiredArtifactId(id:string):string {
 return id==='beast_wanshou_bell'?'scholar_shanhe_scroll':id==='beast_shanhai_codex'?'scholar_heavenly_book':id;
}
