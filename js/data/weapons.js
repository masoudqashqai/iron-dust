// Distances in world pixels, times in seconds, spread in degrees (full fan).
// The two approved signature sprites and their effects stay in the art manifest.
export const categories = ['D', 'M', 'S', 'E'];
const definitions = {
  'id-01': {
    D: { id:'gatling', upgrade:{ roundsPerSecond:16, flashScale:1.2, kick:1 } },
    M: {
      id:'hmg', name:'Heavy Machine Gun', size:[74,29], grip:[19,3], muzzle:[73,12],
      damage:3, roundsPerSecond:5, projectileSpeed:1050, flashFps:40, kick:2,
      upgrade:{ penetration:1, flashScale:1.12 },
    },
    S: {
      id:'heavy-shotgun', name:'Heavy Shotgun', size:[66,26], grip:[17,3], muzzle:[65,13],
      damage:1, roundsPerSecond:2, projectileSpeed:760, flashFps:32, kick:3,
      pellets:7, spread:32, range:244,
      upgrade:{ pellets:9, spread:34, range:270, flashScale:1.12 },
    },
    E: {
      id:'rocket', name:'Rocket Launcher', size:[72,27], grip:[18,3], muzzle:[71,15],
      damage:7, roundsPerSecond:1.5, projectileSpeed:420, flashFps:30, kick:3,
      radius:88, splash:5, lifetime:3,
      upgrade:{ damage:9, radius:106, flashScale:1.12 },
    },
  },
  'black-lotus': {
    D: { id:'magnum', upgrade:{ damage:3, flashScale:1.15, kick:1 } },
    M: {
      id:'smg', name:'Compact SMG', size:[29,17], grip:[6,9], muzzle:[28,5],
      damage:1, roundsPerSecond:15, projectileSpeed:800, flashFps:60, kick:1,
      spread:5, upgrade:{ roundsPerSecond:18, spread:3, flashScale:1.1 },
    },
    S: {
      id:'sawed-off', name:'Sawed-off Shotgun', size:[30,13], grip:[5,9], muzzle:[29,5],
      damage:2, roundsPerSecond:2, projectileSpeed:650, flashFps:35, kick:2,
      pellets:4, spread:25, range:174,
      upgrade:{ pellets:6, range:194, flashScale:1.1 },
    },
    E: {
      id:'grenade', name:'Grenade Launcher', size:[32,16], grip:[6,10], muzzle:[31,6],
      damage:6, roundsPerSecond:1.5, projectileSpeed:360, flashFps:33, kick:2,
      radius:80, splash:5, gravity:330, lifetime:3.2,
      upgrade:{ damage:8, radius:96, flashScale:1.12 },
    },
  },
};

function build(hero, category, level) {
  const { upgrade, ...base } = definitions[hero.id][category];
  const { id } = base;
  const sprite = 'assets/weapons/' + id;
  const art = category === 'D'
    ? { ...hero.weapon, trim:level === 2 ? sprite + '-trim.png' : null }
    : { path:sprite + (level === 2 ? '-2' : '') + '.png',
        flash:{ path:'assets/effects/' + id + '-flash.png', frameSize:[40,30], count:3, anchor:[3,15] } };
  const stats = {
    character:hero.id, category, level, pellets:1, spread:0, range:0, lifetime:2.5,
    airDown:hero.id==='id-01' && category!=='D' ? 'airHeavy' : 'airDown',
    fingers:hero.id==='black-lotus' && category!=='D' ? 'assets/characters/black-lotus/grip.png' : null,
    gravity:0, penetration:0, radius:0, splash:0, kick:0, flashScale:1,
    ...art, ...base, ...(level === 2 ? upgrade : {}),
  };
  if (stats.range) stats.lifetime = stats.range / stats.projectileSpeed;
  stats.projectile = Object.freeze({ kind:id, ...art.projectile });
  return Object.freeze(stats);
}

// Cache by manifest entry. Actors only change their selection. In-flight shots
// retain the same definition for their entire lifetime.
const cache = new WeakMap();
export function weaponFor(hero, category = 'D', level = 1) {
  if (!cache.has(hero)) {
    const slots = {};
    for (const key of categories) slots[key] = [build(hero,key,1), build(hero,key,2)];
    cache.set(hero, slots);
  }
  const weapon = cache.get(hero)[category]?.[level-1];
  if (!weapon) throw new RangeError('Invalid weapon selection');
  return weapon;
}
