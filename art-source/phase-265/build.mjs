// From the project root, with the local server running:
// node art-source/phase-265/build.mjs
// Draw static masters in an isolated browser. No game files are written.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {boot,ev,stop} from '../../tests/browser/browser.mjs';

// Each renderer gets its own aim cache. Only this offline tab knows these
// module names. Use the same Gatling, arms, framing and firing cel for all.
const files={};
// Preserve the rejected reference even after the approved sprites ship.
const referenceFile=path=>execFileSync('git',['show','1279ec6:'+path]);
for(const path of ['js/engine/lotus.js','js/data/lotus-poses.js','assets/characters/black-lotus/overhead.png']){
  files[path]=referenceFile(path).toString('base64');
}
function study(name,gaze){
  const module=(file,source)=>files['js/engine/'+name+'-'+file+'.js']=Buffer.from(source).toString('base64');
  module('gaze',gaze);
  module('aim',referenceFile('js/engine/aim.js').toString().replace('./gaze.js','./'+name+'-gaze.js'));
  module('art',referenceFile('js/engine/art.js').toString().replace('./aim.js','./'+name+'-aim.js'));
}
study('rejected',referenceFile('js/engine/gaze.js'));
study('previous',execFileSync('git',['show','1088554:js/engine/gaze.js']));
study('candidate',`export {helmet as lookUp} from '../../art-source/phase-265/masters.js';
  export {lookDown} from './gaze.js';`);

