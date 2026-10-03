import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';

// Deterministic, compact mono PCM cues. Every voice is synthesized from
// resonant wood/jade tones and filtered noise; no external samples are used.
const RATE=12000,root='assets/gameplay-art/home/audio';
mkdirSync(root,{recursive:true});
function make(name,duration,compose){
 const samples=new Float32Array(Math.ceil(duration*RATE));let seed=[...name].reduce((n,c)=>((n*33)^c.charCodeAt(0))>>>0,2166136261);
 const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
 const tone=(at,length,frequency,volume=.3,shape='pluck',endFrequency=frequency)=>{
  const first=Math.floor(at*RATE),count=Math.floor(length*RATE);let phase=0;
  for(let i=0;i<count&&first+i<samples.length;i++){
   const t=i/RATE,u=i/Math.max(1,count),f=frequency+(endFrequency-frequency)*u;
   phase+=2*Math.PI*f/RATE;
   const attack=Math.min(1,t/.006),envelope=shape==='bell'?Math.exp(-4.2*u):shape==='gong'?Math.exp(-3*u):Math.exp(-6*u);
   const partial=shape==='bell'?Math.sin(phase)+.32*Math.sin(phase*2.01)+.15*Math.sin(phase*3.88):shape==='gong'?Math.sin(phase)+.24*Math.sin(phase*1.49)+.14*Math.sin(phase*2.77):Math.sin(phase)+.27*Math.sin(phase*2)+.09*Math.sin(phase*3);
   samples[first+i]+=volume*attack*envelope*partial;
  }
 };
 const breath=(at,length,volume=.2,start=.2,end=.8)=>{
  const first=Math.floor(at*RATE),count=Math.floor(length*RATE);let low=0;
  for(let i=0;i<count&&first+i<samples.length;i++){
   const u=i/Math.max(1,count),envelope=Math.sin(Math.PI*u)**1.3,cut=start+(end-start)*u;
   low+=(noise()-low)*(.025+cut*.09);
   samples[first+i]+=low*volume*envelope;
  }
 };
 const wood=(at,volume=.35)=>{
  const first=Math.floor(at*RATE);let low=0;
  for(let i=0;i<Math.floor(.09*RATE)&&first+i<samples.length;i++){
   const t=i/RATE,envelope=Math.exp(-t*50);low+=(noise()-low)*.34;
   samples[first+i]+=(low*.55+Math.sin(2*Math.PI*190*t)*.45)*volume*envelope;
  }
 };
 const thump=(at,frequency=110,volume=.35,length=.2)=>tone(at,length,frequency,volume,'gong',frequency*.75);
 compose({tone,breath,wood,thump});
 let peak=0;for(const value of samples)peak=Math.max(peak,Math.abs(value));
 const gain=Math.min(1.8,.82/Math.max(.01,peak)),data=Buffer.alloc(44+samples.length*2);
 data.write('RIFF',0);data.writeUInt32LE(data.length-8,4);data.write('WAVEfmt ',8);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);data.writeUInt32LE(RATE,24);data.writeUInt32LE(RATE*2,28);data.writeUInt16LE(2,32);data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(samples.length*2,40);
 for(let i=0;i<samples.length;i++){const fade=Math.min(1,i/(RATE*.004),(samples.length-1-i)/(RATE*.012));data.writeInt16LE(Math.round(Math.max(-1,Math.min(1,Math.tanh(samples[i]*gain)*fade))*32767),44+i*2);}
 const path=join(root,name+'.wav');writeFileSync(path,data);
 const meta=path+'.meta';if(!existsSync(meta))writeFileSync(meta,JSON.stringify({ver:'1.0.0',importer:'audio-clip',imported:true,uuid:randomUUID(),files:['.json','.wav'],subMetas:{},userData:{downloadMode:0}},null,2)+'\n');
 return data.length;
}

