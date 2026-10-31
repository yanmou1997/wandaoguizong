import {animateExploreMap,ExploreSwitch,EXPLORE_SWITCH_MS} from '../ui/ExploreMap';
import {artifactArtCrop,artifactDefinition,artifactDescriptions,ARTIFACT_QUALITY_NAMES,qualityIndex} from '../progression/ArtifactData';
import {ArtifactInstance} from '../progression/ArtifactData';
import {journalView,artifactRevealView} from '../progression/ExplorationView';
import {RogueStore} from '../rogue/RogueStore';
import {RogueController} from '../rogue/RogueController';
import {RewardReceipt,rewardView} from '../ui/RewardReceipt';
import {MAPS,DUNGEONS} from '../progression/AdventureData';
import {recruitPresentation} from '../disciple/RecruitPresentation';
import {discipleArt} from '../disciple/DiscipleDossier';
import {polishUI} from '../ui/UIPolish';
import {UI} from '../ui/UITokens';
import {combatPower,combatStats} from '../disciple/DisciplePresentation';
import {DisciplePicker,pickerView} from '../ui/DisciplePicker';
import { HOME_MOCK as DATA } from '../data/HomeMockData';
import {homePresentation} from './HomePresentation';
import {PLAYER_GUIDE_KEY,GUIDE_TOPICS,GuideState,GuideTopic,guidePages,playerGuideView} from './PlayerGuide';
import { GameModule, MODULES, NAV_MODULES } from '../app/PhaseConfig';
import {moduleShell} from '../ui/ModuleTheme';
import {roguePreparationShell} from '../rogue/RoguePreparation';
import {explorationShell} from '../ui/ExplorationPresentation';
import {explorationRouteDetail} from '../ui/ExplorationRouteDetail';
import {EXPLORATION_DISPLAY_ORDER,EXPLORATION_ROUTES} from '../progression/ExplorationData';
import {MAX_EXPLORATION_CHANCES} from '../progression/ExplorationChances';
import { COLORS as C, Element, IconName } from '../ui/HomeView';
import { DiscipleStore, SaveStorage, SAVE_KEY } from '../disciple/DiscipleStore';
import { ActivityState, PATHS, RECRUIT_RULES, TRAITS } from '../disciple/DiscipleData';
import { discipleModal, DiscipleModal, disciplePage, RosterFilter, RosterPathFilter, RosterStateFilter, RosterSort, SORTS, sortedRoster } from '../disciple/DiscipleView';
import { AlchemyStore, ALCHEMY_KEY } from '../alchemy/AlchemyStore';
import { MAX_ALCHEMY_BATCH, PILL_QUALITIES, PillQuality, RecipeId, RECIPES, qualityChances, remainingSeconds, timeLabel } from '../alchemy/AlchemyData';
import {materialName,MaterialId} from '../alchemy/MaterialData';
import { alchemyPage } from '../alchemy/AlchemyView';
import { WorldStorage, WORLD_KEY } from '../progression/WorldStorage';
import { AdventureStore, ADVENTURE_KEY } from '../progression/AdventureStore';
import { adventurePage, breakthroughPage, breakthroughOutcomeView, BreakthroughOutcome, BREAKTHROUGH_RITUAL_MS, incomeLabel } from '../progression/AdventureView';
import {alchemyResultView,exploreResultView} from '../ui/FormalOutgame';
import {readyToBreakthrough,realmName,breakthroughChance,realmIndex,REALM_NAMES} from '../progression/RealmData';
import {EQUIPMENT_SLOTS,EquipmentSlot} from '../progression/EquipmentData';
import {approvedEquipment} from '../disciple/DiscipleEquipmentPage';
import {EquipmentBreakthrough,EQUIPMENT_BREAKTHROUGH_MS,equipmentBreakthroughPhase,equipmentBreakthroughView} from '../disciple/EquipmentBreakthrough';
import {requestExplorationShare} from '../app/ExplorationShare';
import {FriendRanking} from '../social/FriendRanking';
import {SectRanking} from '../social/FriendRankingData';
import {friendRankingView} from '../social/FriendRankingView';
import type {MajorRealm} from '../progression/RealmData';

export interface ReturnContext {source:'DISCIPLE_CULTIVATION';discipleId:string;requiredItemId?:string;requiredRecipeId?:RecipeId;page?:'TRAINING'|'GROWTH'}
const RETURN_CONTEXT_KEY='qingyun.ui.return.v1';
const TUTORIAL_KEY='qingyun.ui.firstLoop.v1';
const EXPLORE_SELECTION_KEY='qingyun.ui.exploreSelection.v1';

