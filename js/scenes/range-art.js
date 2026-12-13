import { arena } from '../entities/sandbox.js';
import { paintRound, paintImpact, paintBlast, paintDischarge } from './arsenal-fx.js';
import { upgradeTrail, upgradeContact } from '../engine/upgrade-fx.js';

export const playerColors = ['#7fe4f1','#ffbc71'];

function paint(ctx) {
  return (color,x,y,w,h) => {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  };
}
function poly(ctx,color,points) {
  ctx.fillStyle=color;
  ctx.beginPath();
  for (const [x,y] of points) ctx.lineTo(x,y);
  ctx.closePath(); ctx.fill();
}
function stripes(ctx,x,y,width,h,color) {
  const box=paint(ctx);
  box('#26282b',x,y,width,h);
  for (let i=0;i<width-h;i+=h*2) {
    for (let j=0;j<h;j++) box(color,x+i+h-j,y+j,h,1);
  }
}
function lamp(ctx,x,y,w,cool=false) {
  const box=paint(ctx);
  box('#10171e',x-6,y-5,w+12,14);
  box(cool?'#376476':'#8b593b',x-2,y-2,w+4,8);
  box(cool?'#79c1d9':'#ffb15e',x,y,w,5); box(cool?'#c9f6fc':'#fff0bc',x+2,y,w-4,2);
  const glow=ctx.createLinearGradient(0,y,0,y+178);
  glow.addColorStop(0,cool?'#7ed8ff2b':'#ffb56e29');glow.addColorStop(1,'#ffca7900');
  poly(ctx,glow,[[x,y+5],[x+w,y+5],[x+w+84,y+179],[x-84,y+179]]);
}

function rangeSign(ctx,x,number) {
  const box=paint(ctx);
  ctx.save();
  ctx.translate(x,213);
  box('#354451',-69,-46,138,121);
  box('#43505b',-65,-42,130,113);
  ctx.font='italic 800 94px "Barlow Arcade",sans-serif';
  ctx.textAlign='center';ctx.fillStyle='#849097';ctx.fillText(number,-1,33);
  ctx.font='bold 14px Consolas, monospace';ctx.fillText('R A N G E',0,56);
  box('#43505b',-58,-3,116,3);
  ctx.restore();
}

// One continuous service run behind the transfer deck and its center rib.
function ventilation(ctx) {
  const box=paint(ctx);
  for (const y of [170,211,278]) {
    box('#202d39',766,y,752,32);
    box('#475866',766,y+3,752,21);
    box('#61717b',766,y+6,752,4);
    box('#354656',766,y+19,752,9);
    for (let x=795;x<1490;x+=96) {
      box('#25323e',x,y-4,16,40);
      box('#52616e',x+3,y-2,10,35);
      box('#78858b',x+3,y+4,10,5);
    }
  }
  for (const x of [924,1334]) {
    ctx.save();
    ctx.translate(x,236);
    box('#202b36',-88,-88,176,176);
    box('#475764',-84,-84,168,168);
    const disc=(r,ink)=>{
      ctx.fillStyle=ink;
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
    };
    disc(80,'#283542');disc(74,'#536371');disc(71,'#1e2a36');
    for (let i=0;i<8;i++) {
      ctx.rotate(Math.PI/4);
      poly(ctx,'#344554',[[5,-9],[13,-60],[37,-52],[41,-38],[12,-5]]);
      poly(ctx,'#445765',[[5,-9],[13,-60],[18,-58]]);
    }
    disc(20,'#202e3a');disc(15,'#52606a');disc(10,'#384552');
    for (let y=-60;y<=60;y+=12) box('#202d39a1',-74,y,148,3);
    for (const u of [-79,74]) for (const v of [-79,74]) box('#25323e',u,v,5,5);
    ctx.restore();
  }
}

