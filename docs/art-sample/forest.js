import{pen}from'./pen.js';
const rnd=(s)=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
// a cloud of leaves: many small dabs from dark to light, light from the upper left
function leaves(p,x,y,r,cols,seed,n=1){const q=rnd(seed);const c=p.ctx;
 const dab=(a,b,s,t,col)=>p.at(a,b,t,()=>p.fill(`M${-s} 0 Q${-s*.2} ${-s*.8} ${s} 0 Q${-s*.2} ${s*.8} ${-s} 0 Z`,col));
 cols.forEach((col,i)=>{const k=cols.length-1;const rr=r*(1-i*.17);const cx=x-r*.13*i,cy=y-r*.15*i;
  if(i===0){c.fillStyle=col;c.beginPath();c.ellipse(cx,cy,rr*.95,rr*.74,0,0,7);c.fill()}
  for(let j=0;j<r*(1.5-i*.2)*n;j++){const a=q()*6.283,d=Math.sqrt(q())*rr*(i?1:1.05);const px=cx+Math.cos(a)*d,py=cy+Math.sin(a)*d*.78;dab(px,py,(i?3.4:5)*(.7+q()*.6)*Math.min(1.300,r/26),a*.4+.6+q()*.7,col)}})}
function trunk(p,x,w,top,base,[li,de,s,b,l],seed,lean=0){const q=rnd(seed);const c=p.ctx;
 const t=x+lean;const d=`M${t-w*.42} ${top} C${x-w*.5} ${base-90} ${x-w*.55} ${base-30} ${x-w*1.15} ${base} C${x-w*.5} ${base-4} ${x-w*.3} ${base+3} ${x} ${base} C${x+w*.4} ${base+4} ${x+w*.6} ${base-4} ${x+w*1.2} ${base+1} C${x+w*.6} ${base-30} ${x+w*.5} ${base-90} ${t+w*.42} ${top} Z`;
 p.cel(d,[li,de,s,b,l],{w:.9,inside:()=>{p.fill(`M${t+w*.05} ${top} C${x+w*.1} ${base-80} ${x} ${base-30} ${x+w*.2} ${base+5} H${x+w*2} V${top} Z`,s);p.fill(`M${t+w*.3} ${top} C${x+w*.3} ${base-80} ${x+w*.25} ${base-20} ${x+w*.8} ${base+5} H${x+w*2} V${top} Z`,de);
  for(let i=0;i<13;i++){const a=x-w*.4+q()*w*.8+lean*.4,y=top+q()*(base-top),h=10+q()*26;p.fill(`M${a} ${y} Q${a-2.500} ${y+h*.5} ${a+.5} ${y+h} Q${a+1.500} ${y+h*.5} ${a} ${y} Z`,i%3?de:l)}}})}
