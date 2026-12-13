// Native pixel accents for the upgraded loadouts. Bake the three cels
// once per weapon and effect, then rotate the bitmap with the original art.
const cels = new Map();
const hot='#ffffed', lemon='#ffeb64', amber='#ff9b23', ember='#f64a16';
const red='#ff2352', blush='#ff95bf', violet='#c569ff', ice='#95faff', blue='#26bffe';

function cel(draw,id,frame) {
  const key=draw.name+id+frame;
  if (cels.has(key)) return cels.get(key);
  const image=document.createElement('canvas');
  image.width=64;
  image.height=40;
  const ctx=image.getContext('2d');
  ctx.translate(draw===wake?63:draw===contact?32:0,20);
  function bar(x,y,width,color,height=1) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,width,height);
  }
  function line(x,y,u,v,color) {
    const n=Math.max(Math.abs(u-x),Math.abs(v-y),1);
    ctx.fillStyle=color;
    for(let i=0;i<=n;i++) ctx.fillRect(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),1,1);
  }
  draw(id,frame,bar,line);
  cels.set(key,image);
  return image;
}

// The Magnum has a blunt, stepped nose at the contact pixel. Its bright
// center pulses inside a fixed crimson rim as the two slipstreams break up.
function magnumWake(f,bar,line) {
  const shell='#690d36', ruby='#cc104b', pink='#ff5188', white='#fffaff';
  const length=[7,10,8][f];
  for(const y of [-1,1]) {
    const gap=(y>0?f:2-f)*2;
    // Stagger the short wakes. The dark spaces keep successive rounds distinct.
    bar(-39+gap,2*y,3,red);
    bar(-34+gap,2*y,8,red);
    bar(-30+gap,2*y,5,blush);
    line(-25,2*y,-16,4*y,pink);
    line(-22,2*y,-16,3*y,white);
    bar(-23+gap,5*y,4,ruby);
    bar(-20+gap,5*y,3,blush);
    // Rose shoulder and a narrow reflective band at the heel.
    bar(-15,4*y,10,shell);
    bar(-13,4*y,6,red);
    bar(-16,3*y,14,ruby);
    bar(-14,3*y,10,pink);
    bar(-14,2*y,14,shell);
    bar(-13,2*y,12,red);
    bar(-13,y,14,red);
    bar(-12,y,10,blush);
    bar(-3-length,y,length,white);
    bar(-16,2*y,2,white);
    bar(-18,y,3,red);
  }
  bar(-27,0,13,ruby);
  bar(-22-f,0,10,blush);
  bar(-17,0,18,red);
  bar(-14,0,14,white);
  bar(-13,-3,6,blush);
  bar(-11,-2,7,white);
  bar(-14,-2,1,shell,5);
  bar(-16,-1,1,white,3);
  bar(-6,2,3,blush);
  bar(-2,-1,2,white);
}

// Tip at x=0. Clip the wake to the actual distance traveled.
function wake(id,f,bar,line) {
  if(id==='magnum') return magnumWake(f,bar,line);
  const shift=f*2;
  for(const side of [-1,1]) {
    const y=side, p=side===1?shift:4-shift;
    switch(id) {
      case 'gatling':
        // Stagger the two hot strands like the spinning muzzle.
        bar(-31+p,3*y,15,ember);
        bar(-25+p,3*y,9,amber);
        line(-16+p,3*y,-9,2*y,lemon);
        bar(-11,2*y,7,hot);
        bar(-35+p,3*y,2,lemon);
        break;
      case 'hmg':
        // Copper jacket with a pair of flared, cool-edged shoulders.
        line(-14,2*y,-24,5*y,amber);
        line(-13,2*y,-21,5*y,hot);
        bar(-34+p,5*y,11,ice);
        bar(-41+p,5*y,5,blue);
        bar(-11,3*y,4,lemon);
        break;
      case 'heavy-shotgun':
        // A forked ember behind each pellet. Keep the fan open at the muzzle.
        line(-9,y,-24,4*y,ember);
        line(-11,2*y,-21,4*y,lemon);
        bar(-31+p,4*y,8,ember);
        bar(-28+p,4*y,4,amber);
        bar(-14,3*y,4,ice);
        bar(-9,2*y,4,hot);
        break;
      case 'rocket':
        // Mach diamonds in the plume only. Leave the entire casing intact.
        bar(-36,2*y,10,blue);
        bar(-38,3*y,9,'#1674f2');
        bar(-43+p,4*y,9,blue);
        line(-26,y,-34,3*y,ice);
        line(-34,3*y,-42,y,blue);
        line(-40,y,-47-f,2*y,ice);
        line(-47-f,2*y,-52-shift,0,blue);
        bar(-42+p,5*y,6,amber);
        bar(-51+p,6*y,3,ember);
        break;
      case 'smg':
        // Alternating swept cuts stay narrow even at 18 shots/s.
        bar(-26+p,3*y,10,red);
        line(-18+p,3*y,-8,y,blush);
        bar(-29+p,3*y,2,violet);
        bar(-9,2*y,4,hot);
        break;
      case 'sawed-off':
        line(-8,y,-16,5*y,blush);
        line(-14,3*y,-20,5*y,violet);
        bar(-27+p,5*y,7,'#e71b8c');
        bar(-22,4*y,5,violet);
        bar(-11,2*y,4,hot);
        break;
      case 'rail': {
        // Forked ion arcs in counterphase around the pink pulse.
        const bend=(7+p)*y;
        line(-3,0,-13,6*y,hot);
        line(-13,6*y,-24,bend,ice);
        line(-24,bend,-21,5*y,blue);
        line(-21,5*y,-37,8*y,ice);
        line(-37,8*y,-43,3*y,violet);
        line(-43,3*y,-53-shift,5*y,blue);
        bar(-51+p,0,12,hot);
        break;
      }
    }
  }
  if(id==='rocket') {
    bar(-57+shift,0,29,blue);
    bar(-50+shift,0,23,ice);
    bar(-40,0,15,hot);
  }
}

