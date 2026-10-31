import {Element} from './HomeView';
import {Disciple} from '../disciple/DiscipleData';
import {AlchemyStore} from '../alchemy/AlchemyStore';
import {RecipeId} from '../alchemy/AlchemyData';
import {AdventureStore} from '../progression/AdventureStore';
import {formalAlchemy,formalExplore} from './FormalOutgame';
export function paintedAlchemy(store:AlchemyStore,disciples:Disciple[],selectedRecipe:RecipeId,selectedId:string,top:number,bottom:number,now:number,recipePage=0,alchemyAt=0,selectedQuantity=1):Element[]{
 return formalAlchemy(store,disciples,selectedRecipe,selectedId,top,bottom,now,recipePage,alchemyAt,selectedQuantity);
}
export function paintedExplore(store:AdventureStore,top:number,bottom:number,now:number,map:number,exploreAt=0){
 return formalExplore(store,top,bottom,now,map,exploreAt);
}
