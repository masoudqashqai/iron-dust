// Native-resolution atlases come from art-source/build-effects.mjs.
const rows = { hmg:0, 'heavy-shotgun':1, smg:2, 'sawed-off':3, rocket:4, grenade:7 };
const gold = ['#ff6926','#ffb332','#ffea72','#ffffde'];
const rose = ['#cf123c','#ff3562','#ffb2b9','#fffaff'];

function grenadeTrail(ctx,s) {
  // Evaluate the actual parabola backwards. Sample in world space so the wake
  // bends through the apex even when one rendered frame spans several pixels.
  const speed=Math.hypot(s.vx,s.vy);
  const duration=Math.min(.115,s.age,35/speed);
  const steps=Math.ceil(duration*(speed+s.weapon.gravity*duration));
  for(let i=steps;i>0;i--) {
    const time=duration*i/steps, fade=time/.115;
    if (fade>.62 && i%5<2) continue;
    const x=Math.round(s.x-s.vx*time);
    const y=Math.round(s.y-s.vy*time+s.weapon.gravity*time*time/2);
    ctx.fillStyle=fade>.72?'#b930536b':fade>.4?'#fc1b55b9':'#f50f49';
    if (Math.abs(s.vx)<Math.abs(s.vy-s.weapon.gravity*time)) ctx.fillRect(x-1,y,3,1);
    else ctx.fillRect(x,y-1,1,3);
    if(fade<.58) {
      ctx.fillStyle=fade>.32?rose[2]:rose[3];
      ctx.fillRect(x,y,1,1);
    }
  }
}

function exhaust(ctx,atlas,s) {
  // Clouds stay where they were shed, then lift away from the flight path.
  const phase=s.distance%9;
  for(let i=0;i<5;i++) {
    const back=phase+31+i*9;
    if(back>s.distance) break;
    const puff=Math.round((s.distance-back)/9);
    const x=Math.round(s.x-back*s.vx/s.speed);
    const y=Math.round(s.y-back*s.vy/s.speed-i+2*Math.sin(puff*2.7));
    ctx.globalAlpha=.6-i*.12;
    ctx.drawImage(atlas,38,16*(8+(puff&1)),10,16,x-5,y-8,10,16);
  }
  ctx.globalAlpha=1;
}

export function paintRound(ctx,art,s) {
  const atlas=art.images.get('assets/effects/ordnance.png');
  const {id}=s.weapon;
  ctx.save();
  if (id==='grenade') {
    grenadeTrail(ctx,s);
    // Keep the tumbling sprite behind the contact point.
    // Let the center settle on the apex before the downward leg of a lob.
    const speed=Math.max(130,Math.hypot(s.vx,s.vy)), offset=Math.min(6,s.distance);
    ctx.translate(Math.round(s.x-offset*s.vx/speed),Math.round(s.y-offset*s.vy/speed));
    ctx.rotate(Math.floor(20*s.age)*Math.PI/4*Math.sign(s.vx||1));
    ctx.drawImage(atlas,35,16*rows[id],13,16,-6,-8,13,16);
  } else {
    let row=rows[id];
    if(id==='rocket') {
      exhaust(ctx,atlas,s);
      row+=Math.floor(s.age*36)%3;
    }
    const width=Math.min(48,Math.ceil(s.distance));
    ctx.translate(Math.round(s.x),Math.round(s.y));
    ctx.rotate(Math.atan2(s.vy,s.vx));
    ctx.drawImage(atlas,48-width,row*16,width,16,1-width,-8,width,16);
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

export function paintImpact(ctx,h) {
  const heavy=h.weapon.id==='hmg', pellet=h.weapon.pellets>1;
  const palette=h.weapon.character==='id-01'?gold:rose;
  const life=h.age/(heavy?.21:pellet?.13:.15);
  if(life>=1 || (h.weapon.radius && !h.splash)) return;
  const count=(heavy?9:pellet?3:5)+(h.destroyed?2:0);
  for(let i=0;i<count;i++) {
    const seed=Math.sin(h.index*4+i*21.35);
    const theta=h.angle+3.46*(i/(count-1)-.5)+seed*.42;
    const length=(1-life)*(heavy?13:pellet?5:7);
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
  const grenade=weapon.id==='grenade', palette=grenade?rose:gold;
  const level2=weapon.level===2;
  const life=age/.6, frame=Math.min(14,Math.floor(life*15));
  const span=level2?132:112;
  x=Math.round(x); y=Math.round(y);
  ctx.save();
  ctx.globalAlpha=Math.min(1,(1-life)*1.5);
  const atlas=art.images.get('assets/effects/blasts.png');
  // Keep the flash centered on the exact point of contact. The solid floor
  // flattens the lower lobe, while a one-way deck never obscures the plume.
  ctx.drawImage(atlas,112*frame,grenade?112:0,112,56,x-span/2,y-span/2,span,span/2);
  ctx.drawImage(atlas,112*frame,grenade?168:56,112,56,x-span/2,y,span,Math.min(span/2,floor-y+4));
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
      fleck(ctx,palette,py>floor?-theta:theta,fx,fy,(1-ageRatio)**2*(grenade?13:17),ageRatio,i%2);
    }
  }
  ctx.restore();
}
