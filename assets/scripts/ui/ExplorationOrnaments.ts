/** Production alpha artwork. Crops are normalized to the 1254 × 1254 atlas. */
const crop=(x:number,y:number,w:number,h:number)=>({x:x/1254,y:y/1254,w:w/1254,h:h/1254});
export const EXPLORATION_ORNAMENTS={
 jadeButton:{crop:crop(0,31,635,229)},
 goldButton:{crop:crop(634,31,620,229)},
 scroll:{crop:crop(0,264,857,336)},
 pendant:{crop:crop(883,251,294,313)},
 ivoryCard:{crop:crop(154,600,406,400)},
 jadeCard:{crop:crop(675,600,420,400)},
 cloud:{crop:crop(0,1006,646,248)},
 altar:{crop:crop(650,1006,604,248)},
} as const;
