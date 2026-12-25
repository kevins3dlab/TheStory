import{pen}from'./pen.js';
// Weak Spot in 7 drawings. f counts from 0, at the place of the monster.
const cres=(p,r,w,a,s,cols,squash=.55)=>p.at(0,0,a,()=>{cols.forEach((c,i)=>{const k=1-i*.26,q=r-i*w*.12;p.fill(`M${-q*s} ${-q*squash*.2} C${-q*.5} ${-q*squash-w*.62*k} ${q*.6} ${-q*squash-w*.5*k} ${q*s} ${q*.25} C${q*.5} ${-q*squash+w*.62*k} ${-q*.4} ${-q*squash+w*.52*k} ${-q*s} ${-q*squash*.2} Z`,c)})});
const star=(p,r,n,a,cols,thin=.3)=>cols.forEach((c,i)=>{let d='';const R=r*(1-i*.22);for(let k=0;k<n*2;k++){const long=k%2?R*thin:R*(k%4?.62:1),t=a+k*Math.PI/n;d+=(k?'L':'M')+(Math.cos(t)*long).toFixed(1)+' '+(Math.sin(t)*long*.85).toFixed(1)}p.fill(d+'Z',c)});
const RED=['#5a1038','#c42a5c','#ff6f6a','#ffd49a','#ffffff'],GOLD=['#8a2438','#f0762e','#ffd45e','#ffffff'];
export function skillBack(ctx,f){const p=pen(ctx);if(f<0||f>5)return; // big quiet shapes behind everybody
 if(f===1||f===2){ctx.save();ctx.beginPath();ctx.rect(-200,-200,400,226);ctx.clip();star(p,f===1?72:88,11,-.16,['#ff8a90','#ffd9b0','#fff6e0'],.4);ctx.restore()}}
export function skill(ctx,f){const p=pen(ctx);
 if(f===0){p.fill('M-120 9 L70 -7 L40 2 L-120 13 Z',RED[1]);p.fill('M-100 9.500 L60 -5 L-90 11.500 Z','#fff')}
 if(f===1){p.at(20,-6,0,()=>cres(p,66,44,-.35,1.080,RED));star(p,30,6,.3,GOLD)}
 if(f===2){p.at(24,-8,0,()=>cres(p,70,30,-.3,1.060,RED.slice(0,4)));p.at(22,2,0,()=>cres(p,70,46,.3,1.080,RED),-1,-1);star(p,48,8,.1,GOLD)}
 if(f===3){p.at(24,4,0,()=>cres(p,76,24,.34,1.040,RED.slice(1)),-1,-1);p.at(26,-10,0,()=>cres(p,76,12,-.26,1.020,RED.slice(1,3)));star(p,56,8,.4,['#c42a5c','#ff6f6a','#ffd49a'],.18)}
 if(f===4){p.at(26,6,0,()=>cres(p,80,9,.38,1.020,RED.slice(2,4)),-1,-1)}
 // paper charms and rose petals fly off and fall
 if(f>=2&&f<=7)for(let i=0;i<15;i++){const t=(f-1),a=i*2.4,d=(15+((i*17)%30))*Math.sqrt(t)*.95;const x=Math.cos(a)*d*1.35,y=Math.sin(a)*d*.8+t*t*1.100-4;const s=1.500-t*.14;p.at(x,y,a+t*.7,()=>{if(i%4===0)p.cel('M-3 -5 H3 V5 H-3 Z',['#5c3a4e','#dfc4c0','#dfc4c0','#fff4e0','#fff'],{w:.7,inside:()=>p.fill('M0 -3 L1.600 0 L0 3 L-1.600 0 Z','#ea4e4c')});else p.cel('M-4 0 C-2 -3.600 3 -3 4.500 0 C3 2 -2 2.400 -4 0 Z',i%2?['#5a1038','#8e1f5a','#c43468','#ff8a90','#fff']:['#8a2438','#d98a34','#f0762e','#ffd45e','#fff'],{w:.7,sh:'M-5 .3 H5 V3 H-5 Z'})},s)}
}
export function number(ctx,x,y,text,size,cols){ctx.save();ctx.translate(x,y);ctx.font=`900 ${size}px "Arial Black", Arial`;ctx.textAlign='center';ctx.lineJoin='round';const[a,b,c,d]=cols;ctx.strokeStyle=a;ctx.lineWidth=size*.32;ctx.strokeText(text,0,size*.05);ctx.strokeStyle='#fff';ctx.lineWidth=size*.14;ctx.strokeText(text,0,0);const g=ctx.createLinearGradient(0,-size*.74,0,0);for(const[s,k]of[[0,b],[.38,b],[.381,c],[.7,c],[.701,d],[1,d]])g.addColorStop(s,k);ctx.fillStyle=g;ctx.fillText(text,0,0);ctx.restore()}
export const CRIT=['#6b1030','#fff08a','#ffb02e','#f0582e'];
export function shade(ctx,w){const p=pen(ctx);ctx.save();ctx.globalAlpha=.34;p.fill(`M${-w} 0 C${-w} -4 ${w} -4 ${w} 0 C${w} 4 ${-w} 4 ${-w} 0 Z`,'#0e3038');ctx.restore()}
