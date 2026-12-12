import {boot,ev,stop,tmp} from './browser.mjs';
import {writeFileSync} from 'node:fs';

async function board(kind,category,level,scale) {
  const {loadArt,drawHero}=await import('./js/engine/art.js');
  const {flinch}=await import('./js/engine/hurt.js');
  const {weaponFor}=await import('./js/data/weapons.js');
  const art=await loadArt();
  const hurt=kind==='hurt';
  const defeat=hurt?null:await import('./js/engine/defeat.js');
  const columns=hurt?['IDLE','RUN','HIT','CATCH','SETTLE','READY']:defeat.phases.map(p=>Math.round(p*1000)+' MS');
  const w=148,h=126;
  function surface(width,height){
    const c=document.createElement('canvas');
    c.width=width;c.height=height;
    const p=c.getContext('2d');p.imageSmoothingEnabled=false;
    return p;
  }
  const p=surface(columns.length*w,4*h);
  p.fillStyle='#19202f';p.fillRect(0,0,p.canvas.width,p.canvas.height);
  for(const [row,id] of ['id-01','id-01','black-lotus','black-lotus'].entries()){
    const hero=art.manifest.heroes[id],weapon=weaponFor(hero,category,level);
    const facing=row%2?'left':'right';
    for(const [i,label] of columns.entries()){
      const x=w*i+(row%2?93:55),y=row*h+106;
      p.fillStyle=(i+row)%2?'#435061':'#3e4a5a';p.fillRect(w*i,row*h,w,106);
      p.fillStyle='#b9ccdb';p.font='bold 11px monospace';p.textAlign='center';
      p.fillText(label,i*w+w/2,y+14);
      if(hurt){
        const reaction=i>=2 && i<=4?flinch(id,[.3,.6,.85][i-2],facing):null;
        drawHero(p,art,id,x,y,i===1?'run':'idle',0,-1,facing,0,0,weapon,reaction);
      }else defeat.drawDefeat(p,art,id,x,y,facing,weapon,defeat.phases[i]);
    }
  }
  const zoom=surface(p.canvas.width*scale,p.canvas.height*scale);
  zoom.drawImage(p.canvas,0,0,zoom.canvas.width,zoom.canvas.height);
  return zoom.canvas.toDataURL().split(',')[1];
}
await boot(false,true);
try {
  const [, ,kind='hurt',slot='D',level=1]=process.argv;
  for(const zoom of [1,kind==='hurt'?3:2]){
    const image=await ev('('+board.toString()+')('+JSON.stringify(kind)+','+JSON.stringify(slot)+','+level+','+zoom+')');
    const file=kind+'-'+slot+'-'+zoom+'x.png';
    writeFileSync(process.argv.includes('--save')?'previews/survival-'+file:tmp+file,Buffer.from(image,'base64'));
  }
}finally{await stop()}
