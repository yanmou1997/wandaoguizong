import type {DisciplePortrait} from '../disciple/DiscipleAppearance';
import type {RosterArtName} from '../disciple/RosterArt';
export type IconName = 'home' | 'disciple' | 'alchemy' | 'exploration' | 'dungeon' | 'stone' | 'herb' | 'token' | 'settings' | 'sword' | 'book' | 'heart' | 'shield' | 'gift' | 'scroll' | 'moon' | 'lotus' | 'meditate';
export type BossSkillArt='vfxTigerClaw'|'vfxTigerRoar'|'vfxDragonFlame'|'vfxDragonOrb'|'vfxBoneSpikes'|'vfxBoneLantern'|'vfxLavaFissure'|'vfxAncientLightning'|'vfxAncientCurse'|'vfxAncientArray'|'vfxThunderStrike'|'vfxThunderVortex'|'vfxThunderWave'|'vfxCelestialSword'|'vfxCelestialWheel'|'vfxVoidCorruption';
export interface Element {
  id: string; kind: 'panel' | 'text' | 'image' | 'icon' | 'cloud';
  x: number; y: number; w: number; h: number;
  /** Breakthrough page draw order; named Cocos parents mirror the visual layers. */
  layer?:'SceneBackground'|'Portrait'|'PortraitAmbientFX'|'ContentBackground'|'ContentText'|'FunctionalUI'|'Decoration'|'TransitionFX'|'SystemSafeArea';
  /** Fade the bottom of a portrait into the scene over this many design pixels. */
  fadeBottom?:number;
  /** A shared open-data canvas; friend records are never copied into the main model. */
  openData?:boolean;
  fill?: string; stroke?: string; radius?: number; text?: string;
  skin?:'paper'|'jade'|'gold';
  disabled?:boolean;hit?:{x:number;y:number;w:number;h:number};
  strokeWidth?:number;
  counter?:{from:number;to:number;at:number;duration:number;prefix?:string;suffix?:string};
  size?: number; color?: string; align?: 'left' | 'center';
  font?: 'brush' | 'serif' | 'roster' | 'fire' | 'power';
  bold?: boolean;
  /** Texture identifiers shared by the preview and Cocos renderers. */
  image?: 'friendRankingAtlas' | `explorePortrait${number}` | BossSkillArt | 'equipmentAtlas' | 'explorationOrnaments' | 'explorationArtifacts' | DisciplePortrait | RosterArtName | 'moonForest' | 'moonFoxAtlas' | 'moonSpirit' | 'blackWindArena' | 'windTiger' | 'chixiaoArena' | 'chixiaoDragon' | 'chixiaCavern' | 'boneEmperor' | 'ninefoldArena' | 'tianshuGolem' | 'thunderAbyssArena' | 'heavenlyThunderKun' | 'guixuGateArena' | 'formlessLord' | 'formlessLordRage' | 'astralSentinel' | 'voidHound' | 'lavaHound' | 'infernalGuard' | 'trialScene' | 'startupScene' | 'sect' | 'homeHeader' | 'recruitPlaque' | 'discipleLandscape' | 'breakthroughCeremony' | 'breakthroughCultivator' | 'artifactAtlas' | 'explorationQingyun' | 'explorationForest' | 'explorationRuins' | 'explorationAbyss' | 'explorationMoonwood' | 'explorationAncientArray' | 'explorationThunderSea' | 'explorationHeavenGate' | 'arenaGround' | 'spriteAtlas' | 'enemyAtlas' | 'combatInkAtlas' | 'battleCalligraphy' | 'healingLotus' | 'furnaceScene' | 'alchemyFlame' | 'alchemyItems'; icon?: IconName; action?: string;
  /** Camera moves only the artwork inside its fixed clipping viewport. */
  camera?:{at:number;duration:number;scale:number;dx:number;dy:number};
  crop?: { x:number; y:number; w:number; h:number };
  fit?: 'cover' | 'contain' | 'stretch';
  clip?:boolean;
  /** Absolute viewport shared by every layer of an exploration scroll. */
  clipArea?:{x:number;y:number;w:number;h:number};
  scrollContent?:boolean;
  /** Preserve a scrolling control's binding while its visible hit area is empty. */
  scrollAction?:string;
  scrollLayout?:{key:string;top:number;bottom:number;height:number;background?:{x:number;y:number;w:number;h:number}};
  clipShape?:'ellipse';
  /** Normalized image silhouette shared by Canvas and Cocos stencil masks. */
  clipPoints?:number[];
  points?: number[];
  /** Vertical jewel gradient, used with the six-sided action buttons. */
  gradient?: [string,string];
  lineHeight?: number;
  opacity?: number; motion?: 'cloud' | 'breath' | 'spark' | 'impact' | 'float' | 'flame' | 'journey';effectAt?:number;
  journey?: {startedAt:number;endsAt:number;points:{x:number;y:number}[]};
  /** Dynamic combat poses use the same clockwise screen-space angle in both renderers. */
  rotation?:number;flipX?:boolean;
  transition?:{at:number;duration:number;dx?:number;dy?:number;scale?:number;fade?:boolean;exit?:boolean;originX?:number;originY?:number};
}
export const COLORS = { ink: '#18383B', jade: '#2D6F68', pale: '#75A9A4', paper: '#F7F3E8', cream: '#F3E9D2', gold: '#C7A45B', darkGold: '#8D6E34', red: '#C7483E', text: '#293235' };
/** Small original line icons shared by both renderers; points in a 48 × 48 box. */
export function iconLines(name: IconName): number[][] {
  switch (name) {
    case 'home': return [[4,22,24,10,44,22,4,22],[8,20,8,17],[40,20,40,17],[13,25,13,39,35,39,35,25],[24,26,24,39],[8,43,40,43],[24,10,24,4]];
    case 'disciple': return [[18,7,30,7,32,16,24,22,16,16,18,7],[24,22,12,28,8,42,40,42,36,28,24,22],[17,26,24,37,31,26]];
    case 'alchemy': return [[11,20,37,20,35,34,30,40,18,40,13,34,11,20],[8,21,4,25,10,30],[40,21,44,25,38,30],[17,16,31,16,27,11,21,11,17,16],[24,10,24,5],[17,40,14,45],[31,40,34,45]];
    case 'exploration': return [[5,12,17,8,31,13,43,8,43,38,31,43,17,38,5,42,5,12],[17,8,17,38],[31,13,31,43],[21,24,26,19,28,26,23,31,21,24]];
    case 'dungeon': return [[9,5,35,34,39,31,43,35,35,43,31,39,34,35,5,9,9,5],[39,5,28,17],[43,9,32,20],[20,29,9,43,5,39,17,26]];
    case 'stone': return [[24,3,39,16,32,39,16,44,7,29,12,10,24,3],[12,10,27,17,39,16],[27,17,16,44],[7,29,27,17]];
    case 'herb': return [[24,44,24,20,32,7,42,5,40,18,24,28],[24,35,10,28,6,15,18,18,24,28],[24,20,17,9,20,3,28,10,24,20]];
    case 'token': return [[14,4,34,4,38,39,24,45,10,39,14,4],[18,12,30,12],[18,22,30,22],[24,15,24,34]];
    case 'settings': return [[24,3,30,9,39,9,39,18,45,24,39,30,39,39,30,39,24,45,18,39,9,39,9,30,3,24,9,18,9,9,18,9,24,3],[24,16,32,24,24,32,16,24,24,16]];
    case 'sword': return [[9,5,38,34,34,38,5,9,9,5],[39,5,10,34,14,38,43,9,39,5],[7,35,13,41],[35,41,41,35]];
    case 'book': return [[24,12,16,8,5,11,5,38,16,35,24,39,32,35,43,38,43,11,32,8,24,12,24,39],[10,16,17,14,21,16],[28,16,34,14,39,16]];
    case 'heart': return [[24,40,6,23,5,14,10,8,17,8,24,15,31,8,38,8,43,14,42,23,24,40]];
    case 'shield': return [[24,4,41,10,39,28,33,38,24,44,15,38,9,28,7,10,24,4],[24,7,24,40]];
    case 'gift': return [[7,20,41,20,41,41,7,41,7,20],[4,14,44,14,44,21,4,21,4,14],[24,15,24,41],[23,14,14,12,13,8,16,5,20,6,24,14],[25,14,34,12,35,8,32,5,28,6,24,14]];
    case 'scroll': return [[10,8,36,8,40,12,40,35,35,39,10,39,6,35,6,12,10,8],[13,17,33,17],[13,23,31,23],[13,29,29,29],[9,39,6,35,12,34],[36,39,40,35,34,34]];
    case 'moon': return [[31,5,22,8,16,15,15,23,19,31,27,35,36,33,42,27,39,37,30,42,21,42,13,37,8,29,7,20,10,12,18,6,31,5]];
    case 'lotus': return [[24,38,14,32,13,23,20,19,24,9,28,19,35,23,34,32,24,38],[24,36,7,30,4,22,14,25],[24,36,41,30,44,22,34,25],[8,40,40,40]];
    case 'meditate': return [[24,6,19,11,20,17,24,20,28,17,29,11,24,6],[18,22,12,29,18,33,24,29,30,33,36,29,30,22],[24,29,24,38],[9,39,39,39],[5,43,43,43]];
  }
}
