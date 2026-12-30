// 骨架與水墨人物畫法：姿勢 → 關節 → 一筆一筆畫。原點在腳下中心，面向右，畫布 y 向下。
(function(root){
'use strict';
const INK='#16161a',R=Math.PI/180;
const L={thigh:61,shin:61,torso:61,neck:8,ua:40,fa:38},LEG=1.1,HS=.76,ARM=1.13;
const LOOK={
 pe:{skin:'#d9a27c',skinS:'#a86f50',hair:'#1b1a1d',top:'#c2331f',topS:'#7d1a12',tr:'#efe7d8',leg:'#2a2b33',legS:'#15151a',shoe:'#efe7d8',limb:1.18,wide:25,acc:'#c2331f'},
 ma:{skin:'#ecd3bd',skinS:'#bd9c84',hair:'#20242c',top:'#e9e6dc',topS:'#b3b3ae',vest:'#1d4a55',vestS:'#0f2a33',leg:'#23262e',legS:'#121419',shoe:'#14141a',limb:.94,wide:20,acc:'#d6a02c'},
 li:{skin:'#f2dccb',skinS:'#c8a391',hair:'#17171b',top:'#eeeae0',topS:'#a9adb3',vest:'#3a4152',vestS:'#1c2030',leg:'#e4e0d6',legS:'#9a9ea6',shoe:'#17171b',limb:.84,wide:17,acc:'#b5291c'}};
function ik(ax,ay,bx,by,l1,l2,s){let dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||1;const m=(l1+l2)*.998;if(d>m){dx*=m/d;dy*=m/d;d=m}d=Math.max(d,Math.abs(l1-l2)+1);
  const a=Math.atan2(dy,dx),c=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))));
  return{mx:ax+Math.cos(a+c*s)*l1,my:ay+Math.sin(a+c*s)*l1,ex:ax+dx,ey:ay+dy}}
function solve(q){
  const J={},l=q.lean*R;J.P=[q.px,-q.py*LEG];J.T=[J.P[0]+Math.sin(l)*L.torso,J.P[1]-Math.cos(l)*L.torso];
  const nl=l*.6+q.head*R*.35;J.H=[J.T[0]+Math.sin(nl)*L.neck,J.T[1]-Math.cos(nl)*L.neck];J.ha=(q.lean*.35+q.head)*R;J.l=l;
  const sh=(o)=>[J.T[0]+Math.cos(l)*o-Math.sin(l)*4,J.T[1]+Math.sin(l)*o+7];
  J.sN=sh(-7);J.sF=sh(11);J.hN=[J.P[0]-6,J.P[1]+2];J.hF=[J.P[0]+7,J.P[1]+1];
  J.aN=ik(J.sN[0],J.sN[1],J.T[0]+q.nx*ARM,J.T[1]-q.ny*ARM,L.ua,L.fa,1);J.aF=ik(J.sF[0],J.sF[1],J.T[0]+q.fx*ARM,J.T[1]-q.fy*ARM,L.ua,L.fa,1);
  J.lN=ik(J.hN[0],J.hN[1],q.ax,-q.ay-9,L.thigh,L.shin,-1);J.lF=ik(J.hF[0],J.hF[1],q.bx,-q.by-9,L.thigh,L.shin,-1);
  J.nA=q.aa*R;J.fA=q.ba*R;J.w=-q.w*R;J.rot=q.rot*R;return J}