export class HomeController {
  picker:DisciplePicker|null=null;
  feedback={kind:'',at:0};
  changed(kind:string){this.feedback={kind,at:Date.now()};this.toast='';this.onChange();}
  equipmentSlot:EquipmentSlot|null=null;
  equipmentBreakthrough:EquipmentBreakthrough|null=null;
  equipmentReturn:{discipleId:string;slot:EquipmentSlot}|null=null;
  detailInfo(){const d=this.disciples.find(this.selectedId);if(!d)return;const cultivation=this.adventure.cultivation(d.id),level=this.adventure.level(d.id),stats=this.rogue?this.rogue.store.snapshot(d.id):combatStats(d,cultivation),fighter=this.adventure.state.battle?.friends.find(f=>f.id===d.id),list=this.detailList();return {level,xp:this.adventure.xp(d.id),cultivation,...stats,power:combatPower(stats),hp:fighter?.hp??stats.maxHp,attack:fighter?.attack??stats.attack,defense:fighter?.defense??stats.defense,mp:fighter?.mp??3,status:this.alchemy.busy(d.id)?'正在主炉':this.adventure.occupied(d.id)?'执行任务中':'宗门待命',position:list.findIndex(v=>v.id===d.id)+1,count:list.length,equipment:this.rogue.store.equipment(d.id),baseStats:this.rogue.store.equipmentBaseStats(d.id),equipmentBonuses:this.rogue.store.equipmentBonuses(d.id),artifact:this.adventure.state.artifacts.find(item=>item.uid===d.artifactId)??null,spiritStones:this.alchemy.state.stones,spiritCrystals:this.alchemy.state.materials.spirit_crystal,busy:this.adventure.busy(d.id)};}
  visibleRoster(){return sortedRoster(this.disciples.state.disciples,this.filter,this.sort,this.adventure.state.training,id=>this.adventure.activityState(id),this.pathFilter,this.stateFilter,id=>!!this.adventure.breakthroughTrial(id)?.cleared);}
  detailList(){const list=this.visibleRoster();return list.some(d=>d.id===this.selectedId)?list:sortedRoster(this.disciples.state.disciples,'全部',this.sort,this.adventure.state.training,id=>this.adventure.activityState(id),'全部','全部',id=>!!this.adventure.breakthroughTrial(id)?.cleared);}
  receipt:RewardReceipt|null=null;explorePortrait:Element['image']=undefined;artifactReveal:ArtifactInstance|null=null;journalOpen=false;resourcePrevious=[0,0,0];resourceAt=0;resourceFrom=[0,0,0];
  recruitChoice=0;revealAt=0;
  modalGhost:Element[]=[];modalGhostAt=0;modalAt=0;private renderedModal:unknown=null;
  leaving:Element[]=[];leaveAt=0;pendingScreen:GameModule|null=null;transitionMode:'tab'|'push'|'pop'='tab';
  pageReady:(module:GameModule)=>boolean=()=>true;
  retryPageAssets:()=>void=()=>{};
  enterAt=0; lockUntil=0;
  exploreSwitch:ExploreSwitch|null=null;
  explorationScroll=0;
  private journalReturnScroll=0;
  private explorationScrollKey='';
  private explorationScrollBounds={top:0,bottom:0,max:0};
  canScrollExploration(y?:number){
    const receipt=this.receipt?.title==='游 历 归 来';
    const b=this.explorationScrollBounds;
    return this.screen===GameModule.EXPLORATION&&!this.picker&&!this.pendingScreen&&(!this.modal||receipt)&&b.max>0&&(y===undefined||y>=b.top&&y<=b.bottom);
  }
  scrollExploration(delta:number){
    if(!this.canScrollExploration()||!Number.isFinite(delta))return false;
    const next=Math.max(0,Math.min(this.explorationScrollBounds.max,this.explorationScroll+delta));
    if(next===this.explorationScroll)return false;
    this.explorationScroll=next;this.onChange();return true;
  }
  private applyExplorationScroll(items:Element[]){
    const spec=items.find(item=>item.scrollLayout)?.scrollLayout;
    if(!spec){this.explorationScrollBounds={top:0,bottom:0,max:0};return items;}
    if(spec.key!==this.explorationScrollKey){this.explorationScroll=0;this.explorationScrollKey=spec.key;}
    const max=Math.max(0,spec.height-(spec.bottom-spec.top));
    this.explorationScroll=Math.max(0,Math.min(max,this.explorationScroll));
    this.explorationScrollBounds={top:spec.top,bottom:spec.bottom,max};
    const offset=this.explorationScroll,clip={x:0,y:spec.top,w:750,h:spec.bottom-spec.top};
    for(const item of items){
      if(spec.background&&(item.id==='world-map-art'||item.id==='explore-map-outgoing')){Object.assign(item,spec.background);item.y-=offset;item.fit='stretch';item.camera=undefined;}
      if(!item.scrollContent)continue;
      item.y-=offset;item.clipArea=clip;
      if(item.journey)item.journey={...item.journey,points:item.journey.points.map(p=>({x:p.x,y:p.y-offset}))};
      if(item.transition?.originY!==undefined)item.transition={...item.transition,originY:item.transition.originY-offset};
      if(item.action){
        item.scrollAction=item.action;
        const hit=item.hit??item,x=Math.max(0,hit.x),y=Math.max(clip.y,hit.y-(item.hit?offset:0));
        const right=Math.min(750,hit.x+hit.w),bottom=Math.min(clip.y+clip.h,hit.y+hit.h-(item.hit?offset:0));
        if(bottom<=y||right<=x){item.action=undefined;item.hit=undefined;}
        else item.hit={x,y,w:right-x,h:bottom-y};
      }
    }
    const hint=items.find(item=>item.id==='explore-scroll-hint');
    if(hint)hint.text=max>0?(offset<max-8?'向上滑动 · 展开行卷':'向下滑动 · 回看山河'):'';
    return items.filter(item=>!item.scrollLayout);
  }
  exploreAt=0;alchemyAt=0;trainingAt=0;trainingXpFrom=0;trainingProgressFrom=0;
  trainingRise:{from:string;to:string;before:{maxHp:number;attack:number};after:{maxHp:number;attack:number};at:number}|null=null;
  music = true;
  sound = true;
  modal: ({ title: string; body: string; settings?: boolean; guide?:GuideState; alchemyConfirm?:{recipeId:RecipeId;discipleId:string;quantity:number}; explorationRoute?:{map:number;route:number}; kind?: undefined } | DiscipleModal) | null = null;
  readonly disciples: DiscipleStore;
  readonly alchemy: AlchemyStore;
  readonly adventure: AdventureStore;
  private readonly world:WorldStorage;
  tutorialStage=-1;private tutorialDiscipleId='';
  private advanceTutorial(stage:number,id=this.tutorialDiscipleId){if(this.tutorialStage<0||stage!==this.tutorialStage+1)return;this.tutorialStage=stage;this.tutorialDiscipleId=id;try{this.world.setItem(TUTORIAL_KEY,JSON.stringify({stage,id}));}catch{/* Guidance state never blocks a completed reward. */}}
  private welcomePending=false;
  /** Called after the opening screen is ready, so guidance never obscures load errors. */
  presentWelcome(){
    if(!this.welcomePending||this.screen!==GameModule.HOME||this.modal||this.picker||this.pendingScreen||this.disciples.notice||this.alchemy.notice||this.adventure.notice)return;
    this.welcomePending=false;this.modal={title:'入门指南',body:'',guide:{topic:'journey',page:0,welcome:true}};this.onChange();
  }
  private finishWelcome(){
    if(!this.modal||this.modal.kind||!this.modal.guide?.welcome)return;
    try{this.world.setItem(PLAYER_GUIDE_KEY,JSON.stringify({welcomeSeen:true}));}catch{/* Closing the handbook remains possible when local storage is full. */}
  }
  private guideContext(){
    const disciple=this.disciples.find(this.selectedId);if(!disciple)return {};
    const stats=this.rogue.store.snapshot(disciple.id);
    return {disciple,realm:realmName(this.adventure.cultivation(disciple.id)),hp:stats.maxHp,attack:stats.attack,defense:stats.defense};
  }
  readonly rogue:RogueController;recipePage=0;
  readonly friends:FriendRanking;
  friendsOpen=false;
  private lastRankingSync=0;
  sectRanking():SectRanking{
    let realm:MajorRealm='qi_refining',power=0;
    for(const d of this.disciples.state.disciples){const current=this.adventure.cultivation(d.id).majorRealm;if(realmIndex(current)>realmIndex(realm))realm=current;power+=combatPower(this.rogue.store.snapshot(d.id));}
    return {realm,power};
  }
  exploreMap=0;dungeonStage=0;battleTarget='';trainingId='';training=false;
  breakthroughOpen=false;breakthroughPill:PillQuality|null=null;breakthroughResult:BreakthroughOutcome|null=null;breakthroughAt=0;private breakthroughRevealAt=0;private breakthroughPaintAt=0;
  private lastWorldTime='';private lastEffectState='';
  impactIds:string[]=[];impactAt=0;damage:Record<string,number>={};
  recipeId:RecipeId='qi';alchemyQuantity=1;
  alchemistId='';
  returnContext:ReturnContext|null=null;
  private trainingFeedbackId='';
  private trainingOriginId='';
  private actionSerial=0;
  private actionId(kind:string,id:string){return `${kind}:${id}:${Date.now()}:${++this.actionSerial}`;}
  private saveReturnContext(context:ReturnContext){try{this.world.setItem(RETURN_CONTEXT_KEY,JSON.stringify(context));this.returnContext=context;return true;}catch{this.showToast('返回目标未能保存，请检查存档空间。');return false;}}
  private rememberExploreSelection(){try{this.world.setItem(EXPLORE_SELECTION_KEY,JSON.stringify({map:this.exploreMap,route:this.adventure.exploreRoute}));return true;}catch{this.showToast('游历路线未能保存，请检查存档空间。');return false;}}
  clockNow=Date.now();
  private lastAlchemySecond=-1;
  explorationSharing=false;
  private explorationShareClaim='';
  private async shareExplorationChance(){
    if(this.explorationSharing)return;
    if(this.adventure.notice||this.disciples.notice||this.alchemy.notice){this.showToast(this.adventure.notice||this.disciples.notice||this.alchemy.notice);return;}
    if(this.adventure.explorationChances().count===MAX_EXPLORATION_CHANCES){this.explorationShareClaim='';this.showToast(`探索机会已满，最多存储 ${MAX_EXPLORATION_CHANCES} 次。`);return;}
    if(!this.explorationShareClaim){
      this.explorationSharing=true;this.onChange();
      const result=await requestExplorationShare();this.explorationSharing=false;
      if(result!=='returned'){this.showToast(result==='unavailable'?'请在微信小游戏中转发，浏览器预览不增加探索机会。':result==='failed'?'转发未能打开，请稍后重试。':'转发未完成，可重新尝试。');return;}
      this.explorationShareClaim=this.actionId('explore:share','chance');
    }
    const now=Date.now();this.clockNow=now;
    if(this.adventure.explorationChances(now).count===MAX_EXPLORATION_CHANCES){this.explorationShareClaim='';this.showToast(`探索机会已恢复至 ${MAX_EXPLORATION_CHANCES} 次。`);return;}
    const reward=this.adventure.grantExplorationChance(now,this.explorationShareClaim);
    if(reward.ok){this.explorationShareClaim='';this.showToast(reward.value);}
    else this.showToast('机会未能保存，点击转发按钮重试领取。'+reward.message);
  }
  screen: GameModule = GameModule.HOME;
  selectedId = '';
  pathFilter:RosterPathFilter='全部';
  stateFilter:RosterStateFilter='全部';
  private lastFilter:RosterFilter='全部';
  get filter():RosterFilter{return this.lastFilter;}
  set filter(value:RosterFilter){
    this.lastFilter=value;
    if(value==='全部'){this.pathFilter='全部';this.stateFilter='全部';}
    else if(PATHS.includes(value as typeof PATHS[number]))this.pathFilter=value as RosterPathFilter;
    else this.stateFilter=value as RosterStateFilter;
  }
  sort: RosterSort = '境界';
  page = 0;
  toast = '';
  toastUntil = 0;
  bubble = '';
  bubbleUntil = 0;
  onChange: () => void = () => {};
  constructor(public height = 1334, public top = 56, public bottom = 32, storage?: SaveStorage) {
    let fresh=false;try{fresh=!!storage&&!storage.getItem(WORLD_KEY)&&!storage.getItem('qingyun.sect.v1')&&!storage.getItem('qingyun.adventure.v1');}catch{/* The stores below report unreadable save data. */}
    const world=new WorldStorage(storage);this.world=world;
    this.disciples = new DiscipleStore(world);
    this.alchemy = new AlchemyStore(world);
    this.adventure = new AdventureStore(world,this.disciples,this.alchemy);
    const rogueStore=new RogueStore(this.adventure);this.rogue=new RogueController(rogueStore,()=>this.onChange(),text=>this.showToast(text));
    this.friends=new FriendRanking(()=>this.onChange());
    this.adventure.externalBusy=id=>rogueStore.state.pending?.discipleId===id;
    // Preferences may retry a failed first write, but must always carry the full startup snapshot.
    if(!this.adventure.notice&&!this.disciples.notice&&!this.alchemy.notice)world.prepareInitialSnapshot({[SAVE_KEY]:JSON.stringify(this.disciples.state),[ALCHEMY_KEY]:JSON.stringify(this.alchemy.state),[ADVENTURE_KEY]:JSON.stringify(this.adventure.state)});
    if(this.adventure.state.battle&&!this.adventure.notice)this.adventure.run(()=>{this.adventure.state.battle=null;this.adventure.state.formation=[];return '旧回合制战斗已归档，弟子归宗。';});
    this.alchemy.activityGuard=id=>this.adventure.notice||(this.adventure.occupied(id)?'该弟子正在探索或试炼，请选择空闲弟子。':'');
    this.disciples.mutationGuard=()=>this.adventure.notice||this.alchemy.notice;
    this.alchemy.mutationGuard=()=>this.adventure.notice||this.disciples.notice;
    this.music=this.adventure.state.music;this.sound=this.adventure.state.sound;
    // Seed the offline anchor and migrate both legacy snapshots in one atomic write.
    if(!this.adventure.notice&&!this.disciples.notice&&!this.alchemy.notice){
      const result=this.adventure.run(()=> '宗门存档已就绪');
      if(!result.ok)this.showToast('本地保存失败，请检查空间或刷新其他窗口。');
      else if(rogueStore.migrated)rogueStore.transaction(()=> '旧装备记录已安全迁移');
    }
    this.alchemistId=[...this.disciples.state.disciples].sort((a,b)=>b.alchemy-a.alchemy)[0]?.id??'';
    this.disciples.dismissalGuard=id=>this.adventure.notice||this.alchemy.notice?'任务记录异常，暂不可遣散弟子。':this.alchemy.busy(id)?'该弟子正在主炉，炼成后才能遣散。':this.adventure.occupied(id)?'该弟子正在探索或试炼，归队后才能遣散。':'';
    try{const raw=world.getItem(RETURN_CONTEXT_KEY),saved=raw?JSON.parse(raw):null;if(saved?.source==='DISCIPLE_CULTIVATION'&&typeof saved.discipleId==='string'&&this.disciples.find(saved.discipleId)&&(!saved.requiredRecipeId||RECIPES.some(r=>r.id===saved.requiredRecipeId))){this.returnContext=saved;this.recipeId=saved.requiredRecipeId??'qi';this.recipePage=Math.max(0,RECIPES.findIndex(r=>r.id===this.recipeId)-1);}}catch{/* A stale UI return target never changes the core save. */}
    try{const raw=world.getItem(TUTORIAL_KEY);if(raw){const guide=JSON.parse(raw);if(Number.isInteger(guide.stage)&&guide.stage>=0&&guide.stage<=5){this.tutorialStage=guide.stage;this.tutorialDiscipleId=typeof guide.id==='string'?guide.id:'';}}else if(fresh&&!this.disciples.notice&&!this.alchemy.notice&&!this.adventure.notice){this.tutorialStage=0;world.setItem(TUTORIAL_KEY,JSON.stringify({stage:0,id:''}));}}catch{/* Existing players continue without repeated guidance. */}
    try{
      const raw=world.getItem(PLAYER_GUIDE_KEY),guide=raw?JSON.parse(raw):null;
      // Keep an unfinished welcome across reloads without opening it for established saves.
      this.welcomePending=guide?.welcomeSeen===false||fresh&&!guide?.welcomeSeen;
      if(fresh&&!raw&&!this.disciples.notice&&!this.alchemy.notice&&!this.adventure.notice)world.setItem(PLAYER_GUIDE_KEY,JSON.stringify({welcomeSeen:false}));
    }catch{/* A damaged preference never interrupts the game. */}
    try{const raw=world.getItem(EXPLORE_SELECTION_KEY),selection=raw?JSON.parse(raw):null;if(Number.isInteger(selection?.map)&&selection.map>=0&&selection.map<MAPS.length)this.exploreMap=selection.map;if(Number.isInteger(selection?.route)&&selection.route>=0&&selection.route<=2)this.adventure.exploreRoute=selection.route;}catch{/* A corrupt UI preference cannot replace the expedition save. */}
    if(this.adventure.state.expedition){this.exploreMap=this.adventure.state.expedition.map;this.adventure.exploreRoute=this.adventure.state.expedition.route;if(!this.disciples.notice&&!this.alchemy.notice&&!this.adventure.notice)this.rememberExploreSelection();}
    if(this.disciples.notice||this.alchemy.notice||this.adventure.notice)this.showToast(this.disciples.notice||this.alchemy.notice||this.adventure.notice);
  }

