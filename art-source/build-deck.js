// Phase 2.4 upper bodies used in airborne poses. With the local game open, run
// await (await import('./art-source/build-deck.js')).buildDeck()
// Save the two downloads as deck.png in the corresponding hero directories.
const W = 148, H = 112;
function cell(w=W,h=H) {
  const c = document.createElement('canvas');
  c.width=w; c.height=h;
  const ctx=c.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  return ctx;
}

// Pose in right-facing coordinates, using the actual near/far artwork for each side.
function source(image,left) {
  const ctx=cell();
  if (left) { ctx.translate(W,0); ctx.scale(-1,1); }
  ctx.drawImage(image,0,0,W,H,0,0,W,H);
  return ctx.canvas;
}

function pivot(ctx,src,[x,y,w,h],[ox,oy],[tx,ty],angle) {
  ctx.save();
  ctx.translate(tx,ty); ctx.rotate(angle);
  ctx.drawImage(src,x,y,w,h,x-ox,y-oy,w,h);
  ctx.restore();
}

// Overlapping runs of solid pixels give each arm a continuous dark outline.
// The two radius values taper the plate at the wrist or elbow joint.
function stroke(ctx,from,to,r1,r2,color,offset=0) {
  const [x,y]=from, dx=to[0]-x, dy=to[1]-y;
  const n=Math.max(Math.abs(dx),Math.abs(dy),1);
  ctx.fillStyle=color;
  for (let i=0;i<=n;i++) {
    const r=Math.round(r1+(r2-r1)*i/n);
    for (let j=-r;j<=r;j++) {
      const span=Math.round(Math.sqrt(r*r-j*j));
      ctx.fillRect(Math.round(x+dx*i/n)-span, Math.round(y+dy*i/n)+j+offset,2*span+1,1);
    }
  }
}

function piston(ctx,a,b) {
  stroke(ctx,a,b,5,4,'#0c0914');
  stroke(ctx,a,b,4,3,'#382f46');
  stroke(ctx,a,b,2,2,'#121329',1);
  stroke(ctx,a,b,1,1,'#716477',-2);
  stroke(ctx,a,b,0,0,'#e1bb98',-2);
}

function bracer(ctx,a,b) {
  const [x,y]=a, [u,v]=b;
  const point=t=>[Math.round(x+(u-x)*t),Math.round(y+(v-y)*t)];
  const l=point(.15), r=point(.72);
  piston(ctx,a,b);
  stroke(ctx,l,r,6,5,'#0e0914');
  stroke(ctx,l,r,5,4,'#302236');
  stroke(ctx,l,r,4,3,'#1d2245',-1);
  stroke(ctx,l,r,3,2,'#2c3986',-2);
  stroke(ctx,l,r,2,1,'#505cac',-3);
  stroke(ctx,l,r,1,0,'#8195d2',-3);
  stroke(ctx,l,point(.39),0,0,'#fff5cd',-4);
  stroke(ctx,l,point(.35),0,0,'#293970');
  stroke(ctx,point(.41),point(.56),0,0,'#97767a',3);
  for(const t of [.22,.63,.77]) {
    const [px,py]=point(t);
    ctx.fillStyle='#161427';
    ctx.fillRect(px-1,py-4,2,3); ctx.fillRect(px,py-1,2,4);
    ctx.fillStyle='#796267'; ctx.fillRect(px,py-3,1,3);
    ctx.fillStyle='#ffd2a0'; ctx.fillRect(px+1,py-4,2,1);
    ctx.fillStyle='#4867bc'; ctx.fillRect(px-2,py+1,2,1);
  }
  stroke(ctx,point(.52),point(.54),0,0,'#fbad43',-1);
}

function mech(body,hands,src,mask,x,y,vertical,kick,left,heavy) {
  const lean=vertical?11:6, lift=kick===0?-1:0;
  const angle=vertical?Math.PI/2:Math.PI/4;
  const far=[x+Math.round(31*Math.cos(angle)),y+Math.round(31*Math.sin(angle))];
  const elbow=heavy?[105,66+lift]:vertical?[103,59+lift]:[89,51+lift];
  piston(body,[68+lean,43],elbow);
  bracer(body,elbow,far);
  // Keep the entire stance below the belt, then shift the cuirass over the leading leg.
  for (let row=62;row<106;row++) {
    const shift=Math.min(7,Math.floor((row-62)/2));
    body.drawImage(src,0,row,56,1,0,row,56,1);
    body.drawImage(src,56,row,39,1,56-shift,row,39,1);
  }
  for(let row=30;row<63;row++) {
    const shift=Math.round(lean*Math.min(1,(63-row)/23));
    const from=row<45?26:row<55?39:42;
    const end=row<45?76:row<51?72:64;
    body.drawImage(src,from,row,end-from,1,from+shift,row,end-from,1);
  }
  // Continue the original segmented waist behind the raised gauntlet.
  for (let row=45;row<62;row++) {
    const edge=44+Math.round((61-row)*.28);
    body.clearRect(36,row,edge-36,1);
    body.fillStyle='#100912'; body.fillRect(edge,row,16,1);
    body.drawImage(src,54,row,9,1,edge+3,row,13,1);
  }
  pivot(body,src,[35,62,18,8],[44,66],[48,59],.31);
  pivot(body,src,[32,6,39,26],[51,30],[51+lean,32+lift],vertical?.25:.17);
  // The near arm crosses the chest, with the forearm on top of the receiver.
  const joint=heavy?[68,58+lift]:vertical?[68,54+lift]:[55,55+lift];
  bracer(body,[40+lean,40+lift],joint);
  pivot(body,src,[27,30,22,15],[38,37],[38+lean,38+lift],-.1);
  bracer(hands,joint,[x,y]);
  pivot(hands,mask,[44,49,43,13],[50,57],[x,y],angle);
}

