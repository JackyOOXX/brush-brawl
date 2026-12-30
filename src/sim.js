// 規則核心：固定 60Hz、不碰畫面，node 可直接 require。座標 y 向上，單位約等於畫面像素。
(function(root){
'use strict';
const W=1700, HP=1000, GRAV=.74;
// 招式：s 起手 a 有效 r 收招；box=[前緣起,前緣止,低,高]；st 命中硬直 bs 防禦硬直；mv=[[起,止,速度]]；c 可取消成的招
function mk(s,a,r,dmg,box,o){return Object.assign({s,a,r,dmg,box,st:18,bs:12,kx:4,ky:0,stop:6,c:[],mv:[],lv:1},o)}
const SP=['SN','SF','SD','SU'];
function base(k){ // k：角色微調
  const R=k.reach||0, D=k.dmg||1, S=k.slow||0, d=x=>Math.round(x*D);
  return {
    L1:mk(4+S,3,8,d(26),[20,92+R,110,175],{c:['L2','H','CH','CL',...SP],mv:[[2,6,3]],kx:3}),
    L2:mk(5+S,3,10,d(28),[20,98+R,100,175],{c:['L3','H','CH',...SP],mv:[[2,7,4]],kx:3,st:19}),
    L3:mk(7+S,4,14,d(38),[20,112+R,80,180],{c:['H','CH',...SP],mv:[[3,9,5]],kx:4,st:23,stop:8}),
    CL:mk(5+S,3,9,d(24),[20,100+R,0,60],{c:['CL2','CH','H',...SP],low:1,cr:1,kx:3}),
    CL2:mk(6+S,3,14,d(30),[20,112+R,0,60],{c:['CH','H',...SP],low:1,cr:1,kx:3,st:20}),
    H:mk(11+S,4,17,d(72),[20,128+R,70,185],{c:SP,mv:[[6,13,6]],kx:9,st:27,bs:16,stop:11,lv:2}),
    CH:mk(9+S,5,22,d(62),[10,104+R,60,265],{c:[...SP,'J'],kx:2.2,ky:14.5,stop:11,lv:2,cr:1}),
    AL:mk(5,8,8,d(34),[0,88+R,-10,110],{c:['AH','SA'],air:1,kx:4,ky:5}),
    AH:mk(8,7,12,d(62),[0,108+R,-30,120],{c:['SA'],air:1,kx:6,ky:3,st:25,bs:16,stop:10,lv:2}),
    TH:mk(6,2,22,0,[0,110,0,200],{throw:1}),
  };
}
const CH={
 pe:{id:'pe',name:'雷振',subj:'體育',walk:4.7,back:3.7,jump:15.4,dash:11,M:base({dmg:1.12})},
 ma:{id:'ma',name:'顧恆',subj:'數學',walk:3.7,back:3.2,jump:14.6,dash:9.4,M:base({dmg:.82,reach:14})},
 li:{id:'li',name:'沈墨',subj:'語文',walk:4,back:3.4,jump:15,dash:10,M:base({dmg:.93,reach:18,slow:1})},
};
Object.assign(CH.pe.M,{
  SN:mk(13,1,17,0,null,{obj:'ball',objAt:13}),
  SF:mk(13,12,18,88,[10,86,40,175],{mv:[[9,26,15.5]],kx:11,ky:7,st:30,bs:18,stop:12,lv:2,wall:1,pinv:[8,26]}),
  SD:mk(5,12,28,46,[0,92,60,250],{hits:2,gap:6,mv:[[4,14,5]],up:[5,14.5],kx:3,ky:13.5,inv:[0,8],stop:9,lv:2}),
  SA:mk(9,22,14,84,[0,104,-50,90],{air:1,dive:[9,8,-15],kx:7,ky:9,st:28,bs:18,stop:12,lv:2,quake:1}),
  SU:mk(10,1,40,0,null,{obj:'tiger',objAt:10,inv:[0,12],sup:1}),
});
Object.assign(CH.ma.M,{
  SN:mk(17,1,15,0,null,{obj:'para',objAt:17}),
  SF:mk(11,20,17,25,[10,132,40,190],{hits:4,gap:5,mv:[[8,32,7.5]],kx:5,ky:2,pull:1,st:22,bs:13,stop:4,lv:1,lastKx:9,lastKy:8}),
  SD:mk(3,24,17,0,null,{ctr:[3,27]}),
  SDX:mk(4,6,20,96,[-60,190,0,260],{kx:12,ky:9,st:32,bs:20,stop:16,lv:3,inv:[0,16],wall:1}),
  SA:mk(9,20,14,66,[0,100,-60,70],{air:1,dive:[9,12,-11],kx:5,ky:8,st:26,bs:17,stop:10,lv:2}),
  SU:mk(9,8,42,20,[0,230,0,240],{inv:[0,14],sup:1,mv:[[6,16,13]],kx:0,st:60,bs:24,stop:8,lv:3,seq:1}),
});
Object.assign(CH.li.M,{
  SN:mk(16,1,17,0,null,{obj:'sun',objAt:16}),
  SF:mk(14,1,23,0,null,{obj:'wave',objAt:14,mv:[[12,28,6]]}),
  SD:mk(15,1,22,0,null,{obj:'mount',objAt:15}),
  SA:mk(11,9,16,76,[-10,128,-90,110],{air:1,hover:[2,13],kx:6,ky:-9,st:28,bs:17,stop:11,lv:2}),
  SU:mk(12,1,46,0,null,{obj:'falls',objAt:12,inv:[0,14],sup:1}),
});
const VERSE={SN:'白日依山盡',SF:'黃河入海流',SD:'欲窮千里目',X:'更上一層樓'};

let seed=1; // 每場可重現
function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}

function fighter(id,side){return{id,C:CH[id],side,x:side?W/2+190:W/2-190,y:0,vx:0,vy:0,face:side?-1:1,hp:HP,mp:0,st:'idle',t:0,mv:null,m:null,
  hs:0,stun:0,con:null,nh:0,lastHit:-99,buf:{J:0,K:0,L:0,U:0,I:0},prev:{},px:0,tapT:99,tapD:0,cmb:0,cdmg:0,jg:0,inv:0,heat:0,burn:0,n:0,poem:{SN:0,SF:0,SD:0},emp:0,empMv:0,wins:0,air:0,wall:0,jumps:0,cx:0,
  stat:{dmg:0,maxc:0,thr:0,ctr:0}}}

function create(a,b,o={}){
  seed=(o.seed||12345)>>>0;
  const G={W,t:0,f:[fighter(a,0),fighter(b,1)],obj:[],ev:[],phase:'intro',pt:0,round:1,clock:45,ct:0,freeze:0,sup:null,need:o.need||2,train:!!o.train,mod:o.mod||[1,1],oid:0,winner:-1,rw:[]};
  return G;
}
function ev(G,t,o){G.ev.push(Object.assign({t},o))}
function newRound(G){
  G.round++;G.obj=[];G.clock=45;G.ct=0;G.phase='intro';G.pt=0;
  G.f=G.f.map((p,i)=>{const n=fighter(p.id,i);n.wins=p.wins;n.mp=Math.min(100,p.mp);n.stat=p.stat;n.prev=p.prev;return n});
  ev(G,'round',{n:G.round});
}
const grounded=f=>f.y<=0;
function set(f,st,t=0){f.st=st;f.t=t;f.mv=null;f.m=null}
function start(G,f,k){
  const m=f.C.M[k];f.st='atk';f.t=0;f.mv=k;f.m=m;f.con=null;f.nh=0;f.lastHit=-99;f.done=0;
  f.empMv=0;
  if(m.sup){f.mp=0;G.freeze=84;G.sup={i:f.side,k};ev(G,'super',{i:f.side})}
  if(SP.includes(k)&&f.id==='li'&&!m.sup&&f.emp){f.empMv=1;f.emp=0;f.poem={SN:0,SF:0,SD:0};ev(G,'verse',{i:f.side,s:VERSE.X,big:1})}
  if(k[0]==='S'){ev(G,'special',{i:f.side,k})}else ev(G,'swing',{i:f.side,k,lv:m.lv});
}
function want(G,f,o,list){ // 依緩衝決定要出的招；list=允許的招(null=全部)
  const b=f.buf,ok=k=>!list||list.includes(k),air=!grounded(f),fw=f.ix*f.face>0,dn=f.iy<0,use=(btn,k)=>{b[btn]=0;return k};
  if(air){
    if(b.L&&ok('SA')&&!f.usedSA){f.usedSA=1;return use('L','SA')}
    if(b.K&&ok('AH'))return use('K','AH');
    if(b.J){if(ok('AL')&&!list)return use('J','AL');}
    return null;
  }
  if(b.I&&f.mp>=100&&ok('SU'))return use('I','SU');
  if(b.L){const k=dn?'SD':fw?'SF':'SN';if(ok(k))return use('L',k)}
  if(b.U&&!list)return use('U','TH');
  if(b.K){const k=dn?'CH':'H';if(ok(k))return use('K',k)}
  if(b.J){
    if(!list)return use('J',dn?'CL':'L1');
    for(const k of (dn?['CL2','CL','L2','L3']:['L2','L3','CL2']))if(ok(k))return use('J',k);
  }
  return null;
}
function jump(G,f){f.st='jump';f.t=0;f.mv=null;f.m=null;f.y=.1;f.vy=f.C.jump;f.vx=f.ix*5.6;f.usedSA=0;ev(G,'jump',{x:f.x})}

function act(G,f,o){
  const C=f.C;f.t++;if(f.inv>0)f.inv--;
  const fwd=f.ix*f.face>0,bk=f.ix*f.face<0;
  switch(f.st){
  case'idle':case'walk':case'crouch':case'dash':case'bdash':{
    if(f.st==='bdash'){f.vx=-f.face*(f.t<12?C.dash*.95:2);if(f.t>=19)set(f,'idle');break}
    f.face=o.x>=f.x?1:-1;
    const k=want(G,f,o,null);if(k){f.vx*=.4;start(G,f,k);break}
    if(f.iy>0){jump(G,f);break}
    if(f.dashReq){const d=f.dashReq;f.dashReq=0;if(d===f.face){set(f,'dash');ev(G,'dash',{x:f.x,i:f.side})}else{set(f,'bdash');f.inv=7;ev(G,'dash',{x:f.x,i:f.side})}break}
    if(f.st==='dash'){f.vx=f.face*C.dash;if(f.t>13&&!fwd||f.t>34)set(f,'idle');break}
    if(f.iy<0){if(f.st!=='crouch')set(f,'crouch');f.vx=0;break}
    if(f.ix){if(f.st!=='walk')set(f,'walk');f.vx=f.face*(fwd?C.walk*(f.burn?1.2:1):-C.back)}
    else{if(f.st!=='idle')set(f,'idle');f.vx*=.6}
    break}
  case'jump':{const k=want(G,f,o,null);if(k)start(G,f,k);break}
  case'land':if(f.t>=4)set(f,'idle');f.vx*=.6;break;
  case'atk':atk(G,f,o);break;
  case'block':f.vx*=.86;if(--f.stun<=0)set(f,'idle');break;
  case'hurt':f.vx*=.88;if(--f.stun<=0){set(f,'idle');f.cmb=0;f.cdmg=0;f.jg=0}break;
  case'air':break;
  case'down':f.vx*=.8;f.inv=2;if(f.t>=(f.hp<=0?9999:24)){set(f,'up');f.inv=22;f.cmb=0;f.cdmg=0;f.jg=0}break;
  case'up':f.inv=Math.max(f.inv,2);if(f.t>=18){set(f,'idle');f.inv=6}break;
  case'throw':{ // 摔人者
    f.vx=0;
    if(f.t<9&&o.buf.U){o.buf.U=0;for(const[a,b]of[[f,o],[o,f]]){set(a,'block');a.stun=16;a.vx=-(b.x>=a.x?1:-1)*9}ev(G,'tech',{x:(f.x+o.x)/2,y:130});break}
    if(f.t===22){o.st='air';o.t=0;o.x=f.x-f.face*10;f.face*=-1;o.face=-f.face;o.vx=f.face*8.5;o.vy=9;o.y=60;o.wall=0;o.cmb++;f.stat.thr++;dmg(G,f,o,115,1);ev(G,'hit',{x:o.x,y:110,lv:3,i:f.side,k:'TH',d:115});f.hs=o.hs=8;o.jg=9}
    if(f.t>=40)set(f,'idle');break}
  case'held':f.vx=0;break;
  case'seq':f.vx=0;break;
  case'win':case'lose':f.vx*=.8;break;
  }
}
function atk(G,f,o){
  const m=f.m,t=f.t;let v=null;
  for(const[a,b,s]of m.mv)if(t>=a&&t<=b)v=s;
  if(grounded(f)&&!m.air){if(v!==null)f.vx=f.face*v;else f.vx*=.72}
  if(m.up&&t===m.up[0]){f.vy=m.up[1]*(f.burn?1.08:1);f.y=.1}
  if(m.dive&&t<m.dive[0]){f.vy=.9;f.vx*=.8}
  if(m.dive&&t>=m.dive[0]&&t<m.dive[0]+m.a){f.vx=f.face*m.dive[1];f.vy=m.dive[2]}
  if(m.hover&&t>=m.hover[0]&&t<=m.hover[1]){f.vy=.75;f.vx*=.9}
  if(m.inv&&t>=m.inv[0]&&t<=m.inv[1])f.inv=Math.max(f.inv,2);
  if(m.obj&&t===m.objAt)spawn(G,f,o,m.obj);
  if(f.con&&t<=m.s+m.a+9){ // 命中或被擋都能取消
    if(m.c.includes('J')&&f.con==='hit'&&f.iy>0&&f.newUp){jump(G,f);f.vx=f.face*4.5;f.vy=f.C.jump*1.02;return}
    const k=want(G,f,o,m.c);if(k){if(m.air&&k!=='AH')f.vy=Math.max(f.vy,3);start(G,f,k);return}
  }
  if(f.seqQ){seq(G,f,o);return}
  if(t>=m.s+m.a+m.r){if(grounded(f))set(f,'idle');else{f.st='jump';f.t=9;f.mv=null;f.m=null}}
}
// 數學大招：命中後鎖定，1、2、4…131072 逐段累加
function seq(G,f,o){
  const q=f.seqQ;q.t++;f.t=f.m.s+f.m.a;
  o.x=Math.max(60,Math.min(W-60,f.x+f.face*165));o.y=Math.min(80,q.t*3);
  if(q.t%6===0&&q.k<18){ev(G,'pow',{i:f.side,n:2**q.k,k:q.k,x:o.x,y:o.y+110});dmg(G,f,o,Math.round(q.b*(q.k<9?.026:.062)),0);q.k++}
  if(q.t>=122){f.seqQ=null;o.st='air';o.t=0;o.vx=f.face*15;o.vy=12;o.wall=1;o.jg=8;ev(G,'hit',{x:o.x,y:o.y+100,lv:4,i:f.side,k:'SU',d:0});f.hs=o.hs=16;ev(G,'hugeEnd',{x:o.x,y:o.y+100})}
}
function spawn(G,f,o,k){
  const e=f.empMv?1:0,F=f.face,b={id:++G.oid,k,own:f.side,face:F,x:f.x+F*78,y:120,vx:0,vy:0,t:0,life:200,hit:0,nh:1,cd:0,e,dmg:60,lv:2,st:24,bs:16,kx:6,ky:0,r:26};
  if(k==='ball'){G.obj=G.obj.filter(q=>!(q.k==='ball'&&q.src===f.side));Object.assign(b,{src:f.side,vx:F*10.5,vy:5.5,y:150,life:520,hot:46,dmg:f.burn?76:56,r:24,lv:f.burn?2:1})}
  if(k==='para'){const d=Math.max(150,Math.min(760,Math.abs(o.x-f.x)+o.vx*F*10));Object.assign(b,{x0:f.x+F*66,x1:f.x+F*(d),y0:130,h:150+d*.2,T:34+d*.012|0,life:90,dmg:49,ky:6,r:32})}
  if(k==='sun')Object.assign(b,{vx:F*(e?5:6.2),nh:e?5:2,gap:e?8:10,dmg:e?31:25,r:e?74:34,y:125,life:170,st:22,kx:e?3.5:4})
  if(k==='wave')Object.assign(b,{vx:F*(e?12:10.5),life:e?70:40,dmg:e?120:70,y:e?70:40,r:e?80:46,ky:e?14:8.5,kx:e?8:6,low:1})
  if(k==='mount')Object.assign(b,{x:f.x+F*Math.max(110,Math.min(e?420:300,Math.abs(o.x-f.x))),y:e?120:80,r:e?125:74,life:e?110:74,hot:10,dmg:e?125:68,ky:e?17:14,kx:2})
  if(k==='tiger')Object.assign(b,{vx:F*13,y:120,r:112,nh:9,gap:5,life:125,dmg:f.burn?48:43,kx:9,ky:2,sup:1,lv:3,st:30,bs:18})
  if(k==='falls')Object.assign(b,{x:f.x+F*340,y:180,r:285,nh:10,gap:6,life:78,hot:74,delay:8,dmg:33,kx:.5,ky:3,sup:1,lv:3,st:30,bs:18})
  G.obj.push(b);ev(G,'spawn',{k,x:b.x,y:b.y,i:f.side,e});
  return b;
}
function dmg(G,f,o,d,meter){
  d=Math.max(1,Math.round(d*G.mod[f.side]));o.hp=Math.max(0,o.hp-d);o.cdmg+=d;f.stat.dmg+=d;
  if(meter){f.mp=Math.min(100,f.mp+d*.085);o.mp=Math.min(100,o.mp+d*.075)}
  return d;
}
const hurt=f=>f.st==='down'||f.inv>0||f.st==='held'||f.st==='throw'||f.st==='seq'?null:
  !grounded(f)||f.st==='air'?[f.x-34,f.x+34,f.y+5,f.y+175]:[f.x-32,f.x+32,0,f.st==='crouch'||f.m&&f.m.cr?138:208];
const hitTest=(a,b)=>a[0]<b[1]&&a[1]>b[0]&&a[2]<b[3]&&a[3]>b[2];
function canBlock(f){return grounded(f)&&f.ix*f.face<0&&['idle','walk','crouch','block'].includes(f.st)}
// 共用命中處理。h:{dmg,lv,st,bs,kx,ky,stop,dir,k,sup,wall}
function strike(G,f,o,h,x,y){
  if(o.m&&o.m.ctr&&o.t>=o.m.ctr[0]&&o.t<=o.m.ctr[1]&&!h.obj){ // 對稱軸反射
    f.hs=16;o.stat.ctr++;ev(G,'reflect',{x,y,i:o.side});o.face=f.x>=o.x?1:-1;start(G,o,'SDX');return'ctr'}
  if(o.st!=='block'&&o.st!=='air'&&!canBlock(o)||o.st==='block'&&!(o.ix*o.face<0)&&o.stun<=0||o.st==='air'){
    const scale=h.sup?Math.max(.6,1-o.cmb*.03):Math.max(.3,1-Math.max(0,o.cmb-1)*.11);
    let d=h.dmg*scale*(f.burn?1.15:1);
    const counter=o.st==='atk'&&o.t<=o.m.s+o.m.a;if(counter&&!h.sup)d*=1.2;
    if(o.st==='seq')return;
    o.cmb++;f.stat.maxc=Math.max(f.stat.maxc,o.cmb);
    if(f.id==='ma'&&!h.sup){f.n++;const add=2**f.n;d+=add;ev(G,'ratio',{i:f.side,n:f.n,v:add,x:o.x,y:y+40});if(f.n>=6){f.n=0;ev(G,'sum',{i:f.side,x:o.x,y})}}
    if(f.id==='pe'&&!f.burn&&!h.sup){f.heat=Math.min(100,f.heat+h.dmg*.13+3);if(f.heat>=100){f.burn=480;ev(G,'burn',{i:f.side,x:f.x})}}
    if(o.id==='ma'&&o.n){o.n=0;ev(G,'lost',{i:o.side})}
    d=dmg(G,f,o,d,!h.sup);
    o.seqQ=null;o.hs=h.stop+(counter?3:0);if(!h.obj)f.hs=h.stop;
    const wasAir=!grounded(o)||o.st==='air',ko=o.hp<=0&&!G.train;
    o.face=-h.dir;o.vx=h.dir*h.kx;
    if(h.ky>0||wasAir||ko){
      o.st='air';o.t=0;o.mv=o.m=null;o.jg+=h.sup?0:1;o.vy=h.ky<0?h.ky:Math.max(h.ky,ko?9:6.5)*Math.max(.45,1-o.jg*.075);if(ko)o.vx=h.dir*Math.max(7,h.kx);o.y=Math.max(o.y,.1);o.wall=h.wall?1:0;
    }else{o.st='hurt';o.t=0;o.mv=o.m=null;o.stun=h.st+(counter?4:0);o.hurtHi=y>95}
    ev(G,'hit',{x,y,lv:h.lv,i:f.side,k:h.k,d,counter,c:o.cmb,dir:h.dir});
    return'hit';
  }
  // 防禦
  o.st='block';o.t=0;o.mv=o.m=null;o.stun=h.bs;o.vx=h.dir*Math.max(4,h.kx*.8);o.hs=Math.min(8,h.stop);if(!h.obj){f.hs=Math.min(8,h.stop);if(o.x<70||o.x>W-70)f.vx=-h.dir*7}
  if(h.k&&h.k[0]==='S'||h.obj)o.hp=Math.max(1,o.hp-Math.round(h.dmg*.12));
  o.mp=Math.min(100,o.mp+2);f.mp=Math.min(100,f.mp+1.5);
  ev(G,'block',{x,y,lv:h.lv,i:o.side});return'block';
}
function poem(G,f,k){if(f.id!=='li'||f.emp||!(k in f.poem)||f.poem[k])return;f.poem[k]=1;ev(G,'verse',{i:f.side,s:VERSE[k]});if(f.poem.SN&&f.poem.SF&&f.poem.SD){f.emp=1;ev(G,'poemFull',{i:f.side})}}
const OBJK={sun:'SN',wave:'SF',mount:'SD'};

function abox(f){const m=f.m,b=m.box;return f.face>0?[f.x+b[0],f.x+b[1]+52,f.y+b[2],f.y+b[3]]:[f.x-b[1]-52,f.x-b[0],f.y+b[2],f.y+b[3]]}
function melee(G,f,o){
  const m=f.m;if(f.st!=='atk'||!m||!m.box||f.hs>0)return;
  if(f.t<m.s||f.t>=m.s+m.a)return;
  const B=abox(f);
  for(const q of G.obj)if(q.k==='ball'&&!m.throw&&q.cd<=0&&hitTest(B,[q.x-q.r,q.x+q.r,q.y-q.r,q.y+q.r])){ // 誰都能把球打回去
    q.own=f.side;q.src=f.side;q.cd=14;q.hot=70;q.life=Math.max(q.life,240);q.pow=m.lv>=2;q.vx=f.face*(m.lv>=2?21:15);q.vy=f.mv==='CH'?14:f.mv==='AH'||f.mv==='SA'?-12:m.lv>=2?2.5:5;q.dmg=m.lv>=2?92:62;q.lv=m.lv>=2?2:1;q.ky=m.lv>=2?8:0;f.hs=4;ev(G,'ballhit',{x:q.x,y:q.y,lv:m.lv});
    if(!f.con)f.con='block';
  }
  if(f.nh>=(m.hits||1)||f.t-f.lastHit<(m.gap||99)&&f.nh)return;
  const H=hurt(o);if(!H)return;
  if(m.throw){
    if(grounded(o)&&!['hurt','air','block'].includes(o.st)&&hitTest(B,H)&&Math.abs(o.x-f.x)<164){f.st='throw';f.t=0;f.mv=f.m=null;o.st='held';o.t=0;o.mv=o.m=null;o.vx=0;o.x=f.x+f.face*118;o.face=-f.face;ev(G,'grab',{x:o.x,y:120})}
    return}
  if(o.st==='air'&&o.jg>=9)return;
  if(!hitTest(B,H))return;
  const x=(Math.max(B[0],H[0])+Math.min(B[1],H[1]))/2,y=(Math.max(B[2],H[2])+Math.min(B[3],H[3]))/2;
  f.nh++;f.lastHit=f.t;const last=f.nh>=(m.hits||1)&&m.hits>1;
  const r=strike(G,f,o,{dmg:m.dmg,lv:m.lv,st:m.st,bs:m.bs,kx:last&&m.lastKx||m.kx,ky:last&&m.lastKy||(m.hits>1&&m.lastKy?0:m.ky),stop:m.stop,dir:f.face,k:f.mv,wall:m.wall,sup:m.sup},x,y);
  if(r==='ctr')return;
  f.con=r;
  if(r==='hit'&&f.mv==='SA')poem(G,f,'SN');
  if(r==='hit'&&m.seq){o.st='seq';o.t=0;f.seqQ={t:0,k:0,b:310};}
}
function objects(G){
  for(const q of G.obj){
    q.t++;q.life--;if(q.cd>0)q.cd--;if(q.hot>0)q.hot--;
    let f=G.f[q.own],o=G.f[1-q.own];
    if(q.k==='ball'){
      q.vy-=.62;q.x+=q.vx;q.y+=q.vy;
      if(q.y<q.r){q.y=q.r;if(q.vy<-2)ev(G,'bounce',{x:q.x,v:-q.vy});q.vy*=-.78;q.vx*=.93;q.pow=0}
      if(q.x<q.r||q.x>W-q.r){q.x=Math.max(q.r,Math.min(W-q.r,q.x));q.vx*=-.8;ev(G,'bounce',{x:q.x,v:6})}
      if(q.hot<=0||q.cd>10&&q.own!==f.side)continue;
    }else if(q.k==='para'){
      const u=q.t/q.T;q.x=q.x0+(q.x1-q.x0)*u;q.y=q.y0*(1-u)+30*u+4*q.h*u*(1-u);if(q.y<=20){q.life=0;ev(G,'boom',{x:q.x,y:10,k:q.k})}
    }else{q.x+=q.vx;if(q.k!=='mount'&&q.k!=='falls'&&(q.x<-250||q.x>W+250))q.life=0}
    if(q.life<=0)continue;
    // 物件互撞
    if(q.k!=='mount'&&q.k!=='falls')for(const p of G.obj){if(p===q||p.own===q.own||p.life<=0||q.life<=0)continue;
      if(p.k==='falls'||Math.abs(p.x-q.x)>p.r*.8+q.r||Math.abs(p.y-q.y)>p.r+q.r)continue;
      if(p.k==='ball'&&!(p.hot>0)||q.k==='ball'&&!(q.hot>0))continue;
      if(p.sup&&q.sup)continue;
      if(p.k==='mount'){if(q.sup){p.life=0;ev(G,'boom',{x:p.x,y:60,k:'mount'})}else if(q.k==='ball'){if(Math.sign(q.vx)===Math.sign(p.x-q.x))q.vx*=-.8;q.hot=0}else{q.life=0;ev(G,'clash',{x:q.x,y:q.y})}continue}
      if(q.sup||p.sup){const z=q.sup?p:q;z.life=0;ev(G,'clash',{x:z.x,y:z.y});continue}
      const pe=p.e&&!q.e,qe=q.e&&!p.e;if(!pe)p.life=0;if(!qe)q.life=0;ev(G,'clash',{x:(p.x+q.x)/2,y:(p.y+q.y)/2});
    }
    if(q.life<=0||q.hit>=q.nh||q.hit&&q.t-q.last<(q.gap||99))continue;
    if(q.k==='mount'&&!(q.hot>0)||q.delay&&q.t<q.delay)continue;
    if(o.m&&o.m.pinv&&o.t>=o.m.pinv[0]&&o.t<=o.m.pinv[1]&&!q.sup)continue; // 百米衝刺穿過飛行物
    const H=hurt(o);if(!H)continue;
    const rx=q.k==='mount'?q.r*.62:q.r,ry=q.k==='falls'?300:q.k==='mount'?q.r*1.2:q.r,B=[q.x-rx,q.x+rx,q.y-ry,q.y+ry];
    if(!hitTest(B,H)||o.st==='air'&&o.jg>=9&&!q.sup)continue;
    if(o.m&&o.m.ctr&&o.t>=o.m.ctr[0]&&o.t<=o.m.ctr[1]&&q.k!=='mount'&&q.k!=='falls'){ // 反射飛行物，連大招都能彈回去
      q.own=o.side;q.face*=-1;q.vx*=-1.15;q.t=0;q.life=Math.max(q.life,110);q.dmg*=1.2;q.hit=0;q.ref=1;if(q.k==='ball'){q.src=o.side;q.hot=70}
      if(q.k==='para'){q.x0=q.x;q.y0=Math.max(60,q.y);q.x1=G.f[1-o.side].x;q.t=0;q.T=30}
      o.t=Math.max(o.t,o.m.ctr[1]-4);o.hs=8;o.stat.ctr++;ev(G,'reflect',{x:q.x,y:q.y,i:o.side,big:q.sup});continue}
    q.hit++;q.last=q.t;
    const r=strike(G,f,o,{dmg:q.dmg,lv:q.lv,st:q.st,bs:q.bs,kx:q.kx,ky:q.sup&&q.hit>=q.nh?13:q.ky,stop:q.sup?3:7,dir:q.k==='ball'?Math.sign(q.vx)||q.face:q.face,k:q.k,sup:q.sup,obj:1},Math.max(H[0],Math.min(H[1],q.x)),Math.max(60,Math.min(H[3]-20,q.y)));
    if(OBJK[q.k])poem(G,f,OBJK[q.k]);
    if(q.k==='ball'){q.vx*=-.38;q.vy=8;q.hot=0;q.pow=0}
    else if(q.hit>=q.nh&&!['mount','tiger','falls','wave'].includes(q.k)){q.life=0;ev(G,'boom',{x:q.x,y:q.y,k:q.k})}
  }
  G.obj=G.obj.filter(q=>q.life>0);
}
function phys(G,f){
  if(f.hs>0||f.st==='seq'||f.st==='held')return;
  f.x+=f.vx;
  if(f.y>0||f.vy>0){
    f.y+=f.vy;f.vy-=GRAV*(f.st==='air'?.92+f.jg*.05:1);
    if(f.y<=0){f.y=0;const v=-f.vy;f.vy=0;
      if(f.st==='air'){ev(G,'fall',{x:f.x,v});set(f,'down')}
      else if(f.st==='atk'&&!f.m.up){const m=f.m;if(m.quake)ev(G,'quake',{x:f.x});if(m.dive){f.t=m.s+m.a+Math.max(0,m.r-14);f.vx*=.2;}else set(f,'land')}
      else if(f.st==='atk'){f.vx*=.3}
      else set(f,'land')}
  }
  if(f.x<50||f.x>W-50){
    if(f.st==='air'&&f.wall&&Math.abs(f.vx)>4){f.wall=0;f.vx*=-.45;f.vy=10;f.hs=9;ev(G,'wall',{x:f.x<50?0:W,y:f.y+90})}
    f.x=Math.max(50,Math.min(W-50,f.x))}
}
function read(f,inp,o){
  f.ix=inp.x||0;f.iy=inp.y||0;f.newUp=f.iy>0&&!(f.py>0);
  for(const k of'JKLUI'){if(inp[k]&&!f.prev[k])f.buf[k]=9;else if(f.buf[k]>0&&!f.hs)f.buf[k]--;f.prev[k]=!!inp[k]}
  f.tapT++;if(f.ix&&f.ix!==f.px){if(f.tapD===f.ix&&f.tapT<14){f.dashReq=f.ix;f.dashT=6;f.tapD=0}else{f.tapD=f.ix;f.tapT=0}}
  if(inp.dash&&!f.prevDash){f.dashReq=f.ix||f.face;f.dashT=6}f.prevDash=inp.dash;
  if(f.dashReq&&--f.dashT<0)f.dashReq=0;
  f.px=f.ix;f.py=f.iy;
}
const NO={x:0,y:0};
function step(G,in0,in1){
  G.t++;G.pt++;const[a,b]=G.f;
  const live=G.phase==='fight';
  read(a,live?in0:NO,b);read(b,live?in1:NO,a);
  if(G.phase==='intro'&&G.pt>=100){G.phase='fight';G.pt=0;ev(G,'go')}
  if(G.freeze>0){G.freeze--;if(!G.freeze)G.sup=null;return}
  for(const[f,o]of[[a,b],[b,a]]){if(f.hs>0)f.hs--;else act(G,f,o)}
  phys(G,a);phys(G,b);
  // 推擠
  if(!['held','throw','seq'].includes(a.st)&&!['held','throw','seq'].includes(b.st)&&a.st!=='down'&&b.st!=='down'&&Math.abs(a.y-b.y)<130){const d=b.x-a.x,g=126-Math.abs(d);if(g>0){const s=(d||(a.side?-1:1))>0?1:-1;a.x-=s*g/2;b.x+=s*g/2;for(const f of[a,b]){const c=Math.max(50,Math.min(W-50,f.x)),e=c-f.x;f.x=c;if(e)(f===a?b:a).x+=e}}}
  const gap=Math.abs(b.x-a.x);if(gap>1080){const e=(gap-1080)/2,s=b.x>a.x?1:-1;a.x+=s*e;b.x-=s*e}
  if(live){if(G.t&1){melee(G,a,b);melee(G,b,a)}else{melee(G,b,a);melee(G,a,b)}}
  if(live||G.obj.length)objects(G);
  if(!live)for(const q of G.obj)if(q.sup)q.hit=99;
  for(const f of G.f){if(f.burn>0&&live){f.burn--;f.heat=f.burn/4.8;if(!f.burn)f.heat=0}}
  if(live){
    if(G.train){for(const f of G.f){if(!f.cmb&&f.hp<HP&&f.st!=='seq')f.hp=Math.min(HP,f.hp+12);f.mp=Math.min(100,f.mp+.5)}}
    else if(++G.ct>=72){G.ct=0;if(--G.clock<=0){G.clock=0;end(G,a.hp===b.hp?-1:a.hp>b.hp?0:1,'time')}else if(G.clock<=5)ev(G,'tick')}
    const s=[a,b].some(f=>f.seqQ);
    if(!G.train&&!s&&G.phase==='fight'&&(a.hp<=0||b.hp<=0))end(G,a.hp<=0&&b.hp<=0?-1:a.hp<=0?1:0,'ko');
  }
  if(G.phase==='ko'){
    const w=G.last;if(G.pt===75&&w>=0){const f=G.f[w];if(grounded(f)&&f.st!=='down')set(f,'win');const l=G.f[1-w];if(l.hp>0&&grounded(l))set(l,'lose')}
    if(G.pt>=190){const m=G.f.findIndex(f=>f.wins>=G.need);const dr=G.f.every(f=>f.wins>=G.need);if(m>=0){G.phase='over';G.pt=0;G.winner=dr?-1:m;ev(G,'over',{w:G.winner})}else newRound(G)}
  }
}
function end(G,w,why){G.phase='ko';G.pt=0;G.last=w;for(const i of w<0?[0,1]:[w]){G.f[i].wins++}G.rw.push(w);ev(G,why==='ko'?'ko':'time',{w,perfect:w>=0&&G.f[w].hp>=HP})}

root.Sim={create,step,CH,VERSE,W,HP,rnd,hurt,abox};
if(typeof module!=='undefined')module.exports=root.Sim;
})(typeof window!=='undefined'?window:globalThis);
