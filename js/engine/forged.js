import {words,vents} from '../data/menu-words.js';
import {url} from './art.js';

const images={};
export const ready=Promise.all(['chassis0','chassis1','chassis2','enamel0','enamel1','enamel2','lamp',
  'badge1','badge2','letters','rail'].map(async name=>{
  const img=new Image();
  img.src=url('assets/ui/forged/'+name+'.png');
  await img.decode();
  images[name]=img;
}));
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=t=>1-(1-clamp(t))**3;
const layer=(ctx,alpha,draw)=>{
  if(alpha<=0)return;
  ctx.save();
  ctx.globalAlpha*=clamp(alpha);
  draw();
  ctx.restore();
};
function canvas(w,h){
  const c=document.createElement('canvas');
  c.width=w*2;c.height=h*2;
  const g=c.getContext('2d');
  g.scale(2,2);
  return g;
}
const glyph=canvas(220,44),brush=canvas(374,80);
const painted=(word,lit)=>{
  glyph.clearRect(0,0,220,44);
  glyph.drawImage(images.letters,0,word.y*2,440,88,0,0,220,44);
  glyph.globalCompositeOperation='source-in';
  glyph.fillStyle=lit?'#171719':'#f3e5cd';
  glyph.fillRect(0,0,220,44);
  glyph.globalCompositeOperation='source-over';
  return glyph.canvas;
};

function reflect(ctx,mask,p,amount){
  if(p>=1||p<=0||!amount)return;
  const x=-48+p*478;
  const stripe=brush.createLinearGradient(x-78,20,x+55,80);
  stripe.addColorStop(0,'#ffb96000');
  stripe.addColorStop(.31,'#ffbf7642');
  stripe.addColorStop(.53,'#ffdf98da');
  stripe.addColorStop(.58,'#ffedb9ec');
  stripe.addColorStop(.71,'#ffd3a262');
  stripe.addColorStop(1,'#ffbb7a00');
  brush.clearRect(0,0,374,80);
  brush.drawImage(mask,0,0,374,80);
  brush.globalCompositeOperation='source-in';
  brush.fillStyle=stripe;
  brush.fillRect(0,0,374,80);
  brush.globalCompositeOperation='source-over';
  layer(ctx,amount*.36*Math.min(1,p*6,(1-p)*6),()=>{
    ctx.globalCompositeOperation='screen';
    ctx.drawImage(brush.canvas,0,0,374,80);
  });
}

function speedStripes(ctx,primary,elapsed,interval){
  const [x,y,sw,skew,sh,stride]=vents[+!primary];
  ctx.save();
  ctx.scale(374/(primary?748:646),80/(primary?160:126));
  for(let i=0;i<3;i++){
    const t=(elapsed-26-interval*i)/94;
    if(t<=0||t>=1)continue;
    layer(ctx,.92*Math.sin(Math.PI*Math.sqrt(t))**1.5,()=>{
      ctx.translate(x+stride*i,y);
      const gold=ctx.createLinearGradient(0,0,0,sh);
      gold.addColorStop(0,'#dc5920');gold.addColorStop(.45,'#ffdf8a');gold.addColorStop(1,'#ff9336');
      ctx.fillStyle=gold;
      ctx.fill(new Path2D('M0 0H'+sw+'L'+(sw-skew)+' '+sh+'H'+(-skew)+'Z'));
    });
  }
  ctx.restore();
}
function lamp(ctx,x,y,r,power){
  layer(ctx,power,()=>{
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#ffce77');g.addColorStop(.49,'#ff973865');g.addColorStop(1,'#ff542400');
    ctx.globalCompositeOperation='screen';
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
  });
}

