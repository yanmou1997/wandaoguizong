export const MAX_EXPLORATION_CHANCES=5;
export const EXPLORATION_RECOVERY_MS=30*60*1000;

export interface ExplorationChances {count:number;nextRecoveryAt:number}
export const initialExplorationChances=():ExplorationChances=>({count:MAX_EXPLORATION_CHANCES,nextRecoveryAt:0});

/** Project recovery from a saved deadline; reads never move the deadline or write a save. */
export function recoveredExplorationChances(saved:ExplorationChances,now:number):ExplorationChances{
 if(saved.count===MAX_EXPLORATION_CHANCES||now<saved.nextRecoveryAt)return {...saved};
 const recovered=1+Math.floor((now-saved.nextRecoveryAt)/EXPLORATION_RECOVERY_MS);
 const count=Math.min(MAX_EXPLORATION_CHANCES,saved.count+recovered);
 return {count,nextRecoveryAt:count===MAX_EXPLORATION_CHANCES?0:saved.nextRecoveryAt+recovered*EXPLORATION_RECOVERY_MS};
}

export function validExplorationChances(value:ExplorationChances):boolean{
 return !!value&&Number.isSafeInteger(value.count)&&value.count>=0&&value.count<=MAX_EXPLORATION_CHANCES&&Number.isSafeInteger(value.nextRecoveryAt)&&
  (value.count===MAX_EXPLORATION_CHANCES?value.nextRecoveryAt===0:value.nextRecoveryAt>0);
}
