// Existing breakthrough scenarios start after the sect has earned the required clear.
// The trial-gate regression separately exercises real start/settle and failed saves.
export function seedDungeonClears(home=globalThis.home??globalThis.reviewApp?.model,realms=['qi_refining','foundation','golden_core','nascent_soul','spirit_transformation','integration','tribulation','mahayana']){
 const result=home.rogue.store.transaction(()=>{
  const state=home.rogue.store.state;state.clearedDungeons??={};
  for(const realm of realms)if(!state.clearedDungeons[realm]){state.clearedDungeons[realm]=1;state.clears++;}
  return 'test prerequisite: sect dungeon clears';
 });
 if(!result.ok)throw Error(result.message);
}
