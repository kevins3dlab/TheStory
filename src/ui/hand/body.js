import{R,pen,limb,reach}from'./pen.js';import{grooves,stitches}from'./fine.js';
export const HIP=[1,-14];const BONE=8.5,SHIN=8.4,TALL=3.6,HEAD=.93;
// what the body does in each drawing: body [x,y], lean, head [x,y,turn], legs back/front [knee, foot, foot turn], wind, mood
export const STANCE={
 idle:{body:[0,0],lean:.03,head:[0,0,0],back:[[-5,-8],[-7,0],0],front:[[8,-8],[8,0],0],wind:0,mood:'calm'},
 idle2:{body:[0,1],lean:.04,head:[0,1,.01],back:[[-5.5,-7.500],[-7,0],0],front:[[8.500,-7.500],[8,0],0],wind:1,mood:'calm'},
 walk1:{body:[0,.5],lean:.1,head:[0,0,0],back:[[-9,-8],[-12,-1],.35],front:[[11,-9],[14,0],-.12],wind:3,mood:'calm'},
 walk2:{body:[0,-1],lean:.08,head:[0,0,.02],back:[[1,-8],[-3,-4],.25],front:[[7,-8],[5,0],0],wind:2,mood:'calm'},
 walk3:{body:[0,.5],lean:.1,head:[0,0,0],back:[[6,-9],[8,0],-.12],front:[[1,-8],[-4,-1],.35],wind:3,mood:'calm'},
 walk4:{body:[0,-1],lean:.08,head:[0,0,.02],back:[[1,-8],[-2,0],0],front:[[10,-8],[6,-4],.2],wind:2,mood:'calm'},
 ready:{body:[-4,2],lean:-.12,head:[0,1,.04],back:[[-12,-7],[-13,0],0],front:[[8,-9],[8,0],0],wind:-2,mood:'shut'},
 strike:{body:[9,3],lean:.34,head:[1,1,-.2],back:[[0,-6],[-4,0],.2],front:[[21,-10],[21,0],0],wind:5,mood:'shout'},
 hold:{body:[8,3],lean:.24,head:[1,1,-.12],back:[[0,-6],[-4,0],.15],front:[[20,-9],[20,0],0],wind:6,mood:'shout'},
 cast:{body:[0,-1],lean:-.08,head:[0,0,-.05],back:[[-7,-8],[-8,0],0],front:[[9,-8],[9,0],0],wind:4,mood:'shout'},
 // for skills
 bash:{body:[4,2],lean:.3,head:[1,1,-.18],back:[[0,-6],[-5,0],.2],front:[[22,-10],[21,0],0],wind:6,mood:'shout'},
 fling:{body:[6,1],lean:.2,head:[1,1,-.1],back:[[-3,-6],[-7,0],.15],front:[[18,-10],[17,0],0],wind:5,mood:'shout'},
 slam:{body:[6,6],lean:.34,head:[1,2,-.18],back:[[-6,-6],[-9,0],.15],front:[[19,-9],[17,0],0],wind:-3,mood:'shout'},
 fallen:{body:[-5,5],lean:.12,head:[2,2,.2],back:[[2,-13],[12,-1],-.5],front:[[10,-13],[25,-1],-.7],wind:-3,mood:'out'},
};
export const lengths=[]; // the length of every bone drawn, for the test
const fist=(p,[x,y],s)=>p.cel(`M${x-3.500} ${y} a3.500 3.400 0 1 0 7 0 a3.500 3.400 0 1 0 -7 0 Z`,s.hand,{sh:`M${x-5} ${y+1} H${x+5} V${y+5} H${x-5} Z`});
export function arm(p,a,[mid,want,turn],s,near,pull){const[e,h]=reach(a,mid,want,BONE,BONE);lengths.push(['arm',Math.hypot(e[0]-a[0],e[1]-a[1]),Math.hypot(h[0]-e[0],h[1]-e[1])]);
 const l=limb(a,e,h,s.w||[3.800,3.500,3.200]),t=Math.atan2(h[1]-e[1],h[0]-e[0]);
 // from the back to the front: the arm with its shoulder, what the hand holds, and the fingers around it
 p.cel(l.d,s.sleeve,{sh:l.back});s.cuff?.(p,e[0],e[1],t,BONE);if(near)s.shoulder?.(p,a[0],a[1]);s.weapon?.(p,h[0],h[1],turn,pull);
 fist(p,h,s);
 s.over?.(p,h[0],h[1],turn,pull);return h}