const cues={
 'chime':[.13,({wood,tone})=>{wood(0,.18);tone(.012,.12,660,.16,'bell');}],
 'nav-home':[.25,({tone,wood})=>{wood(0,.15);tone(.016,.20,392,.22);tone(.07,.17,523,.14,'bell');}],
 'nav-disciple':[.24,({tone,wood})=>{wood(0,.27);tone(.028,.19,330,.21);tone(.082,.12,494,.11);}],
 'nav-alchemy':[.30,({tone,wood})=>{wood(0,.13);tone(.018,.27,523,.26,'bell');tone(.085,.19,659,.12,'bell');}],
 'nav-exploration':[.32,({tone,breath})=>{breath(0,.22,.65,.15,.7);tone(.08,.21,392,.22);tone(.14,.17,587,.13);}],
 'nav-dungeon':[.34,({tone,thump})=>{thump(0,120,.30,.29);tone(.07,.24,294,.15,'gong');}],
 'reveal-common':[.42,({tone,wood})=>{wood(0,.15);tone(.01,.25,392,.23,'bell');tone(.10,.27,523,.20,'bell');tone(.20,.22,659,.17,'bell');}],
 'reveal-gold':[.59,({tone,breath})=>{breath(0,.33,.34);tone(.01,.4,392,.25,'bell');tone(.13,.4,587,.24,'bell');tone(.26,.32,784,.23,'bell');}],
 'reveal-red':[.73,({tone,thump,breath})=>{thump(0,130,.22,.22);breath(.02,.44,.4);tone(.05,.48,392,.25,'bell');tone(.16,.45,587,.25,'bell');tone(.28,.39,880,.25,'bell');tone(.40,.32,1175,.15,'bell');}],
 'disciple-select':[.22,({tone,wood})=>{wood(0,.24);tone(.012,.19,440,.19);}],
 'disciple-train':[.34,({tone,breath})=>{breath(0,.2,.26);tone(.015,.22,392,.22);tone(.10,.22,494,.2);tone(.18,.16,587,.14);}],
 'disciple-breakthrough':[.63,({tone,thump,breath})=>{thump(0,135,.22,.22);breath(.03,.35,.36);tone(.08,.42,392,.25,'bell');tone(.19,.38,587,.22,'bell');tone(.32,.28,784,.18,'bell');}],
 'disciple-dismiss':[.29,({tone,wood})=>{wood(0,.16);tone(.04,.23,440,.17,'bell',330);}],
 'alchemy-select':[.20,({tone,wood})=>{wood(0,.21);tone(.02,.17,622,.19,'bell');}],
 'alchemy-start':[.43,({tone,breath,thump})=>{thump(0,105,.28,.31);breath(.03,.34,.65,.08,.85);tone(.11,.28,440,.19,'bell');}],
 'alchemy-ready':[.44,({tone,breath})=>{breath(0,.2,.3);tone(.02,.32,523,.24,'bell');tone(.15,.27,784,.23,'bell');}],
 'alchemy-claim':[.50,({tone,wood})=>{wood(0,.11);tone(.02,.33,523,.23,'bell');tone(.14,.31,659,.22,'bell');tone(.25,.24,880,.18,'bell');}],
 'alchemy-fail':[.36,({tone,breath})=>{breath(0,.25,.28);tone(.02,.29,392,.20,'bell',294);}],
 'explore-start':[.39,({tone,breath,wood})=>{wood(0,.15);breath(.02,.31,.75,.2,.8);tone(.07,.27,392,.19);tone(.17,.19,587,.14);}],
 'explore-event':[.26,({tone,wood})=>{wood(0,.11);tone(.02,.22,698,.21,'bell');}],
 'explore-return':[.48,({tone,breath})=>{breath(0,.23,.31);tone(.03,.35,440,.22,'bell');tone(.16,.27,659,.21,'bell');}],
 'dungeon-enter':[.42,({thump,breath,tone})=>{thump(0,100,.35,.32);breath(.03,.33,.58,.1,.7);tone(.12,.25,294,.15,'gong');}],
 'dungeon-victory':[.65,({tone,thump})=>{thump(0,130,.21,.23);tone(.04,.4,392,.24,'bell');tone(.17,.36,587,.22,'bell');tone(.31,.31,784,.23,'bell');}],
 'dungeon-defeat':[.49,({tone,breath,thump})=>{thump(0,100,.2,.3);breath(.05,.33,.28);tone(.07,.35,392,.19,'gong',247);}],
 'combat-sword':[.21,({breath,tone,wood})=>{breath(0,.16,.85,.82,.1);tone(.035,.14,900,.19,'bell',360);wood(.08,.24);}],
 'combat-scholar':[.29,({wood,tone,breath})=>{wood(0,.27);breath(.015,.17,.32);tone(.045,.24,587,.20,'bell');}],
 'combat-beast':[.27,({thump,breath,tone})=>{thump(0,95,.37,.19);breath(.01,.19,.57,.1,.4);tone(.05,.17,165,.17,'gong',125);}],
 'combat-warning':[.51,({thump,tone,breath})=>{thump(0,96,.35,.31);breath(.02,.35,.4);tone(.13,.32,220,.18,'gong',180);}],
};
let total=0;for(const [name,[duration,compose]] of Object.entries(cues)){const bytes=make(name,duration,compose);total+=bytes;console.log(name,bytes);}
console.log(`Generated ${Object.keys(cues).length} cues, ${total} bytes of PCM audio.`);
