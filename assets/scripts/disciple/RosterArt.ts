/** Shared disciple artwork. UI text and gameplay values remain live. */
export const ROSTER_ART = {
  powerFlame: 'ui/power-flame-b',
  powerGlyphs: 'fonts/power-gold',
  cultivationOrnaments: 'ui/cultivation/ornaments',
  rosterTalent: 'ui/roster/talent',
  rosterAlchemy: 'ui/roster/alchemy',
  rosterFortune: 'ui/roster/fortune',
  rosterFrame: 'ui/roster/card-frame',
  rosterRecruit: 'ui/roster/recruit',
  rosterHeader: 'ui/roster/header',
  rosterJade: 'ui/roster/jade-control',
  rosterPaper: 'ui/roster/paper-control',
} as const;
export type RosterArtName = keyof typeof ROSTER_ART;
