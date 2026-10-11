import {Disciple} from './DiscipleData';
import {DetailInfo} from './DisciplePresentation';
import {Element} from '../ui/HomeView';
import {formalDossier} from './FormalDossier';

export {disciplePortrait as discipleArt} from './DiscipleAppearance';
export function discipleDossier(d:Disciple,top:number,bottom:number,info?:DetailInfo,height=bottom+32):Element[]{return formalDossier(d,top,bottom,info,height);}
