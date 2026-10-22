import {build} from 'esbuild';
import assert from 'node:assert/strict';

const bundle=await build({stdin:{contents:"export * from './assets/scripts/rogue/BossSkillVfx';export * from './assets/scripts/rogue/FinalDungeonVfx';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,tsconfig:'tsconfig.check.json'});
const {bossSkillElements,finalArenaElements}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const run={time:10,x:1100,y:1100,tribulationFinalShown:false,boss:{phaseShown:false}};
const effect=(kind,ttl=1)=>({active:true,id:3,kind,x:1100,y:1100,tx:1500,ty:1250,radius:130,ttl,total:1,damage:0,fired:false,repeats:0,interval:0,owner:1});
for(const kind of ['tiger-pounce-warning','tiger-pounce-impact','tiger-roar-warning','tiger-roar-impact','tiger-phase','dragon-lane-warning','dragon-lane-impact','dragon-shadow-warning','dragon-orb-warning','dragon-impact','bone-spike-warning','bone-spike-impact','bone-lantern-warning','bone-collapse-warning','ancient-pillar-warning','ancient-pillar-impact','ancient-curse','tribulation-vortex-warning','tribulation-vortex','tribulation-thunder-warning','tribulation-thunder-impact','tribulation-wave-warning','tribulation-wave-impact','final-strike-warning','final-rage']){
 const items=bossSkillElements(effect(kind,.55),run,0,0);
 assert.ok(items&&items.length>=2,`${kind} needs staged artwork`);
 assert.ok(items.some(item=>item.kind==='image'&&item.image?.startsWith('vfx')),`${kind} needs a painted attack sprite`);
 assert.ok(items.filter(item=>item.kind==='panel').every(item=>item.fill==='#00000000'),`${kind} contains a flat colored hazard block`);
 assert.equal(new Set(items.map(item=>item.id)).size,items.length,`${kind} has duplicate element ids`);
}
for(const kind of ['wheel','rings','corruption']){
 const cast={kind,startedAt:8,duration:8,direction:1,angle:0,gateAngle:1,gateRadius:380,gateUsed:false,hitAt:0,nextEvent:0,correct:0,middleCorrect:false,safe:[{x:900,y:1000},{x:1300,y:1200}]};
 const items=finalArenaElements({...run,finalCast:cast},0,0);
 assert.ok(items.filter(item=>item.kind==='image'&&item.image?.startsWith('vfx')).length>=3,`${kind} needs repeated painted attack sprites`);
 assert.equal(new Set(items.map(item=>item.id)).size,items.length,`${kind} has duplicate element ids`);
}
console.log('PASS boss skill VFX: painted attack sprites, staged warnings and impacts across six dungeons.');