// 粗細漸變的肢段輪廓
function limb(c,a,m,e,w0,w1,w2,bulge){
  const n=(p,q)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return[(p[1]-q[1])/d,(q[0]-p[0])/d]},u=n(a,m),v=n(m,e),k=[(u[0]+v[0])/2,(u[1]+v[1])/2],b=bulge||0;
  const at=(p,o,w)=>[p[0]+o[0]*w,p[1]+o[1]*w],mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
  c.beginPath();let s=at(a,u,w0);c.moveTo(...s);c.quadraticCurveTo(...at(mid(a,m),u,(w0+w1)/2+b),...at(m,k,w1));c.quadraticCurveTo(...at(mid(m,e),v,(w1+w2)/2+b),...at(e,v,w2));
  c.lineTo(...at(e,v,-w2));c.quadraticCurveTo(...at(mid(m,e),v,-(w1+w2)/2-b*.6),...at(m,k,-w1));c.quadraticCurveTo(...at(mid(a,m),u,-(w0+w1)/2-b*.6),...at(a,u,-w0));
  c.arc(a[0],a[1],w0,Math.atan2(-u[1],-u[0]),Math.atan2(u[1],u[0]),true);c.closePath()}
function poly(c,pts){c.beginPath();pts.forEach((p,i)=>i?p.length>2?c.quadraticCurveTo(p[0],p[1],p[2],p[3]):c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath()}
let LW=3.4;
function ink(c,fill,w){c.lineJoin='round';c.strokeStyle=INK;c.lineWidth=w||LW;c.stroke();c.fillStyle=fill;c.fill()}
function shade(c,fn,col,a=.75){c.save();c.clip();c.globalAlpha=a;c.fillStyle=col;fn();c.fill();c.restore()}
// 飄動的髮絲、衣襬、頭帶
class Strand{constructor(n,len,o={}){this.p=[];this.n=n;this.len=len;this.o=o;this.q=[]}
  step(x,y,dx,dy,wind){const o=this.o;if(!this.p.length)for(let i=0;i<this.n;i++){this.p.push([x+dx*i*this.len,y+dy*i*this.len]);this.q.push([x+dx*i*this.len,y+dy*i*this.len])}
    if(Math.hypot(this.p[0][0]-x,this.p[0][1]-y)>160){this.p=[];this.q=[];return this.step(x,y,dx,dy,wind)}
    this.p[0]=[x,y];const st=o.stiff||.12,g=o.g||.5;
    for(let i=1;i<this.n;i++){const p=this.p[i],q=this.q[i],vx=(p[0]-q[0])*.86,vy=(p[1]-q[1])*.86;this.q[i]=[p[0],p[1]];const k=st*(1-i/this.n);p[0]+=vx+wind+(x+dx*i*this.len-p[0])*k;p[1]+=vy+g+(y+dy*i*this.len-p[1])*k}
    for(let r=0;r<3;r++)for(let i=1;i<this.n;i++){const a=this.p[i-1],b=this.p[i],ex=b[0]-a[0],ey=b[1]-a[1],d=Math.hypot(ex,ey)||1;b[0]=a[0]+ex/d*this.len;b[1]=a[1]+ey/d*this.len;if(b[1]>-2)b[1]=-2}}
}
function ribbon(c,pts,w0,w1,fill,lw){if(pts.length<2)return;const A=[],B=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(a[1]-b[1])/d,ny=(b[0]-a[0])/d,u=i/(pts.length-1),w=w0+(w1-w0)*u;A.push([pts[i][0]+nx*w,pts[i][1]+ny*w]);B.unshift([pts[i][0]-nx*w,pts[i][1]-ny*w])}
  smooth(c,A.concat(B));if(lw!==0)ink(c,fill,lw);else{c.fillStyle=fill;c.fill()}}
function smooth(c,P){c.beginPath();const n=P.length;c.moveTo((P[n-1][0]+P[0][0])/2,(P[n-1][1]+P[0][1])/2);for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];c.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}c.closePath()}

