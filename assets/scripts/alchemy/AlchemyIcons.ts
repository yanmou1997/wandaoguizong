import {RecipeId} from './AlchemyData';
import {MaterialId} from './MaterialData';

/** One atlas keeps the item illustrations on a single texture for UI batching. */
export type AlchemyArtId = RecipeId | MaterialId | 'spirit_stone';
export const ALCHEMY_ICON_ORDER:AlchemyArtId[] = [
  'spirit_stone','spirit_fruit','spirit_ore','beast_core','spring_essence','breakthrough_jade',
  'qi','break','body','blood','heal','burst','ward','war','revive','return','heart',
];
export function alchemyIconCrop(id:AlchemyArtId){
  const index=ALCHEMY_ICON_ORDER.indexOf(id);
  if(index<0)throw new Error('Missing alchemy illustration: '+id);
  return {x:(index%4)/4,y:Math.floor(index/4)/5,w:.25,h:.2};
}
