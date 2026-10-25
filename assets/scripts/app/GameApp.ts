import {DISCIPLE_PORTRAITS} from '../disciple/DiscipleAppearance';
import {StartupProgress, startupView} from '../ui/StartupView';
import {ROSTER_ART} from '../disciple/RosterArt';
import {CompactGraphics} from '../ui/CompactGraphics';
import {RogueRenderer} from '../rogue/RogueRenderer';
import {selectionMotion} from '../ui/SelectionMotion';
import { _decorator, Component, Node, UITransform, Canvas, Camera, Layers, view, ResolutionPolicy, Color, Graphics, Label, Font, BitmapFont, Sprite, SpriteFrame, Texture2D, resources, UIOpacity, tween, Tween, isValid, sys, Rect, Size, Vec2, AudioSource, AudioClip, game, Game, Mask, assetManager, input, Input, EventTouch, Vec3, profiler } from 'cc';
import { HomeController } from '../home/HomeController';
import {GameModule} from './PhaseConfig';
import { TRAITS } from '../disciple/TraitData';
import { Element, iconLines } from '../ui/HomeView';
import { SafeAreaAdapter, WechatWindow } from '../ui/SafeAreaAdapter';
import { installPressScale } from '../ui/PressScale';
import {alchemyIconCrop} from '../alchemy/AlchemyIcons';
import {BREAKTHROUGH_RITUAL_MS} from '../progression/AdventureView';
const { ccclass, property } = _decorator;
function color(value: string) { return new Color().fromHEX(value); }
function startupPanel(item:Element){return item.kind==='panel'&&item.id.startsWith('startup-');}
function equipmentEffectPanel(item:Element){return item.kind==='panel'&&item.id.startsWith('equipment-breakthrough-');}
/** Graphics 3.8 writes vertex colors directly and does not apply UIOpacity. */
function panelColor(value:string,item:Element){const tint=color(value);if(startupPanel(item)||equipmentEffectPanel(item))tint.a=Math.round(tint.a*(item.opacity??1)*(equipmentEffectPanel(item)&&item.transition?selectionMotion(item.transition,Date.now()).alpha:1));return tint;}
type RenderedPage={node:Node;items:Element[];nodes:Map<string,Node>;animated:{node:Node;item:Element;index:number}[]};