  isActionAllowed(action:string) {
    if(this.friendsOpen)return ['friends:close','friends:prev','friends:next','friends:refresh','blocked'].includes(action);
    if(this.equipmentBreakthrough&&Date.now()<this.equipmentBreakthrough.at+EQUIPMENT_BREAKTHROUGH_MS)return action==='blocked';
    if(this.pendingScreen)return action==='page:cancel'||action==='page:retry';
    if(this.journalOpen)return action==='journal:close'||action==='explore:collect'||action==='blocked';
    if(this.rogue?.run){if(action==='blocked')return true;if(!action.startsWith('rogue:'))return false;const r=this.rogue.run;if(r.choices.length)return action.startsWith('rogue:upgrade:');if(r.status!=='playing')return action==='rogue:settle';if(r.paused)return action==='rogue:pause'||action==='rogue:exit';return action==='rogue:pause'||action==='rogue:artifact'||action.startsWith('rogue:pill:');}
    if(Date.now()<this.lockUntil)return action==='blocked'||!!this.trainingAt&&this.training&&!this.breakthroughOpen&&['training:next','training:prev','training:choose','training:back'].includes(action);
    if(this.picker)return action==='blocked'||action.startsWith('picker:')||action.startsWith('pick:');
    if(!this.modal)return true;
    if(action==='close'||action==='blocked')return true;
    if(this.modal.kind==='recruit')return action==='confirm-recruit'||action.startsWith('candidate:');
    if(this.modal.kind==='result')return action==='view-recruited'||action==='recruit:again'||action==='recruit:roster';
    if(this.modal.kind==='dismiss')return action==='confirm-dismiss'||action==='dismiss-unlock';
    if(this.modal.kind==='options')return action==='lock:'+this.modal.id||action==='dismiss:'+this.modal.id;
    if(this.modal.kind==='portrait'||this.modal.kind==='biography')return false;
    if(this.modal.kind)return false;
    if(this.modal.guide)return action.startsWith('help:open:')||action==='help:page:prev'||action==='help:page:next'||action==='help:go';
    if(this.modal.explorationRoute)return action==='explore:route-close'||action==='explore:route-confirm';
    if(this.modal.alchemyConfirm)return action==='alchemy-confirm';
    if(this.receipt&&['alchemy:return','explore:again','explore:adjust'].includes(action))return true;
    if(this.modal.title==='离开试炼？')return action==='confirm-retreat';
    return !!this.modal.settings && ['music','sound'].includes(action);
  }

