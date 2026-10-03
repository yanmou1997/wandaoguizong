import fs from 'node:fs';
fs.mkdirSync('assets/resources/audio',{recursive:true});
// Original quiet pentatonic chimes, synthesized offline; no external recording or runtime DSP.
function wav(name,seconds,sample){const rate=16000,n=Math.floor(rate*seconds),b=Buffer.alloc(44+n*2);b.write('RIFF');b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,sample(i/rate)))*32767),44+i*2);fs.writeFileSync('assets/resources/audio/'+name+'.wav',b);}
wav('chime',.2,t=>Math.sin(2*Math.PI*880*t)*Math.exp(-t*24)*Math.min(1,t*100)*.15);
const notes=[261.63,329.63,392,440,392,329.63,293.66,261.63];
wav('mountain',16,t=>{let n=0;for(let i=0;i<8;i++){const age=t-i*2;if(age>=0&&age<4)n+=(Math.sin(2*Math.PI*notes[i]*age)+.3*Math.sin(2*Math.PI*notes[i]*2*age))*Math.exp(-age*1.7)*Math.min(1,age*20)*.12;}return n*Math.min(1,t*2,(16-t)*2);});
console.log('Generated original mountain ambience and UI chime WAVs.');
