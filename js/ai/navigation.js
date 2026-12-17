// A tiny directed graph of surfaces. Build once per fighter and arena. Edges
// describe legal takeoff and landing windows, never changes to the actor's pose.
export const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));

export function bounds(world,p,inset=12) {
  return p===world.ground ? [48,world.width-48] :
    [Math.max(48,p.x+inset),Math.min(world.width-48,p.x+p.width-inset)];
}

function link(world,from,to,{speed,gravity,leap}) {
  if (from===to || to.accessible===false) return;
  const [a,b]=bounds(world,from,7), [c,d]=bounds(world,to);
  if (b<a || d<c) return;
  const rise=from.y-to.y;
  if (rise<0) {
    // Drop just one level. A deck in between catches the real fall, and the
    // next decision then starts from that new surface.
    if (from.kind==='oneWay' && Math.max(a,c)<=Math.min(b,d)) {
      return {to,kind:'drop',lo:Math.max(a,c),hi:Math.min(b,d)};
    }
    return;
  }
  const discriminant=leap**2-2*gravity*rise;
  if (discriminant<0) return;
  // Descending root, with one slow frame of steering margin.
  const reach=speed*((leap+Math.sqrt(discriminant))/gravity-.04);
  const lo=Math.max(a,c-reach), hi=Math.min(b,d+reach);
  if (lo>hi) return;
  return {to,kind:'jump',lo,hi,c,d,reach};
}

export class PlatformRoutes {
  constructor({world,motion}) {
    this.world=world;
    this.surfaces=[world.ground,...world.platforms];
    this.edges=new Map();
    for (const p of this.surfaces) {
      this.edges.set(p,this.surfaces.map(q=>link(world,p,q,motion)).filter(Boolean));
    }
  }
  name(p) {
    return p===this.world.ground ? 'floor' : p ? 'deck '+this.surfaces.indexOf(p) : 'air';
  }
  locate({x,y}) {
    return this.surfaces.find(p=>Math.abs(p.y-y)<4 && (p===this.world.ground || x>=p.x && x<=p.x+p.width));
  }
  // Breadth first, preferring links near the requested column on equal hops.
  first(from,to,x) {
    if (!from || !to || from===to) return null;
    const queue=[{p:from,first:null}], seen=new Set([from]);
    const gap=e=>Math.abs(x-clamp(x,e.lo,e.hi));
    for (const node of queue) {
      const links=this.edges.get(node.p);
      if (!links) continue;
      for (const edge of links.slice().sort((a,b)=>gap(a)-gap(b))) {
        if (seen.has(edge.to)) continue;
        const first=node.first || edge;
        if (edge.to===to) return first;
        seen.add(edge.to);
        queue.push({p:edge.to,first});
      }
    }
    return null;
  }
  step(actor,to,x) {
    const from=actor.support;
    if (!from || !to || to===from) return {kind:'walk',x};
    const edge=this.first(from,to,x);
    if (!edge) return null;
    const start=clamp(actor.x,edge.lo,edge.hi);
    if (Math.abs(actor.x-start)>4) return {kind:'walk',x:start};
    if (edge.kind==='drop') return {kind:'drop',x:start,to:edge.to};
    // Avoid taking off under a solid underside. The sandbox uses one-way decks.
    if (edge.to.kind==='solid' && actor.x>=edge.to.x && actor.x<=edge.to.x+edge.to.width) return null;
    const landing=clamp(x,Math.max(edge.c,actor.x-edge.reach),Math.min(edge.d,actor.x+edge.reach));
    return {kind:'jump',x:landing,to:edge.to};
  }
}
