import {boot,ev,stop} from './browser.mjs';
import assert from 'node:assert/strict';

async function centeredDeck() {
  const {loadArt,drawHero}=await import('./js/engine/art.js');
  const {weaponFor}=await import('./js/data/weapons.js');
  const {stance}=await import('./art-source/lotus-front.js');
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
  const ctx=layer(),body=layer(),weapon=layer(),hands=layer();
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
  const errors=[],reference=new Map();
  let feet;
  let samples=0;
  for(const side of ['right','left'])for(const key of 'DMSE')for(const level of [1,2]){
    const axis=side==='right'?55:92, gun=weaponFor(hero,key,level);
    for(const [action,frame] of [['aimDown',0],['aimDown',1],['aimDown',2],['aimRise',0]]){
      // In projection the hands overlap the waist. Check both inseams
      // independently from the straps down, including the weapon outline.
      const legs=layer();
      legs.translate(axis,0);
      stance(legs);
      const lower=read(legs);
      for(const flash of [-1,0,1,2]){
        for(const p of [ctx,body,weapon,hands])p.clearRect(0,0,w,h);
        const m=drawHero(ctx,art,hero.id,axis,106,action,frame,flash,side,0,2,gun);
        const test=(ok,what)=>{if(!ok)errors.push([side,key,level,action,frame,flash,what])};
        test(m.x===axis&&Math.abs(m.dx)<1e-10&&m.dy===1,'vertical axis');
        test(m.y>=76&&m.y<103,'muzzle above deck');
        const image=ctx.getImageData(axis-25,20,50,86).data;
        const id=[key,level,action,frame,flash].join('/');
        if(side==='right')reference.set(id,image);
        else test(image.every((v,i)=>v===reference.get(id)[i]),'facing changed the front view');
        const shots=volley({spreadStep:0},m,gun,0,1);
        test(shots.every(s=>s.x===axis&&s.y===m.y&&s.vy>0),'launch origin');
        test(Math.abs(shots.reduce((t,s)=>t+s.vx,0))<1e-7,'center of fan');
        const b=read(body),g=read(weapon),f=read(hands);
        const contact=[0,0],clipping=[];
        for(let i=0;i<g.length;i++)if(g[i]){
          const x=i%w,y=Math.floor(i/w);
          if(f[i])contact[Number(x>=axis)]++;
          // Check below the belt, independently of the overlapping fingers.
          if(y>=68 && lower[i])clipping.push([x,y]);
        }
        test(!clipping.length,'leg overlap '+JSON.stringify(clipping));
        test(contact.every(n=>n>0),'hand coverage '+contact);
        const sole=body.getImageData(axis-20,90,40,16).data.join(',');
        feet??=sole;
        test(sole===feet&&b.slice(105*w,106*w).some(Boolean),'boot lock');
        test(b.some((v,i)=>v && i%w<axis && (v&255)===255 && ((v>>>8)&255)===39),'cyber shoulder on viewer left');
        test(!b.slice(0,26*w).some(Boolean) && b.slice(26*w,28*w).some(Boolean),'standing height');
        test(g[m.y*w+axis] || (g[m.y*w+axis-3] && g[m.y*w+axis+3]),'emitter at launch point');
        samples++;
      }
    }
  }
  return {samples,count:errors.length,errors:[...new Set(errors.map(e=>e[0]+' '+e[1]+' '+e[3]+' '+e[6]))]};
}
await boot();
try{
  const result=await ev('('+centeredDeck.toString()+')()');
  console.log(result);
  assert.equal(result.count,0);
  assert.equal(result.samples,256);
}finally{await stop()}