export function forest(ctx,W,H,G){const p=pen(ctx);const q=rnd(77);
 // sky in broad steps, like brush strokes
 const sky=['#5fb6c9','#7cc8cd','#a0dacd','#c6e8c8','#eaf0c2'];sky.forEach((c,i)=>{const y=i*38;let d=`M0 ${H} V${y}`;for(let x=0;x<=W+40;x+=40)d+=` q10 ${-7+q()*4} 20 0 t20 ${q()*4-2}`;p.fill(i?d+` V${H} Z`:`M0 0 H${W} V${H} H0 Z`,c)});
 // cloud
 for(const[x,y,s]of[[300,52,1],[80,30,.6],[372,96,.55]])p.at(x,y,0,()=>{p.fill('M-46 10 C-52 0 -38 -8 -30 -4 C-28 -18 -8 -20 -4 -8 C4 -22 26 -16 24 -3 C36 -8 48 2 42 10 Z','#dff2e4');p.fill('M-34 4 C-30 -2 -26 -2 -22 0 C-22 -14 -10 -15 -6 -4 C2 -17 20 -13 20 0 C10 -3 0 4 -10 1 C-18 6 -28 2 -34 4 Z','#fffdf0')},s);
 // far woods, blue in the distance
 p.fill(`M0 162 H${W} V${H} H0 Z`,'#6db3a8');
 for(let i=0;i<13;i++)leaves(p,i*42-10,166-((i*37)%5)*9,34,['#6db3a8','#7fc2ab','#97d0ae'],i+3,.8);
 p.fill(`M0 201 H${W} V${H} H0 Z`,'#3f8f7c');
 for(let i=0;i<10;i++)leaves(p,i*56+5,203-((i*29)%4)*8,33,['#3f8f7c','#54a67c','#79be7c','#a3d47f'],i+40,.9);
 // the lantern keepers' path: a post with a lantern, our own mark
 const B=['#2c1c30','#4a2e3c','#6e4844','#96684e','#c4926a'];
 trunk(p,64,40,-10,G+2,B,5,-8);trunk(p,430,30,-10,G+1,B,9,8);
 p.cel('M80 88 C100 80 112 66 130 62 L131 66 C116 72 106 88 82 100 Z',B,{w:.9,sh:'M80 98 C104 86 114 72 132 65 V72 L84 104 Z'});
 const L=['#123a34','#1f6048','#3a8c4c','#77bd4c','#cbe573'];
 for(const[x,y,r,s]of[[8,18,46,1],[128,46,27,5],[108,8,40,3],[52,2,52,2],[452,12,46,6],[398,2,40,7],[350,-8,30,8]])leaves(p,x,y,r,L,s*13,1.15);
 // bushes
 for(const[x,r,s]of[[16,24,20],[118,17,21],[352,20,22],[388,26,23],[250,14,25]])leaves(p,x,G-r*.45,r,L,s,1.3);
 p.at(214,G,0,()=>{p.cel('M-2.500 0 L-2 -62 H2 L2.500 0 Z',B,{sh:'M0 -70 H4 V2 H0 Z'});p.cel('M-3 -60 C6 -68 16 -66 19 -58 L16.500 -57 C14 -62 6 -62 -1 -56 Z',B,{});p.cel('M11 -54 H25 L22.500 -36 H13.500 Z',['#5e2c1c','#a0522a','#f0a030','#ffd45e','#fff6c0'],{sh:'M20 -56 H28 V-34 H18 Z',hi:'M14 -52 H18 L17 -38 H15 Z'});p.cel('M9 -54 C12 -60 24 -60 27 -54 Z M12 -36 H24 V-33 H12 Z',B,{sh:'M19 -62 H28 V-30 H19 Z'})});
 // ground: earth with stones, and thick grass that hangs over it
 p.fill(`M0 ${G+6} H${W} V${H} H0 Z`,'#8a5a42');
 for(let i=0;i<60;i++){const x=q()*W,y=G+16+q()*42;p.fill(`M${x} ${y} q7 -3.500 13 0 q-5 3.500 -13 0 Z`,i%2?'#744636':'#a57150')}
 for(let i=0;i<15;i++){const x=i*33+q()*16,y=G+27+q()*20,s=3+q()*4;p.cel(`M${x-s} ${y+s*.7} C${x-s*1.300} ${y-s*.6} ${x-s*.3} ${y-s} ${x+s*.4} ${y-s*.8} C${x+s*1.400} ${y-s*.3} ${x+s*1.200} ${y+s*.6} ${x+s*.8} ${y+s*.8} Z`,['#4e2c2c','#7d5a58','#a88a80','#d3b8a0','#f0dcc0'],{w:.7,sh:`M${x} ${y-s*2} L${x+s*2} ${y-s} V${y+s} H${x-s} Z`})}
 const hang=(dy,c,seed)=>{const r=rnd(seed);let d=`M0 ${G-3} H${W} V${G+dy}`;for(let x=W;x>0;){const w=5+r()*6,h=4+r()*7;d+=` q${-w*.15} ${h} ${-w*.5} ${h} q${-w*.35} 0 ${-w*.5} ${-h}`;x-=w}p.fill(d+' Z',c)};
 hang(13,'#5b3233',4);hang(10,'#1f6048',4);hang(7,'#3a8c4c',8);hang(2.500,'#77bd4c',12);
 for(let i=0;i<150;i++){const x=q()*W,h=3+q()*5,t=q()*4-2;p.fill(`M${x-1.400} ${G} Q${x+t*.3} ${G-h*.6} ${x+t} ${G-h} Q${x+t*.3+1.400} ${G-h*.5} ${x+1.400} ${G} Z`,['#3a8c4c','#77bd4c','#cbe573'][i%3])}
 for(const[x,c]of[[150,'#fff4d8'],[168,'#ffb0a0'],[330,'#fff4d8'],[262,'#ffb0a0'],[40,'#fff4d8'],[436,'#ffb0a0']]){p.line(`M${x} ${G} q1 -4 0 -8`,'#1f6048',1.100);for(let k=0;k<5;k++)p.at(x,G-9,k*1.257,()=>p.fill('M0 -.6 q-2 -3 0 -4.200 q2 1.200 0 4.200',c));p.fill(`M${x-1.100} ${G-9} a1.100 1.100 0 1 0 2.200 0 a1.100 1.100 0 1 0 -2.200 0`,'#f0a030')}
}