function strands(id){const S=(n,l,o)=>new Strand(n,l,o);
  if(id==='pe')return{b1:S(7,12,{stiff:.05,g:.35}),b2:S(6,11,{stiff:.05,g:.45}),j1:S(4,11,{stiff:.3,g:.5}),j2:S(4,11,{stiff:.3,g:.5})};
  if(id==='ma')return{c1:S(6,15,{stiff:.16,g:.7}),c2:S(6,15,{stiff:.16,g:.7}),t:S(4,9,{stiff:.2,g:.6})};
  return{h1:S(9,13,{stiff:.05,g:.45}),h2:S(8,12,{stiff:.05,g:.5}),c1:S(6,17,{stiff:.14,g:.65}),c2:S(6,17,{stiff:.14,g:.65}),c3:S(6,16,{stiff:.14,g:.65}),s1:S(4,12,{stiff:.2,g:.8}),s2:S(4,12,{stiff:.2,g:.8}),r:S(5,9,{stiff:.05,g:.4})}}
function headAt(J,x,y){x*=HS;y*=HS;const c=Math.cos(J.ha),s=Math.sin(J.ha);return[J.H[0]+x*c-y*s,J.H[1]+x*s+y*c]}
function stepStrands(id,S,J,vx,t){ // vx：面向座標裡的速度
  const w=-vx*.18+Math.sin(t*.05)*.09,W=(k,p,dx,dy)=>S[k].step(p[0],p[1],dx,dy,w+Math.sin(t*.07+k.charCodeAt(0))*.06);
  const hip=o=>[J.P[0]+Math.cos(J.l)*o,J.P[1]-6+Math.sin(J.l)*o];
  if(id==='pe'){const k=headAt(J,-17,-30);W('b1',k,-.95,.3);W('b2',k,-.8,.6);W('j1',hip(-19),-.25,.97);W('j2',hip(15),.2,.98)}
  if(id==='ma'){W('c1',hip(-19),-.3,.95);W('c2',hip(2),-.1,.99);W('t',[J.T[0]+9,J.T[1]+18],.05,1)}
  if(id==='li'){const k=headAt(J,-15,-41);W('h1',k,-.8,.6);W('h2',k,-.6,.8);W('r',k,-.5,.8);W('c1',hip(-17),-.28,.96);W('c2',hip(0),-.05,1);W('c3',hip(14),.2,.98);W('s1',[J.aN.ex,J.aN.ey],-.2,.98);W('s2',[J.aF.ex,J.aF.ey],-.2,.98)}
}
function shoe(c,x,y,a,C,s){c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(-10*s,-7);c.quadraticCurveTo(-13*s,8,-9*s,9);c.lineTo(20*s,9);c.quadraticCurveTo(25*s,8,20*s,1);c.quadraticCurveTo(10*s,-1,7*s,-9);c.closePath();ink(c,C.shoe);if(C===LOOK.pe){c.fillStyle='#c2331f';c.fillRect(-9*s,4,28*s,3)}c.restore()}
function leg(c,J,k,C,far){const l=k==='N'?J.lN:J.lF,h=k==='N'?J.hN:J.hF,a=k==='N'?J.nA:J.fA,s=C.limb;
  shoe(c,l.ex,l.ey+1,a,C,s*.92);limb(c,h,[l.mx,l.my],[l.ex,l.ey],15*s,11*s,8*s,2);ink(c,far?C.legS:C.leg);
  if(C===LOOK.pe&&!far){c.save();c.clip();c.strokeStyle='#e9e1d0';c.lineWidth=3.4;c.beginPath();c.moveTo(h[0]-3,h[1]);c.quadraticCurveTo(l.mx-1,l.my,l.ex-1,l.ey);c.stroke();c.restore()}}
