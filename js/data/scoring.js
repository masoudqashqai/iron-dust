// Base points follow the archetype even when a later stage reuses it.
export const scoreRules = {
  version:'2.6.7', stages:3,
  enemies:{ A:100, B:200, C:300, D:400, E:500, F:600 },
  bosses:{
    crusher:{ points:2000, finalPhase:1 },
    behemoth:{ points:3500, finalPhase:1 },
    doomsday:{ points:5000, finalPhase:2 },
  },
  multipliers:[1,1.5,2,3],
  bonuses:{ deathless:2000, life:1000, campaign:5000 },
  sources:{ practice:['training','developer'], campaign:['campaign'] },
  round:Math.round, // Nearest whole point, with positive halves rounded up.
};
