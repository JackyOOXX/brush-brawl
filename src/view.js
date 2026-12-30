// 戰鬥畫面：讀規則狀態與事件來畫，不改規則。邏輯畫布高 720，寬依螢幕比例。
(function(root){
'use strict';
const SC=1.5,HH=720,{hex}=root,PI=Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ez=t=>1-(1-t)*(1-t)*(1-t),R=(a=1,b=0)=>b+Math.random()*(a-b);
const COL={
 pe:{a:[.88,.13,.1],b:[1,.62,.16],ink:[.09,.05,.05]},
 ma:{a:[.05,.5,.56],b:[.98,.78,.28],ink:[.04,.09,.11]},
 li:{a:[.17,.2,.38],b:[.8,.13,.1],ink:[.06,.06,.09]}};
// 飄動部位：at=head/hip，p=圖上座標(頭)或骨盆位移，d=方向，n 節數，len 節長，w 粗細
// 非出招姿勢的武器角度(度，往上為正)：避開臉和身體
const HOLD={li:{idle:38,walk1:38,walk2:36,walk3:38,walk4:40,bdash:50,jumpU:52,jf:30,jumpD:200,cr1:34,crouch:30,block:74,cblock:74,dash:200,up:20,up2:30,hurtL:24,hurtH:212,lose:-8,win:-78,L1r:20,L2r:44,down:8},ma:{SNw:-52,SNm:-48,SNa:-44,L1r:14,hurtH:212,hurtL:24,up:20,win:-78,lose:-8,jumpD:205,dash:200,down:6}};
const HANG={pe:[],ma:[],li:[]}; // hang: none
class Strand{constructor(o){this.o=o;this.p=null}
  step(x,y,dx,dy,wind){const o=this.o,n=o.n,l=o.len;if(!this.p||Math.hypot(this.p[0][0]-x,this.p[0][1]-y)>150){this.p=[];this.q=[];for(let i=0;i<n;i++){this.p.push([x+dx*i*l,y+dy*i*l]);this.q.push([x+dx*i*l,y+dy*i*l])}}
    const P=this.p,Q=this.q;P[0][0]=x;P[0][1]=y;for(let i=1;i<n;i++){const p=P[i],q=Q[i],vx=(p[0]-q[0])*.88,vy=(p[1]-q[1])*.88,k=o.st*(1.2-i/n);q[0]=p[0];q[1]=p[1];p[0]+=vx+wind*(.4+i/n)+(x+dx*i*l-p[0])*k;p[1]+=vy+o.g+(y+dy*i*l-p[1])*k}
    for(let r=0;r<3;r++)for(let i=1;i<n;i++){const a=P[i-1],b=P[i],ex=b[0]-a[0],ey=b[1]-a[1],d=Math.hypot(ex,ey)||1;b[0]=a[0]+ex/d*l;b[1]=a[1]+ey/d*l;if(b[1]>-3)b[1]=-3}}
  snap(){this.o0=this.p&&this.p.map(p=>p.slice())}
  at(t){const o=this.o0;return o&&o.length===this.p.length?this.p.map((p,i)=>[mix(o[i][0],p[0],t),mix(o[i][1],p[1],t)]):this.p}}
const sq0=G=>{const i=G.f.findIndex(f=>f.seqQ);if(i>=0)return i;const q=G.obj.find(q=>q.sup&&q.life>14);return q?q.own:-1};
const FOOT={pe:['L3','CL','CL2','AL','AH','SD'],ma:[],li:[]},FARH={pe:['L1'],ma:[],li:[]};

const MG=115; // 牆外多露出的地面：貼牆的人才不會被畫面邊切掉
class View{
  constructor(gl,A){this.gl=gl;this.A=A;this.body={};for(const id in A.spr)this.body[id]=Spr.setup(gl,id,A.spr[id]);this.T={};for(const k in A.tx)this.T[k]=gl.texture(A.tx[k],{});
    const w=document.createElement('canvas');w.width=w.height=4;const c=w.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,4,4);this.W=gl.texture(w);
    this.glow=this.radial();this.txt=new Map();this.quality=1;this.reset()}
  radial(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return this.gl.texture(c)}
  reset(){this.ps=[];this.dec=[];this.tx=[];this.shake=0;this.punch=0;this.flash=0;this.ko=0;this.dim=0;this.cut=null;this.time=0;this.cam=null;this.F=[null,null];this.ghost=[];this.hpv=[1,1];this.hpd=[1,1];this.hpt=[0,0];this.combo=[null,null];this.lines=0;this.banner=null;this.portT=[0,0];this.dom='';this.domT=0;this.domA=0}
  // 文字貼圖(快取)
  text(s,size,o={}){const k=s+'|'+size+'|'+JSON.stringify(o);let t=this.txt.get(k);if(t){t.use=this.time;return t}
    const q=2,c=document.createElement('canvas'),x=c.getContext('2d'),f=`${o.w||''} ${size*q}px ${o.f||'Brush'},Kai,serif`;x.font=f;const st=(o.s||0)*q,v=o.v;const w=v?size*q*1.15:x.measureText(s).width,n=[...s].length;c.width=Math.ceil(w+st*2+16);c.height=Math.ceil((v?size*q*1.06*n:size*q*1.3)+st*2+16);x.font=f;x.lineJoin='round';x.textBaseline='middle';x.textAlign=v?'center':'left';
    const put=(m)=>v?[...s].forEach((ch,i)=>x[m](ch,c.width/2,st+8+size*q*1.06*(i+.5))):x[m](s,st+8,c.height/2);if(st){x.strokeStyle=o.sc||'#111';x.lineWidth=st*2;put('strokeText')}x.fillStyle=o.c||'#fff';put('fillText');
    t=this.gl.texture(c);t.tw=c.width/q;t.th=c.height/q;t.use=this.time;this.txt.set(k,t);if(this.txt.size>160){let m=null;for(const[kk,e]of this.txt)if(!m||e.use<m[1].use)m=[kk,e];this.gl.flush();this.gl.g.deleteTexture(m[1].id);this.gl.all.splice(this.gl.all.indexOf(m[1]),1);this.txt.delete(m[0])}return t}
  put(t,x,y,s=1,a=1,r=0,c){const g=this.gl;g.push();g.move(x,y);if(r)g.rot(r);g.scale(s);g.img(t,-t.tw/2,-t.th/2,t.tw,t.th,null,c||[1,1,1,a]);g.pop()}
  // ---------- 每規則步 ----------
  tick(G){
    this.time++;
    for(let i=0;i<2;i++){const f=G.f[i];let v=this.F[i];if(!v||v.id!==f.id){v=this.F[i]={id:f.id,B:this.body[f.id],cur:null,wt:0,h:HANG[f.id].map(o=>new Strand(o)),tr:[],face:f.face,fx:f.face,x:f.x,y:f.y,px:f.x,py:f.y}}
      {const hh=f.hs>5&&(f.st==='hurt'||f.st==='air');if(hh&&!v.hh)v.hf=3;v.hh=hh;if(v.hf>0)v.hf--}v.px=v.x;v.py=v.y;v.x=f.x;v.y=f.y;v.moved=v.x-v.px;if(Math.abs(v.moved)>200)v.px=v.x;
      if(f.st==='walk'&&f.hs<=0)v.wt+=Math.abs(f.vx)*.021*(f.vx*f.face<0?-1:1);
      const frozen=G.freeze>0&&!(G.sup&&G.sup.i===i)||f.hs>0;if(v.J&&!frozen){for(const s of v.h){s.snap();const o=s.o,p=this.anchor(v,o),wv=-(v.x-v.px)*f.face*.2+Math.sin(this.time*.045+o.len)*.14-.05,vy=(v.y-v.py)*.12;s.step(p[0],p[1],o.d[0],o.d[1],wv);for(let k=1;k<s.p.length;k++)s.p[k][1]+=vy*k/s.p.length}}else for(const s of v.h)if(s.p)s.snap();
      if((f.st==='dash'||f.m&&(f.m.sup||f.mv==='SF'&&f.id!=='li'||f.mv==='SA'))&&this.time%3===0&&f.hs<=0&&v.J&&!G.freeze)this.ghost.push({B:v.B,key:v.key,rot:v.rot,x:f.x,y:f.y,f:f.face,l:14,c:COL[f.id].a});
      // 血條
      const r=f.hp/Sim.HP;if(r<this.hpv[i]-.0001)this.hpt[i]=34;this.hpv[i]=r;if(!f.cmb&&--this.hpt[i]<0||r>this.hpd[i])this.hpd[i]+=(r-this.hpd[i])*.12;
    }
    this.ghost=this.ghost.filter(g=>--g.l>0);
    if(!G.freeze)for(const q of G.obj)this.objTick(G,q);
    for(const e of G.ev)this.event(G,e);G.ev.length=0;
    const slow=G.freeze>0;
    for(const p of this.ps){if(slow&&!p.ui)continue;p.t++;p.x+=p.vx;p.y+=p.vy;p.vy-=p.g;p.vx*=p.d;p.vy*=p.d;p.r+=p.vr;if(p.fl&&p.y<0){if(p.dec&&Math.random()<.5&&this.dec.length<46)this.dec.push({x:p.x,s:p.s*R(1.2,.5),l:260,c:p.c,k:R(8)|0,z:R(26,-6)});p.t=p.l}}
    this.ps=this.ps.filter(p=>p.t<p.l);this.dec=this.dec.filter(d=>--d.l>0);for(const t of this.tx)t.t++;this.tx=this.tx.filter(t=>t.t<t.l);
    this.shake*=.86;this.punch*=.86;this.flash*=.8;if(this.lines>0)this.lines--;if(this.ko>0)this.ko--;if(this.cut&&++this.cut.t>86)this.cut=null;const dw=G.sup&&this.cut&&this.cut.t>32?G.sup.i:sq0(G);if(dw>=0){this.dom=G.f[dw].id;this.domT=26}else if(this.domT>0)this.domT--;this.domA+=((this.domT>0?1:0)-this.domA)*.14;if(this.banner&&++this.banner.t>this.banner.l)this.banner=null;
    const sq=G.f.some(f=>f.seqQ),ob=G.obj.some(q=>q.sup);this.dim+=((this.T['d_'+this.dom]?(G.freeze>0&&this.cut&&this.cut.t<32?.6:0):(sq||G.freeze>0)?.82:ob?.5:0)-this.dim)*.16;
    for(const c of this.combo)if(c)c.t++;for(let i=0;i<2;i++)if(this.portT[i]>0)this.portT[i]--;
  }
  anchor(v,o){const J=v.J;if(o.at==='wrist'){const a=J.aN,p=Spr.turn(J,[mix(a.mx,a.ex,.72),mix(a.my,a.ey,.72)]);return Spr.warp(v.d,p[0],p[1])}const c=Math.cos(J.l),s=Math.sin(J.l),x=o.p[0],y=o.p[1]-7,p=Spr.turn(J,[J.P[0]+x*c-y*s,J.P[1]+x*s+y*c]);return Spr.warp(v.d,p[0],p[1])}
  p(o){if(this.ps.length>(this.quality?340:130))return;this.ps.push(Object.assign({x:0,y:0,vx:0,vy:0,g:0,d:.94,r:0,vr:0,t:0,l:24,s:20,c:[0,0,0],k:'dot',a:1},o))}
  burst(x,y,n,c,o={}){for(let i=0;i<n;i++){const a=o.a!==undefined?o.a+R(o.sp||.8,-(o.sp||.8)):R(PI*2),v=R(o.v||14,3);this.p({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:o.g===undefined?.5:o.g,l:R(o.l||34,14)|0,s:R(o.s||11,3),c,k:o.k||'drop',fl:1,dec:o.dec,add:o.add})}}
  say(x,y,s,o={}){this.tx.push(Object.assign({x,y,s,t:0,l:50,size:40,vy:1},o))}
  event(G,e){
    const A=this.audio,c=e.i!==undefined&&G.f[e.i]?COL[G.f[e.i].id]:COL.pe,f=e.i!==undefined?G.f[e.i]:null,v=(n,p)=>A&&A.voice(f.id+'_'+n,p),fx=(n,g,r)=>A&&A.sfx(n,g,r);
    switch(e.t){
    case'hit':{const h=e.lv,d=e.dir||f.face;this.shake=Math.max(this.shake,[0,4,10,16,30][h]);if(h>=2)this.punch=Math.max(this.punch,.03*h);
      this.p({x:e.x,y:e.y,k:'splash',b:1,s:[0,96,150,190,280][h],l:11+h*2,c:c.ink,r:R(6),a:.95});this.p({x:e.x,y:e.y,k:'splash',b:1,s:[0,64,104,134,200][h],l:9+h*2,c:c.a,r:R(6)});this.p({x:e.x,y:e.y,k:'glow',s:[0,46,74,96,150][h],l:6,c:[1,.95,.8],add:1});
      this.p({x:e.x,y:e.y,k:'slash',s:[0,120,210,280,420][h],l:9,c:[1,1,1],r:R(.6,-.6)+(d<0?PI:0)});
      this.burst(e.x,e.y,this.quality?[0,5,12,18,34][h]:[0,3,6,9,14][h],c.ink,{a:d>0?.35:PI-.35,sp:1.1,v:[0,11,17,22,30][h],dec:1});if(h>=2)this.burst(e.x,e.y,this.quality?6:3,c.a,{a:d>0?.3:PI-.3,sp:.9,v:18});
      if(h>=3){this.lines=12;this.flash=.35}
      fx(['','light','heavy','big','huge'][h],1,R(1.12,.9));if(h>=2)fx('ink',.5);
      if(e.d){this.combo[e.i]={n:e.c||1,t:0,d:G.f[1-e.i].cdmg,x:0};if(e.counter)this.say(e.x,e.y+80,'破題！',{size:34,c:'#ffd23c',l:40,f:'Brush'})}
      const o=G.f[1-e.i];this.portT[1-e.i]=16;if(A&&e.d>40&&o.hp>0&&R()<.6)A.voice(o.id+(R()<.5?'_h1':'_h2'),.8);break}
    case'block':this.p({x:e.x,y:e.y,k:'enso',s:e.lv>1?120:86,l:12,c:[.95,.93,.85],r:R(6)});this.burst(e.x,e.y,4,[.9,.88,.8],{v:9,l:18});this.shake=Math.max(this.shake,e.lv*2);fx('block',.8,R(1.1,.9));break;
    case'swing':fx(e.lv>1?'swingH':'swing',.5,R(1.15,.9));if(e.lv>1&&R()<.55)v('a'+(1+R(3)|0),.8);break;
    case'special':if(e.k!=='SU'&&!(f.id==='li'&&f.empMv))v(e.k);fx('cast',.45);if(e.k==='SDX')this.flash=.3;break;
    case'super':this.cut={i:e.i,t:0,id:f.id,face:e.i?-1:1};this.shake=8;v('SU',1.15);fx('super',.9);this.lines=0;break;
    case'spawn':if(e.k==='mount'){this.shake=e.e?20:10;fx('rock',.9);for(let i=0;i<14;i++)this.p({x:e.x+R(60,-60),y:5,vx:R(5,-5),vy:R(14,5),g:.6,k:'drop',s:R(13,5),c:c.ink,l:34,fl:1,dec:1})}else if(e.k==='falls'){this.shake=24;fx('water',1)}else if(e.k==='tiger'){this.shake=26;fx('fire',1)}else if(e.k==='wave')fx('water',.6);else if(e.k==='ball')fx('ball',.6);else fx('cast2',.5);break;
    case'verse':{this.say(f.x-f.face*96,176,e.s,{v:1,size:e.big?46:36,c:e.big?'#c8231a':'#15151c',sc:'#f4eedd',s2:5,l:72,vy:.35});if(e.big){v('X',1.1);this.flash=.2}break}
    case'poemFull':fx('shine',.7);this.burst(f.x,110,14,[.85,.15,.1],{v:10,g:-.05,l:40});break;
    case'ratio':this.tx=this.tx.filter(t=>!t.rt);this.say(e.x,Math.max(e.y+38,262),'×'+e.v,{rt:1,size:26+e.n*5,c:'#ffd257',sc:'#07323a',l:42,vy:.45});fx('tick',.6,.8+e.n*.12);break;
    case'sum':this.say(e.x-70,268,'Σ 求和',{sm:1,vy:.2,size:54,c:'#ffd257',sc:'#07323a',l:56});this.p({x:e.x,y:e.y,k:'enso',s:340,l:22,c:c.b,r:R(6)});this.shake=18;this.punch=.07;v('sum');fx('big',1,.8);break;
    case'lost':break;
    case'burn':this.say(f.x,250,'心跳一百八！',{size:52,c:'#ff5a2a',l:50});this.burst(f.x,90,22,[1,.45,.1],{v:16,g:-.1,add:1,k:'glow',s:40});v('burn');fx('fire',.7);break;
    case'reflect':this.flash=.5;this.p({x:e.x,y:e.y,k:'enso',s:e.big?460:260,l:20,c:COL.ma.b,r:R(6)});this.p({x:e.x,y:e.y,k:'slash',s:420,l:14,c:[1,.95,.7],r:PI/2});this.say(e.x,e.y+110,'負負得正！',{size:56,c:'#ffd257',sc:'#07323a',l:44});this.shake=16;fx('reflect',1);v('SDX',1);break;
    case'pow':this.tx=this.tx.filter(t=>!t.pow);this.say(e.x+R(60,-60),e.y+R(50,-30),String(e.n),{size:26+e.k*3.4,f:'Kai',pow:1,c:e.k>12?'#fff3c4':'#ffd257',sc:'#062a30',l:30,vy:2,r:R(.2,-.2)});this.p({x:e.x,y:e.y,k:'enso',s:110+e.k*24,l:14,c:e.k%2?COL.ma.b:COL.ma.a,r:R(6)});this.p({x:e.x,y:e.y,k:'splash',s:60+e.k*13,l:9,c:COL.ma.ink,r:R(6)});this.shake=5+e.k*.9;this.hpt[1-e.i]=30;fx('tick',.8,.6+e.k*.075);fx('light',.7,1+e.k*.03);break;
    case'hugeEnd':this.flash=.9;this.say(e.x,e.y+90,'131072',{size:96,c:'#fff3c4',sc:'#062a30',l:70,vy:.5});break;
    case'ballhit':this.p({x:e.x,y:e.y,k:'splash',s:110,l:10,c:[1,.5,.1],r:R(6)});fx('ball',1,e.lv>1?.8:1.1);if(e.lv>1)this.shake=8;break;
    case'bounce':if(e.v>4){fx('ball',Math.min(.6,e.v*.04),1.2);this.dust(e.x,3)}break;
    case'boom':case'clash':{this.p({x:e.x,y:e.y,k:'splash',s:140,l:13,c:[.1,.1,.13],r:R(6)});this.burst(e.x,e.y,9,[.1,.1,.13],{v:13,dec:1});fx('ink',.7);if(e.t==='clash')this.p({x:e.x,y:e.y,k:'enso',s:150,l:13,c:[.95,.9,.8]});break}
    case'jump':this.dust(e.x,4);fx('jump',.3);break;case'dash':this.dust(e.x-f.face*20,5,-f.face*3);fx('swing',.4,.8);break;
    case'fall':this.shake=Math.max(this.shake,cl(e.v*.6,3,12));this.dust(e.x,10);fx('fall',.8);break;
    case'quake':this.shake=20;for(const s of[-1,1])for(let i=0;i<8;i++)this.p({x:e.x+s*i*14,y:4,vx:s*R(14,4),vy:R(9,2),g:.5,k:'drop',s:R(12,5),c:[.12,.08,.08],l:30,fl:1,dec:1});this.p({x:e.x,y:20,k:'splash',s:240,l:13,c:COL.pe.ink});fx('big',.9,.8);break;
    case'wall':this.shake=20;this.burst(e.x,e.y,16,[.1,.1,.12],{v:16,dec:1});fx('heavy',1,.7);this.say(cl(e.x,120,Sim.W-120),e.y+60,'撞牆！',{size:34,l:34});break;
    case'grab':fx('swingH',.6);break;case'tech':this.say(e.x,e.y+80,'拆招！',{size:40,l:36,c:'#fff'});this.p({x:e.x,y:e.y,k:'enso',s:170,l:14,c:[1,1,1]});fx('block',1,1.2);break;
    case'round':this.ghost=[];this.dec=[];this.hpd=[1,1];break;
    case'go':this.banner={s:'上課！',t:0,l:36,go:1};A&&A.voice('an_go');fx('bell',.35);break;
    case'tick':fx('tick',.7);break;
    case'ko':this.ko=64;this.flash=1;this.shake=34;this.punch=.16;fx('huge',1);if(e.w>=0)A&&A.voice(G.f[1-e.w].id+'_ko',1);this.banner={s:e.w<0?'平手':e.perfect?'滿分下課！':'下課！',t:-44,l:78,big:1,red:1};A&&setTimeout(()=>A.voice(e.w<0?'an_draw':e.perfect?'an_perf':'an_ko'),850);break;
    case'time':this.banner={s:'時間到',t:0,l:120,big:1};A&&A.voice('an_time');fx('bell',.6);break;
    }}
  dust(x,n,vx=0){for(let i=0;i<n;i++)this.p({x:x+R(16,-16),y:R(8),vx:vx+R(4,-4),vy:R(2.6,.4),g:-.02,d:.9,k:'puff',s:R(34,14),l:R(26,14)|0,c:[.93,.9,.83],a:.6,r:R(6)})}
  objTick(G,q){const c=COL[G.f[q.own].id],Q=this.quality;q.px=q.vxp===undefined?q.x:q.lx;q.py=q.vxp===undefined?q.y:q.ly;q.vxp=1;q.lx=q.x;q.ly=q.y;
    if(q.k==='sun'&&this.time%2)this.p({x:q.x-q.face*q.r*.6+R(12,-12),y:q.y+R(q.r*.7,-q.r*.7),vx:-q.face*R(2),k:'puff',s:R(q.r*.8,q.r*.3),l:22,c:R()<.4?[.8,.12,.08]:[.08,.08,.1],a:.6,r:R(6)});
    if(q.k==='wave'){for(let i=0;i<(Q?3:1);i++)this.p({x:q.x+q.face*R(40,-60),y:R(q.r*1.7),vx:-q.face*R(3),vy:R(5),g:.3,k:'drop',s:R(9,3),c:R()<.35?[.92,.94,.96]:[.13,.17,.36],l:26,fl:1,dec:1})}
    if(q.k==='tiger'){for(let i=0;i<(Q?4:2);i++)this.p({x:q.x+R(70,-160)*q.face,y:q.y+R(90,-90),vx:-q.face*R(4),vy:R(3,-1),k:'glow',s:R(74,24),l:20,c:R()<.5?[1,.5,.08]:[1,.24,.05],add:1,g:-.12});if(Q)this.p({x:q.x-q.face*90,y:q.y+R(100,-100),k:'puff',s:R(80,30),l:26,c:[.1,.05,.05],a:.5,r:R(6)});this.shake=Math.max(this.shake,6)}
    if(q.k==='falls'&&q.t>6){this.shake=Math.max(this.shake,9);for(let i=0;i<(Q?5:2);i++)this.p({x:q.x+R(q.r,-q.r),y:R(20),vx:R(9,-9),vy:R(15,5),g:.7,k:'drop',s:R(13,4),c:R()<.4?[.95,.96,.97]:[.1,.12,.25],l:34,fl:1})}
    if(q.k==='para')this.p({x:q.x,y:q.y,k:'glow',s:40,l:14,c:[1,.8,.3],add:1});
    if(q.k==='ball'&&(q.hot>0)&&q.pow)this.p({x:q.x,y:q.y,k:'glow',s:60,l:12,c:[1,.45,.1],add:1})}
  // ---------- 每畫面 ----------
  pose(G,i,al,dt){const f=G.f[i],v=this.F[i],P=Pose.P[f.id],key=Pose.keyOf(f,v.wt),t=this.time+al,q=P[key]||P.idle,froz=G.freeze>0&&!(G.sup&&G.sup.i===i);
    // 換格瞬間給一個衝量，再用彈簧收住：出手往前拉長、受擊往後甩、落地壓扁
    if(!v.d){v.d={sx:1,sy:1,sk:0,bd:0};v.vs=v.vk=0;v.key=key}
    if(key!==v.key&&!froz){const st=f.st;v.pk=v.key;v.key=key;if(st==='atk'){const hit=f.m&&f.t>=f.m.s-1&&f.t<=f.m.s+2;v.d.sk=hit?-15:v.d.sk;v.vk+=hit?340:key.endsWith('w')?-110:0;if(key==='CHa'||key==='SDa'){v.d.sy=.9;v.vs+=3.2}}
      else if(st==='hurt'){v.d.sk=10;v.vk-=420}else if(st==='land'||st==='down'){v.d.sy=.86;v.vs+=1}else if(st==='jump'&&key==='jumpU'){v.d.sy=1.1}else if(st==='block'){v.d.sk=6;v.vk-=200}else if(st==='idle'&&v.pk==='crouch')v.d.sy=.95}
    if(!froz&&!(f.hs>0)){const h=Math.min(dt,.033)/2;for(let n=0;n<2;n++){v.vk+=(-v.d.sk*520-v.vk*30)*h;v.d.sk=cl(v.d.sk+v.vk*h,-26,26);v.vs+=((1-v.d.sy)*620-v.vs*30)*h;v.d.sy=cl(v.d.sy+v.vs*h,.8,1.16)}v.d.sx=1/Math.sqrt(v.d.sy)}
    const calm=f.st==='idle'||f.st==='crouch'||f.st==='block'||f.st==='win'||f.st==='lose';v.d.bd+=((calm?1.9*Math.sin(t*.085+i):0)-v.d.bd)*Math.min(1,dt*12);
    v.rot=0;if(f.st==='air'&&!froz)v.rot=(f.vy>0?-.16:.1)*(1-Math.min(1,f.t/40));v.J=Spr.joints(f.id,key);
    // 刀光：從起手姿勢的武器尖(拳、腳)掃到命中姿勢的位置
    if(v.ak!==key){const atk=f.st==='atk'&&f.m,now=atk?this.tip(f,key,v.J):null,hot=atk&&f.m.box&&/[ab]$/.test(key);if(hot&&v.pt)v.arc=this.arc(v.J,v.pt,now,f);if(!/m$/.test(key))v.pt=now;v.ak=key}
    return{f,v}}
  tip(f,key,J){const m=f.mv,hp=f.id==='pe'&&HANDS.pe[key];if(hp)return[hp[0],hp[1],FOOT.pe.includes(m)?'foot':'fist'];if(FOOT[f.id].includes(m))return[J.lN.ex+12,J.lN.ey+4,'foot'];if(f.id==='pe'){const a=FARH.pe.includes(m)?J.aF:J.aN;return[a.ex+8*Math.sign(a.ex-a.mx),a.ey,'fist']}
    const h=((window.HANDS||{})[f.id]||{})[key]||[J.aN.ex,J.aN.ey],an=(HOLD[f.id]||{})[key],w=an===undefined?J.w:-an*PI/180;return[h[0]+Math.cos(w)*112,h[1]+Math.sin(w)*112,'wp']}
  arc(J,p,q,f){const o=q[2]==='foot'?J.hN:J.sN,a0=Math.atan2(p[1]-o[1],p[0]-o[0]),a1=Math.atan2(q[1]-o[1],q[0]-o[0]),r0=Math.hypot(p[0]-o[0],p[1]-o[1]),r1=Math.hypot(q[0]-o[0],q[1]-o[1]);let d=a1-a0;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;if(Math.abs(d)>2.4&&Math.sin(a0+d/2)>0)d-=Math.sign(d)*2*PI;
    d=cl(d,-1.75,1.75);const big=f.m.lv>=2?1:0;return{t:0,o,a1,d,r0:Math.max(r0,r1*.8),r1:r1+6,big,wp:q[2]==='wp',line:Math.abs(d)<.5||q[2]==='fist'&&['L1','L2','H','SU'].includes(f.mv)}}
  hang(v,al,z){const g=this.gl,T=this.T.stroke;for(const s of v.h){if(!s.p||(z==='hip')!==(s.o.at==='hip'))continue;const o=s.o,w=o.w,q=s.at(al),an=this.anchor(v,o),ex=an[0]-q[0][0],ey=an[1]-q[0][1],nq=q.length,p=q.map((e,i)=>{const m=1-i/nq*.55;return[e[0]+ex*m,e[1]+ey*m]}),k=u=>mix(w[0],w[1],u)*(1-.8*Math.pow(u,5));if(this.hc){g.brush(this.W,p,u=>k(u)+1.4,this.hc);continue}g.brush(this.W,p,u=>k(u)+1.5*(1-u*.6),[.05,.05,.07,1]);g.brush(this.W,p,k,[...o.c,1]);g.brush(T,p,u=>k(u)*1.1,[.02,.02,.04,.35],null,.1,.95)}}
  hold(g,id,v,o){const h=(window.HANDS||{})[id],p=h&&h[v.key];if(!p)return;const q=Spr.warp(v.d,p[0],p[1]);this.wc=o.c;const an=(HOLD[id]||{})[v.key];this.weapon(id,q[0],q[1],an===undefined?v.J.w:-an*PI/180);this.wc=null;Spr.patch(g,v.B,v.key,p,q,9,o.c)} // 握武器，手指再蓋回握把上
  weapon(id,x,y,a){const t=id==='li'?this.T.w_brush:id==='ma'?this.T.w_comp:null;if(!t)return;const g=this.gl,L=id==='li'?168:140,h=L*t.h/t.w,o=id==='li'?-52:-24;g.push();g.move(x,y);g.rot(a);g.img(t,o,-h/2,L,h,null,this.wc||undefined);g.pop()}
  fighter(G,i,al,dt){
    const g=this.gl,{f,v}=this.pose(G,i,al,dt),J=v.J,x=mix(v.px,v.x,al),y=mix(v.py,v.y,al),C=COL[f.id];
    v.fx=f.face;
    let sx=0;if(f.hs>0&&(f.st==='hurt'||f.st==='air'||f.st==='seq'))sx=Math.sin(this.time*2.4)*4;
    v.sx=x;v.sy=y;
    // 揮擊筆觸
    if(v.arc){if(!(G.freeze>0)&&!(f.hs>0))v.arc.t+=dt*60;if(v.arc.t>11)v.arc=null}
    const sil=this.ko>14?1:0;
    const body=(o)=>{this.hc=o.sil?o.c:null;g.push();g.move(x+sx,-y+(v.key==='down'?9:0));g.scale(v.fx,1);if(v.rot){g.move(0,-90);g.rot(v.rot);g.move(0,90)}this.hang(v,al,'hip');Spr.draw(g,v.B,v.key,Object.assign({d:v.d},o));this.hold(g,f.id,v,o);this.hang(v,al,'wrist');g.pop();this.hc=null};
    if(sil){g.setSil(1);body({c:[.03,.03,.04,1],sil:1});g.setSil(0);return}
    // 對稱軸架式：鏡像殘影＋軸線
    if(f.m&&f.m.ctr&&f.t<=f.m.ctr[1]){const X=x+f.face*46;g.setSil(1);g.push();g.move(2*X-x,-y);g.scale(-v.fx,1);Spr.draw(g,v.B,v.key,{c:[.1,.62,.68,.5],d:v.d});g.pop();g.setSil(0);for(let k=0;k<13;k++)g.img(this.W,X-1.6,-250+k*20-(this.time%20),3.2,11,null,[1,.82,.32,.95])}
    if(f.burn>0){const s=.75+.25*Math.sin(this.time*.4);g.add=1;g.img(this.glow,x-110,-y-230,220,250,null,[1,.35,.08,.42*s]);g.add=0}
    if(f.emp){g.img(this.T.enso,x-88,-y-190,176,176,null,[.8,.12,.1,.35+.15*Math.sin(this.time*.15)])}
    body({});
    if(v.hf>0){g.setSil(1);body({c:[1,1,1,1],sil:1});g.setSil(0)}
    if(v.arc){g.push();g.move(x,-y);g.scale(v.fx,1);this.slash(v.arc,C);g.pop()}}
  slash(A,C){const g=this.gl,u=A.t/11,fade=cl((1-u)*1.7,0,1),n=22,T=this.T.stroke;
    if(A.line){const c=Math.cos(A.a1),s=Math.sin(A.a1),r1=A.r1+(A.wp?26:16)*ez(cl(u*2.4,0,1)),r0=mix(A.r1*.25,A.r1*.92,ez(cl(u*1.15,0,1))),w=(A.big?30:19)*(1-u*.6),P=[];for(let i=0;i<=6;i++){const r=mix(r0,r1,i/6);P.push([A.o[0]+c*r,A.o[1]+s*r])}const f=k=>q=>w*k*Math.pow(Math.sin(PI*Math.pow(q,1.6)*.96+.03),.8);
      g.brush(T,P,f(1.6),[...C.ink,fade*.75],null,.98,.04);g.brush(T,P,f(1),[...C.a,fade],null,.95,.08);g.brush(T,P,f(.42),[1,.98,.92,fade],null,.95,.08);return}
    const s0=ez(cl((u-.12)*1.25,0,1)),band=(k0,k1,c,tx)=>{const L=[],R=[],U=[],V=[];for(let i=0;i<=n;i++){const q=i/n,e=mix(s0,1,q),an=A.a1-A.d*(1-e),r=mix(A.r0,A.r1,e)*(A.wp?.9:1),th=(A.wp?.2:.34)*(A.big?1.2:.9)*Math.pow(Math.sin(PI*Math.pow(q,1.5)*.94+.04),.85)*(1-u*.35),co=Math.cos(an),si=Math.sin(an),a=r*(1+.05-th*k0),b=r*(1+.05-th*k1);L.push([A.o[0]+co*a,A.o[1]+si*a]);R.push([A.o[0]+co*b,A.o[1]+si*b]);U.push([.96-q*.9,0]);V.push([.96-q*.9,1])}g.strip(tx,L,R,U,V,c)};
    band(-.22,1.15,[...C.ink,fade*.7],T);band(-.05,.8,[...C.a,fade*.95],T);band(.02,.3,[1,.98,.92,fade],T)}
  camera(G,dt,vw){const[a,b]=G.f,mx=(a.x+b.x)/2,gap=Math.abs(a.x-b.x),my=Math.max(a.y,b.y);let z=cl(vw/((gap+430)*SC),.5,1.16);z=Math.min(z,cl(HH*.74/((my+268)*SC),.56,1.16));if(this.cut)z*=1.05;
    const half=vw/2/SC/z;let x=2*half>=Sim.W+2*MG?Sim.W/2:cl(mx,half-MG,Sim.W-half+MG);const c=this.cam||(this.cam={x,z});const k=1-Math.exp(-7*dt);c.x+=(x-c.x)*(1-Math.exp(-11*dt));c.z+=(z-c.z)*k;return c}
  bg(vw,cx,z,gy,key=this.stage,A=1){ // 單張背景依列位移：遠景慢、地面跟腳同速
    const g=this.gl,t=this.T[key],o=this.A.stage[key]||{hz:.58,ft:.86},hz=o.hz,ft=o.ft,k=mix(1,z,.55),mc=Math.max(60,(Sim.W/2+MG)*SC*z-vw/2),off=(cx-Sim.W/2)*SC*z,up=(gy)/(ft)*Math.max(1,1),L=[],Rr=[],UL=[],UR=[];
    const S=Math.max(vw*1.28/t.w,HH*1.06/t.h)*k,ys=[0,hz];for(let i=1;i<=26;i++)ys.push(mix(hz,ft,i/26));for(let i=1;i<=10;i++)ys.push(mix(ft,1,i/10)); // 分細列，地板斜線才不會折成鋸齒
    for(const v of ys){const p=v<=hz?.3:mix(.3,1,(v-hz)/(ft-hz)),y=gy+(v-ft)*t.h*S,W=Math.max(t.w*S,vw+2*mc*p+30),x=vw/2-off*p-W/2;L.push([x,y]);Rr.push([x+W,y]);UL.push([0,v]);UR.push([1,v])}
    const top=L[0][1];if(top>0){L[0][1]=Rr[0][1]=0}const e=L.length-1;if(L[e][1]<HH)L[e][1]=Rr[e][1]=HH;for(let c=0;c<12;c++){const a=c/12,b=(c+1)/12,X=u=>L.map((p,i)=>[mix(p[0],Rr[i][0],u),p[1]]),V=u=>UL.map(p=>[u,p[1]]);g.strip(t,X(a),X(b),V(a),V(b),[1,1,1,A])}} // 再分直欄：梯形貼圖的折線誤差縮到看不見
  draw(G,al,dt,vw){
    const g=this.gl;g.begin(vw,HH);const hs=this.portrait?.8:.865,c=this.camera(G,dt,vw),z=c.z*(1+this.punch),gy=HH*hs;const sh=this.shake*(this.noShake?.3:1),ox=R(sh,-sh)*.55,oy=R(sh,-sh)*.45;
    g.push();g.move(ox,oy);
    if(this.ko>14){g.img(this.W,-60,-60,vw+120,HH+120,null,[.96,.94,.88,1]);g.img(this.T.splash,vw/2-760+Math.sin(this.ko)*3,HH/2-760,1520,1520,null,[.8,.08,.07,.92])}
    else{const D='d_'+this.dom,da=this.T[D]?this.domA:0;if(da<.98)this.bg(vw,c.x,z,gy);if(da>.02)this.bg(vw,c.x,z,gy,D,da);if(this.dim>.01)g.img(this.W,-60,-60,vw+120,HH+120,null,[.03,.03,.06,this.dim])}
    g.push();g.move(vw/2,gy);g.scale(SC*z);g.move(-c.x,0);const vx=Math.max(0,vw/2-215)/(SC*z); // 直書詩句不進兩側連擊欄
    const T=this.T;
    for(const d of this.dec){const a=Math.min(1,d.l/60)*.75;g.push();g.move(d.x,d.z);g.scale(1,.34);g.rot(d.k);g.img(T.splash,-d.s*2.2,-d.s*2.2,d.s*4.4,d.s*4.4,null,[...d.c,a]);g.pop()}
    if(this.ko<=14)for(const f of G.f){const v=this.F[f.side];if(!v)continue;const y=mix(v.py,v.y,al),s=cl(1-y/420,.35,1);const X=mix(v.px,v.x,al),lie=f.st==='down'||v.key==='down',w=lie?290:200,h=lie?44:40;g.img(this.glow,X-w/2*s,-h*(lie?.72:.6)*s,w*s,h*s,null,[.02,.02,.05,.6*s]);if(!lie&&y<4&&v.J)for(const L of[v.J.lN,v.J.lF])if(L)g.img(this.glow,X+f.face*L.ex-34,-11,68,17,null,[.01,.01,.03,.72])}
    const back=q=>q.k==='mount'||q.k==='falls'||q.k==='tiger'&&Math.abs(q.x-G.f[q.own].x)<330;for(const q of G.obj)if(back(q))this.obj(G,q,al);
    g.setSil(1);for(const h of this.ghost){g.push();g.move(h.x,-h.y);g.scale(h.f,1);Spr.draw(g,h.B,h.key,{c:[...h.c,h.l/14*.4]});g.pop()}g.setSil(0);
    if(this.ko<=14)this.parts(al,1);const top=G.f[1].st==='atk'&&G.f[0].st!=='atk'||G.f[0].st==='hurt'?1:0;this.fighter(G,1-top,al,dt);this.fighter(G,top,al,dt);
    for(const q of G.obj)if(!back(q))this.obj(G,q,al);
    this.parts(al,0);
    for(const t of this.tx){const u=(t.t+al)/t.l,s=t.t<6?mix(1.9,1,ez((t.t+al)/6>1?1:(t.t+al)/6)):1,a=u>.7?(1-u)/.3:1;this.put(this.text(t.s,t.size,{c:t.c||'#fff',s:t.s2||4,sc:t.sc||'#17130f',v:t.v,f:t.f}),t.v?cl(t.x,c.x-vx,c.x+vx):t.rt&&this.tx.some(q=>q.sm)?t.x+110:t.x,-(t.y+t.vy*(t.t+al)),s/SC*1.15,cl(a,0,1),t.r||0)}
    g.pop();
    if(this.lines>0&&this.quality){const n=22;for(let i=0;i<n;i++){const a=i/n*PI*2+R(.2),r=R(520,360);g.push();g.move(vw/2,HH*.45);g.rot(a);g.img(T.stroke,r,-R(9,3),620,R(18,6),null,[.04,.03,.05,.75]);g.pop()}}
    g.pop();
    if(this.flash>.02)g.img(this.W,0,0,vw,HH,null,[1,.98,.92,cl(this.flash,0,.9)]);
    if(!this.noHud)this.hud(G,vw,al);if(this.cut)this.cutin(vw,al);this.bannerDraw(G,vw,al);g.flush()}
  parts(al,bk){const g=this.gl,T=this.T;for(let ad=0;ad<2;ad++){g.add=0;for(const p of this.ps){if(!!p.add!==!!ad||!!p.b!==!!bk)continue;const u=(p.t+al)/p.l,x=p.x+p.vx*al,y=-(p.y+p.vy*al),c=p.c;g.add=ad;
      switch(p.k){
      case'drop':{const s=p.s*(1-u*.6),v=Math.hypot(p.vx,p.vy);g.push();g.move(x,y);g.rot(Math.atan2(-p.vy,p.vx));g.img(T.drop,-s*(1+v*.09),-s*.62,s*2*(1+v*.09),s*1.24,null,[...c,1]);g.pop();break}
      case'splash':{const s=p.s*mix(.55,1.12,ez(u));g.push();g.move(x,y);g.rot(p.r);g.img(T.splash,-s/2,-s/2,s,s,null,[...c,p.a*(u<.45?1:(1-u)/.55)]);g.pop();break}
      case'enso':{const s=p.s*mix(.5,1.15,ez(u));g.push();g.move(x,y);g.rot(p.r+u*.8);g.img(T.enso,-s/2,-s/2,s,s,null,[...c,1-u*u]);g.pop();break}
      case'slash':{const s=p.s*mix(.8,1.35,ez(u)),h=p.s*.1*(1-u);g.push();g.move(x,y);g.rot(p.r);g.img(T.stroke,-s/2,-h/2,s,h,null,[...c,1-u*.4]);g.pop();break}
      case'glow':{const s=p.s*(1-u*.7);g.img(this.glow,x-s/2,y-s/2,s,s,null,[...c,.85*(1-u)]);break}
      case'puff':{const s=p.s*mix(.6,1.5,u);g.push();g.move(x,y);g.rot(p.r);g.img(T.puff,-s/2,-s/2,s,s,null,[...c,p.a*(1-u)]);g.pop();break}}}}g.add=0}
  obj(G,q,al){const g=this.gl,T=this.T,x=mix(q.px===undefined?q.x:q.px,q.x,al),y=-mix(q.py===undefined?q.y:q.py,q.y,al),t=q.t+al,F=q.vx?Math.sign(q.vx):q.face;
    const im=(k,w,h,rot,c,fx=1)=>{g.push();g.move(x,y);if(fx<0)g.scale(-1,1);if(rot)g.rot(rot);g.img(T[k],-w/2,-h/2,w,h,null,c);g.pop()};
    if(q.k==='ball'){if(q.pow&&q.hot>0)g.brush(T.stroke,[[x-q.vx*7,y+q.vy*7],[x-q.vx*4,y+q.vy*4],[x-q.vx,y+q.vy],[x,y]],u=>22*u,[1,.4,.08,.9]);const a=q.life<60&&q.life%8<4?.35:1;im('w_ball',q.r*2.15,q.r*2.15,x*.03,[1,1,1,a]);if(q.hot<=0)g.img(T.enso,x-34,y-34,68,68,null,[1,.95,.8,.35+.2*Math.sin(t*.2)])}
    if(q.k==='para'){for(let i=0;i<=16;i++){const u=i/16,X=mix(q.x0,q.x1,u),Y=q.y0*(1-u)+30*u+4*q.h*u*(1-u),on=u<q.t/q.T;g.img(this.glow,X-6,-Y-6,12,12,null,[1,.82,.3,on?1:.55])}const u=.5;this.put(this.text('y = ax² + bx + c',24,{c:'#ffe08a',s:4,sc:'#07323a',f:'Kai'}),(q.x0+q.x1)/2,-Math.max(96,Math.min(262,q.y0*.5+q.h+49)-150),.8,cl(q.t/8,0,1)*.95);im('enso',86,86,t*.35,[1,.78,.25,1]);im('enso',58,58,-t*.5,[.06,.5,.56,1]);g.add=1;g.img(this.glow,x-34,y-34,68,68,null,[1,.85,.4,.9]);g.add=0}
    if(q.k==='sun'){const s=q.r*2.9*(1+.04*Math.sin(t*.4))*cl(t/7,.3,1);im('sun',s,s,t*.05*F,[1,1,1,1])}
    if(q.k==='wave'){const k=cl(t/7,.25,1)*cl(q.life/9,0,1),h=q.r*3.5*k*(1+.04*Math.sin(t*.5)),w=h*1.12;g.push();g.move(x+F*8,-2);g.scale(F,1);g.img(T.wave,-w*.6,-h,w,h*1.03,null,[1,1,1,cl(q.life/8,0,1)]);g.pop();g.brush(T.stroke,[[x-F*260,-8],[x-F*170,-10],[x-F*80,-14],[x,-14]],u=>18*u*k+2,[.1,.13,.3,.8*k])}
    if(q.k==='mount'){const u=cl(t/7,0,1),k=ez(u)*(u<1?1:1+.05*Math.exp(-(t-7)*.2)*Math.sin(t)),h=q.r*3.35*k,w=q.r*2.35,a=cl(q.life/14,0,1);g.img(T.mount,x-w/2,-h+6,w,h+4,null,[1,1,1,a]);if(q.e)this.put(this.text('千里目',46,{v:1,c:'#c8231a',s:4,sc:'#f4eedd'}),x,-h*.5,.8,a)}
    if(q.k==='tiger'){const n=22,w=450,h=234,L=[],R2=[],A=[],B=[];for(let i=0;i<=n;i++){const u=i/n,X=x+F*(w*(u-.68)),sw=Math.sin(u*8-t*.42)*34*(1-u*.75),Y=y+sw-10,hh=h/2*cl(t/10,.3,1);L.push([X,Y-hh]);R2.push([X,Y+hh]);A.push([u,0]);B.push([u,1])}g.add=1;g.img(this.glow,x-240,y-170,480,340,null,[1,.35,.05,.4]);g.add=0;g.strip(T.tiger,L,R2,A,B,[1,1,1,cl(q.life/8,0,1)])}
    if(q.k==='falls'){const k=cl(t/9,0,1),e=cl(q.life/12,0,1),H=760;const top=-H,bot=-H+(H+4)*k,th=360,sc=(t*21)%(th*2),V0=.02,V1=.58,C=[[-300,-100,0,.46],[-100,100,.24,.7],[100,300,.54,1]]; // 水流上下鏡射接續捲動，水花固定在地面
      for(const[a,b2,u0,u1]of C)for(let r=-2;r<4;r++){const Y=top+r*th+sc,y0=Math.max(Y,top),y1=Math.min(Y+th,bot);if(y1<=y0)continue;const m=v=>r&1?mix(V1,V0,v):mix(V0,V1,v),p0=m((y0-Y)/th),p1=m((y1-Y)/th);g.strip(T.fall,[[x+a,y0],[x+a,y1]],[[x+b2,y0],[x+b2,y1]],[[u0,p0],[u0,p1]],[[u1,p0],[u1,p1]],[1,1,1,e])}
      if(k>=1){const j=Math.sin(t*.9)*5,fh=215*cl((t-9)/5,0,1)+j,ys=[-fh,-fh*.62,14],vs=[.6,.75,1],w=345;g.strip(T.fall,ys.map(y=>[x-w,y]),ys.map(y=>[x+w,y]),vs.map(v=>[0,v]),vs.map(v=>[1,v]),[[1,1,1,0],[1,1,1,e],[1,1,1,e]])}
      g.img(T.puff,x-360,-90,720,150,null,[.95,.96,.97,.75*e])}}
  cutin(vw,al){const g=this.gl,c=this.cut,t=c.t+al,C=COL[c.id],K=this.T['k_'+c.id],d=c.face;
    if(t<37||!K)this.eyes(vw,t,K?36:84);
    if(K&&t>=30){const u=t-30,out=cl((t-79)/7,0,1),z=1.06+u*.0042,iw=Math.max(vw*1.12,HH*1.12*K.w/K.h)*z,ih=iw*K.h/K.w,ox=(vw-iw)/2+(u*1.2-26)*d,oy=(HH-ih)*.42,N=5,sk=vw*.1;
      const uv=(x,y)=>{const U=(x-ox)/iw;return[d>0?U:1-U,(y-oy)/ih]};
      for(let i=0;i<N;i++){const k=ez(cl((u-i*1.6)/7,0,1))*(1-out*out),bw=(vw+sk*2)/N,x0=-sk+i*bw-2,x1=x0+bw+4,dy=(1-k)*(i%2?-1:1)*(HH+90),n=6,L=[],R2=[],A=[],B=[];if(k<=0)continue;
        for(let j=0;j<=n;j++){const y=HH*j/n,s=sk*(.5-j/n),w=u<14+i?Math.sin(j*9.7+i*4)*5:0,p=[x0+s+w,y],q=[x1+s+w,y];L.push([p[0],y+dy]);R2.push([q[0],y+dy]);A.push(uv(...p));B.push(uv(...q))}g.strip(K,L,R2,A,B,[1,1,1,1])}
      this.rush(vw,t,d,1-out,cl(u/10,0,1)*.5);const e=1-out;for(const yy of[-6,HH+6])g.brush(this.T.stroke,[[-60,yy],[vw*.5,yy],[vw+60,yy]],62*e*cl(u/8,0,1),[.03,.03,.05,1],null,d>0?0:1,d>0?.9:.1);
      const nm=c.id==='pe'?'五禽戲虎撲':c.id==='ma'?'公比為二':'黃河之水天上來',kk=cl((u-10)/6,0,1);if(kk>0&&out<1){const n=[...nm],long=n.length>5,rows=long?[nm.slice(0,4),nm.slice(4)]:[nm],X=d>0?vw*.16:vw*.84;rows.forEach((r,ri)=>{const f=Math.min(long?104:128,vw*.13),tt=this.text(r,f,{v:1,c:'#fffaf0',s:9,sc:'#0c0b10'}),k2=cl((u-10-ri*5)/6,0,1),s=mix(2.1,1,ez(k2))*Math.min(1,HH*.86/tt.th);if(k2>0){const xx=X+(ri-(rows.length-1)/2)*-f*1.2;this.put(tt,xx,HH*.47+ri*36,s,k2*e,0)}})}
      if(u<4)g.img(this.W,0,0,vw,HH,null,[1,.98,.92,(1-u/4)*.9])}}
  rush(vw,t,d,k,a,cy=HH/2,hh=HH/2){const g=this.gl;for(let i=0;i<9;i++){const sp=46+i*13%31,len=vw*(.22+i%3*.1),span=vw+len*2,q=(t*sp+i*397)%span,x=d>0?q-len:vw+len-q,y=cy+((i*.618%1)*2-1)*hh*.92-(x/vw-.5)*72*(hh<HH/2?1:0),w=(2.5+i%4*1.6)*k;g.img(this.T.stroke,x-len/2,y-w,len,w*2,null,i%3?[1,.98,.92,a*k]:[.03,.03,.05,a*1.3*k])}}
  eyes(vw,t,end){const g=this.gl,c=this.cut,T=this.T['c_'+c.id],k=t<8?ez(t/8):t>end-8?1-ez((t-end+8)/8):1;if(!T)return;const C=COL[c.id],h=300,cy=HH*.43,d=c.face,sl=mix(50,-20,t/end)*d;
    const strip=(yo,hh,col)=>g.brush(this.T.stroke,[[-80,cy+yo+36],[vw*.33,cy+yo+12],[vw*.66,cy+yo-12],[vw+80,cy+yo-36]],hh*k,col,null,d>0?.02:.98,d>0?.86:.14);
    const f=(this.A.eye||{})[c.id]||[.5,.42],W=Math.max(h*1.9*T.w/T.h,vw+120),H=W*T.h/T.w,n=14,L=[],R2=[],A=[],B=[];strip(0,h*.66,[.02,.02,.03,1]);
    for(let i=0;i<=n;i++){const X=mix(-20,vw+20,i/n),y=cy+mix(36,-36,i/n),hh=h*.5*k*(1-.1*Math.abs(Math.sin(i*2.3))),iu=(X-vw/2+W/2+sl)/W,U=d>0?iu:1-iu,v=hh/H;L.push([X,y-hh]);R2.push([X,y+hh]);A.push([U,f[1]-v]);B.push([U,f[1]+v])}g.strip(T,L,R2,A,B,[1,1,1,1]);
    this.rush(vw,t,d,k,.4,cy,h*.46);strip(-h*.5,13,[...C.a,1]);strip(h*.5,13,[...C.a,1])}
  bannerDraw(G,vw,al){const g=this.gl;if(G.phase==='intro'&&!this.noHud){const t=G.pt+al,k=cl(t/10,0,1)*cl((96-t)/10,0,1),last=G.need>1&&G.f.every(f=>f.wins===G.need-1),s=last?'決勝節':'第'+'一二三四五'[G.round-1]+'節';if(t>8){g.img(this.T.stroke,vw/2-430*ez(cl((t-8)/14,0,1)),HH*.38-90,860*ez(cl((t-8)/14,0,1)),180,null,[.05,.05,.07,k*.95]);this.put(this.text(s,104,{c:'#f7f1e0'}),vw/2,HH*.38,mix(1.5,1,ez(cl((t-12)/10,0,1))),k*cl((t-12)/6,0,1))}}
    const b=this.banner;if(b&&b.t>=0){const t=b.t+al,k=cl(t/5,0,1)*cl((b.l-t)/12,0,1),s=mix(2.4,1,ez(cl(t/7,0,1)))*(1+t*.0012);const by=HH*(this.portrait?.3:b.go?.185:.235),bz=b.go?230:430;g.img(this.T.splash,vw/2-bz/2,by-bz/2,bz,bz,null,b.red?[.78,.08,.07,k]:[.05,.05,.07,k]);this.put(this.text(b.s,b.go?60:b.s.length>3?80:100,{c:'#fbf5e4',s:7,sc:'#15100e'}),vw/2,by,s*Math.min(1,vw/900),k,-.05)}}
  hud(G,vw,al){const g=this.gl,T=this.T,m=this.portrait?14:Math.max(22,this.safe||0),pw=78,W=Math.min(500,vw/2-m-pw-54),y=30;
    for(let i=0;i<2;i++){const f=G.f[i],C=COL[f.id],s=i?-1:1,x0=i?vw-m:m,q=(a,w)=>i?x0-a-w:x0+a;
      const hp=this.hpv[i],hd=this.hpd[i],bx=pw+8;
      // 墨底、殘血、血量：都是筆觸
      const bar=(w,h,yy,c,over=0)=>{if(w<=1)return;const a=[x0+s*(bx-over),yy],b=[x0+s*(bx+w+over),yy];g.brush(T.bar,[a,[mix(a[0],b[0],.5),yy],b],h/2,c,[0,0,T.bar.w*Math.min(1,(w+over*2)/(W+over*2)),T.bar.h])};
      bar(W,40,y+18,[.05,.05,.07,.92],9);bar(W*hd,24,y+18,[.97,.93,.82,1]);const low=hp<.25?.5+.5*Math.sin(this.time*.25):0;bar(W*hp,24,y+18,[mix(C.a[0]*1.05,1,low*.6),mix(C.a[1]*1.25,.7,low*.5),mix(C.a[2]*1.25,.3,low*.3),1]);
      // 頭像
      const F=T['face_'+f.id],hit=this.portT[i]>0?R(4,-4):0;g.img(T.splash,q(-22,pw+44),y-34,pw+44,pw+44,null,[.05,.05,.07,1]);if(F){g.push();g.move(q(0,pw)+pw/2+hit,y+pw/2-10);if(i)g.scale(-1,1);g.img(F,-pw/2,-pw/2,pw,pw);g.pop()}
      const nm=this.text(f.C.name,25,{c:'#fdf8ea',s:4,sc:'#15100e'}),sb=this.text(f.C.subj,17,{c:'#fdf8ea',s:4,sc:i?'#15100e':'#15100e',f:'Kai'});g.img(nm,q(bx+2,nm.tw),y+37,nm.tw,nm.th);g.img(sb,q(bx+nm.tw+3,sb.tw),y+44,sb.tw,sb.th);
      for(let k=0;k<G.need;k++){const X=q(bx+W-26-k*30,26);g.img(T.enso,X,y+40,26,26,null,[.05,.05,.07,.9]);if(k<f.wins)g.img(T.splash,X-3,y+37,32,32,null,[.85,.1,.08,1])}
      // 特性：熱血／公比／詩句
      const ty=y+74;if(f.id==='pe'){const w=150;const t=this.text(f.burn?'熱血！':'熱身',18,{c:f.burn?'#ffb14a':'#fdf8ea',s:4,sc:'#15100e',f:'Kai'});g.img(t,q(bx,t.tw),ty-4,t.tw,t.th);g.img(this.W,q(bx+56,w),ty+9,w,8,null,[.05,.05,.07,.85]);g.img(this.W,q(bx+57,w*f.heat/100),ty+10.5,w*f.heat/100-1,5,null,f.burn?[1,.5+.2*Math.sin(this.time*.4),.1,1]:[.95,.3,.15,1])}
      if(f.id==='ma'){for(let k=0;k<6;k++){const on=k<f.n,sp=Math.min(43,(W+8)/6),t=this.text(String(2**(k+1)),on?Math.min(27,sp*.62):Math.min(22,sp*.54),{c:on?'#ffd23c':'#e4efec',s:4,sc:'#07222a',f:'Kai'});g.img(t,q(bx+k*sp,t.tw),ty-(on?6:3),t.tw,t.th)}}
      if(f.id==='li'){['SN','SF','SD'].forEach((k,n)=>{const on=f.poem[k]||f.emp,sp=Math.min(66,W/3.1),t=this.text(['白日','黃河','千里'][n],Math.min(25,sp*.42),{c:on?'#ff7a60':'#f1eee4',s:4,sc:'#15151c'});g.img(t,q(bx+n*sp,t.tw),ty-5,t.tw,t.th)});if(f.emp){const t=this.text('更上一層！',21,{c:'#ffd9a0',s:4,sc:'#7a120c'});g.img(t,q(bx+Math.min(204,W),t.tw),ty-6+Math.sin(this.time*.2)*2,t.tw,t.th)}}
      // 大招
      const my=this.portrait?y+118:HH-40,mw=Math.min(330,vw/2-60),full=f.mp>=100,mx=i?vw-m:m;if(!this.hideMeter){const br=(w,h,c)=>w>1&&g.brush(T.bar,[[mx,my],[mx+s*w/2,my],[mx+s*w,my]],h/2,c,[0,0,T.bar.w*w/mw,T.bar.h]);br(mw+10,30,[.05,.05,.07,.88]);br(mw*f.mp/100,17,full?[1,.75+.2*Math.sin(this.time*.3),.25,1]:[...C.b.map(v=>v*.95),1]);const t=this.text(full?'大招':'墨氣',full?26:18,{c:full?'#fff3c4':'#fdf8ea',s:4,sc:full?'#8a1a10':'#15100e'});g.img(t,i?mx-t.tw-8:mx+8,my-t.th/2-(full?18:16),t.tw,t.th)}
      // 連段
      const cb=this.combo[i];if(cb&&cb.n>1&&cb.t<70){const a=cl((70-cb.t)/15,0,1),k=cb.t<7?mix(1.7,1,ez(cb.t/7)):1,t=this.text(cb.n+' 連',54,{f:'Kai',c:'#fff',s:6,sc:i?'#15100e':'#15100e'}),d=this.text('傷害 '+cb.d,22,{c:'#ffd9a0',s:4,sc:'#15100e',f:'Kai'}),X=i?vw-m-100:m+100,Y=this.portrait?210:215;g.img(T.splash,X-95,Y-95,190,190,null,[...C.a,a*.85]);this.put(t,X,Y,k*Math.min(1,150/t.tw),a);this.put(d,X,Y+44,1,a)}}
    g.img(T.splash,vw/2-62,-14,124,124,null,[.05,.05,.07,1]);const n=G.train?'∞':String(G.clock),tt=this.text(n,48,{f:'Kai',s:6,sc:'#15100e',c:G.clock<=10&&!G.train?'#ff6a45':'#fdf8ea'});this.put(tt,vw/2,46,1+(G.clock<=5&&!G.train?.12*Math.sin(this.time*.3):0))}
}
root.View=View;root.COL=COL;
})(window);