@ccclass('GameApp')
export class GameApp extends Component {
  /** A scene dependency is decoded before onLoad, so the opening never waits on art-home. */
  @property(SpriteFrame)
  startupArtwork:SpriteFrame|null=null;
  private model!: HomeController;
  private canvas!: Node;
  private content!: Node;
  private camera!: Camera;
  private sprites = new Map<string,SpriteFrame>();
  private brushFont:Font|null=null;
  private rosterFont:Font|null=null;
  private fireFont:Font|null=null;
  private powerFont:BitmapFont|null=null;
  private fontLoadingComplete=false;
  private croppedFrames = new Map<string,SpriteFrame>();
  private animated: {node: Node; item: Element; index: number}[] = [];
  private pageCache=new Map<string,RenderedPage>();
  private renderedPage:RenderedPage|undefined;
  private activePageKey='';
  private combatHudNodes=new Map<string,{node:Node;item:Element}>();
  private combatHudElapsed=0;
  private worldLayer:Node|null=null;private worldRenderer:RogueRenderer|null=null;private joystick:{id:number|null;x:number;y:number;dx:number;dy:number}|null=null;private recipeSwipe:{id:number|null;x:number;y:number}|null=null;private rosterSwipe:{id:number|null;x:number;y:number}|null=null;
  private explorationSwipe:{id:number|null;startY:number;lastY:number;dragging:boolean}|null=null;
  private explorationClickBlockedUntil=0;
  private dungeonSwipe:{id:number|null;startX:number;startY:number}|null=null;
  private dungeonClickBlockedUntil=0;
  private touchPoint=(event:EventTouch)=>{const p=event.getUILocation(),v=this.content.getComponent(UITransform)!.convertToNodeSpaceAR(new Vec3(p.x,p.y,0));return {x:v.x,y:-v.y};};
  private explorationTouchStart=(event:EventTouch)=>{if(!this.content||this.model.screen!==GameModule.EXPLORATION)return false;const p=this.touchPoint(event);if(!this.model.canScrollExploration(p.y))return false;if(!this.explorationSwipe)this.explorationSwipe={id:event.getID(),startY:p.y,lastY:p.y,dragging:false};return true;};
  private explorationTouchMove=(event:EventTouch)=>{const drag=this.explorationSwipe;if(!drag||drag.id!==event.getID())return false;const p=this.touchPoint(event);if(!drag.dragging&&Math.abs(p.y-drag.startY)>8)drag.dragging=true;if(drag.dragging){this.explorationClickBlockedUntil=Date.now()+250;this.model.scrollExploration(drag.lastY-p.y);drag.lastY=p.y;}return drag.dragging;};
  private explorationTouchEnd=(event:EventTouch)=>{if(this.explorationSwipe?.id!==event.getID())return;if(this.explorationSwipe.dragging)this.explorationClickBlockedUntil=Date.now()+250;this.explorationSwipe=null;};
  private dungeonTouchStart=(event:EventTouch)=>{if(this.model.screen!==GameModule.DUNGEON||this.model.rogue.run||this.model.modal||this.model.picker||this.model.pendingScreen)return false;const p=this.touchPoint(event);if(!this.model.rogue.canSwipeDungeon(p.y,this.model.top,this.model.height-this.model.bottom))return false;if(!this.dungeonSwipe)this.dungeonSwipe={id:event.getID(),startX:p.x,startY:p.y};return true;};
  private dungeonTouchMove=(event:EventTouch)=>{const swipe=this.dungeonSwipe;if(!swipe||swipe.id!==event.getID())return false;const p=this.touchPoint(event),dx=p.x-swipe.startX,dy=p.y-swipe.startY;if(Math.abs(dx)<42||Math.abs(dx)<Math.abs(dy)*1.2)return false;this.dungeonSwipe=null;this.dungeonClickBlockedUntil=Date.now()+320;this.model.activate(`rogue:scroll:${dx<0?1:-1}`);return true;};
  private dungeonTouchEnd=(event:EventTouch)=>{if(this.dungeonSwipe?.id===event.getID())this.dungeonSwipe=null;};
  private touchStart=(event:EventTouch)=>{if(this.explorationTouchStart(event)||this.dungeonTouchStart(event))return;const p=this.touchPoint(event),id=event.getID(),run=this.model.rogue.run;if(run&&!this.joystick&&!run.paused&&!run.choices.length&&run.status==='playing'&&run.bossIntro<=0&&p.x<375&&p.y>this.model.height*.40)this.joystick={...p,id,dx:0,dy:0};else if(!this.recipeSwipe&&this.model.screen==='alchemy'&&this.model.layout().some(e=>e.id.startsWith('recipe-')&&p.y>=e.y&&p.y<=e.y+e.h))this.recipeSwipe={...p,id};else if(!this.rosterSwipe&&this.model.screen==='disciple'&&!this.model.selectedId&&!this.model.training&&!this.model.modal&&!this.model.picker&&p.y>this.model.top+250&&p.y<this.model.height-this.model.bottom-130)this.rosterSwipe={...p,id};};
  private touchMove=(event:EventTouch)=>{if(this.explorationTouchMove(event)||this.dungeonTouchMove(event))return;const id=event.getID();if(this.joystick?.id===id){const p=this.touchPoint(event),dx=p.x-this.joystick.x,dy=p.y-this.joystick.y,m=Math.max(1,Math.hypot(dx,dy)/65);this.joystick.dx=dx/m;this.joystick.dy=dy/m;this.syncJoystick();}if(this.recipeSwipe?.id===id){const p=this.touchPoint(event);if(Math.abs(p.x-this.recipeSwipe.x)>45){this.model.activate(p.x<this.recipeSwipe.x?'recipes:next':'recipes:prev');this.model.lockUntil=Date.now()+180;this.recipeSwipe=null;}}if(this.rosterSwipe?.id===id){const p=this.touchPoint(event);if(Math.abs(p.x-this.rosterSwipe.x)>55&&Math.abs(p.x-this.rosterSwipe.x)>Math.abs(p.y-this.rosterSwipe.y)*1.3){this.model.activate(p.x<this.rosterSwipe.x?'page:next':'page:prev');this.rosterSwipe=null;}}};
  private touchEnd=(event:EventTouch)=>{this.explorationTouchEnd(event);this.dungeonTouchEnd(event);const id=event.getID();if(this.joystick?.id===id){this.joystick=null;this.model.rogue.run?.setMove(0,0);}if(this.recipeSwipe?.id===id)this.recipeSwipe=null;if(this.rosterSwipe?.id===id)this.rosterSwipe=null;};
  private renderPending = false;
  private startupError='';
  private startup=new StartupProgress();
  private startupAttemptAt=Date.now();
  private startupPaint=0;
  private startupRevealAt=0;
  private loadingBundles=new Set<string>();
  private assetGeneration=0;
  private failedSprites=new Set<string>();
  private requiredNames(module:GameModule){
    const required:Record<string,string[]>={home:['sect','powerFlame','homeHeader','recruitPlaque','guide','disciplePortrait1','uiPaper','uiJade','uiGold'],disciple:['discipleLandscape','breakthroughCeremony','breakthroughCultivator','alchemyItems','artifactAtlas'],alchemy:['furnaceScene'],exploration:['explorationQingyun','explorationForest','explorationRuins','explorationAbyss','explorationMoonwood','explorationAncientArray','explorationThunderSea','explorationHeavenGate','explorationOrnaments','explorationArtifacts',...Array.from({length:36},(_,i)=>'explorePortrait'+(i+1)),'artifactAtlas'],dungeon:['moonForest','moonFoxAtlas','moonSpirit','blackWindArena','windTiger','chixiaoArena','chixiaoDragon','chixiaCavern','boneEmperor','vfxTigerClaw','vfxTigerRoar','vfxDragonFlame','vfxDragonOrb','vfxBoneSpikes','vfxBoneLantern','vfxLavaFissure','vfxAncientLightning','vfxAncientCurse','vfxAncientArray','vfxThunderStrike','vfxThunderVortex','vfxThunderWave','vfxCelestialSword','vfxCelestialWheel','vfxVoidCorruption','ninefoldArena','tianshuGolem','thunderAbyssArena','heavenlyThunderKun','guixuGateArena','formlessLord','formlessLordRage','astralSentinel','voidHound','lavaHound','infernalGuard','trialScene','rosterHeader','explorationOrnaments','explorationRuins','arenaGround','spriteAtlas','enemyAtlas','combatInkAtlas','battleCalligraphy','healingLotus','artifactAtlas']};
    const names=[...(required[module]??[])];
    if(module===GameModule.DISCIPLE)names.push(...Object.keys(ROSTER_ART));
    else if(module!==GameModule.HOME)names.push('discipleLandscape','rosterRecruit','rosterJade','alchemyItems','gameplayAtlas','equipmentAtlas');
    if(module!==GameModule.HOME)names.push(...DISCIPLE_PORTRAITS.map(p=>p.id));
    return names;
  }
  private resourcesReady(){return !this.model.disciples.notice&&!this.model.alchemy.notice&&!this.model.adventure.notice&&this.model.pageReady(GameModule.HOME)&&this.model.pageReady(this.model.screen);}
  private startupReady(){return this.startup.done&&this.resourcesReady();}
  private startupFailure(){
    if(this.model.disciples.notice||this.model.alchemy.notice||this.model.adventure.notice)return '存档读取失败，原记录已保留';
    const needed=[...this.requiredNames(GameModule.HOME),...this.requiredNames(this.model.screen)];
    if(needed.some(name=>this.failedSprites.has(name)))return '画卷未能载入，请重新连接';
    if(this.startupError)return this.startupError;
    if(!this.resourcesReady()&&Date.now()-this.startupAttemptAt>25000)return '连接超时，请检查网络后重试';
    return '';
  }
  private startupItems():Element[]{return startupView(this.model.height,this.startup.value,this.startupFailure(),Date.now()-this.startupAttemptAt>8000,this.startup.elapsed,!!this.sprites.get('startupScene'));}
  private syncJoystick() {
    const run=this.model.rogue.run,j=this.joystick;
    if(!j)return;
    if(!run||run.paused||run.status!=='playing'){this.joystick=null;run?.setMove(0,0);return;}
    // Upgrade selection suspends movement, not ownership of the held left finger.
    if(run.choices.length||run.bossIntro>0){run.setMove(0,0);return;}
    const distance=Math.hypot(j.dx,j.dy),strength=Math.min(1,Math.max(0,(distance-3)/29));
    run.setMove(distance?j.dx/distance*strength:0,distance?j.dy/distance*strength:0);
  }
  private elapsed = 0;
  private lastModal = false;
  private lastToast = '';
  private musicAudio!:AudioSource;
  private effectAudio!:AudioSource;
  private effectClips=new Map<string,AudioClip>();
  private musicDuckUntil=0;
  private audioUnlocked=false;
  private hidden=false;
  private lastAlchemyReady=0;
  private lastExploreStart=0;
  private lastExploreEventCount=0;
  private lastRun:HomeController['rogue']['run']=null;
  private lastRunStatus='';
  private pauseAudio=()=>{this.hidden=true;this.musicAudio?.pause();if(this.model.rogue.run){this.model.rogue.run.paused=true;this.model.rogue.run.setMove(0,0);this.joystick=null;this.render();}};
  private resumeAudio=()=>{this.hidden=false;this.disableDebugOverlay();this.syncAudio();};
  private disableDebugOverlay(){
    profiler.hideStats();
    const wx=(globalThis as unknown as {wx?:{setEnableDebug?:(options:{enableDebug:boolean})=>void}}).wx;
    try{wx?.setEnableDebug?.({enableDebug:false});}catch{/* Some desktop runtimes do not expose the WeChat debug switch. */}
  }
  private syncAudio(){if(!this.musicAudio)return;if(this.audioUnlocked&&!this.hidden&&this.model.music&&this.musicAudio.clip){if(!this.musicAudio.playing)this.musicAudio.play();}else this.musicAudio.pause();}
  private playEffect(name:string,volume=.4){
    if(!this.audioUnlocked||this.hidden||!this.model.sound)return;
    const clip=this.effectClips.get(name)??this.effectAudio.clip;
    if(clip)this.effectAudio.playOneShot(clip,volume);
  }
  private actionEffect(action:string,before:{job:number;expedition:number;trainingAt:number;run:boolean}){
    if(action==='confirm-recruit'&&this.model.modal?.kind==='result'){
      const disciple=this.model.disciples.find(this.model.modal.id),rarity=disciple?TRAITS[disciple.trait].rarity:'';
      return rarity==='red'?'reveal-red':rarity==='gold'?'reveal-gold':'reveal-common';
    }
    const module=/^(?:nav|module|card):([a-z]+)$/.exec(action)?.[1];
    if(module&&['home','disciple','alchemy','exploration','dungeon'].includes(module))return 'nav-'+module;
    if(action==='alchemy-confirm')return this.model.alchemy.state.job?.id!==before.job?'alchemy-start':'chime';
    if(action==='alchemy-collect')return before.job&&!this.model.alchemy.state.job?(this.model.receipt?.title==='丹 火 未 成'?'alchemy-fail':'alchemy-claim'):'chime';
    if(action==='explore:start')return !before.expedition&&!!this.model.adventure.state.expedition?'explore-start':'chime';
    if(action==='explore:collect')return before.expedition&&!this.model.adventure.state.expedition?'explore-return':'chime';
    if(action==='rogue:start')return !before.run&&!!this.model.rogue.run?'dungeon-enter':'chime';
    if(action==='breakthrough:begin')return this.model.breakthroughResult?.success?'disciple-breakthrough':'disciple-dismiss';
    if(action.startsWith('train:'))return this.model.trainingAt!==before.trainingAt?'disciple-train':'chime';
    if(action==='confirm-dismiss')return 'disciple-dismiss';
    if(action.startsWith('alchemy:quantity:')||action.startsWith('recipe:')||action.startsWith('recipes:')||action.startsWith('alchemist:')||action.startsWith('pill:'))return 'alchemy-select';
    if(action.startsWith('map:')||action.startsWith('route:')||action.startsWith('journal:'))return 'explore-event';
    if(action.startsWith('rogue:upgrade:')||action==='rogue:use')return 'disciple-train';
    if(action.startsWith('rogue:'))return 'nav-dungeon';
    if(action.startsWith('detail:')||action.startsWith('candidate:')||action.startsWith('pick:')||action.startsWith('filter:')||action==='sort')return 'disciple-select';
    if(action==='recruit')return 'disciple-select';
    return 'chime';
  }