// Cache the full facility once. All tile pitches and deck edges are in world pixels.
export function hangar() {
  const canvas=document.createElement('canvas');
  const {width:w,height:h,floor}=arena;
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d'), box=paint(ctx);
  const steel=ctx.createLinearGradient(0,0,0,floor);
  steel.addColorStop(0,'#10151d'); steel.addColorStop(.34,'#394859');
  steel.addColorStop(.86,'#566472'); steel.addColorStop(1,'#394351');
  box(steel,0,0,w,h);
  for (let x=0;x<w;x+=96) {
    box('#10171d36',x,0,2,floor); box('#a2bcd216',x+2,0,1,floor);
    for(let y=118;y<floor;y+=86) {
      box('#12192748',x,y,96,2);
      for(const bolt of [7,88])box('#141c2650',x+bolt,y+6,2,2);
    }
  }
  ventilation(ctx);
  for (let x=-40,bay=0;x<w;x+=384,bay++) {
    // Recessed bays, load-bearing ribs and diagonal braces.
    const service=bay===2 || bay===3;
    const split=bay===1 || bay===3 || bay===5;
    if (!service) for(const dir of [1,-1]) {
      const u=x+(dir===1?52:376);
      poly(ctx,'#273340',[[u,329],[u,287],[u+dir*152,118],[u+dir*188,118]]);
      poly(ctx,'#506071',[[u,292],[u,287],[u+dir*152,118],[u+dir*156,118]]);
    }
    box('#283441',x+48,341,333,185);
    box('#1c2633',x+57,351,315,175);
    box('#52616d',x+66,358,297,167);
    if (split) {
      box('#24313e',x+203,358,22,168);
      for (const u of [x+74,x+227]) {
        box('#384757',u,367,128,142);box('#475865',u+4,371,120,134);
        for (const y of [379,440,488]) {
          box('#324251',u+5,y,118,10);box('#586975',u+5,y+10,118,3);
        }
      }
      stripes(ctx,x+173,410,82,10,'#946d49');
    } else for(let y=358;y<floor;y+=12) {
      box('#465462',x+66,y,297,2);box('#5a6874',x+66,y+2,297,1);
    }
    for(const u of [x+66,x+329]) {
      box('#1a263932',u,358,34,168);
      box('#20304048',u,358,12,168);
    }
    box('#1d2732',x,0,50,floor); box('#384757',x+4,0,39,floor);
    box('#25323f',x+9,0,26,floor); box('#111922',x+12,0,5,floor);
    box('#556574',x+42,0,3,floor);
    for(let y=159;y<floor;y+=99){
      box('#1c2631',x-2,y,53,18);box('#475766',x,y,49,12);
      for(const ix of [x+5,x+40])box('#283442',ix,y+4,4,4);
    }
    for(const u of [x+53,x+369]) {
      box('#2f3d4a',u,369,8,157); box('#a26b43',u,379,6,47);
      box('#f3b467',u+1,380,3,44);
    }
    if (split) for (const u of [x+102,x+287]) lamp(ctx,u,344,34,bay>=3);
    else lamp(ctx,x+185,344,54,service);
  }
  for(const y of [114,122,130]) {
    box('#151d28',0,y,w,6); box('#425262',0,y,w,2);
    for(let x=28;x<w;x+=86)box('#202733',x,y-2,7,10);
  }
  box('#101720',0,0,w,88);
  for(let x=0;x<w;x+=72){
    poly(ctx,'#25303b',[[x,88],[x+10,88],[x+69,58],[x+58,58]]);
    poly(ctx,'#19232f',[[x+65,88],[x+76,88],[x+14,58],[x+4,58]]);
  }
  box('#344251',0,88,w,4);box('#10171f',0,92,w,7);
  for(let x=60;x<w;x+=192)lamp(ctx,x,96,72,x>=1152);
  for(let x=8;x<w;x+=120) {
    box('#293744',x,508,108,16);box('#596673',x+2,508,104,2);
    for(let k=5;k<105;k+=6)box('#1e2935',x+k,513,3,8);
  }
  rangeSign(ctx,167,'02');
  rangeSign(ctx,2094,'03');
  const top=ctx.createLinearGradient(0,0,0,95);
  top.addColorStop(0,'#090d13');top.addColorStop(1,'#10151d00');
  box(top,0,0,w,95);
  // A solid deck edge, with a graduation every 32 world pixels.
  box('#0e1219',0,floor,w,h-floor);
  box('#c1c6c2',0,floor,w,3);box('#68737b',0,floor+3,w,4);
  for(let x=0;x<w;x+=96) {
    box('#3a434c',x+2,floor+9,92,16);
    box('#1b252d',x+4,floor+12,88,10);
    if(x%288===0)stripes(ctx,x+7,floor+12,82,10,'#c48541');
    else for(let j=8;j<88;j+=9)box('#2d3942',x+j,floor+13,5,8);
    box('#75838c',x+3,floor+8,90,1);
    for(let j=0;j<90;j+=32)box('#272e33',x+j,floor+1,2,5);
  }
  box('#4f555b',0,floor+27,w,2);
  box('#171d24',0,floor+32,w,90);
  for(const p of arena.platforms) {
    const {x,y,width}=p;
    const end=x+width;
    box('#0b152060',x+4,y+12,width,18);
    box('#151b25',x,y,width,22);
    box('#6b7981',x+2,y+2,width-4,15);
    box('#28323e',x+5,y+5,width-10,11);
    for(let j=x+10;j<end-9;j+=19) {
      box('#131b23',j,y+6,14,9);
      box('#495662',j+1,y+7,11,6);
      box('#202a33',j+4,y+9,5,3);
    }
    box('#d3dedc',x,y,width,3);
    box('#68757e',x+5,y+18,width-10,2);
    for (const u of [x,end-36]) {
      stripes(ctx,u+1,y+4,34,11,'#eb9a3e');
      box('#ffb452',u,y,36,3);
      box('#16222b',u+4,y+22,27,5);
      box('#fcad58',u+10,y+22,15,2);
    }
    box('#222e37',x+width/2-23,y+3,46,16);
    box('#97e8eb',x+width/2-13,y+8,26,3);
  }
  return canvas;
}

