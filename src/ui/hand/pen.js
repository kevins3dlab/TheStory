// ramp: line, deep, shade, base, light
export const R={rose:['#5a1038','#8e1f5a','#c43468','#f0607f','#ffa79c'],skin:['#8a3b34','#d98a6c','#f3b28c','#ffdeba','#fff2dc'],suit:['#15122e','#25214c','#37376c','#525a92','#8493c4'],paper:['#5c3a4e','#b08a9c','#dfc4c0','#fff4e0','#ffffff'],steel:['#2a2c52','#5d6a9c','#93a6cc','#d8e7f4','#ffffff'],red:['#4c0b2c','#861a3c','#bb2a42','#ea4e4c','#ff9468'],moss:['#173a2e','#226044','#3d8c48','#79bd48','#cbe86c'],stone:['#33304a','#585672','#838095','#b7b0ac','#e3dcc8'],gold:['#5e2c1c','#a0522a','#d98a34','#ffc84e','#fff2a8'],bark:['#2c1c30','#4a2e3c','#6e4844','#96684e','#c4926a'],wrap:['#5c3a4e','#a07f92','#d2b7b2','#f6e6d0','#ffffff']};
export function pen(ctx,{lw=1.15}={}){ctx.lineJoin=ctx.lineCap='round';
 const P=d=>typeof d==='string'?new Path2D(d):d;
 const p={ctx,
  fill(d,c){ctx.fillStyle=c;ctx.fill(P(d))},
  line(d,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke(P(d))},
  // one shape: a coloured line that is thicker below, flat base, then hand placed shade, deep shade and light.
  // inside: markings. detail: on top of them what it is made of, see fine.js. Both stay inside the shape
  cel(d,r,{sh,deep,hi,w=lw,inside,detail}={}){const q=P(d);const [li,de,s,b,l]=r;ctx.save();ctx.translate(.3,.45);ctx.strokeStyle=li;ctx.lineWidth=w*2;ctx.stroke(q);ctx.restore();ctx.strokeStyle=li;ctx.lineWidth=w*1.3;ctx.stroke(q);
   ctx.fillStyle=b;ctx.fill(q);ctx.save();ctx.clip(q);if(sh)p.fill(sh,s);if(deep)p.fill(deep,de);if(hi)p.fill(hi,l);inside?.();detail?.();ctx.restore()},
  at(x,y,a,f,sx=1,sy=sx){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(sx,sy);f();ctx.restore()},
 };return p}
// Two bones of a fixed length. The hand or foot comes as close to the wanted place as the bones reach, so no limb gets longer than it is. mid only says to which side it bends.
export function reach(a,mid,h,l1,l2){let x=h[0]-a[0],y=h[1]-a[1];const far=Math.hypot(x,y)||1,d=Math.min(Math.max(far,Math.abs(l1-l2)+2),l1+l2-.2);x/=far;y/=far;
 const along=(l1*l1-l2*l2+d*d)/(2*d),up=Math.sqrt(Math.max(0,l1*l1-along*along)),side=Math.sign((mid[1]-a[1])*x-(mid[0]-a[0])*y)||1;
 return[[a[0]+x*along-y*up*side,a[1]+y*along+x*up*side],[a[0]+x*d,a[1]+y*d]]}
// a limb as one bent, tapering shape. pts: shoulder, elbow, hand. w: widths there
export function limb(a,e,h,w){const n=(p,q)=>{const x=q[0]-p[0],y=q[1]-p[1],l=Math.hypot(x,y)||1;return[-y/l,x/l]};const n1=n(a,e),n2=n(e,h);const m=[(n1[0]+n2[0])/2,(n1[1]+n2[1])/2];const o=(p,k,s)=>[(p[0]+k[0]*s).toFixed(1),(p[1]+k[1]*s).toFixed(1)].join(' ');
 const side=s=>[o(a,n1,w[0]*s),o(e,m,w[1]*1.25*s),o(h,n2,w[2]*s)];const[L1,L2,L3]=side(1),[R1,R2,R3]=side(-1);
 return{d:`M${L1} Q${L2} ${L3} L${R3} Q${R2} ${R1} Z`,back:`M${L1} Q${L2} ${L3} L${o(h,n2,w[2]*.1)} Q${o(e,m,w[1]*.1)} ${o(a,n1,w[0]*.1)} Z`,turn:Math.atan2(h[1]-e[1],h[0]-e[0])}}