// The muzzle origin and three flash frames come from the normal grip and
// recoil transform. All added pixels point outwards from that origin.
function flare(id,f,bar,line) {
  for(const y of [-1,1]) {
    const x=4+3*f, r=3+f;
    switch(id) {
      case 'gatling':
        bar(x,5*y,15-f*4,amber);
        bar(x+4,5*y,7-f*2,hot);
        bar(x+13,7*y,3,lemon);
        break;
      case 'hmg':
        line(x,4*y,19+f,10*y,ice);
        line(x,3*y,15+f,8*y,hot);
        bar(22+f,10*y,6-2*f,blue);
        break;
      case 'heavy-shotgun':
        line(x,5*y,x+7,15*y,amber);
        line(x+1,5*y,x+6,12*y,hot);
        line(x+8,4*y,29-f,12*y,lemon);
        bar(29+f,14*y,3,ember);
        break;
      case 'rocket':
        line(x,4*y,x+9,9*y,ice);
        bar(x+9,9*y,13-3*f,blue);
        bar(x+11,9*y,6-2*f,hot);
        break;
      case 'magnum':
        line(x,2*y,x+5,12*y,red);
        line(x+5,12*y,x+11,5*y,blush);
        line(x+6,9*y,x+8,6*y,hot);
        bar(x+12,6*y,8-2*f,red);
        break;
      case 'smg':
        bar(7+f,5*y,14-4*f,red);
        bar(13+f,5*y,6-2*f,blush);
        break;
      case 'sawed-off':
        line(x,r*y,16+f,13*y,violet);
        line(16+f,13*y,26+f,9*y,blush);
        line(12+f,8*y,18+f,11*y,hot);
        break;
      case 'rail':
        line(x,2*y,13,10*y,ice);
        line(13,10*y,19,f*2*y,blue);
        line(19,f*2*y,29+f,8*y,ice);
        line(29+f,8*y,37,5*y,violet);
        break;
    }
  }
}

function contact(id,f,bar,line) {
  // The return fan points back along the incoming path. On a pellet
  // impact, limit the extra light to two tiny chips per pellet.
  for(const y of [-1,1]) {
    const r=5+3*f;
    switch(id) {
      case 'gatling': bar(r,4*y,7-2*f,f?amber:lemon); break;
      case 'hmg':
        line(r,4*y,r+6,10*y,ice);
        bar(r+7,10*y,4,blue);
        break;
      case 'heavy-shotgun': bar(r,5*y,3,f?amber:hot,2); break;
      case 'magnum':
        line(0,r*y,r,0,f?red:blush);
        line(-r,0,0,r*y,f?red:hot);
        break;
      case 'smg': line(r,3*y,r+4,5*y,blush); break;
      case 'sawed-off': line(2,r*y,5,(r-2)*y,violet); break;
      case 'rail':
        line(-r,y*r,-3,y*(r-3),blue);
        line(-3,y*(r-3),2,y*(r+4),ice);
        line(2,y*(r+4),r,y*(r-1),ice);
        break;
    }
  }
}

export function upgradeFlash(ctx,id,frame) {
  ctx.drawImage(cel(flare,id,frame),0,-20);
}

export function upgradeTrail(ctx,shot) {
  const width=Math.min(64,Math.ceil(shot.distance));
  const frame=Math.floor(shot.age*36)%3;
  ctx.drawImage(cel(wake,shot.weapon.id,frame),64-width,0,width,40,1-width,-20,width,40);
}

export function upgradeContact(ctx,hit) {
  const frame=Math.floor(hit.age*36);
  if(frame>=3 || hit.weapon.id==='rocket') return;
  ctx.translate(Math.round(hit.x),Math.round(hit.y));
  ctx.rotate(hit.angle);
  ctx.drawImage(cel(contact,hit.weapon.id,frame),-32,-20);
}
