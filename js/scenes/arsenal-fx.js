// Native-resolution atlases come from art-source/build-effects.mjs.
import { upgradeTrail } from '../engine/upgrade-fx.js';
const rows = { hmg:0, 'heavy-shotgun':1, smg:2, 'sawed-off':3, rocket:4, rail:7 };
const gold = ['#ff6926','#ffb332','#ffea72','#ffffde'];
const rose = ['#cf123c','#ff3562','#ffb2b9','#fffaff'];

const upgradedRows = { 'heavy-shotgun':10, 'sawed-off':11, rail:12 };
const plasma = ['#b41856','#ff2384','#ff9be9','#ffffff'];
const brass = ['#ba552d','#ffae38','#ffe985','#fffef6'];
const jet = ['#205c8a','#26bffe','#95faff','#fff'];
const tempered = ['#df441c','#ff921a','#92edff','#fff'];
const orchid = ['#7f229f','#e71b8c','#db99ff','#ffefff'];

function fanPalette(heavy,upgraded) {
  if (upgraded) return heavy ? tempered : orchid;
  return heavy ? brass : rose;
}

function exhaust(ctx,atlas,s) {
  // Clouds stay where they were shed, then lift away from the flight path.
  const phase=s.distance%8;
  for(let i=0;i<4;i++) {
    const back=phase+44+i*8;
    if(back>s.distance) break;
    const puff=Math.round((s.distance-back)/8);
    const x=Math.round(s.x-back*s.vx/s.speed);
    const y=Math.round(s.y-back*s.vy/s.speed-i+2*Math.sin(puff*2.7));
    ctx.globalAlpha=.42-i*.10;
    ctx.drawImage(atlas,38,16*(8+(puff&1)),10,16,x-5,y-8,10,16);
  }
  ctx.globalAlpha=1;
}

export function paintRound(ctx,art,s) {
  const atlas=art.images.get('assets/effects/ordnance.png');
  const {id}=s.weapon;
  ctx.save();
  let row=s.weapon.level===2 ? upgradedRows[id] ?? rows[id] : rows[id];
  if(id==='rocket') {
    exhaust(ctx,atlas,s);
    row+=Math.floor(s.age*36)%3;
  }
  const width=Math.min(48,Math.ceil(s.distance));
  ctx.translate(Math.round(s.x),Math.round(s.y));
  ctx.rotate(Math.atan2(s.vy,s.vx));
  if (id==='rocket') {
    // Let the hot streaks break away behind the nozzle in local flight space.
    for (let i=0;i<3;i++) {
      const d=39+i*7+Math.floor((s.distance+i*5)%11);
      if (d>=s.distance) break;
      ctx.fillStyle=gold[2-i];
      ctx.fillRect(-d,(i-1)*3,7-2*i,1);
    }
  }
  ctx.drawImage(atlas,48-width,row*16,width,16,1-width,-8,width,16);
  if(s.weapon.level===2) upgradeTrail(ctx,s);
  if(id==='rail') {
    // Shed hot pinpoints behind the pulse at regular distances, even at 25 Hz.
    for(let i=0;i<5;i++) {
      const d=19+i*8+s.distance%8;
      if(d>=s.distance) break;
      const side=((i+Math.floor(s.distance/8))%2 ? 1 : -1);
      const y=side*Math.round(3+.1*d+Math.sin(d));
      ctx.fillStyle=plasma[3-Math.floor(i*.75)];
      ctx.fillRect(-Math.round(d),y,i<2?4:2,1);
    }
  }
  ctx.restore();
}

// Draw a tapered chip with a hot leading edge, one native pixel at a time.
function fleck(ctx,palette,theta,x,y,length,life,broad=false) {
  const dx=Math.cos(theta), dy=Math.sin(theta);
  for (let i=0;i<length;i++) {
    const fx=Math.round(x-dx*i), fy=Math.round(y-dy*i);
    ctx.fillStyle=palette[Math.max(0,3-Math.floor(i*3/length+life*3))];
    ctx.fillRect(fx,fy,1,1);
    if(broad && i<length*.5) ctx.fillRect(fx+Math.round(dy),fy-Math.round(dx),1,1);
  }
}

