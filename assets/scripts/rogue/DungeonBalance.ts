import {EquipmentItem,equipmentPercent} from '../progression/EquipmentData';
import {MajorRealm,realmIndex,REALM_HP,REALM_ATTACK,REALM_DEFENSE} from '../progression/RealmData';

export type DungeonRealm=Exclude<MajorRealm,'immortal'>;
export interface DungeonBalance {
 recommendedEquipment:Readonly<EquipmentItem>;
 realmHpMultiplier:number;
 realmAtkMultiplier:number;
 bossHp:number;
}
interface BalanceTarget {
 equipment:Readonly<EquipmentItem>;
 normalHealth:number;
 bossAttackBudget:number;
 damagePressure:number;
}
/** Six equipment grades cover eight dungeons; the last grades also use level milestones.
 * Budgets include normal in-run upgrades and an ordinary realm-appropriate artifact.
 * Denser/ranged waves need less health per enemy; boss budgets account for their
 * individual mechanics and deadlines (including tiger clones and the final rage).
 */
const TARGETS:Record<DungeonRealm,BalanceTarget>={
 qi_refining:{equipment:{quality:'白',level:1},normalHealth:1/1.1,bossAttackBudget:70,damagePressure:.5},
 foundation:{equipment:{quality:'绿',level:1},normalHealth:.81,bossAttackBudget:65,damagePressure:.95},
 golden_core:{equipment:{quality:'蓝',level:1},normalHealth:.81,bossAttackBudget:146,damagePressure:.95},
 nascent_soul:{equipment:{quality:'紫',level:1},normalHealth:.70,bossAttackBudget:120,damagePressure:.8},
 spirit_transformation:{equipment:{quality:'金',level:1},normalHealth:.68,bossAttackBudget:110,damagePressure:.7},
 integration:{equipment:{quality:'金',level:10},normalHealth:.68,bossAttackBudget:146,damagePressure:.7},
 tribulation:{equipment:{quality:'红',level:1},normalHealth:.70,bossAttackBudget:240,damagePressure:.8},
 mahayana:{equipment:{quality:'红',level:10},normalHealth:.58,bossAttackBudget:190,damagePressure:.5},
};

/** Fixed encounter stats, calculated only from the dungeon's reference loadout.
 * Never pass the entering disciple here: better equipment, pills, talents and
 * cultivation must remain real advantages against the same enemies.
 */
export function dungeonBalance(realm:DungeonRealm):DungeonBalance {
 const target=TARGETS[realm],index=realmIndex(realm),bonus=equipmentPercent(target.equipment.quality,target.equipment.level)/100;
 const referenceAttack=REALM_ATTACK[index]*(1+bonus);
 const referenceHp=REALM_HP[index]*(1+5*bonus);
 return {
  recommendedEquipment:Object.freeze({...target.equipment}),
  realmHpMultiplier:referenceAttack/50*target.normalHealth,
  realmAtkMultiplier:referenceHp*(1+REALM_DEFENSE[index]/100)*target.damagePressure/500,
  bossHp:Math.round(referenceAttack*target.bossAttackBudget),
 };
}