function hand(c,x,y,C,s,far){c.beginPath();c.ellipse(x,y,8.6*s,7.8*s,0,0,7);ink(c,far?C.skinS:C.skin,3)}
function arm(c,J,k,C,id,S,far){const a=k==='N'?J.aN:J.aF,h=k==='N'?J.sN:J.sF,s=C.limb,m=[a.mx,a.my],e=[a.ex,a.ey];
  const u=Math.atan2(e[1]-m[1],e[0]-m[0]),hx=e[0]+Math.cos(u)*5,hy=e[1]+Math.sin(u)*5;
  if(id==='li'){ // 廣袖
    hand(c,hx,hy,C,s,far);const st=S[far?'s2':'s1'].p,n=st[st.length-1]||e;
    c.beginPath();c.moveTo(h[0]-6,h[1]-9);c.quadraticCurveTo((h[0]+m[0])/2,(h[1]+m[1])/2-13,m[0],m[1]-9);c.quadraticCurveTo((e[0]+m[0])/2,(e[1]+m[1])/2-10,e[0]+Math.sin(u)*7,e[1]-Math.cos(u)*7);
    c.quadraticCurveTo(e[0]+3,e[1]+14,n[0]+6,n[1]);c.quadraticCurveTo(n[0]-14,n[1]+2,(m[0]+n[0])/2-5,(m[1]+n[1])/2+6);c.quadraticCurveTo(m[0]-4,m[1]+14,h[0]+6,h[1]+12);c.closePath();ink(c,far?C.topS:C.top);
    c.save();c.clip();c.strokeStyle=C.vest;c.globalAlpha=.85;c.lineWidth=9;c.beginPath();c.moveTo(e[0]+Math.sin(u)*7,e[1]-Math.cos(u)*7);c.quadraticCurveTo(e[0]+3,e[1]+14,n[0]+6,n[1]);c.stroke();c.restore();return}
  hand(c,hx,hy,C,s,far);
  if(id==='ma'){limb(c,m,[(m[0]+e[0])/2,(m[1]+e[1])/2],e,8*s,7.4*s,6*s,0);ink(c,far?C.skinS:C.skin,3);limb(c,h,[(h[0]+m[0])/2,(h[1]+m[1])/2],[m[0]+(e[0]-m[0])*.25,m[1]+(e[1]-m[1])*.25],12*s,11*s,10*s,1);ink(c,far?C.topS:C.top);return}
  limb(c,h,m,e,14*s,11*s,8.5*s,2.5);ink(c,far?C.topS:C.top);
  c.save();c.clip();c.strokeStyle=C.tr;c.lineWidth=3;for(const o of[-2.6,2.6]){c.beginPath();c.moveTo(h[0]+o,h[1]);c.quadraticCurveTo(m[0]+o,m[1]+o,e[0]+o*Math.sin(u),e[1]+o);c.stroke()}c.restore();
  // 纏手繃帶
  limb(c,[e[0]-Math.cos(u)*7,e[1]-Math.sin(u)*7],[e[0],e[1]],[e[0]+Math.cos(u)*3,e[1]+Math.sin(u)*3],8.4*s,8*s,8*s,0);ink(c,'#e8dfcc',2.6)}
