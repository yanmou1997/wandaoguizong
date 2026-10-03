import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Short guqin-like resonance and jade chimes. Generated once as bundled PCM assets.
const root=path.resolve('assets/gameplay-art/home/audio');
const rate=22050;
function tone(notes,duration){
 const count=Math.floor(rate*duration),data=Buffer.alloc(44+count*2);
 data.write('RIFF',0);data.writeUInt32LE(data.length-8,4);data.write('WAVEfmt ',8);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22);data.writeUInt32LE(rate,24);data.writeUInt32LE(rate*2,28);data.writeUInt16LE(2,32);data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(count*2,40);
 for(let i=0;i<count;i++){const t=i/rate;let value=0;for(const [start,freq,amp,decay] of notes){const dt=t-start;if(dt<0)continue;const attack=Math.min(1,dt*70),release=Math.exp(-dt*decay);value+=amp*attack*release*(Math.sin(2*Math.PI*freq*dt)+.21*Math.sin(2*Math.PI*freq*2.01*dt)+.09*Math.sin(2*Math.PI*freq*3.02*dt));}data.writeInt16LE(Math.round(Math.max(-1,Math.min(1,value))*0x7fff),44+i*2);}
 return data;
}
const clips={
 'reveal-gold':{duration:1.35,notes:[[0,392,.22,3.8],[.17,587.33,.21,4.1],[.38,783.99,.25,3.6],[.72,1174.66,.14,5.2]]},
 'reveal-red':{duration:2.25,notes:[[0,110,.23,1.8],[.12,164.81,.15,2.2],[.47,220,.16,2.4],[.85,440,.22,2.5],[1.21,659.25,.17,3.2],[1.55,880,.14,4.2]]},
};
for(const [name,{duration,notes}] of Object.entries(clips)){
 const file=path.join(root,name+'.wav');fs.writeFileSync(file,tone(notes,duration));
 const meta={ver:'1.0.0',importer:'audio-clip',imported:true,uuid:crypto.randomUUID(),files:['.json','.wav'],subMetas:{},userData:{downloadMode:0}};
 fs.writeFileSync(file+'.meta',JSON.stringify(meta,null,2)+'\n');
}
