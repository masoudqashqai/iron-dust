// Run from the project root with the local preview server on port 8073.
// node art-source/phase-265/build-lineup.mjs
import {writeFileSync} from 'node:fs';
import {boot,ev,stop} from '../../tests/browser/browser.mjs';

async function render(){
  const {drawStudy,sweptHair}=await import('./art-source/phase-265/lineup.js');
  const {lotusBrush,directHair}=await import('./art-source/phase-265/masters.js');
  const {centered}=await import('./js/data/lotus-poses.js');
  const {categories,weaponFor}=await import('./js/data/weapons.js');
  const {heroes,frameSize:[w,h],footAnchor:[ax,ay]}=await (await fetch('./js/data/assets.json')).json();
  const {cell:[cw,ch],pivot:[px,py]}=centered;
  const output={};
  const pad=24;

  function surface(width=w,height=h){
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    const p=canvas.getContext('2d');
    p.imageSmoothingEnabled=false;
    return p;
  }
  async function load(path){
    const image=new Image();
    image.src=path;
    await image.decode();
    return image;
  }
  const folder='art-source/phase-265/';
  const [props,master,gloves]=await Promise.all([
    load(centered.weapons),load(folder+'lotus-A.png'),load(folder+'lotus-A-hands.png')
  ]);
  const encode=p=>p.canvas.toDataURL('image/png').split(',')[1];
  const pixels=p=>p.getImageData(0,0,w,h).data;
  // The original and revised hair silhouettes are the only places where
  // the approved D/S body pixels can differ. The gloves stay identical.
  const mask=surface();
  directHair(lotusBrush(mask));
  sweptHair(lotusBrush(mask));
  const hair=pixels(mask);
  function checkLayer(p,reference,category,name){
    if(w!==148||h!==112)throw Error('Incorrect native dimensions');
    const data=pixels(p);
    let bottom=-1;
    for(let i=3;i<data.length;i+=4){
      if(data[i]===255)bottom=Math.floor(i/(4*w));
      else if(data[i])throw Error('Partial alpha in '+name);
    }
    if(bottom<0 || (reference===master && bottom!==ay-1))throw Error('Check baseline in '+name);
    if(approved(category)){
      const saved=surface();
      saved.drawImage(reference,0,0);
      const original=pixels(saved);
      if(data.some((v,i)=>v!==original[i] && (reference===gloves || !hair[i-i%4+3])))
        throw Error('Approved pose changed outside the hair');
      // D and S share this new body and their original glove layer.
      if(category==='D' && reference===master)output[folder+'lotus-A-swept.png']=encode(p);
    }else{
      output[folder+name+'.png']=encode(p);
    }
  }

  function approved(category){
    return category==='D'||category==='S';
  }

  function study(category){
    const {id,name}=weaponFor(heroes['black-lotus'],category,1);
    const body=surface(),front=surface(),pose=surface(w,h+pad);
    const [x,y]=drawStudy(body,front,category);
    checkLayer(body,master,category,'lotus-A-'+id);
    // Keep the existing foreground slot even when only the plate is near.
    checkLayer(front,gloves,category,'lotus-A-'+id+'-hands');
    pose.drawImage(body.canvas,0,pad);
    pose.save();
    pose.translate(x,y+pad);
    pose.scale(1,-1);
    pose.drawImage(props,0,centered.grips[category].index*ch,cw,ch,-px,-py,cw,ch);
    pose.restore();
    pose.drawImage(front.canvas,0,pad);
    return {category,name,src:pose.canvas};
  }

  const poses=categories.map(study);
  const type=new FontFace('Arcade','url(./assets/ui/type/BarlowCondensed-ExtraBoldItalic.ttf)');
  document.fonts.add(await type.load());
  const margin=16,col=272,gap=2;
  const width=2*margin+col*poses.length-gap;
  const p=surface(width,680);
  const ivory='#fff4e2',orange='#ffb560',rose='#ff96a8',grey='#c1d0dd',aqua='#8ce9d5';
  const accents={D:ivory,M:'#68c6ff',S:'#61edc4',E:'#ff6270'};
  function fill(x,y,w,h,ink){
    p.fillStyle=ink;
    p.fillRect(x,y,w,h);
  }
  function label(x,y,s,size,ink,mono=false,right=false){
    p.font=mono?'bold '+size+'px Consolas, monospace':size+'px Arcade';
    p.fillStyle=ink;
    p.textAlign=right?'right':'left';
    p.fillText(s.toUpperCase(),x,y);
  }
  fill(0,0,width,680,'#101720');
  fill(margin,15,5,29,orange);
  label(31,41,'Iron Dust',32,orange);
  label(165,41,'Black Lotus',28,rose);
  label(312,40,'Vertical aim',23,ivory);
  label(width-margin,37,'Rear A   /   Both facings   /   Level 1   /   Revision 03',15,grey,true,true);

  for(const [i,{category,name,src}] of poses.entries()){
    const x=margin+i*col,ref=approved(category);
    fill(x,60,col-gap,40,'#222f3e');
    fill(x+9,68,24,24,accents[category]);
    label(x+16,86,category,18,'#111a25',true);
    label(x+42,87,name,20,ivory);
    label(x+col-12,84,ref?'Pose OK':'Study',12,ref?aqua:orange,true,true);
    for(const [scale,top] of [[1,102],[3,244]]){
      const floor=top+132*scale;
      const center=x+(col-gap)/2;
      fill(x,top,col-gap,140*scale,'#445262');
      fill(x,floor,col-gap,scale,'#9babb5');
      fill(x,floor+scale,col-gap,7*scale,'#293747');
      p.drawImage(src,center-ax*scale,floor-(ay+pad)*scale,src.width*scale,src.height*scale);
      if(i===0){
        fill(x,top,82,23,'#2c3a49');
        label(x+8,top+16,scale===1?'1× Native':'3× Detail',13,ivory,true);
      }
    }
  }
  output['previews/lotus-rear-A-v3.png']=encode(p);
  return output;
}

await boot(false,true);
try{
  const result=await ev('('+render+')()');
  for(const [path,data] of Object.entries(result)){
    writeFileSync(path,Buffer.from(data,'base64'));
    console.log(path);
  }
}finally{
  await stop();
}
