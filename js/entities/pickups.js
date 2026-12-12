import { categories } from '../data/weapons.js';

export const recovery = ['H','1UP'];

function collect(actor, { x, y, category }) {
  if (recovery.includes(category)) {
    const health = category === 'H';
    const amount = health ? actor.vitals.heal() : actor.vitals.extraLife();
    if (!amount) return null;
    return { type:health ? 'healed' : 'extraLife', actor, x, y, category, amount };
  }
  const same = actor.category === category;
  const type = !same ? 'equipped' : actor.level === 1 ? 'upgraded' : 'max';
  if (type !== 'max') actor.equip(category, same ? 2 : 1);
  return { type, actor, x, y, category, level:actor.level };
}

// Coordinates mark the bottom center of the collectible. A delay of zero
// consumes a drop permanently. The sandbox opts into replenishing supplies.
export class PickupField {
  constructor(world) {
    this.world = world;
    this.items = [];
  }
  spawn(category, x, y, { respawn = 0, gravity = 800 } = {}) {
    if (!categories.includes(category) && !recovery.includes(category)) throw new RangeError('Invalid pickup category');
    const item = { category, x, y, gravity, respawn, vy:0, wait:0, support:null };
    this.items.push(item);
    return item;
  }
  settle(item, dt) {
    if (item.support) return;
    const { x, y, gravity } = item;
    const next = y + item.vy * dt + gravity * dt * dt / 2;
    let surface = this.world.ground;
    for (const p of this.world.platforms) {
      if (x >= p.x && x < p.x + p.width && y <= p.y && p.y < surface.y) surface = p;
    }
    if (next >= surface.y) {
      item.support = surface;
      item.y = surface.y;
      item.vy = 0;
    } else {
      item.y = next;
      item.vy += gravity * dt;
    }
  }
  update(dt, actors, heroes) {
    const events = [];
    // Lowest player number wins a simultaneous overlap regardless of draw order.
    const players = actors.filter(a => a.player !== null && !a.preview && a.vitals.active)
      .sort((a,b) => a.player - b.player)
      .map(actor => ({ actor, box:actor.hitbox(heroes[actor.id]) }));
    this.items = this.items.filter(item => {
      this.settle(item, dt);
      item.wait -= dt;
      if (item.wait > 1e-9) return true;
      item.wait = 0;
      const { x, y } = item;
      for (const { actor, box } of players) {
        if (box.x >= x+14 || box.x+box.width <= x-14 || box.y >= y || box.y+box.height <= y-28) continue;
        const event = collect(actor,item);
        // A capped player leaves a recovery module available even on a tie.
        if (!event) continue;
        events.push(event);
        item.wait = item.respawn;
        return item.respawn > 0;
      }
      return true;
    });
    return events;
  }
}