function torso(c,J,C,id){c.save();c.translate(J.P[0],J.P[1]);c.rotate(J.l);const w=C.wide,h=-L.torso;
  c.beginPath();c.moveTo(-w*.74,8);c.quadraticCurveTo(-w*.86,h*.5,-w*1.02,h+9);c.quadraticCurveTo(-w*.8,h-3,-6,h-5);c.lineTo(8,h-5);c.quadraticCurveTo(w*.95,h-1,w*1.02,h+14);c.quadraticCurveTo(w*.95,h*.45,w*.72,8);c.closePath();
  if(id==='pe'){ink(c,'#ece4d3');c.save();c.clip();c.fillStyle=C.top;c.fillRect(-40,h-8,36,80);c.beginPath();c.moveTo(13,h-9);c.lineTo(40,h-9);c.lineTo(40,20);c.lineTo(12,20);c.fill();c.fillStyle=C.topS;c.globalAlpha=.7;c.beginPath();c.moveTo(-40,h-8);c.lineTo(-19,h+12);c.lineTo(-15,14);c.lineTo(-40,14);c.fill();c.globalAlpha=1;c.strokeStyle=INK;c.lineWidth=2.6;c.beginPath();c.moveTo(-4,h-6);c.quadraticCurveTo(0,h*.5,-4,10);c.moveTo(13,h-6);c.quadraticCurveTo(10,h*.5,12,10);c.stroke();c.restore();
    c.strokeStyle='#d8a531';c.lineWidth=2;c.beginPath();c.moveTo(0,h);c.lineTo(5,h+22);c.lineTo(10,h);c.stroke();c.fillStyle='#d8a531';c.beginPath();c.arc(5,h+24,4,0,7);c.fill()}
  if(id==='ma'){ink(c,C.top);c.save();c.clip();c.fillStyle=C.vest;c.beginPath();c.moveTo(-40,h+4);c.lineTo(-11,h-6);c.lineTo(6,h+22);c.lineTo(12,h-6);c.lineTo(40,h+6);c.lineTo(40,20);c.lineTo(-40,20);c.fill();c.fillStyle=C.vestS;c.beginPath();c.moveTo(-40,h);c.lineTo(-12,h+16);c.lineTo(-9,20);c.lineTo(-40,20);c.fill();c.strokeStyle=C.acc;c.lineWidth=1.8;c.beginPath();c.moveTo(-11,h-6);c.lineTo(6,h+22);c.lineTo(12,h-6);c.stroke();c.fillStyle=C.acc;for(let i=0;i<3;i++)c.fillRect(6,h+30+i*9,2.6,2.6);c.restore()}
  if(id==='li'){ink(c,C.top);c.save();c.clip();c.strokeStyle=C.vest;c.lineWidth=5;c.beginPath();c.moveTo(-8,h-8);c.lineTo(8,h+24);c.moveTo(12,h-8);c.lineTo(-4,h+26);c.stroke();c.fillStyle=C.vest;c.fillRect(-30,-22,60,17);c.fillStyle=C.acc;c.fillRect(-30,-15,60,3.4);c.fillStyle='rgba(60,70,90,.35)';c.beginPath();c.moveTo(-30,h);c.lineTo(-11,h+8);c.lineTo(-9,20);c.lineTo(-30,20);c.fill();c.restore()}
  c.restore()}