// Flecks shed by ID-01's trailing knee, in whole pixels relative to the deck.
export function slideSparks(ctx,x,y,actor) {
  const back=actor.direction==='left' ? 1 : -1;
  for(let i=0;i<4;i++) {
    const age=(actor.time*8+i/4)%1;
    const px=x+back*(21+Math.round(age*(18+i*3)));
    const py=y-2-Math.round(4*age*(1-age)*(2+i*2));
    ctx.fillStyle=age<.4 ? '#ffcc63' : '#f88134';
    ctx.fillRect(px,py,-back*(age<.65?4:2),1);
    if(age<.65) {
      ctx.fillStyle='#fff9ce';
      ctx.fillRect(px,py,1,2);
    }
  }
}

export function paintTarget(ctx,t) {
  const box=paint(ctx);
  ctx.save();ctx.translate(Math.round(t.x),t.y);
  if (!t.hp) {
    box('#1c252d',-24,-6,48,6);box('#ffad51',-22,-5,Math.round(44*(1-t.respawn/arena.respawnTime)),3);
    ctx.restore(); return;
  }
  const light=t.flash>0?'#fff5cf':'#ded5b5';
  box('#111922',-24,-9,48,9); box('#77858b',-20,-8,40,4);
  box('#1a2128',-7,-39,14,31);box('#64727c',-4,-35,7,26);
  for(const i of [-16,8]){
    box('#1a222b',i,-31,8,22);
    box('#90959a',i+1,-28,3,17);
    box('#353f47',i-1,-18,10,7);
  }
  box('#171e25',-11,-80,22,18);box('#a74a36',-9,-78,18,14);
  box(light,-7,-78,14,3);box('#301e21',-8,-74,16,6);box('#ff9d59',-5,-72,10,2);
  for (const i of [-24,14]) {
    box('#141a24',i,-63,10,29);box('#87332d',i+1,-60,8,22);
    box('#fb8767',i+2,-60,6,4);box(light,i+2,-53,6,4);
  }
  box('#121923',-18,-66,36,39);
  box('#9e372f',-16,-64,32,35);
  box('#ff815e',-14,-64,28,2);
  for (const [r,col] of [[15,'#632424'],[13,light],[10,'#cb3d35'],[7,light],[4,'#e53a26']]) {
    for(let y=-r;y<=r;y++){
      const n=Math.floor(Math.sqrt(r*r-y*y));
      box(col,-n,-46+y,2*n+1,1);
    }
  }
  if(t.travel){
    for(const i of [-19,9])box('#0f141b',i,-5,10,5);
    box('#71e0ee',-6,-6,12,3);
  }
  const capacity=t.maxHP ?? arena.dummyHP, durable=capacity>arena.dummyHP;
  const half=t.cluster?27:durable?48:45;
  const start=t.cluster?-6:durable?-5:-7, pitch=t.cluster?3:5;
  if(durable) {
    // Brass side shields make the endurance dummy easy to pick out in a crowd.
    for (const x of [-23,15]) {
      box('#955429',x,-60,8,22);
      box('#ffd679',x+1,-60,6,4);box(light,x+1,-53,6,4);
    }
  }
  box('#111922',-half,-104,2*half,17);
  ctx.font='bold 11px Consolas, monospace';
  ctx.textAlign='right';ctx.fillStyle='#fff0d6';
  ctx.fillText(t.cluster?t.hp:t.hp+' HP',start-3,-92);
  for(let i=0;i<10;i++) {
    const x=start+i*pitch;
    const width=Math.ceil((pitch-1)*Math.min(1,10*t.hp/capacity-i));
    box('#482c30',x,-99,pitch-1,8);
    if(width>0) {
      box(durable?'#efa444':t.hp>3?'#fb7156':'#ffb455',x,-99,width,8);
      box('#ffce8d',x,-99,width,1);
    }
  }
  ctx.restore();
}

