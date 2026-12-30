// 電腦對手：跟玩家用同樣的按鍵；反應延遲、失誤率由難度決定
(function(root){
'use strict';
const LV=[ // delay 反應影格；blk 防禦率；cmb 接段率；agg 主動；spc 特殊招率；thr 摔技
 {delay:26,blk:.25,cmb:.3,agg:.35,spc:.25,thr:.1,think:34},
 {delay:18,blk:.5,cmb:.65,agg:.55,spc:.5,thr:.3,think:22},
 {delay:12,blk:.72,cmb:.92,agg:.75,spc:.7,thr:.5,think:13}];
function make(lv,rnd){
  const L=LV[lv],R=rnd||Math.random;let hist=[],q=[],wait=0,mode='near',mt=0,blockT=0,lastAtk=0,conT=0;
  const snap=o=>({x:o.x,y:o.y,st:o.st,mv:o.mv,t:o.t,vx:o.vx,s:o.m?o.m.s+o.m.a:0,r:o.m?o.m.s+o.m.a+o.m.r:0});
  const press=(k,x=0,y=0,n=3)=>{q.push({n,x,y,[k]:1});q.push({n:2,x,y})};
  return function(G,i){
    const f=G.f[i],o=G.f[1-i];hist.push(snap(o));if(hist.length>L.delay)hist.shift();
    const s=hist[0],F=o.x>=f.x?1:-1,d=Math.abs(o.x-f.x),dir=(x,y)=>({x:x*F,y:y||0});
    if(G.phase!=='fight')return{x:0,y:0};
    // 命中後接段
    if(f.st==='atk'&&f.con&&f.hs>0&&!conT){conT=1;q=[];
      if(R()<L.cmb){const m=f.mv,hit=f.con==='hit';
        const fin=()=>{if(f.mp>=100&&hit&&R()<.8)press('I');else if(f.id==='pe')R()<.7?press('L',F):press('L',0,-1);else if(f.id==='ma')hit?press('L',F):0;else R()<.5?press('L',F):R()<.6?press('L',0,-1):press('L')};
        if(m==='L1'||m==='CL')press('J');else if(m==='L2'||m==='CL2')hit&&R()<.35?press('K',0,-1):press(m==='L2'?'J':'K');
        else if(m==='L3')hit&&R()<.4?press('K',0,-1):press('K');
        else if(m==='H'){if(hit||R()<.3)fin()}
        else if(m==='CH'){if(hit){if(R()<.55){q.push({n:4,x:F,y:1});q.push({n:7,x:F,y:0});press('J');press('K');press('L')}else fin()}}
        else if(m==='AL')press('K');else if(m==='AH')press('L');}
    }
    if(!(f.st==='atk'&&f.con))conT=0;
    if(q.length){const c=q[0];if(--c.n<=0)q.shift();return c}
    // 被摔時拆技
    if(f.st==='held'){if(o.t<8&&R()<L.thr*.12)return{x:0,y:0,U:1};return{x:0,y:0}}
    if(['hurt','air','down'].includes(f.st))return{x:-F,y:0};
    if(f.st==='up'){blockT=R()<L.blk?10:0;return{x:blockT?-F:0,y:0}}
    if(f.st==='block'&&R()<.94)return{x:-F,y:0};
    if(blockT>0){blockT--;return{x:-F,y:0}}
    // 飛行物
    const th=G.obj.find(b=>b.own!==i&&(b.hot===undefined||b.hot>0)&&b.k!=='mount'&&b.t>L.delay*.6&&(b.k==='falls'?Math.abs(b.x-f.x)<b.r+40:Math.abs(b.x-f.x)<150+b.r&&Math.sign(f.x-b.x)===Math.sign(b.vx||b.x1-b.x0||1)));
    if(th&&f.st!=='atk'&&!th['s'+i]){th['s'+i]=1;const r=R();
      if(r<L.blk){if(f.id==='pe'&&!th.sup&&d<420&&R()<.4)press('L',F);else if(f.id==='ma'&&R()<.45)press('L',0,-1);else if(th.k==='ball'&&R()<.45)press('K');else if(!th.sup&&th.k!=='para'&&R()<.3)q.push({n:3,x:F,y:1});else blockT=th.sup?60:20}}
    // 近身來招
    if(s.st==='atk'&&s.mv!==null&&d<216&&s.t<s.s&&f.st!=='atk'){const tag=G.t-s.t;if(lastAtk!==tag){lastAtk=tag;const r=R();
      if(r<L.blk){if(s.y>40&&R()<.5)press(f.id==='pe'?'L':'K',0,-1);else if(f.id==='ma'&&R()<.3)press('L',0,-1);else blockT=16+R()*12|0}}
      if(blockT||q.length)return{x:-F,y:0}}
    // 懲罰收招
    if(s.st==='atk'&&s.t>s.s&&s.r-s.t>8&&d<198&&f.st!=='atk'&&R()<L.agg*.3){press('J');return q[0]}
    // 對空
    if(s.st==='jump'&&s.y>60&&d<150&&f.st!=='atk'&&R()<L.blk*.12){f.id==='pe'?press('L',0,-1):press('K',0,-1);return q[0]}
    if(f.st==='jump'){if(f.vy<2&&d<140&&R()<.25)press(R()<.5?'K':'J');else if(f.vy<0&&d>120&&d<300&&R()<.05*L.spc)press('L');return{x:F,y:0}}
    if(--wait>0)return mode==='near'?dir(d>132?1:0):mode==='far'?dir(-1):mode==='sit'?{x:0,y:-1}:{x:0,y:0};
    wait=L.think*(.5+R())|0;const r=R();
    if(f.st==='atk')return{x:0,y:0};
    if(f.mp>=100&&R()<L.spc*.3&&(f.id==='ma'?d<230:d<620)){press('I');return q[0]}
    if(d<154){
      if(r<L.thr*.35&&['block','idle','walk','crouch'].includes(s.st)){press('U');mode='near'}
      else if(r<.3+L.agg*.5)R()<.6?press('J'):R()<.5?press('J',0,-1):press('K');
      else if(r<.86){mode='far'}else if(f.id==='ma'&&R()<.5)press('L',0,-1);else{q.push({n:3,x:-F,y:0});q.push({n:2,x:0,y:0});q.push({n:3,x:-F,y:0})}
    }else if(d<260){
      if(r<L.agg*.5){mode='near';if(R()<.4){q.push({n:3,x:F,y:0},{n:2,x:0,y:0},{n:12,x:F,y:0});press('J')}}
      else if(r<L.agg*.5+L.spc*.35){f.id==='li'&&R()<.5?press('L',0,-1):press('L',F)}
      else if(r<.85)q.push({n:3,x:F,y:1});else mode=R()<.5?'far':'idle';
    }else{
      const need=f.id==='li'&&!f.emp?['SN','SF','SD'].filter(k=>!f.poem[k]):[];
      if(r<L.spc*(f.id==='pe'?.35:.65)){if(need.length&&d<330){const k=need[R()*need.length|0];press('L',k==='SF'?F:0,k==='SD'?-1:0)}else press('L')}
      else if(r<.85){mode='near';if(R()<L.agg*.6)q.push({n:3,x:F,y:0},{n:2,x:0,y:0},{n:20,x:F,y:0})}
      else mode=R()<.5?'idle':'far';
    }
    return q[0]||{x:0,y:0};
  }
}
root.AI={make,LV};if(typeof module!=='undefined')module.exports=root.AI;
})(typeof window!=='undefined'?window:globalThis);
