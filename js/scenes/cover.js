// Coordinates are in the same 1152 × 648 space as the cover, never viewport pixels.
const rng=(lo,hi)=>lo+Math.random()*(hi-lo);
function sprite(smoke){
  const c=document.createElement('canvas'),g=c.getContext('2d');
  c.width=c.height=96;
  const n=smoke?11:1;
  for(let i=0;i<n;i++){
    const x=i?rng(25,70):48,y=i?rng(28,66):48,r=smoke?(i?rng(13,25):36):48;
    const gradient=g.createRadialGradient(x,y,0,x,y,r);
    if(smoke){
      gradient.addColorStop(0,y<46?'#ffac8378':'#734062a6');
      gradient.addColorStop(.52,'#ae607158');
      gradient.addColorStop(1,'#b55a7400');
    }else{
      gradient.addColorStop(0,'#ffecaa');
      gradient.addColorStop(.28,'#ff752e91');
      gradient.addColorStop(1,'#ff310400');
    }
    g.fillStyle=gradient;g.fillRect(0,0,96,96);
  }
  return c;
}

const stacks=[[35,428,58,14],[464,426,35,7],[798,322,62,18]];
const beacons=[[40,39],[155,42],[99,216],[88,281],[76,339],[753,388],
  [798,330],[829,274],[858,250],[873,345],[901,353],[944,332]];
// Keep a border inside the lit screen, cutting above the foreground dish.
const display=new Path2D('M905 221L1124 162L1140 274L1098 277L1056 299L907 328Z');
const slit=new Path2D('M334 97L377 85L376 90L334 101Z');
function interference(g,image,t){
  const sx=image.naturalWidth/1152,sy=image.naturalHeight/648;
  const phase=Math.floor(t*5);
  g.save();g.clip(display);
  g.globalAlpha=.43*Math.sin(Math.PI*t);
  for(let i=0;i<5;i++){
    const y=190+(phase*31+i*23)%118,h=i%2?2:4;
    g.drawImage(image,899*sx,y*sy,246*sx,h*sy,899+(i%2?2:-2),y,246,h);
  }
  g.fillStyle='#ff82aa29';
  for(let y=166+phase%3;y<327;y+=3)g.fillRect(902,y,238,1);
  g.restore();
}

export function coverMotion(canvas,cover){
  const g=canvas.getContext('2d'),glow=sprite(false),wisps=[sprite(true),sprite(true),sprite(true)];
  const lights=beacons.map(([x,y])=>({x,y,next:rng(0,3),length:rng(.7,1.8)}));
  // Clear air at the faces, weapons and type. Each patch has its own wind speed.
  const grains=[];
  for(const [x,y,w,h,count,hot] of [[6,342,58,205,5,true],[143,94,100,60,4,false],
    [701,411,37,76,3,false],[808,268,75,44,3,true],[946,585,192,60,6,false]]){
    for(let i=0;i<count;i++)grains.push({
      x:x+rng(0,w*.64),y:y+rng(h*.48,h),w:w*.36,h:h*.4,
      phase:Math.random(),speed:rng(.09,.22),r:rng(.55,1.25),hot
    });
  }
  let elapsed=0,carry=0,dirty=false,next=rng(7,15),duration=rng(.08,.18);
  return (dt,enabled)=>{
    if(!enabled){
      if(dirty)g.clearRect(0,0,1152,648);
      dirty=false;return;
    }
    carry+=dt;
    if(carry<1/30||!cover.naturalWidth)return;
    elapsed+=carry;
    carry=0;dirty=true;
    const t=elapsed;
    g.clearRect(0,0,1152,648);
    for(const [x,y,rise,drift] of stacks){
      for(let i=0;i<6;i++){
        const f=(t/9+i/6+x*.01)%1;
        const w=10+f*rise*.85;
        g.globalAlpha=.185*Math.sin(Math.PI*f);
        g.drawImage(wisps[i%3],x+drift*f+Math.sin(7*f+t)*3-w/2,y-rise*f-w*.6,w,w*1.22);
      }
    }
    if(t>next+duration){next=t+rng(7,15);duration=rng(.08,.18)}
    if(t>=next)interference(g,cover,(t-next)/duration);
    g.save();
    g.globalCompositeOperation='screen';
    for(const l of lights){
      if(t>l.next+l.length){l.next=t+rng(.7,4.7);l.length=rng(.6,1.9)}
      if(t<l.next)continue;
      g.globalAlpha=.58*Math.sin(Math.PI*(t-l.next)/l.length)**2;
      g.drawImage(glow,l.x-9,l.y-9,18,18);
    }
    for(const p of grains){
      const f=(p.phase+t*p.speed)%1;
      const x=p.x+p.w*f,y=p.y-p.h*f+Math.sin(6*f+5*p.phase)*3;
      g.globalAlpha=(p.hot ? .83:.55)*Math.sin(f*Math.PI);
      if(p.hot)g.drawImage(glow,x-3,y-3,6,6);
      g.fillStyle=p.hot?'#ffbb53':'#ffdcad';g.fillRect(x,y,p.r,p.r);
    }
    const pulse=.5+.5*Math.sin(t*1.52);
    g.globalAlpha=.08+.2*pulse;
    g.translate(355,93);g.rotate(-.27);
    g.drawImage(glow,-36,-8,72,16);
    g.restore();
    g.save();g.clip(slit);g.globalCompositeOperation='screen';
    g.globalAlpha=.25*pulse;g.fillStyle='#ff7734';g.fillRect(332,83,48,20);
    g.restore();
  };
}