// Discharge belongs to the launch point. It expands after the gun or player moves.
export function paintDischarge(ctx,{x,y,angle,age,weapon}) {
  const life=age/.16, upgraded=weapon.level===2;
  const heavy=weapon.id==='heavy-shotgun', palette=fanPalette(heavy,upgraded);
  const radius=(heavy?15:11)+life*(upgraded?31:25);
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  ctx.rotate(angle);
  for(const side of [-1,1]) {
    if(heavy) {
      // Short pressures escaping sideways, followed by cooling metal chips.
      for(let j=0;j<(upgraded?6:4);j++) {
        const a=side*(.35+.24*j), d=radius*(.75+.29*Math.sin(j*4+side));
        fleck(ctx,palette,a,d*Math.cos(a),d*Math.sin(a),9*(1-life),life,j%2);
      }
    } else {
      // Two broken crescents sweep forward, leaving the center lanes clear.
      for(let j=0;j<2+Number(upgraded);j++) {
        const u=radius*(1-j*.25), m=Math.round(16*(1-life));
        for(let i=0;i<m;i++) {
          const a=.32+i*.061+j*.16;
          ctx.fillStyle=palette[Math.max(0,3-Math.floor(life*3+i*.16))];
          const px=Math.round(u*(Math.cos(a)+.11)),py=side*Math.round(radius*Math.sin(a));
          ctx.fillRect(px,py,i<4?3:2,1);
        }
      }
    }
  }
  ctx.restore();
}

function arc(ctx,points,color) {
  ctx.fillStyle=color;
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i],n=Math.max(Math.abs(x-u),Math.abs(y-v),1);
    for(let j=0;j<=n;j++)ctx.fillRect(Math.round(x+(u-x)*j/n),Math.round(y+(v-y)*j/n),1,1);
  }
}

function electrical(ctx,h) {
  const t=h.age/.17;
  if(t>=1)return;
  ctx.translate(Math.round(h.x),Math.round(h.y));
  ctx.rotate(h.angle);
  const phase=Math.floor(t*5)+h.index, reach=(h.weapon.level===2?27:21)*(.65+.55*t);
  for(const side of [-1,1]) {
    const sign=side*(phase%2?1:-1);
    const bend=Math.round(4*Math.sin(phase*4+side)), y=side*Math.round(reach);
    const path=[[0,0],[sign*4,side*6],[bend,side*8],[sign*7+bend,Math.round(y*.71)],[bend-2,y]];
    if(t>.48)path.shift();
    arc(ctx,path,plasma[t>.55?0:1]);
    ctx.translate(1,0);arc(ctx,path,plasma[t>.65?1:3]);ctx.translate(-1,0);
    if(t<.5)arc(ctx,[path[2],[sign*10,side*10],[sign*15,side*9]],plasma[2]);
  }
  for(let i=0;i<8;i++){
    const a=2.4*i+phase*.14,d=(9+24*t)*(.75+.25*Math.sin(i*3.2));
    fleck(ctx,plasma,a,d*Math.cos(a),d*Math.sin(a),9*(1-t),t,i%2);
  }
  if(t<.36) {
    ctx.fillStyle='#ff459e';ctx.fillRect(-5,-3,13,6);
    ctx.fillStyle='#fff';ctx.fillRect(h.penetrated?-16:-7,-1,h.penetrated?36:20,2);
    ctx.fillRect(-1,-10,2,20);
  }
}

function pelletImpact(ctx,h) {
  const heavy=h.weapon.id==='heavy-shotgun', life=h.age/(heavy?.17:.14);
  if(life>=1)return;
  const palette=fanPalette(heavy,h.weapon.level===2);
  const count=(heavy?4:5)+Number(h.weapon.level===2);
  for(let i=0;i<count;i++){
    const seed=Math.sin(h.index*7+i*19.4);
    const a=h.angle+(i/(count-1)-.5)*(heavy?3.6:2.7)+.42*seed;
    const d=3+life*(heavy?31:25)*(1+.3*seed);
    const x=h.x+Math.cos(a)*d,y=h.y+Math.sin(a)*d+(heavy?6:1)*life*life;
    fleck(ctx,palette,a,x,y,(1-life)*(heavy?8:11),life,heavy && i%2);
    if(heavy && i%2 && life<.64){
      ctx.fillStyle=life<.35?'#fffbd1':'#a398a2';
      ctx.fillRect(Math.round(x),Math.round(y),2,2);
    }
  }
  if(life<.34) {
    const r=(heavy?6:9)*(1-life*2);
    for(let i=0;i<4;i++) fleck(ctx,palette,h.angle+i*Math.PI/2+(heavy?0:.66),h.x,h.y,r,life,true);
  }
}