  openModule(module: GameModule, mode: 'modal' | 'toast' = 'modal') {
    if (NAV_MODULES.includes(module)) {
      if(module===this.screen&&!this.training&&!this.selectedId&&!this.breakthroughOpen)return;
      this.pendingScreen=module;this.lockUntil=Number.MAX_SAFE_INTEGER;
      if(this.pageReady(module))this.commitModule();
      else this.onChange();
      return;
    }
    const target = MODULES[module];
    if (mode === 'toast') this.showToast(`${target.name}功能将在阶段 ${target.phase} 开放`);
    else { this.modal = { title: target.system, body: `功能开发中\n该功能将在阶段 ${target.phase} 开发。` }; this.onChange(); }
  }
  private commitModule(){
    const module=this.pendingScreen;if(!module)return;
    this.equipmentSlot=null;
    this.equipmentBreakthrough=null;
    const now=Date.now();
    // GameApp keeps the outgoing page instance alive through the transition.
    // Duplicating every element here doubled the rendering tree at each tab switch.
    this.leaving=[];
    this.leaveAt=now;this.enterAt=now+Math.min(60,UI.motion.exit/2);this.lockUntil=this.enterAt+UI.motion.tab;this.transitionMode='tab';
    if(module===GameModule.DUNGEON){this.rogue.menu='setup';this.rogue.growthOrigin='';}
    if(!this.disciples.find(this.alchemistId))this.alchemistId=this.disciples.state.disciples[0]?.id??'';
    this.screen=module;this.pendingScreen=null;this.training=false;this.breakthroughOpen=false;this.breakthroughResult=null;this.selectedId='';this.trainingRise=null;this.trainingAt=0;this.bubble='';this.toast='';this.onChange();
  }
  private pushPage(pop=false){const now=Date.now();this.leaving=[];this.leaveAt=now;this.enterAt=now+25;this.lockUntil=now+UI.motion.push;this.transitionMode=pop?'pop':'push';}
  showToast(text: string) { this.toast = text; this.toastUntil = Date.now() + 1550; this.onChange(); }
  activate(action: string) {
    if (!this.isActionAllowed(action)) return;
    if(action==='page:cancel'){this.pendingScreen=null;this.lockUntil=0;this.onChange();return;}
    if(action==='page:retry'){this.retryPageAssets();return;}
    if(action==='blocked')return;
    if(action==='friends:open'){if(this.screen!==GameModule.HOME)return;this.friendsOpen=true;this.friends.open(this.sectRanking());this.toast='';this.onChange();return;}
    if(action==='friends:close'){this.friendsOpen=false;this.friends.close();this.onChange();return;}
    if(action==='friends:prev'||action==='friends:next'){this.friends.page(action==='friends:prev'?-1:1);return;}
    if(action==='friends:refresh'){this.friends.refresh(this.sectRanking());return;}
    if(action.startsWith('help:open:')){
      const parts=action.split(':'),topic=parts[2] as GuideTopic;if(!GUIDE_TOPICS.includes(topic))return;
      const page=Number(parts[3]??0),pages=guidePages(topic,this.guideContext());if(!Number.isInteger(page)||page<0||page>=pages.length)return;
      const welcome=!!this.modal&&!this.modal.kind&&this.modal.guide?.welcome;
      this.modal={title:'入门指南',body:'',guide:{topic,page,welcome}};this.toast='';this.onChange();return;
    }
    if(action.startsWith('help:page:')){
      const guide=this.modal&&!this.modal.kind?this.modal.guide:undefined;if(!guide)return;
      const pages=guidePages(guide.topic,this.guideContext()),delta=action==='help:page:next'?1:action==='help:page:prev'?-1:0;
      guide.page=Math.max(0,Math.min(pages.length-1,guide.page+delta));this.onChange();return;
    }
    if(action==='help:go'){
      const guide=this.modal&&!this.modal.kind?this.modal.guide:undefined;if(!guide)return;
      const page=guidePages(guide.topic,this.guideContext())[guide.page];if(!page)return;
      if(page.action==='close'){this.activate('close');return;}
      this.finishWelcome();this.modal=null;this.activate(page.action);this.onChange();return;
    }
    if(action==='equipment:return'){
      const context=this.equipmentReturn;if(!context||!this.disciples.find(context.discipleId)){this.equipmentReturn=null;this.showToast('原弟子已不在宗门。');return;}
      this.modal=null;this.receipt=null;this.journalOpen=false;this.screen=GameModule.DISCIPLE;this.selectedId=context.discipleId;this.equipmentSlot=context.slot;this.equipmentReturn=null;this.training=false;this.rogue.menu='setup';this.pushPage(true);this.onChange();return;
    }
    if(action.startsWith('equipment:open:')){const slot=action.slice(15) as EquipmentSlot;if(!this.selectedId||!EQUIPMENT_SLOTS.includes(slot))return;this.equipmentSlot=slot;this.toast='';this.pushPage();this.onChange();return;}
    if(action==='equipment:close'){this.equipmentSlot=null;this.toast='';this.pushPage(true);this.onChange();return;}
    if(action==='equipment:upgrade'||action==='equipment:breakthrough'){
      if(!this.equipmentSlot||!this.disciples.find(this.selectedId)||this.screen!==GameModule.DISCIPLE)return;
      const id=this.selectedId,slot=this.equipmentSlot,item=this.rogue.store.equipment(id)[slot],actionId=`${action}:${id}:${slot}:${item.quality}:${item.level}`;
      const before=this.rogue.store.snapshot(id);
      const result=action==='equipment:upgrade'?this.rogue.store.upgradeEquipment(id,slot,actionId):this.rogue.store.breakthroughEquipment(id,slot,actionId);
      if(result.ok&&action==='equipment:breakthrough'){
        const after=this.rogue.store.snapshot(id),at=Date.now();
        this.equipmentBreakthrough={discipleId:id,slot,from:item,to:this.rogue.store.equipment(id)[slot],before:slot==='weapon'?before.attack:before.maxHp,after:slot==='weapon'?after.attack:after.maxHp,at};
        this.lockUntil=at+EQUIPMENT_BREAKTHROUGH_MS;this.toast='';this.onChange();return;
      }
      if(result.ok){this.lockUntil=Date.now()+250;this.changed('equipment');}this.showToast(result.ok?result.value:result.message);return;
    }
    if(action==='equipment:explore'||action==='equipment:dungeon'){
      if(!this.equipmentSlot||!this.selectedId)return;this.equipmentReturn={discipleId:this.selectedId,slot:this.equipmentSlot};
      this.rogue.selected=this.selectedId;this.openModule(action==='equipment:explore'?GameModule.EXPLORATION:GameModule.DUNGEON);return;
    }
    if(action==='journal:open'){if(this.adventure.state.expedition){this.journalReturnScroll=this.explorationScroll;this.journalOpen=true;this.onChange();}return;}
    if(action==='journal:close'){this.journalOpen=false;this.explorationScrollKey='active:'+this.adventure.state.expedition?.startedAt;this.explorationScroll=this.journalReturnScroll;this.onChange();return;}
    if(action==='rogue:back'&&this.rogue.growthOrigin&&this.rogue.menu==='grow'){this.selectedId=this.rogue.growthOrigin;this.rogue.growthOrigin='';this.screen=GameModule.DISCIPLE;this.rogue.menu='setup';this.onChange();return;}
    if(action==='rogue:back'&&this.rogue.artifactOrigin&&this.rogue.menu==='artifacts'){this.selectedId=this.rogue.artifactOrigin;this.rogue.artifactOrigin='';this.screen=GameModule.DISCIPLE;this.rogue.menu='setup';this.onChange();return;}
    if(action.startsWith('rogue:')){this.rogue.action(action);return;}
    if(action==='growth:alchemy'){const id=this.rogue.selected,recipeId=this.rogue.growthSelected;if(!this.disciples.find(id))return;const context:ReturnContext={source:'DISCIPLE_CULTIVATION',discipleId:id,requiredItemId:recipeId,requiredRecipeId:recipeId,page:'GROWTH'};if(!this.saveReturnContext(context))return;this.recipeId=recipeId;this.recipePage=Math.max(0,RECIPES.findIndex(r=>r.id===recipeId)-1);this.openModule(GameModule.ALCHEMY);return;}
    if(action.startsWith('growth:')){this.rogue.selected=action.slice(7);this.rogue.menu='grow';this.rogue.growthOrigin=this.selectedId;this.selectedId='';this.screen=GameModule.DISCIPLE;this.onChange();return;}
    if(this.breakthroughResult){if(action==='breakthrough:close-result'){this.breakthroughResult=null;this.breakthroughOpen=false;this.onChange();}return;}
    if(action==='breakthrough:trial'){
      const trial=this.adventure.breakthroughTrial(this.trainingId);if(!trial||!this.disciples.find(this.trainingId))return;
      this.rogue.selected=this.trainingId;this.rogue.action('rogue:dungeon:'+trial.dungeonId);this.openModule(GameModule.DUNGEON);return;
    }
    if(action.startsWith('breakthrough:')&&!['breakthrough:open','breakthrough:back','breakthrough:begin'].includes(action)&&!action.startsWith('breakthrough:pill:')){const id=action.slice(13);if(!this.disciples.find(id)||!readyToBreakthrough(this.adventure.cultivation(id)))return;this.trainingOriginId=this.selectedId;this.trainingId=id;this.training=true;this.screen=GameModule.DISCIPLE;this.selectedId='';this.trainingRise=null;this.trainingAt=0;this.breakthroughPill=null;this.breakthroughOpen=true;this.pushPage();this.onChange();return;}
    if(action==='breakthrough:open'){if(this.adventure.busy(this.trainingId)){this.showToast('弟子任务进行中，完成后才能突破。');return;}this.pushPage();this.breakthroughOpen=true;this.breakthroughPill=null;this.onChange();return;}
    if(action==='breakthrough:back'){this.pushPage(true);this.breakthroughOpen=false;this.breakthroughPill=null;this.onChange();return;}
    if(action.startsWith('breakthrough:pill:')){const index=Number(action.slice(18)),q=index>0?PILL_QUALITIES[index-1]:null,d=this.disciples.find(this.trainingId);if(d&&breakthroughChance(this.adventure.cultivation(d.id),d.talent,d.trait)>=1&&q){this.showToast('当前必成，无需使用破境丹。');return;}if(q&&this.alchemy.state.inventory.break[q]<1){this.showToast('所选破境丹库存不足。');return;}this.breakthroughPill=q??null;this.changed('breakthrough');return;}
    if(action==='breakthrough:begin'){const id=this.trainingId,d=this.disciples.find(id),state=this.adventure.cultivation(id),pill=d&&breakthroughChance(state,d.talent,d.trait)>=1?undefined:this.breakthroughPill??undefined;this.breakthroughPill=pill??null;const before=this.rogue.store.snapshot(id),r=this.adventure.breakthrough(id,pill,this.actionId('breakthrough',id));if(!r.ok){this.showToast(r.message);return;}if(r.value.success&&id===this.tutorialDiscipleId)this.advanceTutorial(5);const after=this.rogue.store.snapshot(id);this.breakthroughResult={...r.value,before:{maxHp:before.maxHp,attack:before.attack},after:{maxHp:after.maxHp,attack:after.attack}};this.breakthroughAt=Date.now();this.breakthroughRevealAt=0;this.lockUntil=this.breakthroughAt+BREAKTHROUGH_RITUAL_MS;this.toast='';this.onChange();return;}
    if(action==='recipes:prev'||action==='recipes:next'){this.recipePage=Math.max(0,Math.min(6,this.recipePage+(action.endsWith('next')?1:-1)));this.onChange();return;}
    if(action.startsWith('battle:')||action.startsWith('formation:')||action.startsWith('stage:')||action.startsWith('target:')){this.showToast('旧回合制已停用，请进入青云山外。');return;}
    if(action.startsWith('candidate:')){this.recruitChoice=Math.max(0,Math.min(2,Number(action.slice(10))||0));this.onChange();return;}
    if(action.startsWith('picker:')&&this.picker){const op=action.slice(7);if(op==='close')this.picker=null;else this.picker.page=Math.max(0,Math.min(Math.ceil(this.disciples.state.disciples.length/6)-1,this.picker.page+(op==='next'?1:-1)));this.toast='';this.onChange();return;}
    if(action.startsWith('pick:')&&this.picker){const {kind,slot}=this.picker,id=action.slice(5);if(kind==='alchemist'){if(!this.disciples.find(id)||this.adventure.busy(id)){this.showToast('该弟子正在执行任务，请选择空闲弟子。');return;}this.alchemistId=id;}else if(kind==='cultivation'){if(!this.disciples.find(id))return;this.trainingId=id;this.trainingRise=null;this.trainingAt=0;}else {const requirement=kind==='squad'&&id?this.adventure.explorationRequirement(this.exploreMap,id):'';if(requirement){this.showToast(requirement);return;}const r=this.adventure.setTeamMember(kind,slot,id);if(!r.ok){this.showToast(r.message);return;}}this.picker=null;this.changed(kind);return;}
    if(action==='detail-prev'||action==='detail-next'){this.equipmentSlot=null;const list=this.detailList(),i=list.findIndex(d=>d.id===this.selectedId);this.selectedId=list[(i+(action==='detail-next'?1:list.length-1))%list.length]?.id??'';this.changed('detail');return;}
    if(action==='artifact:open'){if(!this.selectedId)return;this.rogue.selected=this.selectedId;this.rogue.artifactOrigin=this.selectedId;this.rogue.menu='artifacts';this.rogue.page=0;this.screen=GameModule.DUNGEON;this.selectedId='';this.training=false;this.onChange();return;}
    if(action==='alchemist:choose'){if(this.alchemy.state.job){this.showToast('请先领取本炉丹药，再更换主炉弟子。');return;}this.picker={kind:'alchemist',slot:0,page:0,at:Date.now()};this.toast='';this.onChange();return;}
    const report=(result:{ok:true;value:string}|{ok:false;message:string},modal=false)=>{
      if(result.ok&&modal){this.toast='';this.modal={title:'宗门纪事',body:result.value};this.onChange();}else this.showToast(result.ok?result.value:result.message);
    };
    if(action==='training:open'||action.startsWith('cultivate:')){this.pushPage();this.trainingOriginId=action.startsWith('cultivate:')?this.selectedId:'';this.trainingId=action.startsWith('cultivate:')?action.slice(10):this.disciples.state.disciples[0].id;this.training=true;this.breakthroughOpen=false;this.breakthroughResult=null;this.trainingRise=null;this.trainingAt=0;this.screen=GameModule.DISCIPLE;this.selectedId='';this.toast='';this.onChange();return;}
    if(action==='training:back'){this.trainingAt=0;this.pushPage(true);this.training=false;this.breakthroughOpen=false;this.breakthroughResult=null;this.selectedId=this.disciples.find(this.trainingOriginId)?this.trainingOriginId:'';this.trainingOriginId='';this.screen=GameModule.DISCIPLE;this.onChange();return;}
    if(action==='training:insight'||action==='training:log'){
      const d=this.disciples.find(this.trainingId),state=d&&this.adventure.cultivation(d.id);
      if(!d||!state)return;
      this.modal=action==='training:insight'?{title:'修 行 感 悟',body:`${d.name} · ${realmName(state)}\n修为 ${state.cultivationExp} / ${state.cultivationExpRequired}\n${readyToBreakthrough(state)?'道心已满，可前往破境问道。':'静心吐纳，修为自会渐长。'}`}:{title:'修 行 志',body:`${d.name} 入门修行\n当前境界：${realmName(state)}\n累计修为：${this.adventure.xp(d.id)}\n修行一途，道阻且长，行则将至。`};
      this.onChange();return;
    }
    if(action==='training:prev'||action==='training:next'){const list=this.disciples.state.disciples,i=Math.max(0,list.findIndex(d=>d.id===this.trainingId));this.trainingId=list[(i+(action.endsWith('next')?1:list.length-1))%list.length].id;this.trainingRise=null;this.trainingAt=0;this.lockUntil=0;this.toast='';this.onChange();return;}
    if(action==='training:choose'){this.trainingRise=null;this.trainingAt=0;this.lockUntil=0;this.picker={kind:'cultivation',slot:0,page:0,at:Date.now()};this.onChange();return;}
    if(action==='training:task'){const activity=this.adventure.activityState(this.trainingId);if(activity===ActivityState.ALCHEMY)this.openModule(GameModule.ALCHEMY);else if(activity===ActivityState.EXPLORING)this.openModule(GameModule.EXPLORATION);else this.openModule(GameModule.DUNGEON);return;}
    if(action==='training:stones'){this.showToast('灵石不足：打坐消耗100灵石，可通过游历或宗门静修获取。');return;}
    if(action==='training:resources'){this.modal={title:'修行资源',body:`持有灵石 ${this.alchemy.state.stones} · 聚气丹 ${this.alchemy.count('qi')} 颗\n打坐每次消耗 100 灵石。\n游历与宗门静修可获得灵石，聚气丹可在炼丹阁炼制。`};this.onChange();return;}
    if(action==='training:alchemy'){const d=this.disciples.find(this.training?this.trainingId:this.selectedId||this.rogue.selected);if(!d)return;const context:ReturnContext={source:'DISCIPLE_CULTIVATION',discipleId:d.id,requiredItemId:'qi',requiredRecipeId:'qi',page:'TRAINING'};if(!this.saveReturnContext(context))return;this.recipeId='qi';this.recipePage=0;this.openModule(GameModule.ALCHEMY);return;}
    if(action.startsWith('train:')){const id=this.trainingId,d=this.disciples.find(id)!;if(this.adventure.busy(id)){this.showToast('弟子任务进行中，完成后才能培养。');return;}if(readyToBreakthrough(this.adventure.cultivation(id))){this.activate('breakthrough:open');return;}const from=realmName(this.adventure.cultivation(id)),before=this.adventure.level(id),statsBefore=this.rogue.store.snapshot(id),oldState=this.adventure.cultivation(id);this.trainingXpFrom=this.adventure.xp(id);this.trainingProgressFrom=this.trainingXpFrom/Math.max(1,oldState.cultivationExpRequired);const r=this.adventure.train(id,action==='train:pill',this.actionId('train',id));if(!r.ok){report(r);return;}if(id===this.tutorialDiscipleId)this.advanceTutorial(4);this.trainingFeedbackId=id;this.trainingAt=Date.now();this.lockUntil=this.trainingAt+850;if(this.adventure.level(id)>before){const statsAfter=this.rogue.store.snapshot(id);this.trainingRise={from,to:realmName(this.adventure.cultivation(id)),before:{maxHp:statsBefore.maxHp,attack:statsBefore.attack},after:{maxHp:statsAfter.maxHp,attack:statsAfter.attack},at:this.trainingAt};this.lockUntil=this.trainingAt+1100;}else this.trainingRise=null;this.toast='';this.onChange();return;}
    if(action.startsWith('squad:')||action.startsWith('formation:')){const [kind,slot]=action.split(':') as ['squad'|'formation',string];if(slot==='auto'){const r=this.adventure.autoTeam(kind);if(r.ok)this.changed(kind);else report(r);}else if(kind==='squad'?this.adventure.state.expedition:this.adventure.state.battle)this.showToast('任务进行中，归队后可更换弟子。');else {this.picker={kind,slot:Number(slot),page:0,at:Date.now()};this.toast='';this.onChange();}return;}
    if(action.startsWith('map-page:')){const page=Number(action.slice(9));if(!Number.isInteger(page)||page<0||page>=Math.ceil(EXPLORATION_DISPLAY_ORDER.length/4))return;this.activate('map:'+EXPLORATION_DISPLAY_ORDER[page*4]);return;}
    if(action.startsWith('map:')){if(this.adventure.state.expedition){this.showToast('探索进行中，归队后可切换地点。');return;}const i=Number(action.slice(4));if(!Number.isInteger(i)||i<0||i>=MAPS.length||i===this.exploreMap)return;this.exploreSwitch={at:Date.now(),from:this.exploreMap,to:i,kind:'map'};this.exploreMap=i;this.clockNow=Date.now();this.changed('explore-map');this.rememberExploreSelection();return;}
    if(action.startsWith('route:')){if(this.adventure.state.expedition){this.showToast('游历进行中，归来后可切换路线。');return;}const i=Number(action.slice(6));if(!Number.isInteger(i)||i<0||i>2||i===this.adventure.exploreRoute)return;this.adventure.exploreRoute=i;if(!this.exploreSwitch||Date.now()-this.exploreSwitch.at>=EXPLORE_SWITCH_MS)this.exploreSwitch={at:Date.now(),from:this.exploreMap,to:this.exploreMap,kind:'route'};this.clockNow=Date.now();this.changed('explore-route');this.rememberExploreSelection();return;}
    if(action.startsWith('stage:')){const i=Number(action.slice(6));if(Number.isInteger(i)&&i>=0&&i<=2)this.dungeonStage=i;this.changed('stage');return;}
    if(action==='explore:routes'||action==='explore:route-detail'){
      if(this.screen!==GameModule.EXPLORATION||this.adventure.state.expedition)return;
      const route=this.adventure.exploreRoute;
      this.modal={title:EXPLORATION_ROUTES[route].name,body:EXPLORATION_ROUTES[route].summary,explorationRoute:{map:this.exploreMap,route}};
      this.onChange();return;
    }
    if(action==='explore:route-close'||action==='explore:route-confirm'){if(this.modal&&!this.modal.kind&&this.modal.explorationRoute)this.activate('close');return;}
    if(action==='explore:requirement'){this.showToast(this.adventure.explorationRequirement(this.exploreMap,this.adventure.state.squad[0]));return;}
    if(action==='explore:share'){if(this.screen===GameModule.EXPLORATION)void this.shareExplorationChance();return;}
    if(action==='explore:chance-empty'){this.showToast('探索机会不足，每半小时恢复 1 次，也可点击上方转发获得。');return;}
    if(action==='explore:start'){const r=this.adventure.startExplore(this.exploreMap,Date.now(),this.adventure.exploreRoute,`explore:start:${this.adventure.state.explored+1}`);if(!r.ok){report(r);return;}this.exploreAt=Date.now();this.clockNow=this.exploreAt;this.exploreSwitch=null;this.lockUntil=this.exploreAt+950;this.toast='';this.onChange();return;}
    if(action==='explore:collect'){
      const job=this.adventure.state.expedition,firstArtifact=this.adventure.state.nextArtifactSerial;
      const before={stones:this.alchemy.state.stones,herbs:this.alchemy.state.herbs,materials:{...this.alchemy.state.materials}};
      const result=this.adventure.collectExplore(Date.now(),job?`explore:claim:${job.startedAt}:${job.ids[0]}`:undefined);
      if(!result.ok||!job){report(result);return;}
      this.advanceTutorial(2);this.journalOpen=false;this.exploreMap=job.map;this.adventure.exploreRoute=job.route;
      this.rememberExploreSelection();this.exploreSwitch=null;
      const traveler=this.disciples.find(job.ids[0]),mult=traveler?.trait==='fortune_child'?2:1,route=EXPLORATION_ROUTES[job.route];
      const cultivation=this.adventure.cultivationGain(job.ids[0],job.reward.xp*mult);
      const acquired=this.adventure.state.artifacts.filter(a=>Number(a.uid.slice(1))>=firstArtifact);
      const materials:Partial<Record<MaterialId,number>>={};
      for(const id of Object.keys(job.reward.materials) as MaterialId[])materials[id]=this.alchemy.state.materials[id]-before.materials[id];
      const notes=result.value.split('\n').filter(line=>line.startsWith('境界阶段：')||line.startsWith('破境机缘：'));
      const overflow=result.value.match(/瓶颈待吸收 \+\d+/)?.[0];if(overflow)notes.push(overflow);
      if(mult===2)notes.push('气运之子 · 游历资源收获加倍');
      const stones=this.alchemy.state.stones-before.stones,herbs=this.alchemy.state.herbs-before.herbs;
      this.explorePortrait=traveler?discipleArt(traveler):undefined;
      this.receipt={title:'游 历 归 来',subtitle:MAPS[job.map].name+' · '+(traveler?.name??'弟子'),detail:result.value,
        rewards:[{icon:'disciple',label:'修为',value:cultivation},{icon:'stone',label:'灵石',value:stones},{icon:'herb',label:'灵草',value:herbs}],at:Date.now(),
        exploration:{map:job.map,area:MAPS[job.map].name,route:route.name,minutes:route.minutes,nodes:job.events.length,discipleName:traveler?.name??'弟子',stones,herbs,cultivation,materials,artifacts:acquired.map(a=>({id:a.id,quality:a.quality})),notes}};
      this.artifactReveal=null;
      if(acquired.some(a=>a.quality==='红'))(globalThis as any).wx?.vibrateShort?.({type:'heavy'});
      this.modal={title:'游历归来',body:result.value};this.toast='';this.onChange();return;
    }
    if(action==='explore:again'||action==='explore:adjust'){
      this.receipt=null;this.modal=null;this.artifactReveal=null;this.exploreSwitch=null;this.screen=GameModule.EXPLORATION;
      if(action==='explore:again'){
        const r=this.adventure.startExplore(this.exploreMap,Date.now(),this.adventure.exploreRoute,`explore:start:${this.adventure.state.explored+1}`);
        if(!r.ok){this.showToast(r.message);return;}
        this.exploreAt=Date.now();this.clockNow=this.exploreAt;this.lockUntil=this.exploreAt+950;
      }
      this.onChange();return;
    }
    if(action==='income'){report(this.adventure.claimIncome(),true);return;}
    if(action.startsWith('target:')){const id=action.slice(7),b=this.adventure.state.battle;if(b&&!this.adventure.targets(b.enemies).some(f=>f.id===id)){this.showToast('请先击破存活的前排，或改用群攻技能。');return;}this.battleTarget=id;this.onChange();return;}
    if(action==='battle:start'){const r=this.adventure.startBattle(this.dungeonStage);if(r.ok){this.enterAt=Date.now();this.lockUntil=this.enterAt+550;this.toast='';this.onChange();}else report(r);return;}
    if(action==='battle:finish'||action==='battle:retreat'){if(action==='battle:retreat'){this.modal={title:'离开试炼？',body:'本次试炼将结束，无法领取通关奖励。'};this.onChange();return;}const b=this.adventure.state.battle,r=this.adventure.finishBattle(false,b?this.actionId('battle:claim',String(b.stage)):undefined);if(r.ok&&b?.result==='win'){const d=DUNGEONS[b.stage];this.receipt={title:'试 炼 成 功',subtitle:d.name+' · 第 '+b.round+' 回合',detail:r.value,rewards:[{icon:'stone',label:'灵石',value:d.stones},{icon:'herb',label:'灵草',value:d.herbs},{icon:'token',label:'招募令',value:2}],at:Date.now()};this.modal={title:'试炼成功',body:r.value};this.toast='';this.onChange();}else report(r,true);return;}
    if(action==='confirm-retreat'){this.modal=null;report(this.adventure.finishBattle(true),true);return;}
    if(action.startsWith('battle:')){
      const b=this.adventure.state.battle,previous=new Map([...(b?.friends??[]),...(b?.enemies??[])].map(f=>[f.id,f.hp]));
      const result=this.adventure.act(action.slice(7),this.battleTarget);
      if(!result.ok)report(result);else{const next=this.adventure.state.battle!;this.impactIds=[...next.friends,...next.enemies].filter(f=>f.hp!==(previous.get(f.id)??f.hp)).map(f=>f.id);this.damage=Object.fromEntries([...next.friends,...next.enemies].map(f=>[f.id,f.hp-(previous.get(f.id)??f.hp)]));this.impactAt=Date.now();this.lockUntil=this.impactAt+520;this.toast='';this.onChange();}return;
    }
    if(action.startsWith('alchemy:quantity:')){
      if(this.alchemy.state.job){this.showToast('本炉炼制结束并领取后才能调整数量。');return;}
      const next=this.alchemyQuantity+(action==='alchemy:quantity:plus'?1:-1);
      if(next<1||next>MAX_ALCHEMY_BATCH){this.showToast(`每炉可炼制 1 至 ${MAX_ALCHEMY_BATCH} 颗丹药。`);return;}
      if(next>this.alchemy.maxCraftable(this.recipeId)){this.showToast('材料不足，无法增加炼制数量。');return;}
      this.alchemyQuantity=next;this.changed('alchemy-quantity');return;
    }
    if(action.startsWith('recipe:')){
      if(this.alchemy.state.job){this.showToast('丹炉已有丹药，领取后可更换丹方。');return;}
      const id=action.slice(7);if(RECIPES.some(r=>r.id===id)){this.recipeId=id as RecipeId;this.alchemyQuantity=1;}this.changed('recipe');return;
    }
    if(action.startsWith('alchemist:')){
      if(this.alchemy.state.job){this.showToast('主炉期间不能更换弟子。');return;}
      const list=this.disciples.state.disciples,index=Math.max(0,list.findIndex(d=>d.id===this.alchemistId));
      this.alchemistId=list[(index+(action==='alchemist:next'?1:list.length-1))%list.length]?.id??'';this.changed('alchemist');return;
    }
    if(action==='alchemy-start'){
      if(this.adventure.notice||this.adventure.occupied(this.alchemistId)){this.showToast(this.adventure.notice||'该弟子正在探索或试炼，请选择空闲弟子。');return;}
      if(this.disciples.notice){this.showToast(this.disciples.notice);return;}
      const d=this.disciples.find(this.alchemistId),quantity=this.alchemyQuantity,error=this.alchemy.canStart(this.recipeId,d,quantity);
      if(error){this.showToast(error);return;}
      const r=RECIPES.find(r=>r.id===this.recipeId)!;
      const extras=Object.entries(r.materials).map(([id,count])=>`${materialName(id as MaterialId)} ${count*quantity}`).join(' · ');
      const chance=qualityChances(d!),duration=Math.round(r.seconds*1000/chance.speed)*quantity;
      this.toast='';this.modal={title:'开炉确认',body:`${d!.name} · ${r.name} · ${quantity}次尝试（非保底产量）\n成丹率 ${Math.round(chance.success*100)}%/次 · 总耗时 ${timeLabel(Math.ceil(duration/1000))}\n灵草 ${r.herbs*quantity}/${this.alchemy.state.herbs} · 灵石 ${r.stones*quantity}/${this.alchemy.state.stones}${extras?'\n'+extras:''}\n失败也消耗全部材料；完成后再领取所得`,alchemyConfirm:{recipeId:r.id,discipleId:d!.id,quantity}};this.onChange();return;
    }
    if(action==='alchemy-confirm' && this.modal && !this.modal.kind && this.modal.alchemyConfirm){
      if(this.adventure.occupied(this.modal.alchemyConfirm.discipleId)){this.modal=null;this.showToast('弟子已被派遣，请选择空闲弟子。');return;}
      const {recipeId,discipleId,quantity}=this.modal.alchemyConfirm;const result=this.alchemy.start(recipeId,this.disciples.find(discipleId),Date.now(),quantity,`alchemy:start:${this.alchemy.state.nextId}`);this.modal=null;
      this.clockNow=Date.now();if(result.ok){this.alchemyAt=this.clockNow;this.lockUntil=this.clockNow+850;this.toast='';this.onChange();}else this.showToast(result.message);return;
    }
    if(action==='alchemy-collect'){
      const result=this.alchemy.collect(Date.now(),this.alchemy.state.job?`alchemy:claim:${this.alchemy.state.job.id}`:undefined);this.clockNow=Date.now();
      if(!result.ok){this.showToast(result.message);return;}
      const outcome=result.value,breakdown=PILL_QUALITIES.filter(q=>outcome.counts[q]>0).map(q=>`${q} ×${outcome.counts[q]}`).join(' · ');if(outcome.quantity&&outcome.name==='聚气丹')this.advanceTutorial(3);
      this.receipt={title:outcome.quantity?'丹 成 入 匣':'丹 火 未 成',subtitle:`炼制 ${outcome.attempted} 颗 · 成丹 ${outcome.attempted-outcome.failed} · 未成 ${outcome.failed}`,detail:outcome.quantity?`${breakdown}${outcome.bonus?' · 炼丹奇才产量加倍':''} · 已收入丹匣`:'炉火未成，材料已消耗。',rewards:[{icon:'alchemy',label:outcome.name,value:outcome.quantity}],at:Date.now()};this.lockUntil=Date.now()+350;this.toast='';this.modal={title:outcome.quantity?'丹成入匣':'丹火未成',body:this.receipt.detail};this.onChange();return;
    }
    if(action==='alchemy:return'&&this.returnContext){const {discipleId:id,page}=this.returnContext;if(!this.disciples.find(id)){this.showToast('原弟子已不在宗门。');return;}try{this.world.setItem(RETURN_CONTEXT_KEY,'null');}catch{this.showToast('返回目标状态保存失败，请重试。');return;}this.receipt=null;this.modal=null;this.returnContext=null;this.screen=GameModule.DISCIPLE;this.selectedId='';this.breakthroughOpen=false;if(page==='GROWTH'){this.training=false;this.rogue.selected=id;this.rogue.menu='grow';this.rogue.growthOrigin=id;}else{this.trainingId=id;this.training=true;this.trainingRise=null;this.trainingAt=0;}this.pushPage(true);this.onChange();return;}
    if(action.startsWith('pill:')){
      const r=RECIPES.find(r=>r.id===action.slice(5));if(!r)return;
      const inv=this.alchemy.state.inventory[r.id];this.toast='';this.modal={title:r.name+' · 丹匣',body:PILL_QUALITIES.map(q=>`${q} ${inv[q]}`).join('   ')+'\n'+(r.id==='break'?'修行阁 → 大境界突破时选择一枚。':r.tag==='培养'?'弟子详情 → 使用丹药。':'秘境入场页 → 携带丹药。')+'\n'+r.subtitle};this.onChange();return;
    }
    if(action==='confirm-recruit' && this.modal?.kind==='recruit') {
      const result=this.disciples.recruit(this.recruitChoice,`recruit:${this.disciples.state.nextId}`);
      if(!result.ok){this.showToast(result.message);return;}
      this.advanceTutorial(1,result.value.id);this.revealAt=Date.now();this.lockUntil=this.revealAt+750;this.toast='';this.modal={kind:'result',id:result.value.id};this.onChange();return;
    }
    if(action==='recruit:roster'&&this.modal?.kind==='result'){this.modal=null;this.screen=GameModule.DISCIPLE;this.selectedId='';this.training=false;this.breakthroughOpen=false;this.toast='';this.onChange();return;}
    if(action==='recruit:again'&&this.modal?.kind==='result'){if(this.disciples.state.disciples.length>=RECRUIT_RULES.capacity){this.modal=null;this.screen=GameModule.DISCIPLE;this.selectedId='';this.showToast('名额已满，请管理弟子。');return;}if(this.disciples.state.tokens<RECRUIT_RULES.cost){this.modal=null;this.showToast('招募令不足，可通过游历和试炼获得。');return;}this.modal={kind:'recruit'};this.recruitChoice=0;this.onChange();return;}
    if(action==='view-recruited' && this.modal?.kind==='result') {
      this.trainingId=this.modal.id;this.trainingOriginId=this.modal.id;this.selectedId='';this.modal=null;this.screen=GameModule.DISCIPLE;this.training=true;this.breakthroughOpen=false;this.trainingAt=0;this.trainingRise=null;this.onChange();return;
    }
    if(action==='confirm-dismiss' && this.modal?.kind==='dismiss') {
      const result=this.rogue.store.dismissDisciple(this.modal.id,`disciple:dismiss:${this.modal.id}`);this.modal=null;
      if(result.ok){this.selectedId='';this.page=0;}
      this.showToast(result.ok?'弟子已离宗。':result.message);return;
    }
    if(action==='dismiss-unlock'&&this.modal?.kind==='dismiss'){
      const d=this.disciples.find(this.modal.id);if(!d?.locked)return;const result=this.disciples.toggleLock(d.id);this.showToast(result.ok?'已解除保护，请再次确认是否遣散。':result.message);return;
    }
    if(action==='roster'){this.selectedId='';this.training=false;this.breakthroughOpen=false;this.toast='';this.onChange();return;}
    if(action==='detail:technique'){
      const d=this.disciples.find(this.selectedId);if(!d)return;
      this.modal={title:d.name+' · 功法',body:`修行道途：${d.path}\n当前境界：${realmName(this.adventure.cultivation(d.id))}\n天赋：${d.talent}\n${TRAITS[d.trait].name}：${TRAITS[d.trait].description}`};
      this.toast='';this.onChange();return;
    }
    if(['detail:portrait','detail:biography','detail:more'].includes(action)){
      if(!this.disciples.find(this.selectedId))return;
      this.modal={kind:action==='detail:portrait'?'portrait':action==='detail:biography'?'biography':'options',id:this.selectedId};
      this.toast='';this.onChange();return;
    }
    if(action.startsWith('detail:')) {
      const id=action.slice(7);if(!this.disciples.find(id))return;
      this.advanceTutorial(1,id);
      this.equipmentSlot=null;this.selectedId=id;this.screen=GameModule.DISCIPLE;this.changed('detail');return;
    }
    if(action.startsWith('lock:')) {
      const result=this.disciples.toggleLock(action.slice(5));
      this.showToast(result.ok?(this.disciples.find(action.slice(5))!.locked?'已保护，避免误遣散。':'已解除保护。'):result.message);return;
    }
    if(action.startsWith('dismiss:')) {
      const d=this.disciples.find(action.slice(8));if(!d)return;
      const busy=this.disciples.dismissalGuard(d.id);if(busy){this.showToast(busy);return;}
      if(this.disciples.state.disciples.length<=1){this.showToast('宗门至少需要保留一名弟子。');return;}
      this.toast='';this.modal={kind:'dismiss',id:d.id};this.onChange();return;
    }
    if(action.startsWith('filter:')) {
      const filter=action.slice(7);if(filter!=='全部'&&!['空闲','忙碌','可突破','游历中'].includes(filter)&&!PATHS.includes(filter as typeof PATHS[number]))return;
      if(filter==='全部'||PATHS.includes(filter as typeof PATHS[number]))this.pathFilter=filter as RosterPathFilter;
      else this.stateFilter=this.stateFilter===filter?'全部':filter as RosterStateFilter;
      this.lastFilter=filter as RosterFilter;this.page=0;this.onChange();return;
    }
    if(action==='sort'){this.sort=SORTS[(SORTS.indexOf(this.sort)+1)%SORTS.length];this.page=0;this.onChange();return;}
    if(action.startsWith('page:')) {
      const max=Math.max(0,Math.ceil(this.visibleRoster().length/4)-1);
      this.page=Math.max(0,Math.min(max,this.page+(action==='page:next'?1:-1)));this.onChange();return;
    }
    if (action.startsWith('module:')) return this.openModule(action.split(':')[1] as GameModule);
    if (action.startsWith('nav:')) return this.openModule(action.split(':')[1] as GameModule, 'toast');
    if (action.startsWith('card:')) {
      const module = action.split(':')[1] as GameModule;
      if(NAV_MODULES.includes(module))return this.openModule(module);
      const m = MODULES[module];
      return this.showToast(`${m.system}将在阶段 ${m.phase} 开放`);
    }
    switch (action) {
      case 'resource': return this.showToast('资源获取：探索与试炼产出材料、招募令；宗门静修累积灵石和灵草。');
      case 'recruit': if(this.disciples.state.disciples.length>=RECRUIT_RULES.capacity){this.screen=GameModule.DISCIPLE;this.selectedId='';this.showToast('名额已满，请管理弟子。');return;}this.recruitChoice=0;this.revealAt=Date.now();this.toast='';this.modal = {kind:'recruit'}; break;
      case 'settings': this.modal = { title: '设置', body: '', settings: true }; break;
      case 'close': this.finishWelcome();this.modalGhostAt=Date.now();this.modalGhost=this.layout().filter(t=>t.id.startsWith('modal-')||t.id.startsWith('reward-')||t.id.startsWith('reveal-')||t.id.startsWith('candidate-')).map(t=>({...t,id:'closing-'+t.id,action:undefined,transition:{at:this.modalGhostAt,duration:UI.motion.modal,exit:true,scale:1}}));this.lockUntil=this.modalGhostAt+UI.motion.modal;this.receipt=null;this.artifactReveal=null;this.modal = null; break;
      case 'music': {const r=this.adventure.saveSettings(!this.music,this.sound);if(r.ok)this.music=!this.music;else this.showToast(r.message);break;}
      case 'sound': {const r=this.adventure.saveSettings(this.music,!this.sound);if(r.ok)this.sound=!this.sound;else this.showToast(r.message);break;}
      case 'guide': {
        const lines = ['掌门，宗门今日一切安好。', '掌门，山门外似乎有新的求道者。', '云海有信，仙途正长。'];
        if(this.screen!==GameModule.HOME)return this.showToast(lines[Math.floor(Math.random()*lines.length)]);
        this.bubble = lines[Math.floor(Math.random() * lines.length)];
        this.bubbleUntil = Date.now() + 3400; break;
      }
    }
    this.onChange();
  }
  tick(now: number, combatReady=true) {
    const previousNow=this.clockNow;
    this.clockNow=now;
    if(this.friends.available&&now-this.lastRankingSync>=2000&&!this.adventure.notice&&!this.disciples.notice&&!this.alchemy.notice){this.lastRankingSync=now;this.friends.sync(this.sectRanking(),now);}
    if(combatReady)this.rogue.tick(now,this.screen===GameModule.DUNGEON);else this.rogue.last=now;
    if(this.pendingScreen&&this.pageReady(this.pendingScreen))this.commitModule();
    if(this.lockUntil&&now>=this.lockUntil){this.lockUntil=0;this.onChange();}
    let changed = false;
    if(this.equipmentBreakthrough){
      const effect=this.equipmentBreakthrough;
      if(now>=effect.at+EQUIPMENT_BREAKTHROUGH_MS||this.screen!==GameModule.DISCIPLE||this.selectedId!==effect.discipleId||this.equipmentSlot!==effect.slot){this.equipmentBreakthrough=null;changed=true;}
      else if(equipmentBreakthroughPhase(effect.at,now)!==equipmentBreakthroughPhase(effect.at,previousNow))changed=true;
    }
    if(this.exploreSwitch&&now>=this.exploreSwitch.at+EXPLORE_SWITCH_MS){this.exploreSwitch=null;changed=true;}
    const effectState=[now-this.impactAt<700,this.receipt&&now-this.receipt.at<900,now-this.feedback.at<800].join('/');if(effectState!==this.lastEffectState){this.lastEffectState=effectState;changed=true;}
    if(this.modalGhost.length&&now>=this.modalGhostAt+UI.motion.modal){this.modalGhost=[];changed=true;}
    if(this.leaving.length&&now>=this.leaveAt+UI.motion.exit){this.leaving=[];changed=true;}
    if(this.trainingRise&&now>=this.trainingRise.at+1300){this.trainingRise=null;changed=true;}
    if(this.breakthroughResult&&now<this.breakthroughAt+BREAKTHROUGH_RITUAL_MS&&now-this.breakthroughPaintAt>=50){this.breakthroughPaintAt=now;changed=true;}
    if(this.breakthroughResult&&now>=this.breakthroughAt+BREAKTHROUGH_RITUAL_MS&&this.breakthroughRevealAt!==this.breakthroughAt){this.breakthroughRevealAt=this.breakthroughAt;changed=true;}
    const chances=this.adventure.explorationChances(now);
    const worldTime=`${this.screen===GameModule.HOME?Math.floor(now/60000):''}/${this.adventure.state.expedition&&[GameModule.HOME,GameModule.EXPLORATION].includes(this.screen)?Math.max(0,Math.ceil((this.adventure.state.expedition.endsAt-now)/1000)):''}/${this.screen===GameModule.EXPLORATION?chances.count+':'+Math.max(0,Math.ceil((chances.nextRecoveryAt-now)/1000)):''}`;
    if(worldTime!==this.lastWorldTime){this.lastWorldTime=worldTime;changed=true;}
    if(this.alchemy.state.job && !this.rogue.run && this.screen!==GameModule.DISCIPLE){
      const seconds=remainingSeconds(this.alchemy.state.job,now);
      if(seconds!==this.lastAlchemySecond){this.lastAlchemySecond=seconds;changed=true;}
    }else if(!this.alchemy.state.job)this.lastAlchemySecond=-1;
    if (this.toast && now >= this.toastUntil) { this.toast = ''; changed = true; }
    if (this.bubble && now >= this.bubbleUntil) { this.bubble = ''; changed = true; }
    if (changed) this.onChange();
  }
  layout(): Element[] {
    if(this.friendsOpen)return friendRankingView(this.friends,this.sectRanking(),this.height,this.top,this.bottom);
    if(this.rogue?.run){const items=this.rogue.layout(this.top,this.height-this.bottom,this.height);if(this.toast)items.push({id:'rogue-toast',kind:'panel',x:115,y:this.height*.72,w:520,h:68,fill:'#18383BEF',stroke:'#C7A45B',radius:12},{id:'rogue-toast-text',kind:'text',text:this.toast,x:128,y:this.height*.72,w:494,h:68,size:21,color:'#F7F3E8',align:'center'});return items;}
    // The ritual owns the frame: rendering the underlying training page here
    // doubled its draw calls and kept a full interactive navigation tree alive.
    if(this.breakthroughResult){const d=this.disciples.find(this.trainingId);return breakthroughOutcomeView(this.breakthroughResult,this.height,this.breakthroughAt,undefined,d?.name??'',this.top,this.height-this.bottom,Date.now());}
    if(this.journalOpen&&this.adventure.state.expedition){
      const job=this.adventure.state.expedition,mult=this.disciples.find(job.ids[0])?.trait==='fortune_child'?2:1;
      const journal=journalView(job,this.clockNow,this.height,this.top,this.bottom,mult);
      if(this.toast){
        const y=Math.min(this.height-this.bottom-120,this.height*.73);
        journal.push({id:'toast-panel',kind:'panel',x:115,y,w:520,h:64,fill:'#18383BF5',stroke:C.gold,radius:12,action:'blocked'},
          {id:'toast-text',kind:'text',text:this.toast,x:128,y:y+5,w:494,h:54,size:21,color:C.cream,font:'roster',align:'center'});
      }
      return this.applyExplorationScroll(journal);
    }
    if(this.modal&&this.receipt){if(this.receipt.title==='游 历 归 来')return this.applyExplorationScroll(exploreResultView(this.receipt,this.height,this.explorePortrait,this.top,this.bottom));if(this.receipt.title==='丹 成 入 匣'||this.receipt.title==='丹 火 未 成')return alchemyResultView(this.receipt,this.height,this.returnContext?this.disciples.find(this.returnContext.discipleId)?.name??'':'');}
    const e: Element[] = [];
    const add = (item: Element) => e.push(item);
    const panel = (id: string, x: number, y: number, w: number, h: number, fill = C.ink, action?: string, stroke = C.gold, radius = 12) => add({ id, kind: 'panel', x,y,w,h,fill,stroke,radius,action });
    const text = (id: string, value: string, x: number, y: number, w: number, h: number, size = 24, color = C.cream, align: 'left'|'center' = 'center') => add({ id, kind: 'text', text: value,x,y,w,h,size,color,align });
    const icon = (id: string, name: IconName, x: number, y: number, s: number, color = C.gold) => add({ id, kind: 'icon', icon:name,x,y,w:s,h:s,color });
    const H = this.height, top = this.top;
    const readyForBreakthrough=(id:string)=>{if(this.adventure.busy(id)||!readyToBreakthrough(this.adventure.cultivation(id))||!this.adventure.breakthroughTrial(id)?.cleared)return false;const cost=this.adventure.breakthroughCost(id);return this.alchemy.state.stones>=cost.stones&&this.alchemy.state.herbs>=cost.herbs;};
    if(this.modal!==this.renderedModal){this.renderedModal=this.modal;this.modalAt=Date.now();}
    const contentBottom = H - this.bottom;
    const returnName=this.returnContext?this.disciples.find(this.returnContext.discipleId)?.name:'',canReturn=!!returnName&&!this.alchemy.state.job&&this.alchemy.count(this.returnContext?.requiredRecipeId??'qi')>0;
    panel('back',0,0,750,H,'#B7CDD0',undefined,'#B7CDD0',0);
    panel('sky',0,0,750,top+155,'#AFC9D0',undefined,'#AFC9D0',0);
    if(this.screen===GameModule.HOME){
      const ranking=this.sectRanking();
      const job=this.alchemy.state.job,trip=this.adventure.state.expedition;
      const alchemySeconds=job?remainingSeconds(job,this.clockNow):0;
      const alchemyReady=!!job&&!alchemySeconds,exploreReady=!!trip&&this.clockNow>=trip.endsAt;
      const breakable=this.disciples.state.disciples.find(d=>readyForBreakthrough(d.id));
      const trialBlocked=this.disciples.state.disciples.find(d=>!this.adventure.busy(d.id)&&readyToBreakthrough(this.adventure.cultivation(d.id))&&!this.adventure.breakthroughTrial(d.id)?.cleared);
      const guideDisciple=this.disciples.find(this.tutorialDiscipleId)??this.disciples.state.disciples[this.disciples.state.disciples.length-1];
      const guideAction=this.tutorialStage===0?'nav:disciple':this.tutorialStage===1?'nav:exploration':this.tutorialStage===2?'nav:alchemy':guideDisciple&&(this.tutorialStage===3||this.tutorialStage===4)?'cultivate:'+guideDisciple.id:'';
      const guideLabel=this.tutorialStage===0?'第一步 · 认识弟子与分工':this.tutorialStage===1?'下一步 · 派弟子游历':this.tutorialStage===2?'下一步 · 炼制聚气丹':this.tutorialStage===3?'下一步 · 培养'+guideDisciple.name:'继续培养'+guideDisciple?.name+'至突破';
      const nextAction=alchemyReady?'nav:alchemy':exploreReady?'nav:exploration':breakable?'breakthrough:'+breakable.id:canReturn?'alchemy:return':trialBlocked?'breakthrough:'+trialBlocked.id:guideAction;
      const nextLabel=alchemyReady?'丹炉已完成 · 前往领取':exploreReady?'游历归来 · 前往领取':breakable?breakable.name+'可突破 · 前往':canReturn?'返回'+returnName+'培养':trialBlocked?'突破前 · 通关'+this.adventure.breakthroughTrial(trialBlocked.id)!.name:guideLabel;
      e.push(...homePresentation({
        height:H,top,bottom:this.bottom,sectName:DATA.sectName,
        sectRealm:REALM_NAMES[ranking.realm],
        combatPower:ranking.power,
        stones:this.alchemy.state.stones,herbs:this.alchemy.state.herbs,tokens:this.disciples.state.tokens,
        disciples:this.disciples.state.disciples.length,capacity:RECRUIT_RULES.capacity,recruitCost:RECRUIT_RULES.cost,
        alchemyStatus:job?(alchemyReady?'丹成 · 待领取':timeLabel(alchemySeconds)):'丹炉空闲',
        explorationStatus:trip?(exploreReady?'归来 · 待领取':timeLabel(Math.ceil((trip.endsAt-this.clockNow)/1000))):'机会 '+this.adventure.explorationChances(this.clockNow).count+'/'+MAX_EXPLORATION_CHANCES,
        income:incomeLabel(this.adventure,this.clockNow),breakthroughReady:!!breakable,alchemyReady,explorationReady:exploreReady,
        next:nextAction?{label:nextLabel,action:nextAction}:undefined,
      }));
    }
    if(this.screen!==GameModule.HOME) {
      const landscapeModule=this.screen===GameModule.ALCHEMY||this.screen===GameModule.EXPLORATION||this.screen===GameModule.DUNGEON&&!this.rogue.run&&this.rogue.menu!=='grow';
      if(this.screen===GameModule.DUNGEON&&!this.rogue.run&&this.rogue.menu==='setup')e.push(...roguePreparationShell(top,H));
      else if(landscapeModule){
        const title=this.screen===GameModule.ALCHEMY?'炼丹房':this.screen===GameModule.EXPLORATION?'山河游历':this.rogue.menu==='disciples'?'出战弟子':this.rogue.menu==='artifacts'?'宗门法宝':this.rogue.menu==='pills'?'秘境行囊':'秘境试炼';
        e.push(...(this.screen===GameModule.EXPLORATION?explorationShell(top,H,this.alchemy.state.stones,this.alchemy.state.herbs,this.adventure.state.expedition?.map??this.exploreMap,this.alchemy.state.materials.spirit_crystal,this.adventure.state.expedition?undefined:contentBottom,this.adventure.explorationChances(this.clockNow),this.clockNow,this.explorationSharing,!!this.explorationShareClaim):moduleShell(title,top,H,this.alchemy.state.stones,this.alchemy.state.herbs,this.screen===GameModule.DUNGEON&&this.rogue.menu!=='setup'?'rogue:back':'nav:home')));
      }
      if(this.screen===GameModule.DUNGEON)e.push(...this.rogue.layout(top,contentBottom,H));
      else if(this.training&&this.breakthroughOpen)e.push(...breakthroughPage(this.adventure,this.trainingId,top-52,H-this.bottom,this.breakthroughPill,H,contentBottom));
      else if(this.training||this.screen===GameModule.EXPLORATION)e.push(...adventurePage(this.adventure,this.training?'training':this.screen,top-52,contentBottom,this.clockNow,this.exploreMap,this.dungeonStage,this.battleTarget,this.trainingId,this.impactIds,this.impactAt,this.exploreAt,this.trainingFeedbackId===this.trainingId?this.trainingAt:0,this.trainingFeedbackId===this.trainingId?this.trainingRise:null,this.trainingXpFrom,this.trainingProgressFrom,H,contentBottom));
      else if(this.screen===GameModule.DISCIPLE&&this.rogue.menu==='grow'&&this.rogue.growthOrigin)e.push(...this.rogue.layout(top,H-this.bottom,H));
      else if(this.screen===GameModule.DISCIPLE&&this.equipmentSlot&&this.disciples.find(this.selectedId)){
        const d=this.disciples.find(this.selectedId)!;
        e.push(...approvedEquipment(d,H,this.detailInfo()!,this.equipmentSlot,contentBottom,top));
        if(this.equipmentBreakthrough?.discipleId===d.id&&this.equipmentBreakthrough.slot===this.equipmentSlot)e.push(...equipmentBreakthroughView(this.equipmentBreakthrough,d,H,contentBottom,top));
      }
      else if(this.screen===GameModule.DISCIPLE)e.push(...disciplePage(this.disciples.state.disciples,this.selectedId?top:top-52,contentBottom,this.filter,this.sort,this.page,this.disciples.find(this.selectedId),this.detailInfo(),this.adventure.state.training,id=>this.adventure.activityState(id),H,this.pathFilter,this.stateFilter,Object.fromEntries(this.disciples.state.disciples.map(d=>[d.id,combatPower(this.rogue.store.snapshot(d.id))])),id=>!!this.adventure.breakthroughTrial(id)?.cleared));
      else {
        e.push(...alchemyPage(this.alchemy,this.disciples.state.disciples,this.recipeId,this.alchemistId,top-52,contentBottom,this.clockNow,this.recipePage,this.alchemyAt,this.alchemyQuantity));
        if(canReturn&&!this.alchemy.state.job){
          const main=e.find(item=>item.id==='alchemy-main'),label=e.find(item=>item.id==='alchemy-main-label');
          if(main&&label){
            const previousX=main.x,ratio=314/main.w;
            for(const part of e.filter(item=>item.id==='alchemy-main'||item.id.startsWith('alchemy-main-'))){part.x=44+(part.x-previousX)*ratio;part.w*=ratio;}
            main.action='alchemy:return';label.x=44;label.w=314;label.size=21;label.text='返回'+returnName+'培养';
            e.push({id:'alchemy-continue',kind:'panel',x:391,y:main.y,w:314,h:main.h,fill:'#A98147',stroke:'#E7CE93',radius:10,action:'alchemy-start'},{id:'alchemy-continue-label',kind:'text',x:391,y:main.y,w:314,h:main.h,text:'继续炼制',size:23,color:'#FFF6E2',align:'center'});
          }
        }
      }
    }
    const approvedDisciplePage=e.some(item=>item.id==='disciple-scene-bg');
    const landscapeModulePage=e.some(item=>item.id==='module-scene-bg');
    // These pages own the entire frame. Remove the covered home UI as well as
    // its invisible action targets before creating either browser or Cocos hits.
    if(approvedDisciplePage)e.splice(0,e.findIndex(item=>item.id==='disciple-scene-bg'));
    else if(landscapeModulePage)e.splice(0,e.findIndex(item=>item.id==='module-scene-bg'));
    if(approvedDisciplePage){
      const stone=e.find(item=>item.id==='page-resource-value-0'),pill=e.find(item=>item.id==='page-resource-value-1');
      if(stone)stone.text='灵石 '+this.alchemy.state.stones;
      if(pill)pill.text='聚气丹 '+this.alchemy.count('qi');
      const token=e.find(item=>item.id==='growth-token-value');
      if(token)token.text='招募令 '+this.disciples.state.tokens+'  +';
      const growthRealm=e.find(item=>item.id==='growth-realm');
      const grown=this.disciples.find(this.rogue.selected);
      if(growthRealm&&grown)growthRealm.text=realmName(this.adventure.cultivation(grown.id))+' · '+grown.path;
    }
    if(this.screen!==GameModule.HOME&&!this.selectedId&&!approvedDisciplePage&&!landscapeModulePage){
      panel('compact-top',16,top-8,718,this.training?82:96,this.training?'#18383BAA':'#18383BEF',undefined,C.gold,12);
      panel('compact-back',18,top-4,88,this.training?76:88,'#264E50BB',this.training?'training:back':this.screen===GameModule.DISCIPLE&&this.rogue.menu==='grow'&&this.rogue.growthOrigin?'rogue:back':'nav:home','#CBB677',10);text('compact-back-label','‹',18,top-4,88,this.training?76:88,42);
      text('compact-title',this.training?'修行阁':this.screen===GameModule.DISCIPLE&&this.rogue.menu==='grow'&&this.rogue.growthOrigin?'培养丹':MODULES[this.screen].name,114,top+7,188,58,34,C.cream,'left');
      const resources=this.training?[['灵石',this.alchemy.state.stones],['聚气丹',this.alchemy.count('qi')]]:this.screen===GameModule.DISCIPLE?[['招募令',this.disciples.state.tokens]]:[['灵石',this.alchemy.state.stones],['灵草',this.alchemy.state.herbs]];
      resources.forEach(([name,value],i)=>{text('compact-resource-'+i,name+' '+value,316+i*199,top+20,195,40,23,C.cream);});
    }
    if(this.leaving.length&&Date.now()<this.leaveAt+UI.motion.exit)e.push(...this.leaving);
    if(this.equipmentReturn&&[GameModule.EXPLORATION,GameModule.DUNGEON].includes(this.screen)&&!this.rogue.run){
      const back=e.find(item=>item.id==='module-back'&&item.action==='nav:home');if(back)back.action='equipment:return';
    }
    const groups:Record<string,string[]>={breakthrough:['training-portrait','training-level'],detail:['detail-art','combat-','artifact-slot-','detail-name'],recipe:['recipe-','material-'],alchemist:['alchemist-'],squad:['squad-'],formation:['formation-'],stage:['dungeon-']};
    for(const item of e)if(groups[this.feedback.kind]?.some(prefix=>item.id.startsWith(prefix)))item.transition={at:this.feedback.at,duration:480,dx:22,fade:true};
    if(this.screen===GameModule.EXPLORATION&&!this.training)animateExploreMap(e,this.exploreSwitch,this.clockNow);
    if(this.picker)e.push(...pickerView(this.picker,this.adventure,this.picker.kind==='alchemist'?this.alchemistId:this.picker.kind==='cultivation'?this.trainingId:this.adventure.state[this.picker.kind][this.picker.slot],H,this.recipeId,this.exploreMap));
    if(this.modal?.kind) {
      if(this.modal.kind==='recruit'||this.modal.kind==='result')e.push(...recruitPresentation(this.modal.kind==='result'?[this.disciples.find(this.modal.id)!]:this.disciples.candidates(),this.recruitChoice,H,this.modal.kind==='result',this.revealAt,this.disciples.state.tokens,this.disciples.state.disciples.length));
      else e.push(...discipleModal(this.modal,H,this.disciples.state.tokens,this.disciples.state.disciples.length,'id' in this.modal?this.disciples.find(this.modal.id):undefined,'id' in this.modal?this.adventure.cultivation(this.modal.id):undefined));
    } else if(this.modal&&this.receipt){e.push(...(this.receipt.title==='丹 成 入 匣'||this.receipt.title==='丹 火 未 成'?alchemyResultView(this.receipt,H,this.returnContext?this.disciples.find(this.returnContext.discipleId)?.name??'':''):rewardView(this.receipt,H)));if(this.artifactReveal)e.push(...artifactRevealView(this.artifactReveal,H,this.receipt.at));
    } else if(this.modal?.explorationRoute) {
      e.push(...explorationRouteDetail(this.modal.explorationRoute.map,this.modal.explorationRoute.route,H,top,this.bottom));
    } else if(this.modal?.guide) {
      e.push(...playerGuideView(this.modal.guide,this.guideContext(),H,top,this.bottom));
    } else if(this.modal) {
      panel('modal-scrim',0,0,750,H,'#0D2329B8','blocked','#0D232900',0);
      const modalHeight=410,y=(H-modalHeight)/2;
      panel('modal-panel',65,y,620,modalHeight,C.paper,'blocked',C.gold,18);
      text('modal-ornament','—  ✦  —',215,y+20,320,32,20,C.darkGold);
      text('modal-title',this.modal.title,95,y+58,560,52,34,C.ink);
      if(this.modal.settings) {
        ['音乐','音效'].forEach((label,i)=>{
          const on=i===0?this.music:this.sound;
          text(`toggle-label-${i}`,label,140,y+142+i*70,140,48,27,C.text,'left');
          panel(`toggle-${i}`,429,y+142+i*70,140,46,on?C.jade:'#88918B',i===0?'music':'sound',C.gold,23);
          text(`toggle-value-${i}`,on?'开':'关',429,y+142+i*70,140,46,25,C.paper);
        });
      } else text('modal-body',this.modal.body,95,y+132,560,132,25,C.text);
      if(this.modal.title==='离开试炼？'){panel('modal-cancel',90,y+310,260,78,C.jade,'close');text('modal-cancel-text','继续试炼',90,y+310,260,78,26);panel('modal-confirm',399,y+310,260,78,'#803E3D','confirm-retreat');text('modal-confirm-text','确认离开',399,y+310,260,78,26);}
      else if(this.modal.alchemyConfirm){
        panel('modal-close',96,y+310,255,64,'#7D9688','close',C.gold,10);text('modal-close-text','暂不开炉',96,y+310,255,64,26);
        panel('modal-confirm',395,y+310,255,64,C.jade,'alchemy-confirm',C.gold,10);text('modal-confirm-text','确认开炉',395,y+310,255,64,26);
      }else{
        panel('modal-close',227,y+modalHeight-100,296,64,C.jade,'close',C.gold,10);
        text('modal-close-text',this.modal.settings?'关闭':'知道了',227,y+modalHeight-100,296,64,27);
      }
    }
    if(this.pendingScreen){panel('page-loading-scrim',0,0,750,H,'#102D35B8','blocked','#FFFFFF00',0);panel('page-loading-card',109,H/2-115,532,230,'#203E40','blocked','#D4BA7E',18);text('page-loading-title','画 卷 载 入 中',136,H/2-90,478,60,32,'#F5DEAA');text('page-loading-note','资源就绪后自动进入',138,H/2-25,474,39,21,'#D5E1D3');panel('page-loading-cancel',138,H/2+39,220,58,'#426362','page:cancel','#A4B2A0',9);text('page-loading-cancel-label','返回',138,H/2+39,220,58,23);panel('page-loading-retry',391,H/2+39,220,58,'#A78342','page:retry','#E1C78E',9);text('page-loading-retry-label','重试加载',391,H/2+39,220,58,23);}
    if(this.receipt&&Date.now()-this.receipt.at<900){this.receipt.rewards.forEach((r,i)=>e.push({id:'reward-flight-'+i,kind:'icon',icon:r.icon,x:420+i*75,y:top+25,w:36,h:36,color:'#FFE29A',transition:{at:this.receipt!.at+150,duration:650,dx:-100+i*20,dy:H*.4,scale:1.3}}));}
    if(this.toast) {
      const y=contentBottom-105,w=Math.min(520,750*.7),x=(750-w)/2;
      panel('toast-panel',x,y,w,64,'#18383BF5','blocked',C.gold,12);
      text('toast-text',this.toast,x+13,y+5,w-26,54,21,C.cream);
    }
    if(this.screen===GameModule.DUNGEON&&Date.now()-this.impactAt<700){for(const [id,delta] of Object.entries(this.damage)){if(!delta)continue;const sprite=e.find(t=>t.id==='unit-figure-'+id);if(sprite){e.push({id:'damage-'+id,kind:'text',text:(delta>0?'+':'')+delta,x:sprite.x,y:sprite.y-9,w:sprite.w,h:48,size:34,color:delta>0?'#A3F0AE':'#FFE1A0',align:'center',transition:{at:this.impactAt,duration:700,dy:34}});sprite.transition={at:this.impactAt,duration:340,dx:delta<0?12:0};}}}
    const values=[this.alchemy.state.stones,this.alchemy.state.herbs,this.disciples.state.tokens];
    if(values.some((v,i)=>v!==this.resourcePrevious[i])){this.resourceFrom=this.resourcePrevious[0]?this.resourcePrevious:values;this.resourcePrevious=values;this.resourceAt=Date.now();}
    values.forEach((value,i)=>{const el=e.find(t=>t.id==='resource-value-'+i);if(el)el.counter={from:this.resourceFrom[i],to:value,at:this.resourceAt,duration:400};});
    const main=e.find(t=>t.id==='alchemy-main');if(main&&this.alchemy.state.job&&remainingSeconds(this.alchemy.state.job,this.clockNow)>0)main.disabled=true;
    if(this.feedback.kind==='breakthrough'&&Date.now()-this.feedback.at<800)e.push({id:'breakthrough-light',kind:'panel',x:42,y:top+230,w:650,h:340,fill:'#E0E7A655',radius:100,motion:'impact',effectAt:this.feedback.at,opacity:.5});
    if(!this.training)e.filter(t=>t.id.startsWith('compact-resource-')).forEach((item,i)=>{const index=this.screen===GameModule.DISCIPLE?2:i;item.counter={from:this.resourceFrom[index],to:values[index],at:this.resourceAt,duration:400,prefix:(index===0?'灵石 ':index===1?'灵草 ':'招募令 ')};});
    for(const item of e)if(item.id.startsWith('modal-')&&!item.transition)item.transition={at:this.modalAt,duration:180,fade:true,scale:.94,originX:375,originY:H/2};
    if(Date.now()-this.modalGhostAt<UI.motion.modal)e.push(...this.modalGhost);
    return this.applyExplorationScroll(polishUI(e,this.screen,top,H,contentBottom,this.enterAt,Date.now()<this.lockUntil,this.transitionMode));
  }
}
