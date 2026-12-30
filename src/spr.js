// 人物：每個姿勢一整張手繪圖，逐格切換。原點＝腳下中心，面向右，y 向下，單位同規則。
// 圖與骨架座標已對齊(tools/sprites.py)，飄帶、武器、刀光都從骨架取點。
(function(root){
'use strict';
function setup(gl,id,imgs){const D=SPR[id];return{id,u:D.u,f:D.f,tex:imgs.map(i=>gl.texture(i))}}
const R=Math.PI/180,cache={};
function joints(id,key){const c=cache[id]||(cache[id]={});if(c[key])return c[key];const P=Pose.P[id],J=Rig.solve(P[key]||P.idle);J.key=key;return c[key]=J}
const turn=(J,p)=>{if(!J.rot)return p;const c=Math.cos(J.rot),s=Math.sin(J.rot),x=p[0]-J.P[0],y=p[1]-J.P[1];return[J.P[0]+x*c-y*s,J.P[1]+x*s+y*c]};
// 變形：sy 高度、sx 寬度、sk 上身前後傾(單位)、bd 呼吸起伏；腳底固定，越高位移越大
const D0={sx:1,sy:1,sk:0,bd:0};
function warp(d,x,y,h){const u=Math.max(0,Math.min(1.2,-y/220)),k=u*u*(3-2*Math.min(1,u));return[x*d.sx+d.sk*k,y*d.sy-d.bd*k]}
function draw(g,B,key,o={}){const q=B.f[key]||B.f.idle;if(!q)return;const t=B.tex[q[0]],z=1/B.u,c=o.c||[1,1,1,1],d=o.d||D0,n=7,L=[],Rr=[],A=[],C=[],x0=-q[5]*z,x1=(q[3]-q[5])*z,u0=q[1]/t.w,u1=(q[1]+q[3])/t.w;
  for(let i=0;i<=n;i++){const v=i/n,y=(v*q[4]-q[6])*z,V=(q[2]+v*q[4])/t.h;L.push(warp(d,x0,y));Rr.push(warp(d,x1,y));A.push([u0,V]);C.push([u1,V])}
  g.strip(t,L,Rr,A,C,c)}
// 重畫手附近一小塊(p 原圖位置→q 變形後位置)，讓手指蓋在武器握把上
function patch(g,B,key,p,q,r,c){const f=B.f[key];if(!f)return;const t=B.tex[f[0]],u=B.u,x=f[5]+p[0]*u,y=f[6]+p[1]*u,x0=Math.max(0,x-r*u),y0=Math.max(0,y-r*u),x1=Math.min(f[3],x+r*u),y1=Math.min(f[4],y+r*u);if(x1<=x0||y1<=y0)return;g.img(t,q[0]+(x0-x)/u,q[1]+(y0-y)/u,(x1-x0)/u,(y1-y0)/u,[f[1]+x0,f[2]+y0,x1-x0,y1-y0],c)}
root.Spr={patch,setup,joints,turn,draw,warp};
})(window);
