import{rogue}from'./rogue.js';import{mossling}from'./moss.js';import{forest}from'./forest.js';import{skill,skillBack,number,CRIT,shade}from'./skill.js';
export const W=460,H=300,G=246;
// one entry per drawing at 12 a second: pose, x of the rogue, drawing of the skill, shove of the monster
const T=[];const add=(n,pose,x,f=null)=>{for(let i=0;i<n;i++)T.push([pose,x,f===null?-1:f+i])};
add(4,'idle',138);add(4,'idle2',138);add(3,'ready',134);add(1,'dash',196,0);add(6,'hold',216,1);add(2,'idle',212,7);add(1,'idle2',180);add(1,'idle',154);add(4,'idle',138);
export const FRAMES=T.length;
let bg={};
export function scene(ctx,n,s){const[pose,x,f]=T[n%FRAMES];const hurt=f>=0&&f<7,shove=f>=0?[2,9,13,13,11,8,5,2,0][f]:0;
 if(!bg[s]){const c=new OffscreenCanvas(W*s,H*s),b=c.getContext('2d');b.scale(s,s);forest(b,W,H,G);bg[s]=c}
 ctx.save();ctx.scale(s,s);ctx.drawImage(bg[s],0,0,W,H);
 const mx=300;const quake=f===1?2:f===2?-1.500:0;ctx.translate(quake,0);
 ctx.save();ctx.translate(mx,G-26);skillBack(ctx,f);ctx.restore();
 ctx.save();ctx.translate(mx+shove,G);shade(ctx,28);if(f===1||f===2)ctx.scale(1.14,.86);else if(!hurt&&n%8>3)ctx.scale(1.02,.975);mossling(ctx,hurt?'hurt':'idle');ctx.restore();
 ctx.save();ctx.translate(x,G);shade(ctx,20);rogue(ctx,pose);ctx.restore();
 ctx.save();ctx.translate(mx+4,G-26);skill(ctx,f);ctx.restore();
 if(f>=1){const k=[0,1.35,1.15,1,1,1,1,1,1][f]??1;number(ctx,mx+10,G-88-[0,0,3,5,6,7,9,13,18][f],'1284',30*k,CRIT)}
 ctx.restore()}
// pixel version: draw four times as big, then every pixel takes the colour that most of its little squares have
export function pixel(n){const s=4,k=1;const c=new OffscreenCanvas(W*s,H*s),x=c.getContext('2d',{willReadFrequently:true});scene(x,n,s);const d=new Uint32Array(x.getImageData(0,0,W*s,H*s).data.buffer);const o=new Uint32Array(W*H);const m=new Map();
 for(let y=0;y<H;y++)for(let i=0;i<W;i++){m.clear();let best=0,bc=0;for(let a=0;a<s;a++)for(let b=0;b<s;b++){const v=d[(y*s+a)*W*s+i*s+b];const r=v&255,g=v>>8&255,l=v>>16&255;const key=(r>>4)<<8|(g>>4)<<4|l>>4;const e=m.get(key)||[0,v];e[0]+=r+g+l<210?1.5:1;m.set(key,e);if(e[0]>best){best=e[0];bc=e[1]}}o[y*W+i]=bc}
 const out=new OffscreenCanvas(W,H);out.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(o.buffer),W,H),0,0);return out}