export function paintImpact(ctx,h) {
  if(h.weapon.id==='rail')return electrical(ctx,h);
  if(h.weapon.pellets>1)return pelletImpact(ctx,h);
  const heavy=h.weapon.id==='hmg';
  const palette=h.weapon.character==='id-01'?gold:rose;
  const life=h.age/(heavy?.21:.15);
  if(life>=1 || (h.weapon.radius && !h.splash)) return;
  const count=(heavy?9:5)+(h.destroyed?2:0);
  for(let i=0;i<count;i++) {
    const seed=Math.sin(h.index*4+i*21.35);
    const theta=h.angle+3.46*(i/(count-1)-.5)+seed*.42;
    const length=(1-life)*(heavy?13:7);
    const d=2+length*.6+h.age*(heavy?210:141)*(1+seed*.35);
    fleck(ctx,palette,theta,h.x+d*Math.cos(theta),h.y+d*Math.sin(theta)+300*h.age*h.age,
      length,life,heavy && i%2);
  }
  if (life<.32) {
    const size=Math.ceil((heavy?12:5)*(1-life*2));
    for(let i=0;i<4;i++) fleck(ctx,palette,h.angle+i*Math.PI/2,h.x,h.y,size,life,true);
  }
  if(h.penetrated && life<.68) {
    // A broken brass ring opens perpendicular to the shot.
    const dx=Math.cos(h.angle), dy=Math.sin(h.angle), r=6+23*life;
    for(let i=0;i<56;i++) {
      if(i%14<3) continue;
      const u=Math.cos(i*Math.PI/28)*r*.36-4, v=Math.sin(i*Math.PI/28)*r;
      ctx.fillStyle=gold[life>.42?1:3];
      ctx.fillRect(Math.round(h.x+u*dx-v*dy),Math.round(h.y+u*dy+v*dx),1,1);
    }
  }
}

export function paintBlast(ctx,art,{x,y,age,weapon},floor) {
  const palette=gold;
  const level2=weapon.level===2;
  const life=age/.6, frame=Math.min(14,Math.floor(life*15));
  const span=level2?132:112;
  x=Math.round(x); y=Math.round(y);
  ctx.save();
  ctx.globalAlpha=Math.min(1,(1-life)*1.5);
  const atlas=art.images.get('assets/effects/blasts.png');
  // Keep the flash centered on the exact point of contact. The solid floor
  // flattens the lower lobe, while a one-way deck never obscures the plume.
  ctx.drawImage(atlas,112*frame,0,112,56,x-span/2,y-span/2,span,span/2);
  ctx.drawImage(atlas,112*frame,56,112,56,x-span/2,y,span,Math.min(span/2,floor-y+4));
  // Fragments continue out to the actual edge of the splash as the center cools.
  const pieces=level2?27:18;
  for(let i=0;i<pieces;i++) {
    const theta=i*2.4+Math.sin(x+y+i)*.15;
    const ageRatio=life*(1.15+.4*Math.sin(i*12.7));
    if(ageRatio>=1) continue;
    const dist=weapon.radius*(.15+.85*ageRatio**.54)*(.81+.19*Math.sin(i*3.47));
    const fx=Math.round(x+Math.cos(theta)*dist);
    const py=y+Math.sin(theta)*dist+104*age*age;
    const fy=Math.round(py>floor?floor-(py-floor)*.4:py);
    if(i%3===0 && age>.1) {
      ctx.fillStyle='#271f30';
      ctx.fillRect(fx-1,fy-1,4,3);
      ctx.fillStyle=age<.2?palette[1]:'#9b7c77';
      ctx.fillRect(fx,fy-1+(frame+i)%2,2,1);
    } else {
      fleck(ctx,level2 && i%4===1 ? jet : palette,py>floor?-theta:theta,fx,fy,(1-ageRatio)**2*17,ageRatio,i%2);
    }
  }
  ctx.restore();
}