export function leg(p,hip,[mid,want,t],s){const[k,an]=reach(hip,mid,[want[0],want[1]-5],SHIN,SHIN);lengths.push(['leg',Math.hypot(k[0]-hip[0],k[1]-hip[1]),Math.hypot(an[0]-k[0],an[1]-k[1])]);
 const l=limb(hip,k,an,s.wide||[4.500,4,3.500]);p.cel(l.d,s.trousers,{sh:l.back});
 const high=Math.abs(t)>.8;p.at(an[0],an[1]+(high?0:5),t,()=>{if(high)p.ctx.translate(0,5);/* a kicking foot turns around its ankle */p.cel('M-3.800 -8 L3.400 -8 L3.600 -4.600 C7 -4.500 9 -2.500 8.800 0 L-4.200 0 C-4.600 -3 -4 -6 -3.800 -8 Z',s.boot,{sh:'M-5 -2 H12 V2 H-5 Z M-5 -9 H-1.500 V0 H-5 Z',hi:'M4 -4 L6.500 -3.200 L4.500 -2.800 Z',detail(){p.line('M-5 -1 H9.500',s.boot[1],1.400);grooves(p,[[3.200,-4.500,3.600,-3,3,-1.500,.5]],s.boot[1],s.boot[4])}});p.cel('M-4.600 -9.600 L4 -9.600 L4.200 -6.800 L-4.400 -6.800 Z',s.top,{sh:'M-5 -8.200 H5 V-5 H-5 Z',detail(){stitches(p,-4,-8.300,4,-8.300,4,s.top[4],1)}})})}
