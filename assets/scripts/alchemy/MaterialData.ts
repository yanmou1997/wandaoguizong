/** Generic 灵草 remains the existing herb currency; these are distinct alchemy ingredients. */
export const MATERIALS=[
 {id:'spirit_fruit',name:'灵果',tag:'fruit'},
 {id:'spirit_ore',name:'灵矿',tag:'ore'},
 {id:'beast_core',name:'妖丹',tag:'beast'},
 {id:'spring_essence',name:'灵泉精华',tag:'spring'},
 {id:'breakthrough_jade',name:'破境玉髓',tag:'breakthrough'},
 {id:'spirit_crystal',name:'淬灵晶',tag:'equipment'},
] as const;
export type MaterialId=typeof MATERIALS[number]['id'];
export type MaterialStock=Record<MaterialId,number>;
export const emptyMaterials=():MaterialStock=>({spirit_fruit:0,spirit_ore:0,beast_core:0,spring_essence:0,breakthrough_jade:0,spirit_crystal:0});
export const materialName=(id:MaterialId)=>MATERIALS.find(m=>m.id===id)!.name;
