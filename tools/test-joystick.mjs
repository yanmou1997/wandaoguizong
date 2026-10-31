import assert from 'node:assert/strict';
import {build} from 'esbuild';

const ccMock=`
export class Component {}
export class Vec3 { constructor(x,y,z){this.x=x;this.y=y;this.z=z;} }
export class UITransform {}
export class ImageAsset {}
export const _decorator={ccclass:()=>target=>target,property:()=>()=>{}};
export const input={},Input={},Node={},Canvas={},Camera={},Layers={},view={},ResolutionPolicy={},Color={},Graphics={},Label={},Font={},BitmapFont=class {},Sprite={},SpriteFrame={},Texture2D={},resources={},UIOpacity={},tween={},Tween={stopAllByTarget(){}},isValid={},sys={},Rect={},Size={},Vec2={},AudioSource={},AudioClip={},game={},Game={},Mask={},assetManager={},profiler={hideStats(){}};
`;
const stubs={
  StartupView:'export class StartupProgress {} export const startupView=()=>[];',
  CompactGraphics:'export class CompactGraphics {}',
  RogueRenderer:'export class RogueRenderer {}',
  SelectionMotion:'export const selectionMotion=()=>({});',
  HomeController:'export class HomeController {}',
  TraitData:'export const TRAITS={};',
  HomeView:'export const iconLines=()=>[];',
  SafeAreaAdapter:'export const SafeAreaAdapter={};',
  PressScale:'export const installPressScale=()=>{};',
  AlchemyIcons:'export const alchemyIconCrop=()=>({x:0,y:0,w:1,h:1});',
  AdventureView:'export const BREAKTHROUGH_RITUAL_MS=4300;',
};
const output=await build({stdin:{contents:"export {GameApp} from './assets/scripts/app/GameApp.ts';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,plugins:[{name:'mock-cocos',setup(builder){
  builder.onResolve({filter:/^cc$/},()=>({path:'cc',namespace:'mock'}));
  // Mock only the declared Cocos-facing dependencies. Pure helpers such as
  // GameplayAssets and CombatFrameCache must keep their real implementation.
  builder.onResolve({filter:/^\.\.\//},args=>{const name=args.path.split('/').at(-1).replace(/\.ts$/,'');return Object.hasOwn(stubs,name)?{path:name,namespace:'stub'}:undefined;});
  builder.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:ccMock,loader:'js'}));
  builder.onLoad({filter:/.*/,namespace:'stub'},args=>({contents:stubs[args.path],loader:'js'}));
}}]});
const {GameApp}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].text).toString('base64'));
const app=new GameApp();
app.content={getComponent:()=>({convertToNodeSpaceAR:point=>({x:point.x,y:-point.y})})};
const run={paused:false,choices:[],status:'playing',bossIntro:0,moves:[],setMove(x,y){this.moves.push([x,y]);}};
app.model={rogue:{run},height:1334,screen:'dungeon'};
const touch=(id,x,y)=>({getID:()=>id,getUILocation:()=>({x,y})});
app.touchStart(touch(1,110,1000));
app.touchMove(touch(1,175,1000));
assert.ok(run.moves.at(-1)[0]>.99,'first finger moves the disciple');
app.touchStart(touch(2,160,1000));
app.touchMove(touch(2,160,1100));
app.touchEnd(touch(2,160,1100));
assert.ok(run.moves.at(-1)[0]>.99,'second finger cannot change or release the joystick');
app.touchEnd(touch(1,175,1000));
assert.deepEqual(run.moves.at(-1),[0,0],'owning finger releases the joystick');
app.touchStart(touch(3,340,600));
app.touchMove(touch(3,356,600));
assert.ok(run.moves.at(-1)[0]>.44,'short drag gives responsive movement in expanded left zone');
app.touchMove(touch(3,372,600));
assert.equal(run.moves.at(-1)[0],1,'32 design pixels reach full speed');
app.touchMove(touch(3,341,600));
assert.deepEqual(run.moves.at(-1),[0,0],'finger jitter stays inside dead zone');
app.touchEnd(touch(3,341,600));
app.touchStart(touch(4,100,1000));app.touchMove(touch(4,132,1000));
run.choices=[{}];app.syncJoystick();assert.deepEqual(run.moves.at(-1),[0,0]);
assert.equal(app.joystick.id,4,'upgrade preserves held finger');
app.touchStart(touch(5,150,700));app.touchEnd(touch(5,150,700));
run.choices=[];app.syncJoystick();assert.deepEqual(run.moves.at(-1),[1,0],'held finger resumes immediately after selection');
run.choices=[{}];app.touchEnd(touch(4,132,1000));run.choices=[];app.syncJoystick();assert.deepEqual(run.moves.at(-1),[0,0],'released finger never resumes');
const carouselActions=[];
app.model={rogue:{run:null,menu:'setup',canSwipeDungeon:()=>true},screen:'dungeon',top:56,bottom:32,height:1334,activate:action=>carouselActions.push(action)};
app.touchStart(touch(10,550,700));app.touchMove(touch(10,545,750));assert.deepEqual(carouselActions,[],'vertical touch does not change the carousel');
app.touchMove(touch(10,495,704));app.touchEnd(touch(10,495,704));assert.deepEqual(carouselActions,['rogue:scroll:1'],'native horizontal swipe changes one card window');
assert.ok(app.dungeonClickBlockedUntil>Date.now(),'swipe cannot also select the touched dungeon card');
console.log('PASS joystick and dungeon swipe: independent touches, horizontal paging and tap suppression.');