function flap(c,A,B,fill,sh){if(!A.p.length||!B.p.length)return;const b=B.p.slice().reverse();smooth(c,A.p.concat(b));ink(c,fill);if(sh){c.save();c.clip();const n=A.p.length,g=c.createLinearGradient(A.p[0][0],A.p[0][1],A.p[n-1][0],A.p[n-1][1]);g.addColorStop(.25,'rgba(0,0,0,0)');g.addColorStop(1,sh);c.fillStyle=g;c.fill();c.restore()}}
function head(c,J,C,id,o){c.save();c.translate(J.H[0],J.H[1]);c.rotate(J.ha);c.scale(HS,HS);
  // 脖子
  c.beginPath();c.rect(-7,-10,14,18);ink(c,C.skinS,3);
  const face=()=>{c.beginPath();c.moveTo(-14,-34);c.quadraticCurveTo(-15,-14,-6,-7);c.quadraticCurveTo(3,-1,10,-3);c.quadraticCurveTo(17,-9,18.5,-20);c.quadraticCurveTo(20,-30,17,-38);c.quadraticCurveTo(0,-52,-14,-34);c.closePath()};
  face();ink(c,C.skin);c.save();c.clip();c.globalAlpha=.55;c.fillStyle=C.skinS;c.beginPath();c.moveTo(-16,-40);c.lineTo(-6,-26);c.quadraticCurveTo(-5,-10,6,-2);c.lineTo(-16,0);c.fill();c.restore();
  c.strokeStyle=INK;c.lineCap='round';c.fillStyle=INK;
  // 眼眉
  const hurt=o&&o.hurt;
  if(hurt){c.lineWidth=2.2;c.beginPath();c.moveTo(0,-26);c.lineTo(6,-23);c.lineTo(0,-20);c.moveTo(17,-26);c.lineTo(12,-23);c.lineTo(17,-20);c.stroke();c.beginPath();c.ellipse(10,-10,3.6,3,0,0,7);c.fill()}
  else{for(const[x,w]of[[3,5.2],[14,3.8]]){c.fillStyle='#f6f1e6';c.beginPath();c.ellipse(x,-22.5,w,3.6,0,0,7);c.fill();c.fillStyle=id==='ma'?'#14606c':id==='pe'?'#7a2a12':'#2a3148';c.beginPath();c.ellipse(x+1.2,-22.3,2.4,3.4,0,0,7);c.fill();c.strokeStyle=INK;c.lineWidth=2.3;c.beginPath();c.moveTo(x-w,-24);c.quadraticCurveTo(x,-28,x+w,-24.5);c.stroke()}
    c.lineWidth=id==='pe'?3.6:2.2;c.beginPath();c.moveTo(-3,-31.5);c.lineTo(8,-28.5);c.moveTo(12,-28.5);c.lineTo(18,-31);c.stroke();
    c.lineWidth=1.8;c.beginPath();c.moveTo(6,-9.5);c.lineTo(13,-10);c.stroke();if(id==='li'){c.strokeStyle='#b5291c';c.lineWidth=2.4;c.beginPath();c.moveTo(8,-9.5);c.lineTo(12,-9.8);c.stroke()}}
  if(id==='ma'){c.strokeStyle='#d6a02c';c.lineWidth=1.7;c.strokeRect(-3,-27,11.5,8.5);c.strokeRect(10.8,-27,8,8.5);c.beginPath();c.moveTo(-3,-23);c.lineTo(-13,-25);c.stroke()}
  // 頭髮
  const H=pts=>{poly(c,pts);ink(c,C.hair,2.4)};
  if(id==='pe'){H([[-16,-20],[-20,-30],[-27,-32],[-20,-40],[-27,-48],[-15,-49],[-14,-59],[-4,-53],[4,-62],[8,-53],[19,-57],[17,-48],[25,-44],[18,-38],[14,-41],[8,-37],[2,-42],[-4,-36],[-9,-37],[-10,-24]]);
    c.save();c.beginPath();c.moveTo(-17,-37);c.quadraticCurveTo(2,-41,19,-37);c.lineTo(19,-32);c.quadraticCurveTo(2,-36,-17,-31);c.closePath();ink(c,'#c2331f',2);c.restore()}
  if(id==='ma'){H([[-15,-12],[-20,-26],[-21,-42],[-12,-54],[4,-57],[17,-52],[21,-42],[19,-30],[17,-39],[9,-43],[4,-33],[1,-43],[-7,-36],[-9,-24],[-11,-14]])}
  if(id==='li'){H([[-13,-6],[-19,-22],[-20,-42],[-10,-54],[4,-56],[16,-51],[21,-40],[20,-24],[17,-38],[10,-45],[3,-35],[-4,-42],[-8,-30],[-9,-10]]);
    c.beginPath();c.ellipse(-15,-45,8,7,.6,0,7);ink(c,C.hair,2.4);c.strokeStyle='#b5291c';c.lineWidth=4;c.beginPath();c.moveTo(-19,-40);c.lineTo(-11,-50);c.stroke()}
  c.strokeStyle='rgba(235,240,250,.4)';c.lineWidth=2;c.beginPath();c.moveTo(-9,-49);c.quadraticCurveTo(0,-54,9,-51);c.stroke();
  c.restore()}