// Rasterize at native size once so diagonal tracers use nearest-neighbor pixels.
const tracers = new WeakMap();
function tracer(fx) {
  if (tracers.has(fx)) return tracers.get(fx);
  const { heavy, trail, gold, core, edge } = fx;
  const sprite = document.createElement('canvas');
  sprite.width = trail + (heavy ? 11 : 9);
  sprite.height = 8;
  const ctx = sprite.getContext('2d'), box = paint(ctx);
  ctx.translate(trail,4);
  if (heavy) {
    // A cut base, hot taper and a broken wake, drawn with the nose at the hit point.
    const { crimson, highlight } = fx;
    box(crimson,-trail,0,2,1);
    if (trail>3) box(edge,3-trail,0,trail-3,1);
    box(crimson,-6,0,7,1);box(crimson,-4,-2,3,1);
    box('#350c25',0,-2,7,5);box(edge,7,-1,3,3);
    box(crimson,0,-2,4,1);box(crimson,0,-1,9,3);
    box(edge,1,-1,1,3);box(highlight,3,-1,4,1);
    box(highlight,-2,0,4,1);box(core,2,0,9,1);
    box(core,3,-1,3,1);box(highlight,6,1,2,1);
  } else {
    const outline = '#512322';
    if (trail>0) box(edge,-trail,0,2,1);
    if (trail>3) box(edge,-trail+3,-1,trail-3,2);
    if (trail>5) box(gold,-trail+5,-1,trail-5,1);
    box(outline,0,-2,7,5);box(outline,7,-1,2,3);
    box(edge,0,-1,7,3);box(gold,1,-1,6,2);box(gold,7,0,1,1);
    box(core,-2,0,9,1);
  }
  tracers.set(fx,sprite);
  return sprite;
}

function magnumImpact(box,h,life) {
  const { core, highlight, crimson, edge, sparks, sparkSpeed } = h.projectile;
  const x=Math.round(h.x), y=Math.round(h.y);
  if (life<.34) {
    const r=Math.round(8*(1-life*2));
    box(crimson,x-1,y-r,3,r*2+1);box(highlight,x-r,y,r*2+1,1);
    box(core,x,y-r+2,1,r*2-3);box(core,x-2,y-1,5,3);
  }
  // Thin ricochet streaks leave the contact point in a brief, uneven fan.
  const count=sparks+(h.destroyed?2:0);
  for(let i=0;i<count;i++) {
    const spread=count===1 ? 0 : (i/(count-1)-.5)*(h.destroyed?5:3.1);
    const angle=h.angle+spread+Math.sin(h.index+i*3)*.22;
    const dx=Math.cos(angle), dy=Math.sin(angle);
    const distance=2+h.age*sparkSpeed*(i%2 ? .63 : 1);
    const length=Math.ceil((i%2?5:9)*(1-life));
    for(let n=0;n<length;n++) {
      const d=distance-n;
      if (d<0) break;
      const px=Math.round(x+dx*d), py=Math.round(y+dy*d+160*h.age*h.age);
      box(life>.72 ? edge : n===0 ? core : n<3 ? highlight : crimson,px,py,1,1);
    }
  }
}

