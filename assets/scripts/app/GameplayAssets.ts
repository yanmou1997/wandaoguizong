import {DISCIPLE_PORTRAITS,disciplePortrait} from '../disciple/DiscipleAppearance';
import {ROSTER_ART} from '../disciple/RosterArt';
import type {HomeController} from '../home/HomeController';
import type {Element} from '../ui/HomeView';
export const GAMEPLAY_ASSETS:Record<string,{path:string;name:string}[]> = {
      'art-home':[
        {path:'backgrounds/sect-home-v2/spriteFrame',name:'sect'},
        {path:'backgrounds/disciple-landscape/texture',name:'discipleLandscape'},
        {path:'backgrounds/breakthrough-ceremony/texture',name:'breakthroughCeremony'},
        {path:'character/breakthrough-cultivator/texture',name:'breakthroughCultivator'},
        {path:'ui/paper/spriteFrame',name:'uiPaper'},
        {path:'ui/jade/spriteFrame',name:'uiJade'},
        {path:'ui/gold/spriteFrame',name:'uiGold'},
        {path:'ui/home-header-v3/spriteFrame',name:'homeHeader'},
        {path:'ui/recruit-plaque-v3/spriteFrame',name:'recruitPlaque'},
        {path:'ui/friend-ranking-atlas-v1/texture',name:'friendRankingAtlas'},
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

export const HOME_ASSETS=['sect','powerFlame','homeHeader','recruitPlaque','disciplePortrait1','alchemyItems','spiritHerb','uiPaper','uiJade','uiGold'];
const REGIONS=['explorationQingyun','explorationForest','explorationRuins','explorationAbyss','explorationMoonwood','explorationAncientArray','explorationThunderSea','explorationHeavenGate'];
const ARENAS=['trialScene','blackWindArena','chixiaoArena','moonForest','chixiaCavern','ninefoldArena','thunderAbyssArena','guixuGateArena'];
const COMBAT:Record<string,string[]>={
 qi_refining:['arenaGround'],
 foundation:['blackWindArena','windTiger','vfxTigerClaw','vfxTigerRoar'],
 golden_core:['chixiaoArena','chixiaoDragon','vfxDragonFlame','vfxDragonOrb'],
 nascent_soul:['moonForest','moonFoxAtlas','moonSpirit'],
 spirit_transformation:['chixiaCavern','boneEmperor','lavaHound','infernalGuard','vfxBoneSpikes','vfxBoneLantern','vfxLavaFissure'],
 integration:['ninefoldArena','tianshuGolem','astralSentinel','voidHound','vfxAncientLightning','vfxAncientCurse','vfxAncientArray'],
 tribulation:['thunderAbyssArena','heavenlyThunderKun','astralSentinel','voidHound','vfxThunderStrike','vfxThunderVortex','vfxThunderWave'],
 mahayana:['guixuGateArena','formlessLord','formlessLordRage','astralSentinel','voidHound','vfxCelestialSword','vfxCelestialWheel','vfxVoidCorruption'],
};
/** Warm only the selected page/encounter. Exact visible elements cover dialogs and new recruits. */
export function moduleAssets(module:string,model:HomeController):string[]{
 if(module==='home')return [...HOME_ASSETS];
 const names=['discipleLandscape','rosterRecruit','rosterJade','alchemyItems','equipmentAtlas',...model.disciples.state.disciples.map(disciplePortrait)];
 if(module==='disciple')names.push(...Object.keys(ROSTER_ART),'breakthroughCeremony','breakthroughCultivator','artifactAtlas');
 if(module==='alchemy')names.push('furnaceScene');
 if(module==='exploration')names.push(REGIONS[model.exploreMap]??REGIONS[0],'explorationOrnaments','explorationArtifacts','artifactAtlas',...model.disciples.state.disciples.map(d=>disciplePortrait(d).replace('disciplePortrait','explorePortrait')));
 if(module==='dungeon')names.push('trialScene','rosterHeader','explorationOrnaments','explorationRuins','spriteAtlas','enemyAtlas','combatInkAtlas','battleCalligraphy','healingLotus','artifactAtlas',...ARENAS.slice(model.rogue.dungeonCarouselStart,model.rogue.dungeonCarouselStart+4),...(COMBAT[model.rogue.run?.dungeonId??model.rogue.selectedDungeon]??[]));
 return Array.from(new Set(names));
}
export function visibleAssets(items:Element[]):string[]{
 const names=new Set<string>();for(const item of items){if(item.image)names.add(item.image);if(item.kind==='icon'&&item.icon==='stone')names.add('alchemyItems');if(item.kind==='icon'&&item.icon==='herb')names.add('spiritHerb');if(item.skin)names.add('ui'+item.skin[0].toUpperCase()+item.skin.slice(1));}return Array.from(names);
}
