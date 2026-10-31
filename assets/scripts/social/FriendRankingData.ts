import {MAJOR_REALMS,MajorRealm,REALM_NAMES,realmIndex} from '../progression/RealmData';

export const FRIEND_RANKING_KEY='qingyun.sectRanking.v1';
export const FRIEND_RANKING_CHANNEL='qingyun:friend-ranking:v1';
export interface SectRanking {realm:MajorRealm;power:number}
export interface StoredSectRanking extends SectRanking {version:1;wxgame:{score:number;update_time:number}}
export interface FriendRankingEntry extends StoredSectRanking {openid:string;nickname:string;avatarUrl:string}
export const sectRankingTitle=(realm:MajorRealm)=>REALM_NAMES[realm]+'宗门';
export function validSectRanking(value:unknown):value is SectRanking{
 const data=value as SectRanking|undefined;
 return !!data&&MAJOR_REALMS.includes(data.realm)&&Number.isSafeInteger(data.power)&&data.power>=0;
}
export function serializeSectRanking(profile:SectRanking,now:number):string{
 if(!validSectRanking(profile)||!Number.isSafeInteger(now)||now<0)throw Error('宗门榜单数据无效');
 const value:StoredSectRanking={version:1,...profile,wxgame:{score:profile.power,update_time:Math.floor(now/1000)}};
 return JSON.stringify(value);
}
/** This parser runs inside the open data context, never sends friends' records back to the main context. */
export function readFriendRanking(records:unknown):FriendRankingEntry[]{
 if(!Array.isArray(records))return [];
 const users=new Map<string,FriendRankingEntry>();
 for(const record of records){
  if(!record||typeof record.openid!=='string'||!record.openid||!Array.isArray(record.KVDataList))continue;
  const raw=record.KVDataList.find((kv:{key?:unknown})=>kv?.key===FRIEND_RANKING_KEY)?.value;
  if(typeof raw!=='string'||raw.length>1024)continue;
  try{
   const value=JSON.parse(raw) as StoredSectRanking;
   if(value.version!==1||!validSectRanking(value)||value.wxgame?.score!==value.power||!Number.isSafeInteger(value.wxgame?.update_time)||value.wxgame.update_time<0)continue;
   const entry:FriendRankingEntry={...value,openid:record.openid,nickname:typeof record.nickname==='string'&&record.nickname.trim()?record.nickname.slice(0,80):'微信道友',avatarUrl:typeof record.avatarUrl==='string'?record.avatarUrl:''};
   const previous=users.get(entry.openid);if(!previous||previous.wxgame.update_time<entry.wxgame.update_time)users.set(entry.openid,entry);
  }catch{/* One old or malformed record cannot hide healthy friends. */}
 }
 return [...users.values()].sort((a,b)=>b.power-a.power||realmIndex(b.realm)-realmIndex(a.realm)||(a.openid<b.openid?-1:a.openid>b.openid?1:0));
}