function sparks(box,h) {
  const fx=h.projectile, t=h.age, life=t/(fx.sparkLife + (h.destroyed ? .06 : 0));
  if (life>=1) return;
  if (fx.heavy) return magnumImpact(box,h,life);
  const x=Math.round(h.x), y=Math.round(h.y);
  if (life<.32) {
    const r=Math.round(5*(1-life*2));
    box(fx.gold,x-r,y-1,r*2+1,3);box(fx.gold,x-1,y-r,3,r*2+1);
    box('#fffee1',x-2,y-2,5,5);
  }
  // A short fan back from the struck face, with a different spread per hit.
  const count=fx.sparks+(h.destroyed?3:0);
  for(let i=0;i<count;i++) {
    const spread=count===1 ? 0 : (i/(count-1)-.5)*(h.destroyed?5.4:3.6);
    const angle=h.angle+spread+Math.sin(h.index*7+i)*.3;
    const dx=Math.cos(angle), dy=Math.sin(angle);
    const radius=3+t*fx.sparkSpeed*(.65+((h.index+i)%4)*.16);
    const length=Math.ceil(5*(1-life));
    for(let n=length;n>=0;n--) {
      const px=Math.round(x+(radius-n)*dx), py=Math.round(y+(radius-n)*dy+180*t*t);
      const size=n===0 && life<.6 ? 2 : 1;
      box(n===0 && life<.7 ? '#fffddd' : n<length/2 ? fx.gold : fx.edge,px,py,size,size);
    }
  }
}

export function paintCombat(ctx,range,art) {
  const box=paint(ctx);
  for(const fx of range.discharges) paintDischarge(ctx,fx);
  for(const blast of range.blasts) paintBlast(ctx,art,blast,arena.floor);
  for(const s of range.shots) {
    // Let the muzzle flash cover launch. Reveal the tail only along traveled pixels.
    if (!s.distance) continue;
    if (s.weapon.category!=='D') {
      paintRound(ctx,art,s);
      continue;
    }
    const sprite=tracer(s.projectile), w=Math.min(sprite.width,Math.ceil(s.distance));
    ctx.save();ctx.translate(Math.round(s.x),Math.round(s.y));ctx.rotate(Math.atan2(s.vy,s.vx));
    ctx.drawImage(sprite,sprite.width-w,0,w,8,1-w,-4,w,8);
    if (s.weapon.level===2) upgradeTrail(ctx,s);
    ctx.restore();
  }
  // Keep the separate hit sparks and stats for every pellet. Show a single
  // legible damage total per volley and target, even on a point-blank hit.
  const numbers=[];
  for(const h of range.hits) {
    ctx.save();
    if (h.weapon.category==='D') sparks(box,h);
    else paintImpact(ctx,h);
    ctx.restore();
    if (h.weapon.level===2) {
      ctx.save();
      upgradeContact(ctx,h);
      ctx.restore();
    }
    const group=h.weapon.pellets>1 && numbers.find(({hit}) => hit.volley===h.volley && hit.target===h.target);
    if(group) group.damage+=h.damage;
    else numbers.push({hit:h,damage:h.damage});
  }
  for(const {hit:h,damage} of numbers) {
    ctx.save();
    ctx.globalAlpha=Math.min(1,(arena.damageDuration-h.age)*7);
    ctx.font='italic 800 20px "Barlow Arcade", sans-serif';ctx.textAlign='center';ctx.lineWidth=3;
    ctx.strokeStyle='#171d25';ctx.fillStyle=playerColors[h.player];
    // At 18 hits per second each lane needs about 20 px of upward travel
    // before reuse. Slow splash/penetration stays beside its own health bar.
    const rapid=h.weapon.roundsPerSecond>10;
    const lane=(h.index-1)%3;
    // On the stacked decks a vertical volley would otherwise print its
    // damage across the firing hand. Float beside the lower dummy instead.
    const beside=!h.target.cluster && !h.splash && Math.sin(h.angle)<-.85;
    let offset=9+lane*16;
    if(beside) offset=34+lane*14;
    if(h.target.cluster) offset=rapid?8+lane*13:11;
    const x=Math.min(arena.width-14,Math.round(h.center+(h.player?offset:-offset)));
    const y=Math.round(h.top+(beside?91:0)-(rapid?128:98)*h.age);
    ctx.strokeText(damage,x,y);ctx.fillText(damage,x,y);ctx.restore();
  }
}
