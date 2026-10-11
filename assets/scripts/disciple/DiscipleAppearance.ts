import type {Disciple} from './DiscipleData';

export type DisciplePortrait=`disciplePortrait${number}`;
export const PORTRAIT_COUNT=36;
export const DISCIPLE_PORTRAITS=Array.from({length:PORTRAIT_COUNT},(_,i)=>({
  id:`disciplePortrait${i+1}` as DisciplePortrait,
  path:`disciple/portraits/p${String(i+1).padStart(2,'0')}`,
  gender:i%2===0?'male':'female',
}));
export function validPortrait(value:unknown):value is DisciplePortrait{return DISCIPLE_PORTRAITS.some(p=>p.id===value);}
export function disciplePortrait(d:Pick<Disciple,'order'|'appearanceId'>):DisciplePortrait{
  return validPortrait(d.appearanceId)?d.appearanceId:DISCIPLE_PORTRAITS[(Math.max(1,d.order)-1)%PORTRAIT_COUNT].id;
}
/** Unique within the current sect and its three simultaneous offers. Saved assignments win. */
export function assignPortrait(d:Disciple,used:Set<string>):Disciple{
  const preferred=disciplePortrait(d);
  let chosen=preferred;
  if(used.has(chosen)){
    const start=DISCIPLE_PORTRAITS.findIndex(p=>p.id===preferred),gender=DISCIPLE_PORTRAITS[start].gender;
    const candidates=Array.from({length:PORTRAIT_COUNT},(_,i)=>DISCIPLE_PORTRAITS[(start+i)%PORTRAIT_COUNT]);
    chosen=(candidates.find(p=>p.gender===gender&&!used.has(p.id))??candidates.find(p=>!used.has(p.id)))?.id??preferred;
  }
  used.add(chosen);return {...d,appearanceId:chosen};
}
/** Deterministic repair of old saves; reserve valid assignments before filling missing/duplicate slots. */
export function bindPortraits(disciples:Disciple[]):Disciple[]{
  const reserved=new Set<string>(),fixed=new Map<string,Disciple>();
  for(const d of [...disciples].sort((a,b)=>a.order-b.order))if(validPortrait(d.appearanceId)&&!reserved.has(d.appearanceId)){reserved.add(d.appearanceId);fixed.set(d.id,d);}
  const assigned=new Map(fixed);
  for(const d of [...disciples].sort((a,b)=>a.order-b.order))if(!assigned.has(d.id))assigned.set(d.id,assignPortrait(d,reserved));
  return disciples.map(d=>assigned.get(d.id)!);
}
