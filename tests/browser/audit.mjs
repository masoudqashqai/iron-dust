export async function instrument25(){
 const {Fighter}=await import('./js/entities/fighter.js'),{Range}=await import('./js/entities/sandbox.js');
 const manifest=await (await fetch('./js/data/assets.json')).json();
 const sample=Fighter.prototype.sample,launch=Range.prototype.launch,advance=Range.prototype.update;
 const proto=CanvasRenderingContext2D.prototype, draw=proto.drawImage;
 const errors=[],result={frames:0,rounds:0,volleys:0,weaponDraws:0,flashDraws:0,projectiles:0,blasts:0,checks:0,hitEvents:0,scenarios:0};
 let active,gun,flare,trim;
 const actors=[],rounds=[];
 function check(pred,reason,data=[]){
  result.checks++;
  if(!pred&&errors.length<20)errors.push([window.caseName,reason,data]);
 }
 function close(u,v,reason,eps=.00015){check(Math.abs(u-v)<eps,reason,[u,v]);}
 window.audit=()=>({errors,result});
 window.counters={};
 function tick(name){counters[name]=(counters[name]??0)+1}
 Fighter.prototype.sample=function(...args){
  const ans=sample.apply(this,args),w=this.getWeapon(args[0]);
  actors[this.player]=this;
  active={actor:this,weapon:w,frame:ans.frame,flash:ans.flash,clip:ans.action||this.state};
  gun=flare=trim=null;
  check(ans.frame>=0 && ans.frame<args[0].facings[this.direction].animations[active.clip].count,'clip bounds',[active.clip,ans.frame,w.id]);
  return ans;
 };
 const expectedRow={'hmg':0,'heavy-shotgun':1,'smg':2,'sawed-off':3,rocket:4,rail:7};
 const inspected=new WeakSet();
 proto.drawImage=function(img,...a){
  if(this.canvas.id==='room-canvas'){
   const src=img.src?.split('?')[0]??'';
   if(src.includes('/weapons/')){
    const {actor,weapon:w,flash}=active;
    const c=this.getTransform();
    check(!this.imageSmoothingEnabled,'weapon smoothing');
    if(src.endsWith('/lotus-down.png')){
      const index='DMSE'.indexOf(w.category);
      const up=actor.aim===-2;
      check(actor.id==='black-lotus' && (up?actor.grounded && ['idle','fire'].includes(actor.state):actor.state==='aimDown'),'vertical sprite scope');
      check(actor.hitbox(manifest.heroes[actor.id]).height===71,'standing collision');
      check(a[0]===(w.level-1)*16 && a[1]===index*48,'front weapon and level',a);
      const p=c.transformPoint({x:a[4]+8,y:a[5]+12+w.muzzle[0]-w.grip[0]});
      gun={x:p.x,y:p.y,dx:0,dy:c.d,src};
      result.weaponDraws++;
    }else if(src.endsWith('-trim.png')){
      check(src.endsWith(w.trim),'upgrade trim',[src,w.id,w.trim]); trim=c;
    }else{
      check(src.endsWith(w.path),'gun image',[src,w.id,w.path]);
      check(img.naturalWidth===w.size[0]&&img.naturalHeight===w.size[1],'gun dimensions',[img.naturalWidth,img.naturalHeight,w.size]);
      const recoil=flash===0?w.kick:flash===1?Math.floor(w.kick/2):0;
      check(a[0]===-w.grip[0]-recoil && a[1]===-w.grip[1],'grip/recoil',[w.id,flash,...a]);
      const p=c.transformPoint({x:a[0]+w.muzzle[0],y:a[1]+w.muzzle[1]});
      gun={x:p.x,y:p.y,dx:c.a,dy:c.b,src};
      result.weaponDraws++;
    }
   } else if(src.includes('/effects/')){
    if(src.endsWith('/ordnance.png')){
      const row=a[1]/16;
      if(row!==8 && row!==9){
        const s=rounds.shift();
        check(!!s,'unexpected ordnance draw',[src,row]);
        if(s){
         const alternate={'heavy-shotgun':10,'sawed-off':11,rail:12};
         const expect=(s.weapon.level===2 && alternate[s.weapon.id] || expectedRow[s.weapon.id])+(s.weapon.id==='rocket'?Math.floor(36*s.age)%3:0);
         check(row===expect,'ordnance row',[s.weapon.id,row,expect]);
         check(a[2]===Math.min(48,Math.ceil(s.distance)),'trail size');
         result.projectiles++;tick('fx '+s.weapon.id+s.weapon.level);
        }
      }
    } else if(src.endsWith('blasts.png')){
      check(a[1]===0||a[1]===56,'blast row');
      check(rng.blasts.some(b=>b.weapon.id==='rocket' && a[6]===(b.weapon.level===1?112:132)),'blast ID and level',a);
      result.blasts++;
    } else {
      const {weapon:w,flash}=active;
      const fx=w.flash||manifest.effects.muzzle;
      check(src.endsWith(fx.path)&&flash>=0,'wrong flash',[w.id,flash,src,fx.path]);
      check(a[0]===fx.frameSize[0]*flash && a[6]===Math.round(w.flashScale*fx.frameSize[0]),'flash frame/size',[a,fx]);
      check(a[4]===-Math.round(fx.anchor[0]*w.flashScale) && a[5]===-Math.round(fx.anchor[1]*w.flashScale),'flash anchor',[a,fx]);
      flare=this.getTransform();
      close(gun.x,flare.e,'flash x');close(gun.y,flare.f,'flash y');
      result.flashDraws++;
    }
   } else if(img instanceof HTMLCanvasElement && img.height===8) {
     const s=rounds.shift();
     check(s?.weapon.category==='D','approved tracer',s?.weapon.id);
     if(s){
      check(img.width===s.projectile.trail+(s.projectile.heavy?11:9),'tracer width');
      if(!inspected.has(img)){
       const pixels=img.getContext('2d').getImageData(0,0,img.width,img.height).data;
       const hex=s.projectile.core.slice(1), col=[0,2,4].map(o=>parseInt(hex.slice(o,o+2),16));
       check(pixels.some((_,i)=>!(i%4)&&pixels[i]===col[0]&&pixels[i+1]===col[1]&&pixels[i+2]===col[2]),'approved tracer core',[s.weapon.id,col]);
       inspected.add(img);
      }
      result.projectiles++;tick('fx '+s.weapon.id+s.weapon.level);
     }
   }
  }
  return draw.call(this,img,...a);
 };
 Range.prototype.launch=function(a,m,w){
  const n=this.shots.length,ret=launch.apply(this,arguments),sign=a.direction==='right'?1:-1,theta=a.aim*Math.PI/4;
  check(active.actor===a&&active.weapon===w,'equipped launch');
  check(active.flash===0 && !!flare,'missing flash',active.flash);
  check(!!trim===(!!w.trim && !gun.src.endsWith('/lotus-down.png')),'trim presence');
  check(this.shots.length-n===w.pellets,'launch count');
  const view=document.querySelector('#room-canvas').getContext('2d').getTransform();
  close(gun.x,m.x+view.e,'muzzle x');close(gun.y,m.y,'muzzle y');
  close(gun.dx,m.dx,'muzzle dx');close(gun.dy,m.dy,'muzzle dy');
  if(a.id==='black-lotus' && a.state==='aimDown'){
    close(m.x,Math.round(a.x),'centered over the foot anchor');
    close(m.dy,1,'vertical deck direction');
  }
  close(m.dx,sign*Math.cos(theta),'heading x');
  close(m.dy,Math.sin(theta),'heading y');
  for(const s of this.shots.slice(n)){
   close(s.x,m.x,'start x');close(s.y,m.y,'start y');
   close(Math.hypot(s.vx,s.vy),w.projectileSpeed,'launch speed');
   check(s.damage===w.damage&&s.owner===a&&s.weapon===w&&s.projectile===w.projectile,'stale weapon');
   const minCos=Math.cos(w.spread*Math.PI/360);
   check((s.vx*m.dx+s.vy*m.dy)/s.speed>minCos-1e-8,'fan angle');
   result.rounds++;
  }
  result.volleys++;
  tick('fire '+a.state+' '+a.aim);
  return ret;
 };
 Range.prototype.update=function(dt){
  result.frames++;
  check(!rounds.length,'missing projectile draws',rounds.length);
  rounds.length=0;
  const before=this.shots.map(s=>({s,x:s.x,y:s.y,vx:s.vx,vy:s.vy}));
  const r=advance.apply(this,arguments);
  for(const {s,x,y,vx,vy} of before) if(this.shots.includes(s)){
    close(s.x,x+vx*dt,'step x');
    close(s.y,y+vy*dt+.5*s.weapon.gravity*dt*dt,'step y');
    rounds.push(s);
  }
  result.hitEvents+=this.hits.filter(h=>h.age===0).length;
  return r;
 };
 window.dev=(tag,p=0)=>{
  const kit=document.querySelectorAll('.test-kit [role=group]')[p];
  kit.querySelector('[data-category='+tag[0]+']').click();
  kit.querySelector('[data-level="'+tag[1]+'"]').click();
 };
 window.prepare=(label,tag,ms)=>{
  window.caseName=label;
  document.querySelector('.reset').click();clearLog();dev(tag);
  step(1,ms);
 };
 window.hud=(tag,p=0)=>{
  const a=actors[p], panel=document.querySelectorAll('.range-stats>div')[p],w=a.getWeapon(manifest.heroes[a.id]);
  const name=panel.querySelector('.equipped span');
  check(panel.dataset.weapon===tag&&tag===a.category+a.level,'weapon tag',[panel.dataset.weapon,tag,a.category,a.level]);
  check(name.textContent===w.name,'weapon name',[name.textContent,w.name]);
  check(name.scrollWidth<=name.clientWidth+1,'clipped HUD name',[name.textContent,name.scrollWidth,name.clientWidth]);
  check(panel.querySelector('.equipped strong').textContent==='LV '+a.level,'HUD level');
  check(panel.querySelector('.equipped em').textContent===(a.category==='E'?'E · Experimental':a.category),'HUD category');
  check([...panel.querySelectorAll('b')].every((v,i)=>+v.textContent===[a.hits,a.damage,a.kills][i]),'HUD stats');
  const icon=panel.querySelector('.equipped canvas');
  check(icon.getContext('2d').getImageData(0,0,52,21).data.some(v=>v),'missing HUD icon');
  const kit=document.querySelectorAll('.test-kit [role=group]')[p];
  check([...kit.querySelectorAll('[aria-pressed=true]')].map(b=>b.dataset.category||b.dataset.level).join('')===tag,'selector mismatch');
  result.scenarios++;
 };
 window.act=(tag,dir,state,aim,n,ms,cadence=false)=>{
  step(n,ms);hud(tag);
  const a=actors[0],w=a.getWeapon(manifest.heroes[a.id]),s=fired[0];
  check(s?.dir===dir && s?.s===state && s?.a===aim,'first launch state',[s?.dir,s?.s,s?.a,dir,state,aim]);
  if(cadence){
   const count=Math.ceil(w.roundsPerSecond*2);
   check(fired.length===count,'2-second cadence',[fired.length,count]);
   for(let i=0;i<fired.length;i++){
    const error=fired[i].time-fired[0].time-i/w.roundsPerSecond;
    check(error>-1e-7&&error<ms/1000+1e-6,'cadence drift',[i,error]);
   }
  }
 };
}
