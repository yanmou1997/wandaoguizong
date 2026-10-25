import assert from 'node:assert/strict';
import {build} from 'esbuild';

const ccMock = `
export const _decorator={ccclass:()=>target=>target};
export const Layers={Enum:{UI_2D:1}};
export class Node{constructor(name){this.name=name;this.active=true;this.children=[];this.parts=new Map();this.parent=null;}addChild(node){node.removeFromParent();this.children.push(node);node.parent=this;}removeFromParent(){if(this.parent){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null;}}addComponent(Type){const part=new Type();this.parts.set(Type,part);return part;}getComponent(Type){return this.parts.get(Type)??[...this.parts.values()].find(p=>p instanceof Type);}setSiblingIndex(i){this.orderChanges=(this.orderChanges??0)+1;const p=this.parent;if(p){p.children.splice(p.children.indexOf(this),1);p.children.splice(i,0,this);}}setPosition(){}setScale(){}destroy(){this.removeFromParent();for(const child of [...this.children])child.destroy();}}
export class UITransform{constructor(){this.width=0;this.height=0;this.resizes=0;}setContentSize(w,h){this.resizes++;this.width=w;this.height=h;}}
export class UIOpacity{opacity=255;}
export class Graphics{calls=[];clear(){this.calls=[];}roundRect(){}moveTo(...v){this.calls.push(['move',...v]);}lineTo(...v){this.calls.push(['line',...v]);}bezierCurveTo(...v){this.calls.push(['curve',...v]);}close(){}fill(){}stroke(){}}
export class Color{a=255;fromHEX(hex){this.hex=hex;return this;}equals(other){return this.hex===other.hex;}set(other){this.hex=other.hex;this.a=other.a;return this;}}
export class Sprite{static SizeMode={CUSTOM:1};}
export class SpriteFrame{constructor(){this.originalSize={width:100,height:100};}destroy(){}}
export class Rect{}export class Size{}export class Vec2{}
export class Label{color=new Color();static HorizontalAlign={CENTER:1};static VerticalAlign={CENTER:1};static Overflow={SHRINK:1};static CacheMode={CHAR:2};}
`;
const output=await build({stdin:{contents:"export {RogueRenderer} from './assets/scripts/rogue/RogueRenderer.ts';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,plugins:[{name:'mock-cc',setup(build){build.onResolve({filter:/CompactGraphics$/},()=>({path:'compact',namespace:'compact'}));build.onLoad({filter:/.*/,namespace:'compact'},()=>({contents:"import {Graphics} from 'cc';export class CompactGraphics extends Graphics {}"}));build.onResolve({filter:/^cc$/},()=>({path:'cc',namespace:'mock'}));build.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:ccMock,loader:'js'}));}}]});
const {RogueRenderer}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].text).toString('base64'));
const root={children:[],addChild(node){node.removeFromParent();this.children.push(node);node.parent=this;},destroy(){for(const node of [...this.children])node.destroy();}};
const renderer=new RogueRenderer(root,new Map([['enemyAtlas',{originalSize:{width:100,height:100},clone(){return {originalSize:{width:100,height:100},destroy(){}};}}]]));
for(let frame=0;frame<10000;frame++){
  const items=[];
  for(let i=0;i<30;i++)items.push({id:`${frame}-${i}`,kind:i<18?'panel':i<26?'image':'text',image:'enemyAtlas',x:i*4,y:i*3,w:40,h:20,fill:'#123456',text:'兽潮',size:16,color:'#ffffff'});
  renderer.draw(items);
  assert.deepEqual(root.children.filter(n=>n.active).flatMap(n=>renderer.nodes.get(n.name).panels?.map(p=>p.id)??[n.name]),items.map(i=>i.id),'batching must preserve every element and its draw order');
  assert.ok(root.children.length<=110,`combat nodes retained after frame ${frame}: ${root.children.length}`);
}
const stable=[{id:'stable',kind:'panel',x:0,y:0,w:10,h:10,fill:'#123456'}];
renderer.draw(stable);
const changes=root.children.reduce((n,v)=>n+(v.orderChanges??0),0);
for(let i=0;i<100;i++)renderer.draw(stable);
assert.equal(root.children.reduce((n,v)=>n+(v.orderChanges??0),0),changes,'unchanged frames must not reorder nodes');
// A disappearing effect must not force every surviving monster to reorder.
const many=Array.from({length:250},(_,i)=>({...stable[0],kind:'image',image:'enemyAtlas',id:'monster-'+i}));
renderer.draw([{...stable[0],id:'expired-effect'},...many]);
const survivorMoves=()=>root.children.filter(n=>n.name.startsWith('monster-')).reduce((n,v)=>n+(v.orderChanges??0),0);
const before=survivorMoves();renderer.draw(many);
assert.equal(survivorMoves(),before,'retire absent effects before ordering survivors');
const contained=[{id:'contained',kind:'image',image:'enemyAtlas',fit:'contain',x:0,y:0,w:100,h:60}];
renderer.draw(contained);const fitted=renderer.nodes.get('contained').transform,resizes=fitted.resizes;
for(let i=0;i<100;i++)renderer.draw(contained);
assert.equal(fitted.resizes,resizes,'unchanged contain images must not resize twice per frame');
assert.equal(fitted.width,60);assert.equal(fitted.height,60);
renderer.draw([{...stable[0],id:'contained'}]);assert.ok(renderer.nodeFor('contained'),'pooled IDs can change element kind');
const shapes=Array.from({length:600},(_,i)=>({...stable[0],id:'sword-'+i,x:i,y:20,rotation:90,points:[0,0,1,0,1,1,0,1]}));
renderer.draw(shapes);
assert.equal(root.children.length,1,'600 consecutive skill parts share one draw node');
assert.ok(shapes.every(p=>renderer.nodeFor(p.id)===root.children[0]));
const geometry=renderer.nodes.get(root.children[0].name).graphics.calls;
assert.ok(Math.abs(geometry[0][1]-10)<1e-6&&Math.abs(geometry[0][2]+20)<1e-6,'rotation and screen-to-Cocos Y conversion are preserved');
renderer.draw([{...stable[0],id:'round',radius:4}]);
assert.equal(renderer.nodes.get(root.children[0].name).graphics.calls.filter(c=>c[0]==='curve').length,4,'rounded corners remain curves');
const detached=Object.values(renderer.idle).flat().map(v=>v.node);
for(const node of detached){assert.equal(node.parent,null);const destroy=node.destroy.bind(node);node.destroy=()=>{node.destroyed=true;destroy();};}
renderer.destroy();
assert.equal(root.children.length,0);
assert.ok(detached.every(n=>n.destroyed),'destroy must release detached idle nodes');
console.log('PASS rogue renderer: 10000 changing frames retain a bounded number of nodes.');
