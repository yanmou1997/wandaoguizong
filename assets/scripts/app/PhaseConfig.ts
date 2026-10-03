export enum GameModule {
  HOME = 'home', DISCIPLE = 'disciple', ALCHEMY = 'alchemy',
  EXPLORATION = 'exploration', DUNGEON = 'dungeon',
}
export const MODULES = {
  [GameModule.HOME]: { name: '宗门', system: '宗门', phase: 1 },
  [GameModule.DISCIPLE]: { name: '弟子', system: '弟子系统', phase: 2 },
  [GameModule.ALCHEMY]: { name: '炼丹', system: '炼丹系统', phase: 3 },
  [GameModule.EXPLORATION]: { name: '探索', system: '探索系统', phase: 4 },
  [GameModule.DUNGEON]: { name: '副本', system: '青云山外秘境', phase: 5 },
};
export const NAV_MODULES = Object.values(GameModule);

