// Offline grounded poses. From the local game in Chrome run
// await (await import('./art-source/build-ground-aim.js')).buildGroundAim()
// Save the downloads as ground-aim.png in the corresponding hero directories.
const W=148, H=112;
function cell(w=W,h=H) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  // Use the same software rasterizer for the offline crops and final readback.
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingEnabled=false;
  return ctx;
}

// Work in facing-local pixels. Use the actual left-facing source for the far
// mechanical arm, the near sleeve, and the lettering on the chest plate.
function source(img,clip,left,frame=0) {
  const ctx=cell();
  if (left) { ctx.translate(W,0); ctx.scale(-1,1); }
  ctx.drawImage(img,frame*W,clip.row*H,W,H,0,0,W,H);
  return ctx.canvas;
}

function dot(ctx,x,y,color,w=1,h=1) {
  ctx.fillStyle=color;
  ctx.fillRect(x,y,w,h);
}

function line(ctx,[x,y],[u,v],r,color) {
  const n=Math.max(Math.abs(x-u),Math.abs(y-v),1);
  ctx.fillStyle=color;
  for(let i=0;i<=n;i++) {
    const cx=Math.round(x+(u-x)*i/n), cy=Math.round(y+(v-y)*i/n);
    for(let j=-r;j<=r;j++){
      const span=Math.round(Math.sqrt(r*r-j*j));
      ctx.fillRect(cx-span,cy+j,2*span+1,1);
    }
  }
}

// A rigid knuckle mask wraps each handle. A small part of the back of the
// fist stays behind the weapon, so the fingers overlap only the handle.
function fingers(ctx,mask,[x,y,w,h],[ox,oy],[gx,gy],angle) {
  ctx.save();
  ctx.translate(gx,gy); ctx.rotate(angle);
  ctx.drawImage(mask,x,y,w,h,x-ox,y-oy,w,h);
  ctx.restore();
}

const steel=['#0a0811','#191327','#282444','#32377c','#475ab2','#8496df',
  '#d6d6ef','#fff2c7','#bb8052','#594147'];

// Armored forearm, from the recessed elbow to the wrist cuff. Each plate
// has a lit upper edge, dark undercut, paired steel rings and a brass pin.
const gauntlet=[
 '....000000000000.....',
 '..006777566096600....',
 '.087755556455956600..',
 '08765544554449559660.',
 '09554434433443392770.',
 '06443323443433213560.',
 '03432212335428212250.',
 '02322212344323216430.',
 '09232219333333229330.',
 '02322212344322212930.',
 '01222092232291882210.',
 '.0121099222112991110.',
 '..01111111111111000..',
 '....000000000000.....'
];

function armor(ctx,[x,y],[u,v]) {
  const len=Math.hypot(u-x,v-y);
  const dx=(u-x)/len, dy=(v-y)/len;
  // Sample on the output grid to keep single-pixel seams solid at steep angles.
  for(let j=Math.min(y,v)-7;j<=Math.max(y,v)+7;j++){
    for(let i=Math.min(x,u)-7;i<=Math.max(x,u)+7;i++){
      const col=Math.floor(((i-x)*dx+(j-y)*dy+4)*21/(len+5));
      const row=Math.round((j-y)*dx-(i-x)*dy+6);
      const color=steel[gauntlet[row]?.[col]];
      if(color)dot(ctx,i,j,color);
    }
  }
}

function piston(ctx,a,b) {
  line(ctx,a,b,5,steel[0]);
  line(ctx,a,b,4,steel[2]);
  line(ctx,a,b,3,steel[1]);
  line(ctx,[a[0],a[1]-2],[b[0],b[1]-2],1,steel[9]);
  line(ctx,[a[0],a[1]-2],[b[0],b[1]-2],0,steel[6]);
}

function coupler(ctx,x,y) {
  line(ctx,[x,y],[x,y],4,steel[0]);
  line(ctx,[x,y],[x,y],3,steel[9]);
  line(ctx,[x,y],[x,y],2,steel[2]);
  dot(ctx,x-2,y-2,steel[6],2);
  dot(ctx,x-1,y-3,steel[7],2);
  dot(ctx,x-1,y-1,steel[4],2,2);
  dot(ctx,x,y+2,steel[8],2);
}

