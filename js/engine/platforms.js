// A fighter owns its contact and drop state. Surfaces are shared, static geometry.
export const ground = y => ({ kind:'ground', y });
export const oneWay = (x,y,width) => ({ kind:'oneWay', x,y,width });
export const solid = (x,y,width,height) => ({ kind:'solid', x,y,width,height });

export function dropThrough(actor) {
  actor.ignored = actor.support;
  actor.support = null;
  actor.vy = 90;
  actor.grace = actor.jumpBuffer = actor.duckDepth = 0;
}

function overlaps(p,x,halfWidth) {
  if (p.kind === 'ground') return true;
  if (p.kind === 'solid') return x+halfWidth > p.x && x-halfWidth < p.x+p.width;
  // Preserve the five-pixel foot allowance on thin decks.
  return x >= p.x-5 && x <= p.x+p.width+5;
}

export function moveFighter(actor, travel, dt, box) {
  const {world, motion, y} = actor;
  const half = box.width/2;
  // Resolve the shared-screen limit before checking edges and landings.
  if (actor.limitTravel) travel = actor.limitTravel(travel);
  let x = Math.min(world.width-48, Math.max(48, actor.x + travel));
  // Only solid volumes have sides and undersides. One-way decks test feet only.
  for (const p of world.platforms) {
    if (p.kind !== 'solid' || y <= p.y || y-box.height >= p.y+p.height) continue;
    if (actor.x+half <= p.x) x = Math.min(x,p.x-half);
    if (actor.x-half >= p.x+p.width) x = Math.max(x,p.x+p.width+half);
  }
  actor.x = x;
  if (actor.support && !overlaps(actor.support,x,half)) actor.support = null;
  if (actor.support) return;

  const g = motion.gravity;
  const endY = y + actor.vy*dt + .5*g*dt*dt;
  // A frame can straddle the apex of a jump just tall enough to reach a deck.
  const high = actor.vy < 0 && actor.vy+g*dt >= 0 ? y-actor.vy**2/(2*g) : Math.min(y,endY);
  let landing = endY >= world.ground.y ? world.ground : null;
  let ceiling = -Infinity;
  for (const p of world.platforms) {
    if (p === actor.ignored || !overlaps(p,x,half)) continue;
    if (p.kind === 'solid') {
      const underside = p.y+p.height+box.height;
      if (y >= underside && high <= underside) ceiling = Math.max(ceiling,underside);
    }
    // Choose the first surface crossed, independent of declaration order.
    if (high <= p.y && endY >= p.y && (!landing || p.y < landing.y)) landing = p;
  }
  actor.vy += g*dt;
  actor.y = endY;
  if (ceiling !== -Infinity) {
    actor.y = ceiling;
    actor.vy = 0;
  } else if (actor.vy >= 0 && landing) {
    actor.support = landing;
    actor.y = landing.y;
    actor.vy = 0;
  }
  // A one-way surface has no interior. Once the feet pass it, a subsequent
  // crossing must come from above again, even if Down has already been released.
  if (actor.ignored && actor.y > actor.ignored.y) actor.ignored = null;
}