// the same clear face for everybody. eye: line, dark, middle, light
export function face(p,{eye,brow,mood,skin=R.skin,shadow='',strong=0,sharp=0,blush='#ffa58c'}){
 p.cel('M-15 -54 C-15.500 -44 -11 -38 -3 -34.500 C3 -32 10 -32 15 -34 C24 -37.500 29 -44 29 -54 C29 -74 -15 -74 -15 -54 Z',['#5a1c2c',...skin.slice(1)],{w:1.35,sh:shadow+'M-9 -39 C-2 -34.500 12 -33.500 22 -39.500 C19 -34 13 -31 6 -31 C-1 -31 -7 -34 -9 -39 Z'});
 if(blush)p.fill('M-8 -37.800 a2.700 1.500 0 1 0 5.400 0 a2.700 1.500 0 1 0 -5.400 0 Z M18.500 -36.900 a1.600 1 0 1 0 3.200 0 a1.600 1 0 1 0 -3.200 0 Z',blush);
 const M='#6e2430',ctx2=p.ctx;
 if(mood==='shut')p.line('M-2 -44.500 C0 -42 4 -42 6 -44.500 M17.500 -44.500 C19.500 -42 22.500 -42 24.500 -44.500',eye[0],1.800);
 else if(mood==='out')p.line('M-1 -47 L4.500 -42.500 M4.500 -47 L-1 -42.500 M18 -47 L23 -42.500 M23 -47 L18 -42.500',eye[0],1.800);
 else for(const[x,s]of[[1.600,1.240],[20.600,1.080]])p.at(x,-44.500,0,()=>{
  ctx2.save();if(sharp){ctx2.beginPath();if(x<10){ctx2.moveTo(-6,-5.500);ctx2.lineTo(5,-2.800)}else{ctx2.moveTo(-5,-2.800);ctx2.lineTo(6,-5.500)}ctx2.lineTo(6,8);ctx2.lineTo(-6,8);ctx2.clip()}p.fill('M-3.600 -4 C-3.600 -7 3.600 -7 3.600 -4 V2.500 C3.600 6 -3.600 6 -3.600 2.500 Z','#ffffff');p.fill('M-2.700 -5.500 H3.600 V2.600 C3.400 6 -2.600 6 -2.700 2.600 Z',eye[1]);p.fill('M-2.200 -.8 C-1 -.2 1.800 -.2 3.200 -.8 V2.600 C3 5.300 -2.100 5.300 -2.200 2.600 Z',eye[2]);p.fill('M-1.500 2.200 C-.5 1.600 1.600 1.600 2.600 2.200 C2.500 4.700 -1.400 4.700 -1.500 2.200 Z',eye[3]);p.fill('M1.700 2.600 h1 v1.100 h-1 Z','#ffffff');p.fill(sharp?'M-1.700 -2.600 h2.200 v2.200 h-2.200 Z':'M-1.700 -3.900 h2.300 v2.600 h-2.300 Z','#ffffff');ctx2.restore();
  p.line(sharp?(x<10?'M-5.400 -5.600 L-3.600 -5.200 L4.200 -2.900':'M-4.400 -2.900 L3.800 -5.200 L5.800 -5.600'):'M-4.600 -3 C-4 -6.600 2.500 -7.400 4.400 -4.600',eye[0],1.900)},s,1);
 if(strong)p.line(mood==='shout'?'M-4.500 -54.200 L7 -50 M27 -54.200 L16.500 -50':'M-4.500 -54 L7 -50.700 M26.500 -54 L16.500 -50.700',brow,2.300);
 else if(mood==='shout')p.line('M-2.500 -54 L5.500 -52.300 M24 -54 L17.500 -52.300',brow,1.600);
 if(mood==='calm')p.line(strong?'M9.500 -37.600 C11.500 -38.200 13.500 -38.200 15 -37.800':'M9.500 -38 C11.500 -36.700 13.500 -36.900 15 -38.600',M,1.200);
 else if(mood==='shut')p.line('M10 -37.500 H14.500',M,1.200);
 else if(mood==='out')p.line('M9.500 -36.500 C11 -38.500 13.500 -38.500 15 -36.500',M,1.200);
 else p.cel('M8.500 -40 C11 -39.300 14 -39.500 16.500 -40.400 C16.500 -36.300 14.500 -35 12.500 -35 C10.200 -35.200 8.500 -37 8.500 -40 Z',['#6e1f2c','#8a2438','#8a2438','#8a2438','#fff'],{hi:'M9 -40.500 H16 L15.500 -38.900 L9.500 -38.700 Z',w:.7,inside:()=>p.fill('M9 -36.500 H17 V-33 H9 Z','#ff7a78')});
}
// hero: back(p,w) torso(p,w) head(p,w,mood) near far legs. arms: {far, near, pull}
export function figure(ctx,hero,name,opt={}){const p=pen(ctx,opt),o={...STANCE[name],...hero.stance?.[name]};if(name!=='fallen')o.body=[o.body[0],o.body[1]-TALL];const w=o.wind,a=hero.poses[name];
 p.at(o.body[0],o.body[1],0,()=>{
  const un=([x,y])=>[x-o.body[0],y-o.body[1]];
  const upper=(f)=>p.at(HIP[0],HIP[1],o.lean,()=>p.at(-HIP[0],-HIP[1],0,f));
  const turned=([x,y])=>{const c=Math.cos(-o.lean),s=Math.sin(-o.lean),X=x-HIP[0],Y=y-HIP[1];return[X*c-Y*s+HIP[0],X*s+Y*c+HIP[1]]};
  const local=(q)=>[turned(q[0]),turned(q[1]),(q[2]??0)-o.lean];
  upper(()=>hero.back?.(p,w));
  leg(p,[-3,-14],[un(o.back[0]),un(o.back[1]),o.back[2]],hero);leg(p,[5,-14],[un(o.front[0]),un(o.front[1]),o.front[2]],hero);
  upper(()=>{const far=local(a.far),near=local(a.near);
   const over=hero.farOver||a.both;let other;// both: two hands on one weapon, so the far arm comes around the chest and its fingers close over the handle
   const hand=a.empty?{...hero.far,over:null,weapon:null}:hero.far;// empty: what it held flies through the air
   if(!over)arm(p,[9,-28],far,hand,false,a.pull);
   hero.torso(p,w);
   if(over)other=arm(p,[9,-27],far,hand,false,a.pull);
   p.at(3+o.head[0],-33+o.head[1],o.head[2],()=>p.at(-3*HEAD,32*HEAD,0,()=>hero.head(p,w,o.mood),HEAD));
   arm(p,[-6,-28],near,hero.near,true,a.pull);if(a.both)fist(p,other,hero.far)})});
}