function id(body,hands,{idle,duck,bent,mask},x,y,down,frame,left,action) {
  const rise=action==='aimRise', low=down || action==='aimReturn';
  const lift=frame===0?-1:0, sink=rise?13:low?7:0;
  const far=down?[x-2,y+31]:[x+23,y+21];
  const elbow=down?[93,60+lift]:[80,55+lift];
  piston(body,[68,40+sink],elbow);
  armor(body,elbow,far);
  coupler(body,...elbow);
  line(body,far,far,5,steel[1]);
  // Heel and toe contacts are common to the entire burst. Use the initial
  // bend of the approved duck as the base for a supported, two-foot stance.
  if (low) {
    if (rise) body.drawImage(bent,0,71,55,35,0,71,55,35);
    for(let i=66;i<96;i++){
      const row=i-Math.max(0,Math.round((95-i)*.13));
      const bend=Math.max(0,Math.round((15-Math.abs(i-81))*.17));
      const pull=Math.min(5,Math.round((i-66)*.25));
      if(rise) body.drawImage(bent,55,i,31,1,55-pull,i,31,1);
      else {
        body.drawImage(duck,55,row,36,1,55-pull,i,36,1);
        body.drawImage(duck,0,row,55,1,-bend,i,55,1);
      }
    }
    if(!rise) body.drawImage(idle,0,96,46,10,0,96,46,10);
    // Pivot the forward toe toward the viewer around the planted heel.
    body.drawImage(idle,21,95,23,11,53,95,20,11);
  } else body.drawImage(idle,0,62,W,44,0,62,W,44);
  // The head and chest stay over the pelvis. Recoil travels up the sockets.
  const top=sink+lift;
  body.drawImage(idle,27,30,49,15,27,30+top,49,15);
  body.save();
  body.translate(53,31+top);
  body.rotate(down ? .16 : .08);
  body.drawImage(idle,39,6,31,26,-14,-25,31,26);
  body.restore();
  body.drawImage(idle,39,45,33,5,39,45+top,33,5);
  // Continue the blue breastplate into the segmented waist behind the wrists.
  dot(body,42,49+top,steel[0],26,14);
  for(const [i,w] of [15,14,12].entries()){
    const r=49+top+4*i;
    dot(body,53,r,steel[2],w,3);
    dot(body,54,r,steel[3],w-3,2);
    dot(body,56,r,steel[5],4);
    dot(body,53,r+2,steel[9],w-5);
    dot(body,65-i,r,steel[8]);
  }
  body.drawImage(idle,54,58,9,9,54,58+top,9,9);
  body.drawImage(idle,36,62,20,8,36,57+top,20,8);
  const joint=low?[42,60+lift]:[40,54+lift];
  piston(body,[36,41+top],joint);
  armor(body,[37,41+top],joint);
  body.drawImage(idle,27,30,22,14,27,30+top,22,14);
  // Near arm crosses in front of the receiver. The other hand sits on
  // the lower handle, 31 pixels along the weapon's axis.
  const wrist=[x-4,y+1];
  piston(hands,joint,wrist);
  armor(hands,joint,wrist);
  coupler(hands,...joint);
  const cuff=[x-6,y+1];
  line(hands,cuff,[x-1,y],5,steel[0]);
  line(hands,cuff,[x-1,y],4,steel[2]);
  dot(hands,x-7,y-3,steel[6],3);
  dot(hands,x-5,y-2,steel[4],2,3);
  dot(hands,x-7,y+3,steel[9],2,2);
  line(hands,[x,y],[x,y],5,steel[0]);
  if(down){
    hands.translate(2*x,0); hands.scale(-1,1);
  }
  fingers(hands,mask,[44,49,43,13],[50,57],[x,y],down?Math.PI/2:Math.PI/4);
}

function glove(ctx,a,b,palm) {
  for(const [from,to] of [[a,b],[b,palm]]) {
    line(ctx,from,to,3,'#100913');
    line(ctx,from,to,2,'#402639');
    line(ctx,[from[0],from[1]+1],[to[0],to[1]+1],1,'#211624');
    line(ctx,[from[0],from[1]-1],[to[0],to[1]-1],0,'#805e73');
  }
  dot(ctx,b[0]-1,b[1]-2,'#aa7b86',2);
}

function cyber(ctx,a,b,palm) {
  for(const [from,to] of [[a,b],[b,palm]]) {
    const upper=from===a;
    line(ctx,from,to,3,'#130914');
    line(ctx,from,to,2,'#582b3c');
    line(ctx,from,to,1,'#25131e');
    line(ctx,[from[0]+1,from[1]-1],[to[0]+1,to[1]-1],0,'#c89c9e');
    if(upper)line(ctx,a,b,0,'#d72c32');
  }
  line(ctx,b,b,3,'#100912');
  line(ctx,b,b,2,'#754151');
  line(ctx,b,b,1,'#230d1e');
  dot(ctx,b[0],b[1]-2,'#ffe0c5',2);
  dot(ctx,b[0],b[1],'#ff4a45');
  dot(ctx,b[0]-1,b[1]-3,'#ea3442');
  dot(ctx,Math.round((palm[0]+b[0])/2),Math.round((palm[1]+b[1])/2),'#e33545',2);
}

