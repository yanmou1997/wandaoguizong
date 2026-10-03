import {Disciple} from './DiscipleData';
import {DetailInfo} from './DisciplePresentation';
import {Element} from '../ui/HomeView';
import {formalDossier} from './FormalDossier';

export function discipleArt(d:Disciple):'discipleFemale'|'discipleMale'|'discipleFemaleV2'|'discipleMaleV2'{const index=d.order%4;return index===0?'discipleFemaleV2':index===1?'discipleMale':index===2?'discipleFemale':'discipleMaleV2';}
export function discipleDossier(d:Disciple,top:number,bottom:number,info?:DetailInfo,height=bottom+32):Element[]{return formalDossier(d,top,bottom,info,height);}
