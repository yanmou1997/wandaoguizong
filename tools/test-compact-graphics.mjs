import assert from 'node:assert/strict';
import {build} from 'esbuild';
const mock=`
export const _decorator={ccclass:()=>target=>target};
export const sys={isNative:false};
export class MeshRenderData{}
export const allocations=[];
const buffer=(size,stride)=>({size,stride,destroyed:false,resize(n){this.size=n;},destroy(){this.destroyed=true;}});
export const gfx={Attribute:class{},AttributeName:{},Format:{},BufferUsageBit:{VERTEX:1,INDEX:2,TRANSFER_DST:4},MemoryUsageBit:{DEVICE:1},PrimitiveMode:{TRIANGLE_LIST:1},BufferInfo:class{constructor(usage,memory,size,stride){Object.assign(this,{size,stride});}}};
export const director={root:{device:{createBuffer(info){allocations.push(info.size);return buffer(info.size,info.stride);}}}};
export class RenderingSubMesh{constructor(vertices,attributes,type,indices){this.vertices=vertices;this.indices=indices;}destroy(){for(const b of this.vertices)b.destroy();this.indices.destroy();}}

export class Graphics {
 data=[{vertexStart:12,indexStart:30}];
 impl={getRenderDataList:()=>this.data,clear:()=>{this.data.length=0;}};
 model={subModels:[],initSubModel(i,mesh){this.subModels[i]={inputAssembler:{vertexBuffers:mesh.vertices,indexBuffer:mesh.indices}};}};
 getMaterialInstance(){return {};}
 onDestroy(){}
 clear(){this.impl.clear();for(const m of this.model.subModels){m.inputAssembler.vertexCount=0;m.inputAssembler.indexCount=0;}}

 activeSubModel(i){this.model.subModels[i]={inputAssembler:{vertexBuffers:[buffer(65535*32,32)],indexBuffer:buffer(65535*4,2)}};}
 _uploadData(){for(let i=0;i<this.data.length;i++){const a=this.model.subModels[i].inputAssembler,d=this.data[i];if(a.vertexBuffers[0].size<d.vertexStart*32||a.indexBuffer.size<d.indexStart*2)throw Error('buffer overflow');}}
}
`;
const out=await build({entryPoints:['assets/scripts/ui/CompactGraphics.ts'],tsconfig:'tsconfig.check.json',bundle:true,format:'esm',write:false,plugins:[{name:'cc',setup(b){b.onResolve({filter:/^cc$/},()=>({path:'cc',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:mock}));}}]});
const {CompactGraphics}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const shape=new CompactGraphics();shape.activeSubModel(0);shape._uploadData();
const ia=shape.model.subModels[0].inputAssembler;
const mesh=shape.compactMeshes[0];
assert.equal(shape.compactMeshes.length,1);
shape.activeSubModel(0);assert.equal(shape.compactMeshes.length,1,'no duplicate allocation');
assert.ok(ia.vertexBuffers[0].size+ia.indexBuffer.size<=1024,'small shape must not retain megabytes');
for(let i=0;i<10000;i++){shape.data[0]={vertexStart:12+i%300,indexStart:30+i%900};shape._uploadData();}
assert.ok(ia.vertexBuffers[0].size+ia.indexBuffer.size<20000,'changing geometry stays bounded');
shape.data.push({vertexStart:500,indexStart:1500});shape.activeSubModel(1);shape._uploadData();
// Cocos clear discards render data; the wrapper must keep both CPU arrays and
// clear old geometry, including when a redraw becomes smaller or empty.
for(const data of shape.data){data.vData=new Float32Array(512);data.iData=new Uint16Array(512);data.reset=function(){this.vertexStart=this.indexStart=this.lastFilledVertex=this.lastFilledIndex=0;};}
const original=[...shape.data],vertices=original.map(d=>d.vData),indices=original.map(d=>d.iData);
for(let i=0;i<10000;i++){
 shape.clear();assert.equal(shape.data.length,2);
 for(let j=0;j<2;j++){assert.equal(shape.data[j],original[j]);assert.equal(shape.data[j].vData,vertices[j]);assert.equal(shape.data[j].iData,indices[j]);assert.equal(shape.data[j].vertexStart,0);assert.equal(shape.data[j].indexStart,0);}
 shape.data[0].vertexStart=12;shape.data[0].indexStart=30;shape._uploadData();
}
shape.onDestroy();assert.ok(mesh.vertices[0].destroyed&&mesh.indices.destroyed,'GPU buffers must be freed');
console.log('PASS compact Graphics: small allocation, 10000 redraws, growth and multiple submodels.');