  onLoad() {
    this.disableDebugOverlay();
    if(this.startupArtwork)this.sprites.set('startupScene',this.startupArtwork);
    view.setDesignResolutionSize(750,1334,ResolutionPolicy.FIXED_WIDTH);
    this.canvas = new Node('Canvas');
    this.canvas.layer = Layers.Enum.UI_2D;
    this.node.addChild(this.canvas);
    this.canvas.addComponent(UITransform);
    const canvas = this.canvas.addComponent(Canvas);
    const cameraNode = new Node('UICamera');
    this.canvas.addChild(cameraNode);
    cameraNode.setPosition(0,0,1000);
    this.camera = cameraNode.addComponent(Camera);
    this.camera.projection = Camera.ProjectionType.ORTHO;
    this.camera.near = 0.1;
    this.camera.far = 2000;
    this.camera.visibility = Layers.Enum.UI_2D;
    this.camera.clearColor = color('#142F35');
    canvas.cameraComponent = this.camera;
    canvas.alignCanvasWithScreen = false;
    this.model = new HomeController(1334,56,32,{getItem:key=>sys.localStorage.getItem(key),setItem:(key,value)=>sys.localStorage.setItem(key,value)});
    this.model.pageReady=(module:GameModule)=>this.requiredNames(module).every(name=>this.sprites.has(name))&&this.fontLoadingComplete;
    const musicNode=new Node('MountainMusic'),effectNode=new Node('UIChime');this.node.addChild(musicNode);this.node.addChild(effectNode);
    this.musicAudio=musicNode.addComponent(AudioSource);this.musicAudio.playOnAwake=false;this.musicAudio.loop=true;this.musicAudio.volume=.3;this.effectAudio=effectNode.addComponent(AudioSource);this.effectAudio.playOnAwake=false;this.effectAudio.volume=.65;
    game.on(Game.EVENT_HIDE,this.pauseAudio);game.on(Game.EVENT_SHOW,this.resumeAudio);
    this.model.onChange = () => { this.renderPending = true; };
    this.resize();
    input.on(Input.EventType.TOUCH_START,this.touchStart,this);input.on(Input.EventType.TOUCH_MOVE,this.touchMove,this);input.on(Input.EventType.TOUCH_END,this.touchEnd,this);input.on(Input.EventType.TOUCH_CANCEL,this.touchEnd,this);
    view.on('canvas-resize',this.resize,this);
    // Load each WeChat subpackage once. Parallel loadBundle calls for assets in the
    // same package race through wx.loadSubpackage before Cocos caches the Bundle.
    const bundleAssets:Record<string,{path:string;name:string}[]> = {
      'art-home':[
        {path:'backgrounds/sect-home-v2/spriteFrame',name:'sect'},
        {path:'backgrounds/disciple-landscape/texture',name:'discipleLandscape'},
        {path:'backgrounds/breakthrough-ceremony/texture',name:'breakthroughCeremony'},
        {path:'character/breakthrough-cultivator/texture',name:'breakthroughCultivator'},
        {path:'character/guide/spriteFrame',name:'guide'},
        {path:'ui/paper/spriteFrame',name:'uiPaper'},
        {path:'ui/jade/spriteFrame',name:'uiJade'},
        {path:'ui/gold/spriteFrame',name:'uiGold'},
        {path:'ui/home-header-v3/spriteFrame',name:'homeHeader'},
        {path:'ui/recruit-plaque-v3/spriteFrame',name:'recruitPlaque'},
        ...DISCIPLE_PORTRAITS.map(p=>({path:p.path+'/texture',name:p.id})),
        ...Object.entries(ROSTER_ART).map(([name,path])=>({path:path+'/texture',name})),
        {path:'alchemy/spirit-herb-v2/spriteFrame',name:'spiritHerb'},
        {path:'alchemy/alchemy-flame-v2/spriteFrame',name:'alchemyFlame'},
        {path:'alchemy/alchemy-items-v3/texture',name:'alchemyItems'},
        {path:'artifacts/artifact-atlas/texture',name:'artifactAtlas'},
      ],
      'art-world':[
        {path:'trial-sanctuary/texture',name:'trialScene'},
        {path:'moon-forest/texture',name:'moonForest'},
        {path:'black-wind-fortress/texture',name:'blackWindArena'},
        {path:'chixiao-sky-arena/texture',name:'chixiaoArena'},
        {path:'chixia-demon-cavern/texture',name:'chixiaCavern'},
        {path:'ninefold-ancient-array/texture',name:'ninefoldArena'},
        {path:'thunder-abyss-arena/texture',name:'thunderAbyssArena'},
        {path:'guixu-gate-arena/texture',name:'guixuGateArena'},
        {path:'disciple-equipment-atlas/texture',name:'equipmentAtlas'},
        {path:'gameplay-atlas/spriteFrame',name:'gameplayAtlas'},
        {path:'arena-ground/spriteFrame',name:'arenaGround'},
        {path:'exploration-qingyun/texture',name:'explorationQingyun'},
        {path:'exploration-forest/texture',name:'explorationForest'},
        {path:'exploration-ruins/texture',name:'explorationRuins'},
        {path:'exploration-abyss/texture',name:'explorationAbyss'},
        {path:'exploration-moonwood/texture',name:'explorationMoonwood'},
        {path:'exploration-ancient-array/texture',name:'explorationAncientArray'},
        {path:'exploration-thunder-sea/texture',name:'explorationThunderSea'},
        {path:'exploration-heaven-gate/texture',name:'explorationHeavenGate'},
        {path:'exploration-ornaments/texture',name:'explorationOrnaments'},
        {path:'exploration-artifacts/texture',name:'explorationArtifacts'},
        ...Array.from({length:36},(_,i)=>({path:'exploration-portraits/p'+String(i+1).padStart(2,'0')+'/texture',name:'explorePortrait'+(i+1)})),
      ],
      'art-sprites':[
        {path:'sprites-cutout/spriteFrame',name:'spriteAtlas'},
        {path:'enemy-atlas/spriteFrame',name:'enemyAtlas'},
        {path:'moon-fox-atlas/texture',name:'moonFoxAtlas'},
        {path:'chixiao-dragon/texture',name:'chixiaoDragon'},
        {path:'bone-emperor/texture',name:'boneEmperor'},
        {path:'vfx-tiger-claw/texture',name:'vfxTigerClaw'},
        {path:'vfx-tiger-roar/texture',name:'vfxTigerRoar'},
        {path:'vfx-dragon-flame/texture',name:'vfxDragonFlame'},
        {path:'vfx-dragon-orb/texture',name:'vfxDragonOrb'},
        {path:'vfx-bone-spikes/texture',name:'vfxBoneSpikes'},
        {path:'vfx-bone-lantern/texture',name:'vfxBoneLantern'},
        {path:'vfx-lava-fissure/texture',name:'vfxLavaFissure'},
        {path:'vfx-ancient-lightning/texture',name:'vfxAncientLightning'},
        {path:'vfx-ancient-curse/texture',name:'vfxAncientCurse'},
        {path:'vfx-ancient-array/texture',name:'vfxAncientArray'},
        {path:'vfx-thunder-strike/texture',name:'vfxThunderStrike'},
        {path:'vfx-thunder-vortex/texture',name:'vfxThunderVortex'},
        {path:'vfx-thunder-wave/texture',name:'vfxThunderWave'},
        {path:'vfx-celestial-sword/texture',name:'vfxCelestialSword'},
        {path:'vfx-celestial-wheel/texture',name:'vfxCelestialWheel'},
        {path:'vfx-void-corruption/texture',name:'vfxVoidCorruption'},
        {path:'tianshu-golem/texture',name:'tianshuGolem'},
        {path:'heavenly-thunder-kun/texture',name:'heavenlyThunderKun'},
        {path:'formless-lord/texture',name:'formlessLord'},
        {path:'formless-lord-rage/texture',name:'formlessLordRage'},
        {path:'astral-sentinel/texture',name:'astralSentinel'},
        {path:'void-hound/texture',name:'voidHound'},
        {path:'lava-hound/texture',name:'lavaHound'},
        {path:'infernal-guard/texture',name:'infernalGuard'},
        {path:'xuanfeng-tiger/texture',name:'windTiger'},
        {path:'moon-spirit/spriteFrame',name:'moonSpirit'},
        {path:'combat-ink-atlas/spriteFrame',name:'combatInkAtlas'},
        {path:'battle-calligraphy/spriteFrame',name:'battleCalligraphy'},
        {path:'healing-lotus/spriteFrame',name:'healingLotus'},
      ],
      'art-furnace':[
        {path:'furnace-wide/spriteFrame',name:'furnaceScene'},
      ],
    };
    const requestBundle=(bundleName:string,assets:{path:string;name:string}[])=>{
      const generation=this.assetGeneration;
      if(this.loadingBundles.has(bundleName))return;
      this.loadingBundles.add(bundleName);
      assetManager.loadBundle(bundleName,(error,bundle)=>{
        if(!isValid(this.node)||generation!==this.assetGeneration)return;
        this.loadingBundles.delete(bundleName);
        if(error){for(const asset of assets)this.failedSprites.add(asset.name);console.error('资源分包加载失败：'+bundleName,error);if(bundleName==='art-home')this.startupError=/network|timeout|fetch|download/i.test(String(error))?'网络失败，请检查连接后重试':'资源加载失败，请重试';this.model.onChange();return;}
        if(bundleName==='art-home'){
          bundle.load('fonts/qingyun-brush',BitmapFont,(loadError,font)=>{if(!isValid(this.node)||generation!==this.assetGeneration)return;if(loadError||!font){console.error('弟子页书法字体加载失败',loadError);this.startupError='字体未能载入，请重新连接';this.render();return;}this.brushFont=font;this.fontLoadingComplete=!!this.rosterFont&&!!this.fireFont&&!!this.powerFont;if(this.fontLoadingComplete)this.startupError='';this.invalidatePageCache();this.render();});
          bundle.load('fonts/qingyun-roster-text',Font,(error,font)=>{if(!isValid(this.node)||generation!==this.assetGeneration)return;if(error||!font){this.startupError='字体未能载入，请重新连接';console.error(this.startupError,error);this.render();return;}this.rosterFont=font;this.fontLoadingComplete=!!this.brushFont&&!!this.fireFont&&!!this.powerFont;if(this.fontLoadingComplete)this.startupError='';this.invalidatePageCache();this.render();});
          bundle.load('fonts/ma-shan-zheng-ui',Font,(error,font)=>{if(!isValid(this.node)||generation!==this.assetGeneration)return;if(error||!font){this.startupError='战力字体未能载入，请重新连接';console.error(this.startupError,error);this.render();return;}this.fireFont=font;this.fontLoadingComplete=!!this.brushFont&&!!this.rosterFont&&!!this.powerFont;if(this.fontLoadingComplete)this.startupError='';this.invalidatePageCache();this.render();});
          bundle.load('fonts/power-gold',BitmapFont,(error,font)=>{if(!isValid(this.node)||generation!==this.assetGeneration)return;if(error||!font){this.startupError='战力字体未能载入，请重新连接';console.error(this.startupError,error);this.render();return;}this.powerFont=font;this.fontLoadingComplete=!!this.brushFont&&!!this.rosterFont&&!!this.fireFont;if(this.fontLoadingComplete)this.startupError='';this.invalidatePageCache();this.render();});
        }
        for(const asset of assets){
          if(this.sprites.has(asset.name))continue;
          const resolved=(loadError:Error|null,frame:SpriteFrame|null)=>{
            if(!isValid(this.node)||generation!==this.assetGeneration)return;
            if(loadError){this.failedSprites.add(asset.name);console.error('绘图资源加载失败：'+bundleName+'/'+asset.path,loadError);if(bundleName==='art-home'&&this.requiredNames(GameModule.HOME).includes(asset.name))this.startupError='资源加载失败，请重试';}
            else if(frame){this.failedSprites.delete(asset.name);this.sprites.set(asset.name,frame);this.invalidatePageCache();if(this.model.pageReady(GameModule.HOME))this.startupError='';}
            this.render();
          };
          if(asset.path.endsWith('/texture'))bundle.load(asset.path,Texture2D,(loadError,texture)=>{
            if(!isValid(this.node)||generation!==this.assetGeneration)return;
            if(loadError||!texture){resolved(loadError??new Error('纹理为空'),null);return;}
            const frame=new SpriteFrame();frame.texture=texture;frame.rect=new Rect(0,0,texture.width,texture.height);frame.originalSize=new Size(texture.width,texture.height);resolved(null,frame);
          });
          else bundle.load(asset.path,SpriteFrame,(loadError,frame)=>resolved(loadError,frame??null));
        }
        if(bundleName==='art-home'){
          bundle.load('audio/mountain',AudioClip,(loadError,clip)=>{if(!isValid(this.node)||generation!==this.assetGeneration)return;if(loadError){console.warn('背景音乐加载失败',loadError);return;}this.musicAudio.clip=clip;this.syncAudio();});
          const cues=['chime','nav-home','nav-disciple','nav-alchemy','nav-exploration','nav-dungeon','reveal-common','reveal-gold','reveal-red','disciple-select','disciple-train','disciple-breakthrough','disciple-dismiss','alchemy-select','alchemy-start','alchemy-ready','alchemy-claim','alchemy-fail','explore-start','explore-event','explore-return','dungeon-enter','dungeon-victory','dungeon-defeat','combat-sword','combat-scholar','combat-warning'];
          for(const name of cues)bundle.load('audio/'+name,AudioClip,(loadError,clip)=>{if(!isValid(this.node)||generation!==this.assetGeneration)return;if(loadError){console.warn('音效加载失败：'+name,loadError);return;}this.effectClips.set(name,clip);if(name==='chime')this.effectAudio.clip=clip;});
        }
      });
    };
    for(const [bundleName,assets] of Object.entries(bundleAssets))requestBundle(bundleName,assets);
    this.model.retryPageAssets=()=>{if(this.model.disciples.notice||this.model.alchemy.notice||this.model.adventure.notice){game.restart();return;}this.assetGeneration++;this.loadingBundles.clear();this.startupError='';this.failedSprites.clear();this.startupAttemptAt=Date.now();this.renderPending=true;for(const [bundleName,assets] of Object.entries(bundleAssets))if(assets.some(asset=>!this.sprites.has(asset.name))||(bundleName==='art-home'&&!this.fontLoadingComplete))requestBundle(bundleName,assets);};
  }
  private resize() {
    const frame = view.getFrameSize();
    const wx = (globalThis as unknown as { wx?: WechatWindow }).wx;
    const safe = SafeAreaAdapter.measure(frame.width,frame.height,wx);
    this.model.height = safe.height; this.model.top = safe.top; this.model.bottom = safe.bottom;
    this.canvas.getComponent(UITransform)!.setContentSize(750,safe.height);
    this.canvas.setPosition(375,safe.height/2);
    this.camera.orthoHeight = safe.height/2;
    this.render();
  }
  private cacheKey(){
    if(!this.startupReady())return 'startup';
    if(this.model.breakthroughResult)return 'breakthrough/'+(Date.now()-this.model.breakthroughAt<BREAKTHROUGH_RITUAL_MS?'ritual':'result');
    if(this.model.rogue.run||this.model.pendingScreen||this.model.modal||this.model.modalGhost.length||this.model.picker||this.model.receipt||this.model.journalOpen||this.model.toast)return '';
    return [this.model.screen,this.model.training?'training':'',this.model.breakthroughOpen?'breakthrough':'',this.model.training?this.model.trainingId:this.model.selectedId,this.model.rogue.menu].join('/');
  }
  private invalidatePageCache(){for(const [key,entry] of this.pageCache)if(entry.node!==this.content&&isValid(entry.node)&&!(key==='startup'&&this.startup.done))entry.node.destroy();this.pageCache.clear();this.renderedPage=undefined;this.activePageKey='';}
  private swapPage(old:Node|undefined,oldKey:string,next:Node,nextKey:string){
    if(!old||old===next)return;
    if(oldKey==='startup'&&nextKey!=='startup'){
      this.model.lockUntil=Math.max(this.model.lockUntil,Date.now()+360);
      this.startupRevealAt=Date.now();
      this.pageCache.delete('startup');
      const opacity=next.getComponent(UIOpacity)??next.addComponent(UIOpacity);opacity.opacity=0;
      tween(opacity).to(.36,{opacity:255}).start();
      // Keep the curtain independent of page-cache invalidations as background assets finish.
      this.scheduleOnce(()=>{if(isValid(old)){old.removeFromParent();old.destroy();}},.36);return;
    }
    const revealRemaining=360-(Date.now()-this.startupRevealAt);
    if(this.startupRevealAt&&revealRemaining>0&&nextKey!=='startup'){
      const opacity=next.getComponent(UIOpacity)??next.addComponent(UIOpacity);opacity.opacity=255*(1-revealRemaining/360);
      tween(opacity).to(revealRemaining/1000,{opacity:255}).start();
      old.removeFromParent();if(!this.pageCache.has(oldKey))old.destroy();return;
    }
    // Disciple pages animate their own controls; swap the page roots in place
    // so a second whole-page tween cannot move their headers and portraits.
    if(oldKey.startsWith('disciple/')||nextKey.startsWith('disciple/')){old.removeFromParent();if(!this.pageCache.has(oldKey))old.destroy();return;}
    if(oldKey.startsWith('disciple/training/')&&nextKey.startsWith('disciple/training/')&&oldKey!==nextKey){Tween.stopAllByTarget(old);const opacity=old.getComponent(UIOpacity);if(opacity)Tween.stopAllByTarget(opacity);old.removeFromParent();if(!this.pageCache.has(oldKey))old.destroy();return;}
    if(nextKey.startsWith('breakthrough/')){old.removeFromParent();if(!oldKey)old.destroy();return;}
    const tabSwitch=!!nextKey&&((!!oldKey&&oldKey!==nextKey)||(!oldKey&&Date.now()-this.model.leaveAt<300));
    if(!tabSwitch){old.removeFromParent();if(!oldKey)old.destroy();return;}
    const mode=this.model.transitionMode,duration=mode==='tab'?.20:.24,shift=mode==='push'?24:mode==='pop'?-24:0,baseX=next.position.x,baseY=next.position.y;
    const nextOpacity=next.getComponent(UIOpacity)??next.addComponent(UIOpacity);nextOpacity.opacity=0;tween(nextOpacity).to(duration,{opacity:255}).start();
    if(shift){next.setPosition(baseX+shift,baseY);tween(next).to(duration,{position:new Vec3(baseX,baseY,0)},{easing:'cubicOut'}).start();}
    const oldX=old.position.x,oldY=old.position.y;if(shift)tween(old).to(.12,{position:new Vec3(oldX-shift/2,oldY,0)},{easing:'cubicOut'}).start();
    const oldOpacity=old.getComponent(UIOpacity)??old.addComponent(UIOpacity);oldOpacity.opacity=255;tween(oldOpacity).to(.12,{opacity:0}).call(()=>{if(isValid(old)&&old!==this.content){old.removeFromParent();old.setPosition(oldX,oldY);oldOpacity.opacity=255;if(!this.pageCache.has(oldKey))old.destroy();}}).start();
  }
  private redrawPanel(node:Node,item:Element){
    const g=node.getComponent(CompactGraphics);if(!g)return;g.clear();g.fillColor=panelColor(item.fill??'#8BA9A4',item);g.strokeColor=panelColor(item.stroke??'#00000000',item);g.lineWidth=item.strokeWidth??1.5;
    if(item.points){g.moveTo((item.points[0]-.5)*item.w,(.5-item.points[1])*item.h);for(let i=2;i<item.points.length;i+=2)g.lineTo((item.points[i]-.5)*item.w,(.5-item.points[i+1])*item.h);g.close();}
    else g.roundRect(-item.w/2,-item.h/2,item.w,item.h,Math.min(item.radius??4,item.w/2,item.h/2));
    g.fill();
    if(item.gradient){const a=panelColor(item.gradient[0],item),b=panelColor(item.gradient[1],item);for(let j=0;j<24;j++){const t0=j/24,t1=(j+1)/24,t=(t0+t1)/2,inset0=item.points?.07*Math.abs(2*t0-1):0,inset1=item.points?.07*Math.abs(2*t1-1):0;g.fillColor=new Color(Math.round(a.r+(b.r-a.r)*t),Math.round(a.g+(b.g-a.g)*t),Math.round(a.b+(b.b-a.b)*t),Math.round(a.a+(b.a-a.a)*t));g.moveTo((inset0-.5)*item.w,(.5-t0)*item.h);g.lineTo((.5-inset0)*item.w,(.5-t0)*item.h);g.lineTo((.5-inset1)*item.w,(.5-t1)*item.h);g.lineTo((inset1-.5)*item.w,(.5-t1)*item.h);g.close();g.fill();}g.strokeColor=panelColor(item.stroke??'#00000000',item);if(item.points){g.moveTo((item.points[0]-.5)*item.w,(.5-item.points[1])*item.h);for(let i=2;i<item.points.length;i+=2)g.lineTo((item.points[i]-.5)*item.w,(.5-item.points[i+1])*item.h);g.close();}else g.roundRect(-item.w/2,-item.h/2,item.w,item.h,Math.min(item.radius??4,item.w/2,item.h/2));}
    if(item.stroke)g.stroke();
  }
  private patchPage(cached:RenderedPage,items:Element[]){
    if(cached.items.length!==items.length)return false;
    for(let i=0;i<items.length;i++){const old=cached.items[i],item=items[i];if(old.id!==item.id||old.kind!==item.kind||(old.scrollAction??old.action)!==(item.scrollAction??item.action)||old.disabled!==item.disabled||old.image!==item.image||old.skin!==item.skin||old.layer!==item.layer||old.fadeBottom!==item.fadeBottom||JSON.stringify(old.clipArea)!==JSON.stringify(item.clipArea)||JSON.stringify(old.crop)!==JSON.stringify(item.crop)||JSON.stringify(old.transition)!==JSON.stringify(item.transition)||JSON.stringify(old.camera)!==JSON.stringify(item.camera)||old.motion!==item.motion||old.clip!==item.clip||old.clipShape!==item.clipShape||old.fit!==item.fit||old.rotation!==item.rotation||old.font!==item.font)return false;if((old.fadeBottom||item.fadeBottom)&&(old.w!==item.w||old.h!==item.h))return false;if(old.action&&!old.clipArea&&(old.x!==item.x||old.y!==item.y||old.w!==item.w||old.h!==item.h))return false;}
    const oldById=new Map(cached.items.map(item=>[item.id,{...item}])),nextById=new Map(items.map(item=>[item.id,item]));
    for(let i=0;i<items.length;i++){
      const old=cached.items[i],item=items[i],node=cached.nodes.get(item.id)!;
      const oldParent=oldById.get(node.parent?.name??''),nextParent=nextById.get(node.parent?.name??'');
      const parentDx=oldParent&&nextParent?nextParent.x-oldParent.x+(nextParent.w-oldParent.w)/2:0,parentDy=oldParent&&nextParent?nextParent.y-oldParent.y+(nextParent.h-oldParent.h)/2:0;
      const dx=item.x-old.x+(item.w-old.w)/2-parentDx,dy=item.y-old.y+(item.h-old.h)/2-parentDy;
      if(dx||dy)node.setPosition(node.position.x+dx,node.position.y-dy);
      if(old.w!==item.w||old.h!==item.h)node.getComponent(UITransform)!.setContentSize(item.w,item.h);
      const touchNode=node.getChildByName('ExploreHitTarget');
      if(touchNode){const hit=item.hit??item;touchNode.active=!!item.action;touchNode.getComponent(UITransform)!.setContentSize(hit.w,hit.h);touchNode.setPosition(hit.x+hit.w/2-item.x-item.w/2,-(hit.y+hit.h/2-item.y-item.h/2));}
      if(item.kind==='text'){const label=node.getComponent(Label)!;if(label.string!==item.text)label.string=item.text??'';if(old.color!==item.color)label.color=color(item.color!);if(old.size!==item.size)label.fontSize=item.size!;if(old.size!==item.size||old.lineHeight!==item.lineHeight)label.lineHeight=(item.lineHeight??item.size!*1.5)*(label.font instanceof BitmapFont?label.font.fontSize/item.size!:1);}
      else if(item.kind==='panel'&&(old.fill!==item.fill||old.stroke!==item.stroke||old.w!==item.w||old.h!==item.h||old.radius!==item.radius||old.strokeWidth!==item.strokeWidth||(startupPanel(item)&&old.opacity!==item.opacity)||JSON.stringify(old.points)!==JSON.stringify(item.points)||JSON.stringify(old.gradient)!==JSON.stringify(item.gradient)))this.redrawPanel(node,item);
      if(old.opacity!==item.opacity){const opacity=node.getComponent(UIOpacity);if(opacity)opacity.opacity=(item.opacity??1)*255;}
      // Event handlers and animation entries share this object. Keep their
      // binding current when a clipped control enters or leaves the viewport.
      for(const key of Object.keys(old) as (keyof Element)[])if(!(key in item))delete (old as Partial<Element>)[key];
      Object.assign(old,item);
    }
    return true;
  }
  private render() {
    this.renderPending = false;
    if(!this.model.rogue.run&&this.worldRenderer){this.worldLayer?.removeFromParent();this.worldRenderer.destroy();this.worldRenderer=null;this.worldLayer=null;this.joystick=null;}
    const items=(this.startupReady()?this.model.layout():this.startupItems()).filter(item=>!item.id.startsWith('leaving-')),key=this.cacheKey();
    // Receipts and journals deliberately do not enter the navigation cache,
    // but their active scene must survive a drag just like a cached page.
    const cached=(key?this.pageCache.get(key):undefined)??(this.activePageKey===key&&items.some(item=>item.clipArea)?this.renderedPage:undefined);
    for(const item of items)if(item.transition&&(item.transition.at===this.model.enterAt||Date.now()>=item.transition.at+item.transition.duration))delete item.transition;
    if(cached&&this.patchPage(cached,items)){
      if(this.content!==cached.node){const old=this.content,oldKey=this.activePageKey;this.canvas.addChild(cached.node);this.content=cached.node;this.swapPage(old,oldKey,cached.node,key);}
      if(key){this.pageCache.delete(key);this.pageCache.set(key,cached);}
      this.activePageKey=key;this.animated=cached.animated;this.renderedPage=cached;return;
    }
    if(cached){cached.node.removeFromParent();cached.node.destroy();this.pageCache.delete(key);if(this.content===cached.node)this.content=undefined!;}
    const oldContent=this.content,oldKey=this.activePageKey;
    this.activePageKey=key;
    this.combatHudNodes.clear();
    if(this.model.rogue.run&&!this.worldLayer){this.worldLayer=new Node('RogueWorld');this.worldLayer.layer=Layers.Enum.UI_2D;this.canvas.addChild(this.worldLayer);this.worldRenderer=new RogueRenderer(this.worldLayer,this.sprites);}
    if(this.worldLayer){this.worldLayer.active=!!this.model.rogue.run;this.worldLayer.setPosition(-375,this.model.height/2);}
    this.content = new Node('HomeUI'); this.content.layer = Layers.Enum.UI_2D;
    this.canvas.addChild(this.content);this.content.addComponent(UITransform); this.content.setPosition(-375,this.model.height/2);
    this.swapPage(oldContent,oldKey,this.content,key);
    this.animated = [];
    const groups: {item:Element;node:Node}[] = [];
    const layerParents=new Map<NonNullable<Element['layer']>,Node>();
    if(items.some(item=>item.layer))for(const name of ['SceneBackground','Portrait','PortraitAmbientFX','ContentBackground','ContentText','FunctionalUI','Decoration','TransitionFX','SystemSafeArea'] as NonNullable<Element['layer']>[]){
      const layer=new Node(name);layer.layer=Layers.Enum.UI_2D;layer.addComponent(UITransform);this.content.addChild(layer);layerParents.set(name,layer);
    }
    const clipParents=new Map<string,Node>();
    const parentFor=(item:Element)=>{
      const parent=item.layer?layerParents.get(item.layer)!:this.content;
      if(!item.clipArea)return parent;
      const c=item.clipArea,key=item.layer+JSON.stringify(c),existing=clipParents.get(key);if(existing)return existing;
      const maskNode=new Node('ExploreClipArea-'+clipParents.size);maskNode.layer=Layers.Enum.UI_2D;parent.addChild(maskNode);
      const cx=c.x+c.w/2,cy=c.y+c.h/2;maskNode.setPosition(cx,-cy);maskNode.addComponent(UITransform).setContentSize(c.w,c.h);maskNode.addComponent(Mask).type=Mask.Type.GRAPHICS_RECT;
      const absolute=new Node('AbsoluteCanvas');absolute.layer=Layers.Enum.UI_2D;maskNode.addChild(absolute);absolute.setPosition(-cx,cy);absolute.addComponent(UITransform);
      clipParents.set(key,absolute);return absolute;
    };
    const nodeById=new Map<string,Node>();
    for(const item of items) {
      // Modal content must never be parented under a clickable card from the
      // page beneath it: that parent is covered by the scrim and hides its ink.
      if(item.id==='modal-scrim')groups.length=0;
      if(item.transition&&Date.now()>=item.transition.at+item.transition.duration)delete item.transition;
      const node = new Node(item.id); node.layer = Layers.Enum.UI_2D;
      nodeById.set(item.id,node);
      let group: {item:Element;node:Node}|undefined;
      if(!item.layer && !item.clipArea && !item.action && !item.transition && !item.motion && item.kind!=='cloud') group = [...groups].reverse().find(({item:p})=>item.x>=p.x && item.y>=p.y && item.x+item.w<=p.x+p.w && item.y+item.h<=p.y+p.h && p.action!=='blocked' && !p.transition && JSON.stringify(p.clipArea)===JSON.stringify(item.clipArea));
      (group?.node ?? parentFor(item)).addChild(node);
      const ox=group?group.item.x+group.item.w/2:0, oy=group?group.item.y+group.item.h/2:0;
      node.setPosition(item.x+item.w/2-ox,-(item.y+item.h/2-oy));
      if(item.rotation)node.setRotationFromEuler(0,0,item.rotation);
      node.addComponent(UITransform).setContentSize(item.w,item.h);
      if(item.kind==='text') {
        const label = node.addComponent(Label);
        label.overflow=Label.Overflow.SHRINK;
        label.string=item.text!; label.fontSize=item.size!; label.lineHeight=item.lineHeight??item.size!*1.5;
        if(item.font==='power'&&this.powerFont)label.font=this.powerFont;else if(item.font==='fire'&&this.fireFont)label.font=this.fireFont;else if(item.font==='brush'&&this.brushFont)label.font=this.brushFont;else if(item.font==='roster'&&this.rosterFont)label.font=this.rosterFont;else label.fontFamily=item.font==='serif'?'serif':'KaiTi'; label.isBold=!!item.bold; label.color=color(item.color!);
        if(item.font==='fire'){label.enableOutline=true;label.outlineColor=color('#A7330D');label.outlineWidth=2.5;label.enableShadow=true;label.shadowColor=new Color(247,98,20,220);label.shadowOffset=new Vec2(0,0);label.shadowBlur=11;}
        // The subset game fonts contain Chinese lettering, but no navigation
        // chevrons. Unlike Canvas, BitmapFont cannot fall back per glyph.
        if(item.text==='‹'||item.text==='›'){label.font=null;label.fontFamily='Arial';}
        // Cocos SHRINK scales bitmap lineHeight by fontSize / originalSize.
        // Our layout stores screen-space line heights, so convert to font units.
        if(label.font instanceof BitmapFont)label.lineHeight=(item.lineHeight??item.size!*1.5)*label.font.fontSize/item.size!;
        label.horizontalAlign=item.align==='left'?Label.HorizontalAlign.LEFT:Label.HorizontalAlign.CENTER;
        label.verticalAlign=Label.VerticalAlign.CENTER; label.overflow=Label.Overflow.SHRINK;
        if(item.font==='power'){label.enableWrapText=false;label.verticalAlign=Label.VerticalAlign.TOP;}
        node.getComponent(UITransform)!.setContentSize(item.w,item.h);
      } else if(item.kind==='panel'&&item.skin&&this.sprites.has('ui'+item.skin[0].toUpperCase()+item.skin.slice(1))){
        const sprite=node.addComponent(Sprite),frame=this.sprites.get('ui'+item.skin[0].toUpperCase()+item.skin.slice(1))!;
        frame.insetLeft=16;frame.insetRight=16;frame.insetTop=16;frame.insetBottom=16;
        sprite.spriteFrame=frame;sprite.type=Sprite.Type.SLICED;sprite.sizeMode=Sprite.SizeMode.CUSTOM;
        node.getComponent(UITransform)!.setContentSize(item.w,item.h);
      } else if(item.kind==='image' && this.sprites.has(item.image!)) {
        let frame=this.sprites.get(item.image!)!;
        if(item.crop){
          const key=item.image+JSON.stringify(item.crop);
          if(!this.croppedFrames.has(key)){
            const source=frame,size=source.originalSize,c=item.crop;
            const cropped=source.clone();cropped.rect=new Rect(c.x*size.width,c.y*size.height,c.w*size.width,c.h*size.height);
            cropped.originalSize=new Size(c.w*size.width,c.h*size.height);cropped.offset=new Vec2(0,0);
            this.croppedFrames.set(key,cropped);
          }
          frame=this.croppedFrames.get(key)!;
        }
        const original=frame.originalSize;
        // Fit character; fill scene without stretching. Overscan is intentional behind fixed UI.
        const cover=item.fit==='cover'||(!item.fit&&item.image==='sect');
        const scale=cover?Math.max(item.w/original.width,item.h/original.height):Math.min(item.w/original.width,item.h/original.height);
        const drawW=item.fit==='stretch'?item.w:original.width*scale,drawH=item.fit==='stretch'?item.h:original.height*scale;
        if(item.fadeBottom&&item.fadeBottom>0){
          // Cocos' rectangle Mask has a hard edge. Split the same independent
          // portrait Sprite into fine masked bands with a smooth alpha ramp.
          const fade=Math.min(item.h,item.fadeBottom),opaque=item.h-fade,bands=24;
          for(let i=-1;i<bands;i++){
            const top=i<0?0:opaque+fade*i/bands,bandH=i<0?opaque:fade/bands;
            if(bandH<=0)continue;
            const band=new Node('PortraitFadeBand-'+(i+1));band.layer=Layers.Enum.UI_2D;node.addChild(band);
            const bandY=item.h/2-top-bandH/2;band.setPosition(0,bandY);
            band.addComponent(UITransform).setContentSize(item.w,bandH+.5);
            band.addComponent(Mask).type=Mask.Type.GRAPHICS_RECT;
            const art=new Node('PortraitArt');art.layer=Layers.Enum.UI_2D;band.addChild(art);art.setPosition(0,-bandY);
            art.addComponent(UITransform).setContentSize(drawW,drawH);
            const sprite=art.addComponent(Sprite);sprite.spriteFrame=frame;sprite.sizeMode=Sprite.SizeMode.CUSTOM;
            if(i>=0){const t=(i+.5)/bands;band.addComponent(UIOpacity).opacity=Math.round(255*(1+Math.cos(Math.PI*t))/2);}
          }
        }else{
          let imageNode=node;
          if(item.clip){
            const mask=node.addComponent(Mask);
            mask.type=item.clipPoints?Mask.Type.GRAPHICS_STENCIL:item.clipShape==='ellipse'?Mask.Type.GRAPHICS_ELLIPSE:Mask.Type.GRAPHICS_RECT;
            if(item.clipPoints){
              const stencil=mask.subComp as Graphics,points=item.clipPoints;
              stencil.clear();stencil.fillColor=Color.WHITE;
              stencil.moveTo((points[0]-.5)*item.w,(.5-points[1])*item.h);
              for(let i=2;i<points.length;i+=2)stencil.lineTo((points[i]-.5)*item.w,(.5-points[i+1])*item.h);
              stencil.close();stencil.fill();
            }
            imageNode=new Node('ClippedArt');imageNode.layer=Layers.Enum.UI_2D;node.addChild(imageNode);imageNode.addComponent(UITransform);
          }
          const sprite=imageNode.addComponent(Sprite);sprite.spriteFrame=frame;sprite.sizeMode=Sprite.SizeMode.CUSTOM;
          imageNode.getComponent(UITransform)!.setContentSize(drawW,drawH);
        }
      } else if(item.kind==='icon'&&item.icon==='stone'&&this.sprites.has('alchemyItems')){
        const crop=alchemyIconCrop('spirit_stone'),key='alchemyItems'+JSON.stringify(crop);
        if(!this.croppedFrames.has(key)){
          const source=this.sprites.get('alchemyItems')!,size=source.originalSize;
          const frame=source.clone();frame.rect=new Rect(crop.x*size.width,crop.y*size.height,crop.w*size.width,crop.h*size.height);
          frame.originalSize=new Size(crop.w*size.width,crop.h*size.height);frame.offset=new Vec2(0,0);
          this.croppedFrames.set(key,frame);
        }
        const sprite=node.addComponent(Sprite);sprite.spriteFrame=this.croppedFrames.get(key)!;sprite.sizeMode=Sprite.SizeMode.CUSTOM;
        node.getComponent(UITransform)!.setContentSize(item.w,item.h);
      } else if(item.kind==='icon'&&item.icon==='herb'&&this.sprites.has('spiritHerb')){
        const sprite=node.addComponent(Sprite);sprite.spriteFrame=this.sprites.get('spiritHerb')!;sprite.sizeMode=Sprite.SizeMode.CUSTOM;
        node.getComponent(UITransform)!.setContentSize(item.w,item.h);
      } else {
        const g=node.addComponent(CompactGraphics);
        if(item.kind==='icon') {
          g.strokeColor=color(item.color!);g.lineWidth=item.strokeWidth??2.2;
          for(const line of iconLines(item.icon!)) { g.moveTo((line[0]/48-0.5)*item.w,(0.5-line[1]/48)*item.h); for(let k=2;k<line.length;k+=2) g.lineTo((line[k]/48-0.5)*item.w,(0.5-line[k+1]/48)*item.h); g.stroke(); }
        } else if(item.kind==='cloud') {
          g.fillColor=color('#F7F3E8');
          for(let j=0;j<7;j++) {g.ellipse(-item.w/2+j*item.w/6,Math.sin(j*2)*12,item.w/5,item.h/2);g.fill();}
        } else {
          g.fillColor=panelColor(item.fill??'#8BA9A4',item);g.strokeColor=panelColor(item.stroke??'#00000000',item);g.lineWidth=item.strokeWidth??1.5;
          if(item.points){g.moveTo((item.points[0]-0.5)*item.w,(0.5-item.points[1])*item.h);for(let i=2;i<item.points.length;i+=2)g.lineTo((item.points[i]-0.5)*item.w,(0.5-item.points[i+1])*item.h);g.close();}
          else g.roundRect(-item.w/2,-item.h/2,item.w,item.h,Math.min(item.radius??4,item.w/2,item.h/2));
          g.fill();
          if(item.gradient){
            const a=panelColor(item.gradient[0],item),b=panelColor(item.gradient[1],item);
            for(let j=0;j<24;j++){
              const t0=j/24,t1=(j+1)/24,t=(t0+t1)/2,inset0=item.points?0.07*Math.abs(2*t0-1):0,inset1=item.points?0.07*Math.abs(2*t1-1):0;
              g.fillColor=new Color(Math.round(a.r+(b.r-a.r)*t),Math.round(a.g+(b.g-a.g)*t),Math.round(a.b+(b.b-a.b)*t),Math.round(a.a+(b.a-a.a)*t));
              g.moveTo((inset0-0.5)*item.w,(0.5-t0)*item.h);g.lineTo((0.5-inset0)*item.w,(0.5-t0)*item.h);
              g.lineTo((0.5-inset1)*item.w,(0.5-t1)*item.h);g.lineTo((inset1-0.5)*item.w,(0.5-t1)*item.h);g.close();g.fill();
            }
            if(item.points){g.moveTo((item.points[0]-0.5)*item.w,(0.5-item.points[1])*item.h);for(let j=2;j<item.points.length;j+=2)g.lineTo((item.points[j]-0.5)*item.w,(0.5-item.points[j+1])*item.h);g.close();}
            else g.roundRect(-item.w/2,-item.h/2,item.w,item.h,Math.min(item.radius??4,item.w/2,item.h/2));
          }
          if(item.stroke)g.stroke();
        }
      }
      if(item.opacity!==undefined&&!startupPanel(item)) node.addComponent(UIOpacity).opacity=item.opacity*255;
      if(item.motion||item.transition||item.counter){if(!node.getComponent(UIOpacity))node.addComponent(UIOpacity);}
      if(item.motion||item.transition||item.counter||item.camera) this.animated.push({node,item,index:this.animated.length});
      if(item.scrollAction??item.action) {
        // A clipped touch region must not resize the Sprite's artwork. In
        // particular, a half-visible jade plaque keeps its original geometry.
        let touchNode=node;
        if(item.clipArea){
          const hit=item.hit??item;
          touchNode=new Node('ExploreHitTarget');touchNode.layer=Layers.Enum.UI_2D;node.addChild(touchNode);
          touchNode.active=!!item.action;
          touchNode.addComponent(UITransform).setContentSize(hit.w,hit.h);
          touchNode.setPosition(hit.x+hit.w/2-item.x-item.w/2,-(hit.y+hit.h/2-item.y-item.h/2));
        }else if(item.hit){const tr=node.getComponent(UITransform)!;tr.setContentSize(item.hit.w,item.hit.h);tr.setAnchorPoint((item.x+item.w/2-item.hit.x)/item.hit.w,1-(item.y+item.h/2-item.hit.y)/item.hit.h);}
        groups.push({item,node});
        let tapInside=true;
        if(item.clipArea){
          const c=item.clipArea,inside=(event:EventTouch)=>{const p=this.touchPoint(event);return p.x>=c.x&&p.x<=c.x+c.w&&p.y>=c.y&&p.y<=c.y+c.h;};
          touchNode.on(Node.EventType.TOUCH_START,(event:EventTouch)=>{tapInside=inside(event);this.explorationTouchStart(event);});
          touchNode.on(Node.EventType.TOUCH_MOVE,this.explorationTouchMove,this);
          touchNode.on(Node.EventType.TOUCH_END,(event:EventTouch)=>{tapInside=tapInside&&inside(event);this.explorationTouchEnd(event);});
          touchNode.on(Node.EventType.TOUCH_CANCEL,this.explorationTouchEnd,this);
        }
        if(item.id.startsWith('dungeon-card-')){
          touchNode.on(Node.EventType.TOUCH_START,this.dungeonTouchStart,this);
          touchNode.on(Node.EventType.TOUCH_MOVE,this.dungeonTouchMove,this);
          touchNode.on(Node.EventType.TOUCH_END,this.dungeonTouchEnd,this);
          touchNode.on(Node.EventType.TOUCH_CANCEL,this.dungeonTouchEnd,this);
        }
        if((item.scrollAction??item.action)!=='blocked'&&!item.disabled){
          const activate=()=>{if(!item.action||!tapInside||this.explorationSwipe?.dragging||Date.now()<this.explorationClickBlockedUntil||item.id.startsWith('dungeon-card-')&&Date.now()<this.dungeonClickBlockedUntil)return;const before={job:this.model.alchemy.state.job?.id??0,expedition:this.model.adventure.state.expedition?.startedAt??0,trainingAt:this.model.trainingAt,run:!!this.model.rogue.run};this.model.activate(item.action);this.audioUnlocked=true;const cue=this.actionEffect(item.action,before);this.playEffect(cue,cue.startsWith('reveal-')?.65:.4);if(cue==='reveal-red'){const wx=(globalThis as unknown as {wx?:{vibrateShort?:(args:{type:string})=>void}}).wx;try{wx?.vibrateShort?.({type:'light'});}catch{}}this.syncAudio();};
          if(touchNode===node)installPressScale(node,activate);
          else{
            const reset=()=>{Tween.stopAllByTarget(node);tween(node).to(.16,{scale:new Vec3(1,1,1)},{easing:'backOut'}).start();};
            touchNode.on(Node.EventType.TOUCH_START,()=>{Tween.stopAllByTarget(node);tween(node).to(.07,{scale:new Vec3(.96,.96,1)}).start();});
            touchNode.on(Node.EventType.TOUCH_CANCEL,reset);
            touchNode.on(Node.EventType.TOUCH_END,()=>{reset();activate();});
          }
        }
        // Prevent scene interactions from passing through a modal or a resource/button.
        touchNode.on(Node.EventType.TOUCH_START,(event:{propagationStopped:boolean})=>{event.propagationStopped=true;});
      }
      if(this.model.rogue.run)this.combatHudNodes.set(item.id,{node,item});
      if((item.id.startsWith('modal-') && !this.lastModal)||(item.id.startsWith('toast-')&&this.model.toast!==this.lastToast)) {
        const opacity=node.getComponent(UIOpacity)??node.addComponent(UIOpacity);opacity.opacity=0;tween(opacity).to(0.18,{opacity:255}).start();
      }
    }
    this.lastModal=!!this.model.modal;this.lastToast=this.model.toast;
    this.renderedPage={node:this.content,items,nodes:nodeById,animated:this.animated};
    if(key){this.pageCache.set(key,this.renderedPage);while(this.pageCache.size>7){const first=this.pageCache.keys().next().value as string;if(first===key)break;const stale=this.pageCache.get(first)!;stale.node.removeFromParent();stale.node.destroy();this.pageCache.delete(first);}}
  }
  private refreshCombatHud(){
    if(!this.model.rogue.run||!this.content)return;
    for(const item of this.model.layout()){
      const entry=this.combatHudNodes.get(item.id);if(!entry||entry.item.kind!==item.kind)continue;
      const {node}=entry,old=entry.item;
      if(item.kind==='text'){
        const label=node.getComponent(Label);if(label&&label.string!==item.text)label.string=item.text??'';
      }else if(item.kind==='panel'&&(old.w!==item.w||old.h!==item.h||old.fill!==item.fill||old.stroke!==item.stroke)){
        const width=item.w-old.w,height=item.h-old.h;
        if(width||height)node.setPosition(node.position.x+width/2,node.position.y-height/2);
        node.getComponent(UITransform)!.setContentSize(item.w,item.h);
        const g=node.getComponent(Graphics)!;g.clear();g.fillColor=color(item.fill??'#8BA9A4');g.strokeColor=color(item.stroke??'#00000000');g.lineWidth=item.strokeWidth??1.5;
        g.roundRect(-item.w/2,-item.h/2,item.w,item.h,Math.min(item.radius??4,item.w/2,item.h/2));g.fill();if(item.stroke)g.stroke();
      }
      entry.item=item;
    }
  }
  update(dt: number) {
    this.elapsed+=dt;
    if(!this.startup.done){
      const names=[...new Set([...this.requiredNames(GameModule.HOME),...this.requiredNames(this.model.screen)])];
      const fraction=(names.filter(name=>this.sprites.has(name)).length+Number(!!this.brushFont)+Number(!!this.rosterFont)+Number(!!this.fireFont)+Number(!!this.powerFont))/(names.length+4);
      this.startup.tick(dt,fraction,this.resourcesReady(),!!this.startupFailure());
      if(this.startup.done)this.model.presentWelcome();
      this.startupPaint+=dt;if(this.startupPaint>=.04||this.startup.done){this.startupPaint=0;this.renderPending=true;}
    }
    this.syncJoystick();this.model.tick(Date.now());
    const now=Date.now(),alchemyJob=this.model.alchemy.state.job;
    if(alchemyJob&&now>=alchemyJob.endsAt&&this.lastAlchemyReady!==alchemyJob.id&&this.model.screen===GameModule.ALCHEMY){this.lastAlchemyReady=alchemyJob.id;this.playEffect('alchemy-ready',.45);}else if(!alchemyJob)this.lastAlchemyReady=0;
    const expedition=this.model.adventure.state.expedition;
    if(expedition){const visited=expedition.events.filter(event=>event.at<=now).length;if(this.lastExploreStart!==expedition.startedAt){this.lastExploreStart=expedition.startedAt;this.lastExploreEventCount=visited;}else if(visited>this.lastExploreEventCount){this.lastExploreEventCount=visited;if(this.model.screen===GameModule.EXPLORATION)this.playEffect('explore-event',.32);}}
    else {this.lastExploreStart=0;this.lastExploreEventCount=0;}
    const currentRun=this.model.rogue.run;
    if(currentRun!==this.lastRun){this.lastRun=currentRun;this.lastRunStatus=currentRun?.status??'';}
    else if(currentRun&&currentRun.status!==this.lastRunStatus){this.lastRunStatus=currentRun.status;if(currentRun.status==='win'||currentRun.status==='lose')this.playEffect(currentRun.status==='win'?'dungeon-victory':'dungeon-defeat',.65);}
    if(this.renderPending)this.render();
    this.syncJoystick();
    this.combatHudElapsed+=dt;if(this.combatHudElapsed>=.1){this.combatHudElapsed=0;this.refreshCombatHud();}
    const run=this.model.rogue.run;
    if(run){for(const cue of run.combatCues.splice(0)){if(cue==='warning')this.musicDuckUntil=Date.now()+1100;this.playEffect('combat-'+cue,cue==='warning'?.7:.34);}}
    const musicVolume=Date.now()<this.musicDuckUntil?.1:.3;if(this.musicAudio.volume!==musicVolume)this.musicAudio.volume=musicVolume;
    if(this.model.rogue.run&&this.worldRenderer){const elements=this.model.rogue.world(this.model.height);if(this.joystick){const j=this.joystick;elements.push({id:'joy-ring',kind:'panel',x:j.x-65,y:j.y-65,w:130,h:130,fill:'#75A9A433',stroke:'#D4D8AD',radius:65},{id:'joy-knob',kind:'panel',x:j.x+j.dx-26,y:j.y+j.dy-26,w:52,h:52,fill:'#AACFC2AA',stroke:'#EAE1B9',radius:26});}this.worldRenderer.draw(elements);}
    for(const {node,item,index} of this.animated) {
      const numeric=item.counter;const display=numeric?(numeric.prefix??'')+Math.round(numeric.from+(numeric.to-numeric.from)*Math.min(1,Math.max(0,(Date.now()-numeric.at)/numeric.duration)))+(numeric.suffix??''):item.text!;if(numeric)node.getComponent(Label)!.string=display;
      if(item.camera){const art=node.getChildByName('ClippedArt');if(art){const c=selectionMotion(item.camera,Date.now());art.setScale(c.scale,c.scale,1);art.setPosition(c.dx,-c.dy);}}
      if(item.transition){const t=selectionMotion(item.transition,Date.now());const ox=item.transition.originX??item.x+item.w/2,oy=item.transition.originY??item.y+item.h/2;node.setPosition(ox+(item.x+item.w/2-ox)*t.scale+t.dx,-(oy+(item.y+item.h/2-oy)*t.scale+t.dy));node.setScale(t.scale,t.scale,1);node.getComponent(UIOpacity)!.opacity=(item.opacity??1)*255*t.alpha;if(equipmentEffectPanel(item))this.redrawPanel(node,item);if(t.done)delete item.transition;}
      if(item.motion==='float')node.setPosition(item.x+item.w/2,-(item.y+item.h/2+Math.sin(this.elapsed*2.22)*9));
      if(item.motion==='flame'){const pulse=Math.sin(this.elapsed*6.1+item.x*.11);node.setPosition(item.x+item.w/2+Math.sin(this.elapsed*3.8+index)*2,-(item.y+item.h/2+pulse*5));node.setScale(1+pulse*.075,1-pulse*.09,1);node.getComponent(UIOpacity)!.opacity=(item.opacity??.72)*255*(.78+.22*Math.sin(this.elapsed*5.1+item.x*.17)**2);}
      if(item.motion==='cloud') node.setPosition(item.x+item.w/2+Math.sin(this.elapsed*(0.04+index*0.015)+index)*70,-(item.y+item.h/2));
      if(item.motion==='breath'){const pulse=(Math.sin(this.elapsed*Math.PI)+1)/2;node.setScale(1+pulse*.06,1+pulse*.06,1);node.getComponent(UIOpacity)!.opacity=(item.opacity??.28)*(.72+.28*pulse)*255;}
      if(item.motion==='impact'){const age=Date.now()-(item.effectAt??0),life=Math.max(0,Math.min(1,age/650));node.active=age>=0&&age<650;node.setScale(.88+life*.3,.88+life*.3,1);node.getComponent(UIOpacity)!.opacity=128*(1-life);}
      if(item.motion==='spark') { const t=(this.elapsed*0.23+index*0.23)%1;node.setPosition(item.x+item.w/2+Math.sin(t*6)*9,-item.y+t*65);node.getComponent(UIOpacity)!.opacity=Math.sin(t*Math.PI)*220; }
      if(item.motion==='journey'&&item.journey){const j=item.journey,progress=Math.min(1,Math.max(0,(Date.now()-j.startedAt)/Math.max(1,j.endsAt-j.startedAt))),segment=Math.min(j.points.length-2,Math.floor(progress*(j.points.length-1))),blend=progress*(j.points.length-1)-segment,a=j.points[segment],b=j.points[segment+1];node.setPosition(a.x+(b.x-a.x)*blend,-(a.y+(b.y-a.y)*blend));}
    }
    if(this.model.toast) {
      const opacity=Math.min(1,(this.model.toastUntil-Date.now())/200)*255;
      for(const id of ['toast-panel','toast-text']) { const n=this.content.getChildByName(id); if(n) (n.getComponent(UIOpacity)??n.addComponent(UIOpacity)).opacity=opacity; }
    }
  }
  onDestroy() { input.off(Input.EventType.TOUCH_START,this.touchStart,this);input.off(Input.EventType.TOUCH_MOVE,this.touchMove,this);input.off(Input.EventType.TOUCH_END,this.touchEnd,this);input.off(Input.EventType.TOUCH_CANCEL,this.touchEnd,this);this.worldRenderer?.destroy(); view.off('canvas-resize',this.resize,this);game.off(Game.EVENT_HIDE,this.pauseAudio);game.off(Game.EVENT_SHOW,this.resumeAudio);for(const entry of this.pageCache.values())if(isValid(entry.node))entry.node.destroy();this.pageCache.clear();for(const frame of this.croppedFrames.values())frame.destroy(); }
}
