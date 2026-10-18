import type {DaoPath} from '../disciple/DiscipleData';
import type {TraitId} from '../disciple/TraitData';
import type {MajorRealm,RealmStage} from '../progression/RealmData';
import type {ArtifactQuality} from '../progression/ArtifactData';
/** Inventory changes never mutate a run already in progress. */
export interface CombatSnapshot {discipleId:string;name:string;path:DaoPath;majorRealm:MajorRealm;stage?:RealmStage;talent:number;maxHp:number;attack:number;defense:number;moveSpeed:number;artifactId:string|null;artifactQuality:ArtifactQuality|null;traitId:TraitId;permanentAttackBonus:number;permanentHpBonus:number;equipmentHpBonus?:number;equipmentAttackBonus?:number;luck:number;damageTaken:number;rareDrop:number}
