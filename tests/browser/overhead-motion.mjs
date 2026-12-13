// One short synchronized loop from the live fighter clock and renderer.
// Run with the preview server on port 8073.
import {boot,ev,stop} from './browser.mjs';
import {apng,recorder} from './record.mjs';

async function setup(){
  const {Fighter}=await import('./js/entities/fighter.js');
  const {arena}=await import('./js/entities/sandbox.js');
  const {drawHero,loadArt}=await import('./js/engine/art.js');
  const art=await loadArt();
  const {heroes,effects}=art.manifest;
  const font=new FontFace('Arcade','url(./assets/ui/type/BarlowCondensed-ExtraBoldItalic.ttf)');
  document.fonts.add(await font.load());
  const width=3*(100+4*76),height=552;
  const cast=['D','D','M','S','E'].map((key,i)=>{
    const actor=new Fighter(i?'black-lotus':'id-01',0,500,arena);
    actor.equip(key,i===2||i===4?2:1);
    const hero=heroes[actor.id],weapon=actor.getWeapon(hero);
    actor.direction=i%2?'left':'right';
    const c=document.createElement('canvas');
    c.width=i?76:100;
    c.height=159;
    return {actor,hero,weapon,c,ctx:c.getContext('2d')};
  });
  // The recorder also accepts gameplay captures from the sandbox.
  window.ps=[];
  window.compose=(p,t)=>{
    const fire=t===9 || (t>=39 && t<70);
    const input={down:(_,k)=>k==='up'||(k==='fire' && fire)};
    p.fillStyle='#101720';p.fillRect(0,0,width,height);
    p.font='27px Arcade';p.textAlign='left';
    p.fillStyle='#ffb560';p.fillText('IRON DUST',14,31);
    p.fillStyle='#fff4e2';p.fillText('VERTICAL RECOIL',130,31);
    p.textAlign='right';p.font='bold 15px Consolas, monospace';p.fillStyle='#c1d0dd';
    p.fillText('2.6.5    /    3×    /    HALF SPEED',width-14,28);
    let x=0;
    cast.forEach(({actor,hero,weapon,c,ctx},i)=>{
      actor.update(1/60,input,hero);
      const {action=actor.state,frame,flash}=actor.sample(hero,effects.muzzle);
      const draw=facing=>{
        ctx.clearRect(0,0,c.width,c.height);
        drawHero(ctx,art,actor.id,i?38:45,154,action,frame,flash,facing,0,actor.aim,weapon);
      };
      draw(actor.direction);
      if(i && (t===0 || t===6 || t===9 || t===12)){
        const before=c.toDataURL();
        draw(actor.direction==='left'?'right':'left');
        if(before!==c.toDataURL())throw Error('Rear view changed with facing for '+weapon.name);
      }
      const col=c.width*3;
      p.fillStyle='#22303f';p.fillRect(x+1,44,col-2,33);
      p.font='18px Arcade';p.textAlign='left';
      p.fillStyle=i?'#ff9da7':'#86e4ed';p.fillText(weapon.name.toUpperCase(),x+10,67);
      p.textAlign='right';p.fillStyle='#fff4e2';p.fillText('L'+weapon.level,x+col-10,67);
      p.fillStyle='#445262';p.fillRect(x+1,78,col-2,462);
      p.fillStyle='#9babb5';p.fillRect(x+1,540,col-2,3);
      p.drawImage(c,x,78,col,c.height*3);
      x+=col;
    });
  };
  return [0,0,width,height,1];
}

await boot(false,true);
try{
  const bounds=await ev('('+setup+')()');
  await ev('('+recorder+')('+JSON.stringify(bounds)+',1,"comparison")');
  await ev('record(96,[])');
  const movie=await ev('movie');
  for(const frame of movie)frame.d*=2;
  apng('recoil-265',movie,'upward');
}finally{await stop()}
