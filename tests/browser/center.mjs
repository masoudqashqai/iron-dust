import {loadPrevious} from './previous.mjs';
import {boot,ev,stop} from './browser.mjs';
import assert from 'node:assert/strict';

async function centeredDeck() {
  const {loadArt,drawHero}=await import('./js/engine/art.js');
  const {weaponFor}=await import('./js/data/weapons.js');
  const {stance}=await import('./art-source/lotus-turn.js');
  const {centered}=await import('./js/data/lotus-poses.js');
  const {volley}=await import('./js/engine/projectiles.js');
  const art=await loadArt(), hero=art.manifest.heroes['black-lotus'];
  const w=148,h=112;
  const layer=()=>{
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    const p=c.getContext('2d',{willReadFrequently:true});
    p.imageSmoothingEnabled=false;
    return p;
  };
  const ctx=layer(),body=layer(),weapon=layer(),hands=layer(),priorView=layer();
  const draw=ctx.drawImage.bind(ctx);
  ctx.drawImage=function(img,...args){
    const path=img.src?.split('?')[0];
    const dest=path?.endsWith(centered.path)?(args[1]/h%2?hands:body)
      :path?.includes('/weapons/')?weapon:null;
    if(dest){
      dest.save();dest.setTransform(ctx.getTransform());dest.drawImage(img,...args);dest.restore();
    }
    draw(img,...args);
  };
  const read=p=>new Uint32Array(p.getImageData(0,0,w,h).data.buffer);
  const errors=[];
  const idle=art.images.get(hero.facings.right.body);
  let samples=0;
  for(const side of ['right','left'])for(const key of 'DMSE')for(const level of [1,2]){
    const axis=side==='right'?55:92, gun=weaponFor(hero,key,level);
    const still=layer();
    drawHero(still,art,hero.id,axis,106,'idle',0,-1,side);
    const original=read(still);
    for(const [action,frame,oldFrame] of [['aimDown',0,0],['aimDown',1,0],['aimDown',2,1],
        ['aimDown',3,2],['aimDown',4,2],['aimRise',0,0]]){
      // In projection the hands overlap the waist. Check both inseams
      // independently from the straps down, including the weapon outline.
      const legs=layer();
      legs.translate(axis,0);
      if(side==='left'){legs.translate(1,0);legs.scale(-1,1)}
      stance(legs,idle);
      const lower=read(legs);
      for(const flash of [-1,0,1,2]){
        for(const p of [ctx,body,weapon,hands])p.clearRect(0,0,w,h);
        const m=drawHero(ctx,art,hero.id,axis,106,action,frame,flash,side,0,2,gun);
        const saved=prior.drawHero(priorView,prior.art,hero.id,axis,106,action,oldFrame,flash,side,0,2,gun);
        const test=(ok,what)=>{if(!ok)errors.push([side,key,level,action,frame,flash,what])};
        test(JSON.stringify(m)===JSON.stringify(saved),'muzzle changed from Phase 2.5.2');
        test(m.x===axis&&Math.abs(m.dx)<1e-10&&m.dy===1,'vertical axis');
        test(m.y>=76&&m.y<103,'muzzle above deck');
        const shots=volley({spreadStep:0},m,gun,0,1);
        test(shots.every(s=>s.x===axis&&s.y===m.y&&s.vy>0),'launch origin');
        test(Math.abs(shots.reduce((t,s)=>t+s.vx,0))<1e-7,'center of fan');
        const b=read(body),g=read(weapon),f=read(hands);
        const readFace=read(ctx).slice(23*w,41*w);
        const contact=[0,0],clipping=[];
        for(let i=0;i<g.length;i++)if(g[i]){
          const x=i%w,y=Math.floor(i/w);
          if(f[i])contact[Number(x>=axis)]++;
          // Check below the belt, independently of the overlapping fingers.
          if(y>=68 && lower[i])clipping.push([x,y]);
        }
        test(!clipping.length,'leg overlap '+JSON.stringify(clipping));
        test(contact.every(n=>n>0),'hand coverage '+contact);
        // Use the approved idle cel itself for the feet and crown checks.
        // Our near-frontal turn shifts the crown one pixel toward the axis.
        test(b.slice(78*w,106*w).every((v,i)=>v===original[78*w+i]),'calves and boots match idle');
        const sign=side==='right'?1:-1;
        const top=Math.floor(b.findIndex(Boolean)/w);
        const crown=b.slice(top*w,(top+6)*w);
        test([1,2].some(dx=>crown.every((v,i)=>Math.abs(i%w-axis)>12 ||
          v===original[26*w+i+dx*sign])),'crown differs from idle');
        const diamond=b.slice(41*w,48*w);
        const red=(v)=>((v&255)===202 && ((v>>>8)&255)===45);
        test(diamond.some((v,i)=>i%w<axis-2 && red(v)),'mechanical shoulder on viewer left');
        test(b.slice(23*w,41*w).every((v,i)=>v===readFace[i]),'flash crossed face');
        test(top>=23 && top<=26,'head travel');
        test(g[m.y*w+axis] || (g[m.y*w+axis-3] && g[m.y*w+axis+3]),'emitter at launch point');
        samples++;
      }
    }
  }
  return {samples,count:errors.length,errors:[...new Set(errors.map(e=>e[0]+' '+e[1]+' '+e[3]+' '+e[6]))]};
}
await boot();
try{
  await ev(loadPrevious);
  const result=await ev('('+centeredDeck.toString()+')()');
  console.log(result);
  assert.equal(result.count,0);
  assert.equal(result.samples,384);
}finally{await stop()}