function lotus(body,hands,{idle,duck,bent,mask,diagonal},x,y,down,frame,left,action) {
  const rise=action==='aimRise', low=down || action==='aimReturn';
  const lift=frame===0?-1:0, sink=rise?6:0;
  if (low) {
    if (rise) body.drawImage(bent,0,69,57,37,0,69,57,37);
    for(let i=rise?69:63;i<98;i++){
      const row=i-Math.max(0,Math.round((98-i)*.07));
      const pull=Math.min(6,Math.max(0,Math.round((i-63)*.23)))-Math.max(0,Math.round((i-90)*.3));
      if (rise) body.drawImage(bent,57,i,30,1,57-pull,i,30,1);
      else {
        body.drawImage(duck,57,row,30,1,57-pull,i,30,1);
        body.drawImage(duck,0,row,57,1,0,i,57,1);
      }
    }
    if (!rise) body.drawImage(duck,0,98,53,8,0,98,53,8);
    body.drawImage(idle,64,98,15,8,62,98,11,8);
    body.drawImage(idle,30,41,32,18,29,48+lift+sink,32,18);
    body.save();
    body.translate(51,48+lift+sink);
    body.rotate(.19);
    body.drawImage(idle,30,21,32,22,-21,-20,32,22);
    body.restore();
    body.drawImage(idle,51,55,10,5,50,62+sink,10,5);
  } else {
    // Keep the approved upright silhouette, hair and stance at their exact pixels.
    body.drawImage(diagonal,0,0,68,42,0,0,68,42);
    body.drawImage(diagonal,0,42,62,H-42,0,42,62,H-42);
    body.drawImage(diagonal,62,63,38,46,62,63,38,46);
  }
  const near=low?[50,51+lift+sink]:[53,44+lift];
  const far=low?[59,52+lift+sink]:[60,46+lift];
  const palm=[x,y], support=[x-2,y-2];
  const elbow=down?(left?[68,60+lift+sink]:[59,63+lift+sink]):(left?[70,y-9]:[65,y-10]);
  const brace=down?(left?[56,65+lift+sink]:[68,60+lift+sink]):[63,y-3];
  if (down && x>73) { elbow[0]+=2; brace[0]+=2; }
  if (!left) glove(body,far,brace,support);
  cyber(body,left?far:near,elbow,palm);
  if (left) glove(body,near,brace,support);
  else body.drawImage(idle,46,39,10,11,near[0]-5,near[1]-5,10,11);
  line(body,palm,palm,3,'#140c17');
  line(hands,support,[x-1,y],1,'#503042');
  dot(hands,x-2,y-2,'#c69a96',2);
  dot(hands,x-3,y-1,'#744152',1,2);
  fingers(hands,mask,left?[80,41,6,6]:[75,43,6,6],left?[83,43]:[78,45],palm,down?Math.PI/2:Math.PI/4);
}

// buildGroundAim(true,true) exports just the wider Phase 2.5 vertical grips.
export async function buildGroundAim(save=true,wide=false) {
  const {heroes}=await (await fetch('./js/data/assets.json')).json();
  const results={};
  for(const [key,hero] of Object.entries(heroes)) {
    const sheet=cell(W*3,H*(wide?8:16));
    for(const [side,dir] of Object.entries(hero.facings)) {
      const left=side==='left', clips=dir.animations;
      const [base,hand,deck]=await Promise.all([dir.body,dir.hands,clips.airDiagonal.sheet].map(async path=>{
        const img=new Image(); img.src=path; await img.decode(); return img;
      }));
      const parts={idle:source(base,clips.idle,left), duck:source(base,clips.duck,left),
        bent:source(base,clips.duck,left,1),mask:source(hand,clips.idle,left)};
      for (const action of wide ? ['aimDown','aimRise'] : ['aimDown','aimDiagonal','aimRise','aimReturn']) {
        const clip=clips[wide?action+'Wide':action];
        clip.grips.forEach(([gx,y],frame)=>{
          const x=left?W-1-gx:gx, body=cell(), hands=cell();
          const pose=key==='id-01'?id:lotus;
          if(key==='black-lotus' && action==='aimDiagonal') parts.diagonal=source(deck,clips.airDiagonal,left,frame);
          pose(body,hands,parts,x,y,clip.aim===2,frame,left,action);
          sheet.save();
          sheet.translate(W*(frame+Number(left)),H*clip.row);
          if (left) sheet.scale(-1,1);
          sheet.drawImage(body.canvas,0,0);
          sheet.drawImage(hands.canvas,0,H);
          sheet.restore();
        });
      }
    }
    // Keep silhouettes and hand masks on the game's binary alpha grid.
    const pixels=sheet.getImageData(0,0,sheet.canvas.width,sheet.canvas.height);
    for(let i=3;i<pixels.data.length;i+=4) {
      pixels.data[i]=pixels.data[i]>=128 ? 255 : 0;
    }
    sheet.putImageData(pixels,0,0);
    const link=document.createElement('a');
    link.download=key+(wide?'-wide-aim.png':'-ground-aim.png');
    link.href=sheet.canvas.toDataURL();
    results[key]=link.href.split(',')[1];
    if(save) link.click();
  }
  return results;
}