function sleeve(ctx,a,b,c) {
  for(const [from,to] of [[a,b],[b,c]]) {
    stroke(ctx,from,to,3,2,'#100913');
    stroke(ctx,from,to,2,1,'#3f273a');
    stroke(ctx,from,to,1,0,'#211624',1);
    stroke(ctx,from,to,0,0,'#896379',-1);
  }
  stroke(ctx,b,b,1,1,'#624359');
}

function lotus(body,hands,src,mask,x,y,vertical,kick,left) {
  const lean=vertical?4:2, lift=kick===0?-1:0;
  const angle=vertical?Math.PI/2:Math.PI/4;
  const shoulder=[51+lean,44+lift];
  const elbow=vertical?[67,52+lift]:[66,50+lift];
  const glove=[x-2,y-2];
  const support=()=>sleeve(body,left?shoulder:[58+lean,47],[62+lean,vertical?60+lift:57+lift],glove);
  // Articulate the neck above the collar and leave both boots on the original baseline.
  body.drawImage(src,0,59,W,47,0,59,W,47);
  for(let row=41;row<59;row++){
    const shift=Math.round(lean*(59-row)/18);
    const end=row<49?62:row<54?63:61;
    body.drawImage(src,30,row,end-30,1,30+shift,row,end-30,1);
  }
  pivot(body,src,[30,19,32,24],[51,41],[51+lean,42+lift],vertical?.18:.12);
  if (!left) support();
  // Right arm changes depth with facing. Keep the red actuator visible above the glove.
  const a=left?[58+lean,44+lift]:shoulder;
  const b=left?[72,51+lift]:elbow;
  for(const [start,end] of [[a,b],[b,[x,y]]]) {
    stroke(body,start,end,3,2,'#110912');
    stroke(body,start,end,2,1,'#582b3c');
    stroke(body,start,end,1,0,'#241421',1);
    stroke(body,start,end,0,0,'#ddb8ac',-1);
  }
  stroke(body,a,b,0,0,'#c72f35');
  stroke(body,[b[0]+2,b[1]+3],[b[0]+3,b[1]+4],0,0,'#dc3442');
  stroke(body,b,b,2,2,'#160d1b');
  stroke(body,b,b,1,1,'#8a5764');
  stroke(body,b,b,0,0,'#ffb386',-1);
  if (!left) pivot(body,src,[46,39,10,11],[51,44],shoulder,.1);
  else support();
  stroke(body,[x,y],[x,y],3,3,'#140c17');
  stroke(hands,glove,[x-1,y],1,1,'#503042');
  pivot(hands,mask,left?[80,41,6,6]:[75,43,6,6],left?[83,43]:[78,45],[x,y],angle);
}

// buildDeck(true,true) exports only the Phase 2.5 high-clearance arm layers.
export async function buildDeck(save=true,heavy=false) {
  const {heroes}=await (await fetch('./js/data/assets.json')).json();
  const results={};
  for(const [id,hero] of Object.entries(heroes)) {
    if (heavy && id!=='id-01') continue;
    const sheet=cell(W*3,H*(heavy?4:8));
    for(const [side,dir] of Object.entries(hero.facings)) {
      const left=side==='left';
      const [src,mask]=await Promise.all([dir.body,dir.hands].map(async path=>{
        const img=new Image(); img.src=path; await img.decode(); return source(img,left);
      }));
      for (const name of heavy ? ['airHeavy'] : ['airDown','airDiagonal']) {
        const clip=dir.animations[name];
        clip.grips.forEach(([gx,y],frame)=>{
          const x=left?W-1-gx:gx, body=cell(), hands=cell();
          const pose=id==='id-01'?mech:lotus;
          pose(body,hands,src,mask,x,y,clip.aim===2,frame,left,heavy);
          sheet.save();
          sheet.translate(W*(frame+Number(left)),H*clip.row);
          if (left) sheet.scale(-1,1);
          sheet.drawImage(body.canvas,0,0);
          sheet.drawImage(hands.canvas,0,H);
          sheet.restore();
        });
      }
    }
    const link=document.createElement('a');
    link.download=heavy?'air-heavy.png':id+'-deck.png';
    link.href=sheet.canvas.toDataURL();
    results[id]=link.href.split(',')[1];
    if(save) link.click();
  }
  return results;
}