export class SteelButton {
  constructor(node,label,index,tune,active,setting){
    this.node=node;
    this.label=label;
    this.tune=tune;
    this.setting=setting;
    this.primary=label==='START GAME';
    // Identity is fixed for the life of the row. Selection can never choose another frame.
    this.model=this.primary?0:index%2?1:2;
    this.badge=label==='OPTIONS'?1:label==='CREDITS'?2:0;
    this.w=node.offsetWidth;this.h=node.offsetHeight;
    if(setting){
      // Use the same coordinates as the metal cutouts. Keep the control box fixed
      // for all values, even when the percentage gains another digit.
      const unit=this.w/646;
      const [slotX,,,slant]=vents[1];
      const iconEnd=99*unit,stripeStart=(slotX-slant)*unit;
      const controlsLeft=stripeStart-4-68;
      setting.style.left=controlsLeft+'px';
      this.labelX=(iconEnd+controlsLeft)/2;
    }
    this.g=canvas(this.w,this.h);
    this.g.canvas.setAttribute('aria-hidden','true');
    node.prepend(this.g.canvas);
    this.focus=+active;
    this.active=active;
    this.press=this.activation=this.change=-Infinity;
    this.from=this.focus;
    this.draw(performance.now());
  }
  set(active){
    if(this.active===active)return;
    this.active=active;
    this.from=this.focus;
    this.change=performance.now();
    this.activation=active?this.change:-Infinity;
    this.press=-Infinity;
    this.update();
  }
  replay(){
    if(!this.active)return;
    this.activation=this.change=performance.now();
    this.from=0;
    this.update();
  }
  confirm(){
    this.press=performance.now();
    this.update();
  }
  update(){
    cancelAnimationFrame(this.frame);
    this.draw(performance.now());
  }
  remove(){cancelAnimationFrame(this.frame)}
  indicator(ctx,light,pulse,impact){
    const power=light*this.tune.lamp;
    if(this.primary){
      layer(ctx,power*.94,()=>ctx.drawImage(images.lamp,0,0,374,80));
      lamp(ctx,43,42,23,power*(.14+.62*pulse+.65*impact));
    }else{
      ctx.save();
      ctx.scale(374/323,80/63);
      if(this.badge){
        ctx.drawImage(images['badge'+this.badge],0,0,323,63);
        lamp(ctx,45,32,19,power*(.53+.47*pulse+.43*impact));
      }else{
        ctx.translate(39,32);
        if(this.label==='BACK')ctx.scale(-1,1);
        const arrow=new Path2D('M-6 -6 L-1 -6 L6 0 L-1 6 L-6 6 L1 0 Z');
        ctx.fillStyle='#998882';ctx.fill(arrow);
        layer(ctx,power,()=>{ctx.fillStyle='#ffb644';ctx.fill(arrow)});
        lamp(ctx,0,0,13,power*(.42+.5*pulse+.55*impact));
      }
      ctx.restore();
    }
  }
  draw(now){
    const t=this.tune,g=this.g,w=this.w,h=this.h,word=words[this.label];
    const travel=t.move?clamp((now-this.change)/t.selectionMs):1;
    const age=t.move?Math.max(0,now-this.activation):Infinity;
    const press=t.move?clamp((now-this.press)/t.confirmMs):1;
    const impact=press<1?Math.sin(Math.PI*press):0;
    const pulse=age<215?Math.sin(Math.PI*Math.sqrt(age/215))**2:0;
    const light=this.focus=this.from+(+this.active-this.from)*ease(travel);
    const shift=t.distance;
    const indent=impact*(t.move?1:0);
    this.node.style.setProperty('--shift',((this.node.dataset.home==='true'?t.distance:0)-shift*light+2*indent)+'px');
    this.node.style.setProperty('--depth',(2*indent)+'px');
    this.node.style.setProperty('--ink',light>.43?'#171719':'#f3e5cd');
    g.clearRect(0,0,w,h);
    g.drawImage(images['chassis'+this.model],0,0,w,h);
    g.save();
    g.scale(w/374,h/80);
    const mask=images['enamel'+this.model];
    // Add energy to the pigment without covering the texture or moving its scratches.
    layer(g,light,()=>{
      g.globalCompositeOperation='lighter';
      g.drawImage(mask,0,0,374,80);
    });
    if(t.reflection)reflect(g,mask,age/t.reflectionMs,t.intensity*light);
    if(t.stripes)speedStripes(g,this.primary,age,t.stripeMs);
    this.indicator(g,light,pulse,impact);
    g.restore();
    if(impact>.01)layer(g,impact*.12,()=>{g.fillStyle='#381825';g.globalCompositeOperation='source-atop';g.fillRect(0,0,w,h)});
    const ox=this.setting?this.labelX:this.primary?188:w===323?152:w*.491;
    const oy=this.primary?41:h===63?32:h*.51;
    g.save();
    g.translate(ox,oy);
    if(this.setting && word.w>130)g.scale(.9,1);
    g.drawImage(painted(word,light>.43),-110,-22,220,44);
    g.restore();
    if(travel<1 || age<Math.max(t.reflectionMs,215,120+2*t.stripeMs) || press<1)
      this.frame=requestAnimationFrame(ms=>this.draw(ms));
  }
}