function weapon(c,x,y,a,id){c.save();c.translate(x,y);c.rotate(a);
  if(id==='li'){ // 大筆
    c.beginPath();c.moveTo(-52,-3.4);c.lineTo(62,-4.4);c.lineTo(62,4.4);c.lineTo(-52,3.4);c.closePath();ink(c,'#6d2b1c',3);c.fillStyle='#d6a02c';c.fillRect(54,-6,12,12);c.strokeStyle=INK;c.lineWidth=2;c.strokeRect(54,-6,12,12);
    c.beginPath();c.moveTo(66,-6);c.bezierCurveTo(80,-17,96,-10,118,2);c.bezierCurveTo(98,11,80,15,66,6);c.closePath();ink(c,'#f2ecdf',3);c.save();c.clip();c.fillStyle=INK;c.beginPath();c.moveTo(88,-20);c.quadraticCurveTo(82,0,90,20);c.lineTo(124,20);c.lineTo(124,-20);c.fill();c.restore();
    c.strokeStyle='#b5291c';c.lineWidth=2.4;c.beginPath();c.moveTo(-52,0);c.quadraticCurveTo(-60,6,-57,18);c.stroke()}
  if(id==='ma'){ // 大圓規
    c.beginPath();c.arc(-6,0,10,0,7);ink(c,'#d6a02c',3);c.beginPath();c.moveTo(2,-7);c.lineTo(102,-15);c.lineTo(118,-14);c.lineTo(102,-9);c.lineTo(2,-1);c.closePath();ink(c,'#d6a02c',3);c.beginPath();c.moveTo(2,1);c.lineTo(98,11);c.lineTo(112,16);c.lineTo(97,17);c.lineTo(2,7);c.closePath();ink(c,'#b9bdc2',3);
    c.strokeStyle='#d6a02c';c.lineWidth=3;c.beginPath();c.arc(-6,0,62,-.18,.24);c.stroke();c.fillStyle=INK;c.beginPath();c.arc(-6,0,3.4,0,7);c.fill()}
  c.restore()}
// o:{hurt,noWeapon,noStrand}
function draw(c,id,J,S,o={}){const C=LOOK[id];c.save();if(J.rot){c.translate(J.P[0],J.P[1]);c.rotate(J.rot);c.translate(-J.P[0],-J.P[1])}
  const wp=()=>{if(id!=='pe'&&!o.noWeapon){const a=J.aN,u=Math.atan2(a.ey-a.my,a.ex-a.mx);weapon(c,a.ex+Math.cos(u)*5,a.ey+Math.sin(u)*5,J.w,id)}};
  if(id==='li'){ribbon(c,S.h2.p,8,1.5,C.hair,2.4);ribbon(c,S.h1.p,10,1.5,C.hair,2.4);ribbon(c,S.r.p,3,2,C.acc,1.6)}
  if(id==='pe'){ribbon(c,S.b2.p,4.5,3,C.topS,2.2);ribbon(c,S.b1.p,5,3,C.top,2.2)}
  arm(c,J,'F',C,id,S,1);
  if(id==='li')flap(c,S.c2,S.c3,C.topS,'rgba(30,36,54,.75)');
  leg(c,J,'F',C,1);leg(c,J,'N',C,0);
  if(id==='ma')flap(c,S.c1,S.c2,C.vest,'rgba(8,14,20,.7)');
  if(id==='li')flap(c,S.c1,S.c2,C.top,'rgba(30,36,54,.85)');
  torso(c,J,C,id);
  if(id==='ma'){ribbon(c,S.t.p,2.5,5,C.acc,2)}
  head(c,J,C,id,o);wp();arm(c,J,'N',C,id,S,0);c.restore()}
// 產圖初稿：四肢張開、不畫飄動物
function draft(c,id,J){const C=LOOK[id],S={s1:{p:[]},s2:{p:[]}};if(id==='li')for(const[k,a]of[['s1',J.aN],['s2',J.aF]])S[k].p=[[a.ex,a.ey],[a.ex-3,a.ey+26]];arm(c,J,'F',C,id,S,0);leg(c,J,'F',C,0);leg(c,J,'N',C,0);torso(c,J,C,id);head(c,J,C,id,{});arm(c,J,'N',C,id,S,0)}
root.Rig={draft,L,HS,ik,solve,draw,strands,stepStrands,LOOK,ribbon,smooth,ink,INK,limb};
})(typeof window!=='undefined'?window:globalThis);