async function render(){
  const {lotus,hands,helmet}=await import('./art-source/phase-265/masters.js');
  const {loadArt,drawHero}=await import('./js/engine/rejected-art.js');
  const previous=await import('./js/engine/previous-art.js');
  const candidate=await import('./js/engine/candidate-art.js');
  const {centered}=await import('./js/data/lotus-poses.js');
  const art=await loadArt();
  const {heroes,frameSize:[w,h],footAnchor:[ax,ay]}=art.manifest;
  const id='id-01',bl='black-lotus',pad=16;
  const output={};
  function surface(width=w,height=h){
    const c=document.createElement('canvas');
    c.width=width;c.height=height;
    const p=c.getContext('2d');
    p.imageSmoothingEnabled=false;
    return p;
  }
  const encode=c=>c.toDataURL().split(',')[1];
  function master(name,c,body=true){
    if(c.width!==148 || c.height!==112)throw Error('Incorrect native dimensions');
    const rgba=c.getContext('2d').getImageData(0,0,w,h).data;
    let bottom=-1;
    for(let i=3;i<rgba.length;i+=4){
      if(rgba[i]!==0 && rgba[i]!==255)throw Error('Partial alpha in '+name);
      if(rgba[i])bottom=Math.floor(i/(w*4));
    }
    if(bottom<0 || (body && bottom!==ay-1))throw Error('Check baseline for '+name);
    output['art-source/phase-265/'+name+'.png']=encode(c);
  }
  function reference(actor,action,frame,aim,draw=drawHero){
    const p=surface(w,h+pad);
    draw(p,art,actor,ax,ay+pad,action,frame,-1,'right',0,aim);
    return p.canvas;
  }
  function pose(key){
    const body=surface(),front=surface(),p=surface(w,h+pad);
    lotus(body,key);
    const [x,y]=hands(front,key);
    master('lotus-'+key,body.canvas);
    master('lotus-'+key+'-hands',front.canvas,false);
    p.drawImage(body.canvas,0,pad);
    const {weapons,cell:[cw,ch],pivot:[px,py]}=centered;
    p.save();
    p.translate(x,y+pad);
    p.scale(1,-1);
    p.drawImage(art.images.get(weapons),0,0,cw,ch,-px,-py,cw,ch);
    p.restore();
    p.drawImage(front.canvas,0,pad);
    return p.canvas;
  }
  const study=reference(id,'fire',2,-2,candidate.drawHero);
  // Save just the proposed rigid assembly on the native grid. Keep the
  // composited arm edges of the live game out of the head drawing.
  const head=surface(),right=heroes[id].facings.right;
  const casing=(x,y,width,height)=>head.drawImage(art.images.get(right.body),
    2*w+x,right.animations.fire.row*h+y,width,height,x,y,width,height);
  casing(40,9,29,19);
  casing(52,28,17,5);
  casing(56,33,8,2);
  helmet(head);
  master('id-01-head',head.canvas,false);
  const grey='#c4d2de',aqua='#85e4ed',amber='#ffba61',rose='#ff9da7',ivory='#fff4e2';
  const robot=[
    ['Horizontal','Approved',grey,reference(id,'fire',2,0),9],
    ['Up   /   2.6.3','Previous',grey,reference(id,'fire',2,-2,previous.drawHero),6],
    ['Up   /   2.6.4','Rejected',rose,reference(id,'fire',2,-2),6],
    ['Up   /   2.6.5','Candidate',amber,study,6],
  ];
  const lotusRow=[
    ['Horizontal','Approved',grey,reference(bl,'fire',2,0),9],
    ['Down','Approved',grey,reference(bl,'aimDown',4,2),0],
    ['Up   /   2.6.4','Rejected',rose,reference(bl,'aimUp',4,-2),0],
    ['A    /    Rear','Candidate',amber,pose('A'),0],
    ['B    /    Rear ¾','Candidate',amber,pose('B'),0],
  ];

  const type=new FontFace('Arcade','url(./assets/ui/type/BarlowCondensed-ExtraBoldItalic.ttf)');
  document.fonts.add(await type.load());
  const p=surface(1200,1216);
  function fill(x,y,w,h,ink){p.fillStyle=ink;p.fillRect(x,y,w,h)}
  function label(x,y,s,size,ink,right=false,mono=false){
    p.font=mono?'bold '+size+'px Consolas, monospace':size+'px Arcade';
    p.textAlign=right?'right':'left';
    p.fillStyle=ink;
    p.fillText(s.toUpperCase(),x,y);
  }
  fill(0,0,1200,1216,'#101720');
  fill(20,16,5,28,amber);
  label(35,42,'Iron Dust',32,amber);
  label(171,42,'Vertical aim   /   Master review',27,ivory);
  label(1180,38,'Phase 2.6.5    /    Static poses',16,grey,true,true);

  function row(items,y,title,weapon,ink){
    const col=1160/items.length;
    label(20,y+23,title,24,ink);
    label(20+(items===robot?76:141),y+22,weapon,18,grey);
    label(1180,y+20,'Native 1×    /    Detail 3×',14,grey,true,true);
    for(const [i,[name,status,color,src,offset]] of items.entries()){
      const x=20+col*i;
      fill(x,y+33,col-2,34,'#222f3e');
      label(x+9,y+57,name,19,ivory);
      label(x+col-12,y+56,status,13,color,true,true);
      for(const [size,top] of [[1,y+68],[3,y+193]]){
        const height=123*size;
        const baseline=top+119*size;
        fill(x,top,col-2,height,i%2?'#414e5e':'#445262');
        fill(x,baseline,col-2,size,'#9babb5');
        fill(x,baseline+size,col-2,3*size,'#293747');
        const cx=x+Math.floor((col-2)/2)-offset*size;
        p.drawImage(src,cx-ax*size,baseline-(ay+pad)*size,src.width*size,src.height*size);
      }
    }
  }
  row(robot,58,'ID-01','Industrial Gatling   /   L1',aqua);
  row(lotusRow,58+578,'Black Lotus','Custom .44 Magnum   /   L1',rose);
  output['previews/vertical-masters-265.png']=encode(p.canvas);
  return output;
}

await boot(false,true,files);
try{
  const result=await ev('('+render+')()');
  for(const [path,data] of Object.entries(result)){
    writeFileSync(path,Buffer.from(data,'base64'));
    console.log(path);
  }
}finally{await stop()}
