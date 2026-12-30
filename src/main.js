// 流程：載入 → 標題 → 選角 → 對戰 → 結算；輸入(鍵盤/手把/觸控)與固定步進迴圈
(function(){
'use strict';
const $=s=>document.querySelector(s),el=(h)=>{const d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild},ui=$('#ui'),IDS=Object.keys(Sim.CH);
const INFO={
 pe:{c:'#c8231a',c2:'#ff7a4a',st:[['力量',90],['速度',95],['射程',50]],d:'貼身壓制。打出熱血就變快變痛，籃球雙方都能打回去。',q:'收操，解散！'},
 ma:{c:'#0f6b77',c2:'#4fd0d6',st:[['力量',60],['速度',55],['射程',90]],d:'連續命中，追加傷害翻倍；被打就歸零。對稱軸能把大招彈回去。',q:'由此，得證。'},
 li:{c:'#2b3158',c2:'#e06a5a',st:[['力量',75],['速度',70],['射程',80]],d:'三招湊成一首詩，下一招大幅強化。',q:'這段，全文默寫。'}};
const MOVES={
 pe:[['絕技','傳球','籃球落地會彈，打中它就能再射一次'],['→ 絕技','百米衝刺','衝刺途中不怕飛行物；撞飛對手，近牆會反彈'],['↓ 絕技','三步上籃','起手無敵，專打跳過來的人'],['空中 絕技','灌籃','從空中斜砸下來'],['大招','五禽戲・虎撲','墨虎橫掃全場，數學能把它彈回來'],['特性','熱身','打中對手累積，滿了進入「熱血」8 秒：更快、更痛']],
 ma:[['絕技','拋物線','自動代入對手位置的弧線'],['→ 絕技','圓周率','圓規連轉，最多打四下'],['↓ 絕技','對稱軸','架式中被打會反擊；飛來的東西全部彈回去。怕被摔'],['空中 絕技','切線','斜向俯衝'],['大招','公比為二','衝上去鎖住對手，1 一路加倍到 131072'],['特性','等比數列','每次命中追加 2、4、8、16、32、64；被打中就歸零']],
 li:[['絕技','白日依山盡','緩慢飛行的墨日，會打兩下'],['→ 絕技','黃河入海流','貼地大浪，把人掀起來'],['↓ 絕技','欲窮千里目','山從對手腳下拔起，還能擋飛行物'],['空中 絕技','揮毫','停在空中往下重揮'],['大招','黃河之水天上來','墨色瀑布從天而降'],['特性','更上一層樓','三個絕技各中一次就成詩，下一個絕技變巨大']]};
const BASIC=[['輕 輕 輕 重','基本連段；命中後可接絕技，再接大招'],['↓ 重','把人打飛，命中後按上追擊'],['往後','防禦（站著、蹲著都可以）'],['摔','破防；被摔瞬間按摔可以拆掉'],['點兩下 前／後','快跑／後撤步']];
const STG=['g_field','g_roof','g_hall'],SNM={g_field:'晨光操場',g_roof:'黃昏天台',g_hall:'月下書院'};
const save=Object.assign({diff:1,seen:0,week:0},JSON.parse(localStorage.getItem('bmqk.save')||'{}')),store=()=>localStorage.setItem('bmqk.save',JSON.stringify(save));
let view,gl,snd=new Snd(),G=null,ai=[null,null],mode='',paused=false,over=0,week=null,scr=null,vw=1280,acc=0,last=0,slow=1,frames=[],touchOn=false,hold={},opt={},navEls=[],nav=0;
// ---------- 輸入 ----------
const K1={KeyA:'l',KeyD:'r',KeyW:'u',KeyS:'d',KeyJ:'J',KeyK:'K',KeyL:'L',KeyU:'U',KeyI:'I'},K2={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d',Numpad1:'J',Numpad2:'K',Numpad3:'L',Numpad4:'U',Numpad5:'I',Comma:'J',Period:'K',Slash:'L',KeyN:'U',KeyM:'I'};
const keys=new Set(),tch={x:0,y:0},late=new Set(); // late＝這一步之前按過的鍵：就算已放開也算一次，快按不漏招
const from=(M)=>{const q={x:0,y:0};for(const c in M)if(keys.has(c)||late.has(c)){const k=M[c];if(k==='l')q.x--;else if(k==='r')q.x++;else if(k==='u')q.y=1;else if(k==='d'){if(!q.y)q.y=-1}else q[k]=1}return q};
const merge=(...a)=>{const q={x:0,y:0};for(const b of a){if(b.x)q.x=Math.sign(b.x);if(b.y)q.y=Math.sign(b.y);for(const k of'JKLUI')if(b[k])q[k]=1}return q};
function pad(i){const p=(navigator.getGamepads&&navigator.getGamepads()||[])[i],q={x:0,y:0};if(!p||!p.connected)return q;const b=n=>p.buttons[n]&&p.buttons[n].pressed;q.x=(b(15)||p.axes[0]>.45?1:0)-(b(14)||p.axes[0]<-.45?1:0);q.y=(b(12)||p.axes[1]<-.55?1:0)-(b(13)||p.axes[1]>.55?1:0);if(b(2))q.J=1;if(b(3))q.K=1;if(b(1)||b(0))q.L=1;if(b(4)||b(5))q.U=1;if(b(6)||b(7))q.I=1;return q}
const tin=()=>{const q={x:tch.x,y:tch.y};for(const k of'JKLUI')if(tch[k]||late.has('t'+k))q[k]=1;return q};
function input(i){if(mode==='two')return i?merge(from(K2),pad(1)):merge(from(K1),pad(0),tin());return i?{x:0,y:0}:merge(from(K1),from(K2),pad(0),tin())}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'&&e.code!=='Escape')return;snd.unlock();if(e.code==='Escape'||e.code==='KeyP'){if(G&&!over)pause(!paused);else if(scr&&scr.back)scr.back();return}
  const uiOn=!!ui.querySelector('.scr');if(uiOn){const d={ArrowLeft:-1,ArrowUp:-1,KeyA:-1,KeyW:-1,ArrowRight:1,ArrowDown:1,KeyD:1,KeyS:1}[e.code];if(d){e.preventDefault();move(d)}else if(['KeyJ','Enter','Space','NumpadEnter'].includes(e.code)){e.preventDefault();if(!e.repeat){const a=document.activeElement;(ui.contains(a)&&a.tagName==='BUTTON'?a:navEls[0])?.click()}}return}
  if(K1[e.code]||K2[e.code]||e.code==='Space')e.preventDefault();if(!e.repeat)late.add(e.code);keys.add(e.code)});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear(),late.clear();if(G&&!over&&!paused&&mode!=='demo'&&!window.__test)pause(true)});
document.addEventListener('visibilitychange',()=>{snd.hide(document.hidden);if(document.hidden&&G&&!over&&!paused&&mode!=='demo')pause(true)});
document.addEventListener('contextmenu',e=>e.preventDefault());
function move(d){navEls=[...ui.querySelectorAll('button')].filter(b=>b.offsetParent);if(!navEls.length)return;const i=navEls.indexOf(document.activeElement);navEls[i<0?0:(i+d+navEls.length)%navEls.length].focus();snd.sfx('ui',.4)}
// 觸控：搖桿＋按鍵，可多指、可滑過按鍵
{const st=$('#stick'),kn=st.firstElementChild;let id=null;const mv=e=>{const r=st.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=Math.hypot(x,y),m=Math.min(d,r.width*.36),k=d?m/d:0;kn.style.transform=`translate(${x*k}px,${y*k}px)`;const z=r.width*.13;tch.x=Math.abs(x)>z&&Math.abs(x)>Math.abs(y)*.42?Math.sign(x):0;tch.y=Math.abs(y)>z*1.5&&Math.abs(y)>Math.abs(x)*.55?-Math.sign(y):0};
 const up=e=>{if(e.pointerId!==id)return;id=null;st.classList.remove('on');tch.x=tch.y=0;kn.style.transform=''};st.addEventListener('pointerdown',e=>{e.preventDefault();snd.unlock();id=e.pointerId;st.classList.add('on');try{st.setPointerCapture(id)}catch(_){}mv(e)});st.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);st.addEventListener('lostpointercapture',up);
 for(const b of document.querySelectorAll('.tb')){const k=b.dataset.k,ids=new Set(),off=e=>{ids.delete(e.pointerId);if(!ids.size){tch[k]=0;b.classList.remove('dn')}};b.addEventListener('pointerdown',e=>{e.preventDefault();ids.add(e.pointerId);try{b.setPointerCapture(e.pointerId)}catch(_){}tch[k]=1;late.add('t'+k);b.classList.add('dn');if(navigator.vibrate)navigator.vibrate(8)});b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)}}
addEventListener('pointerdown',e=>{snd.unlock();if(e.pointerType==='touch'&&!touchOn){touchOn=true;tshow()}},true);
const tshow=()=>{const on=!!G&&!paused&&!over&&touchOn&&mode!=='two'&&mode!=='demo';$('#touch').hidden=!on;if(!on){tch.x=tch.y=0;for(const k of'JKLUI')tch[k]=0;document.querySelectorAll('.tb').forEach(b=>b.classList.remove('dn'))}$('#pauseb').hidden=!G||paused||!!over||mode==='demo';if(view)view.hideMeter=false};
$('#pauseb').onclick=()=>pause(true);
// ---------- 畫面大小 ----------
function size(){const p=innerHeight>innerWidth;document.body.classList.toggle('port',p&&!!G&&mode!=='demo');const r=$('#stage').getBoundingClientRect(),c=$('#cv'),q=Math.min(devicePixelRatio||1,2)*(view?view.res:1),asp=r.width/r.height;vw=Math.round(720*asp);const cap=1600/Math.max(r.width*q,1),k=Math.min(1,cap);c.width=Math.max(2,Math.round(r.width*q*k));c.height=Math.max(2,Math.round(r.height*q*k));if(view){view.portrait=vw<1000;view.safe=parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sl'))||0}}
addEventListener('resize',size);addEventListener('orientationchange',()=>setTimeout(size,200));
// ---------- 畫面切換 ----------
function show(h,o={}){ui.innerHTML='';scr=o;if(!h){tshow();return}const d=el(h);ui.append(d);navEls=[...d.querySelectorAll('button')];const f=o.focus?d.querySelector(o.focus):navEls[0];if(f&&!touchOn)f.focus({preventScroll:true});tshow();return d}
const on=(d,s,f)=>d.querySelectorAll(s).forEach(b=>b.addEventListener('click',e=>{snd.unlock();snd.sfx('ok',.5);f(b,e)}));
const IM=k=>PACK.img[k]||'';
function title(){stop();mode='';snd.music('title');const d=show(`<div class="scr title paper"><div class="art"><img alt="" src="${IM('p_ma')}" style="left:-3%"><img alt="" src="${IM('p_pe')}" style="right:-3%"></div><div class="menu"><h1>筆墨<em>拳</em>開</h1><p>老師用自己的科目開打</p><button class="mb" data-g="week">搶課週</button><button class="mb" data-g="vs">自由對戰</button><button class="mb" data-g="two">雙人同機</button><button class="mb" data-g="train">練習</button><button class="mb s" data-g="help">操作與設定</button></div></div>`,{});
  on(d,'button',b=>{const g=b.dataset.g;if(g==='help')help(()=>title());else select(g)})}
function card(i){const c=Sim.CH[i],n=INFO[i];return`<button class="card" data-i="${i}" style="--c:${n.c};--c2:${n.c2}"><img alt="" src="${IM('p_'+i)}"><span class="sj">${c.subj}</span><span class="in"><b>${c.name}</b><small>${n.d}</small><span class="st">${n.st.map(([a,v])=>`<span>${a}</span><i style="--w:${v}%"></i>`).join('')}</span></span></button>`}
function select(m){opt={m,a:null,b:null,stage:opt.stage||'rand'};snd.voice('an_sel');const two=m==='two',vs=m!=='week';
  const d=show(`<div class="scr sel paper"><header><button class="mb s" data-back>返回</button><h2 id="sh"></h2><span class="row">${m==='two'||m==='train'?'':`<span class="lab">難度</span><span class="seg" id="df">${['輕鬆','普通','地獄'].map((s,i)=>`<button data-d="${i}" class="${save.diff===i?'on':''}">${s}</button>`).join('')}</span>`}</span></header><div class="cards">${IDS.map(card).join('')}</div>${vs?`<div class="row"><span class="lab">場地</span><span class="seg" id="sg"><button data-s="rand" class="on">隨機</button>${STG.map(s=>`<button data-s="${s}">${SNM[s]}</button>`).join('')}</span></div>`:''}</div>`,{back:title,focus:'.card'});
  const hd=()=>$('#sh').textContent=opt.a===null?(two?'一號選科目':'選擇科目'):(two?'二號選科目':'選擇對手');hd();
  on(d,'[data-back]',()=>{if(opt.a){opt.a=null;d.querySelectorAll('.card').forEach(c=>{c.classList.remove('on');c.querySelectorAll('.tag').forEach(t=>t.remove())});d.querySelector('.cards').classList.remove('pick');hd()}else title()});
  on(d,'#df button',b=>{save.diff=+b.dataset.d;store();d.querySelectorAll('#df button').forEach(x=>x.classList.toggle('on',x===b))});
  on(d,'#sg button',b=>{opt.stage=b.dataset.s;d.querySelectorAll('#sg button').forEach(x=>x.classList.toggle('on',x===b))});opt.stage='rand';
  on(d,'.card',b=>{const i=b.dataset.i;if(!opt.a){opt.a=i;b.classList.add('on');b.append(el(`<span class="tag">${two?'一號':'你'}</span>`));d.querySelector('.cards').classList.add('pick');snd.voice('an_n_'+i);if(m==='week'){lock(d);setTimeout(()=>{week={a:i,day:0,res:[],opp:plan(i)};weekScr()},650)}else hd()}
    else if(!opt.b){opt.b=i;b.classList.add('on2');b.append(el(`<span class="tag b">${two?'二號':'對手'}</span>`));snd.voice('an_n_'+i);lock(d);setTimeout(()=>begin(opt.a,opt.b,m,opt.stage),650)}})}
const lock=d=>{d.style.pointerEvents='none';d.querySelectorAll('button').forEach(b=>b.disabled=true)};
const plan=a=>{const o=IDS.filter(x=>x!==a);if(Math.random()<.5)o.reverse();return[o[0],o[1%o.length],o[0],o[1%o.length],a]};
function weekScr(){stop();mode='';snd.music('title');const w=week,D='一二三四五',fin=w.day>=5,win=w.res.filter(x=>x===1).length,A=Sim.CH[w.a];
  if(fin&&win>save.week){save.week=win;store()}if(fin&&win===5)snd.voice('an_champ');
  const d=show(`<div class="scr shade paper"><div class="pan" style="text-align:center"><h2>${fin?(win===5?'課表制霸！':win>=3?'這週歸'+A.subj+'！':'課被搶光了…'):'這節課歸誰？'}</h2><div class="week">${[0,1,2,3,4].map(i=>{const r=w.res[i],o=Sim.CH[w.opp[i]],n=i===w.day&&!fin,s=r===undefined?(n?'？':'—'):(r===1?A.subj:o.subj);return`<div class="${n?'now':''}"><b>週${D[i]}</b><span style="font-size:min(6vw,32px);${r!==undefined?'color:'+(r===1?INFO[w.a].c:'#8b8172'):''}">${s}</span><small>對手<br>${o.name}</small></div>`}).join('')}</div><p>${fin?`五節搶下 ${win} 節・最佳紀錄 ${save.week} 節`:`對手：${Sim.CH[w.opp[w.day]].subj}老師 ${Sim.CH[w.opp[w.day]].name}${w.day===4?'（跟自己搶最後一節）':''}`}</p><div class="row" style="margin-top:12px">${fin?'<button class="mb s" data-g="again">再搶一週</button>':'<button class="mb s" data-g="go">開打</button>'}<button class="mb s" data-g="quit">回標題</button></div></div></div>`,{back:title});
  on(d,'button',b=>{const g=b.dataset.g;if(g==='quit')title();else if(g==='again')select('week');else begin(w.a,w.opp[w.day],'week',STG[w.day%3])})}
function begin(a,b,m,stage,seed){mode=m;over=0;paused=false;hold={};keys.clear(),late.clear();show('');if(stage==='rand'||!stage)stage=STG[Math.random()*STG.length|0];view.reset();view.stage=stage;view.audio=m==='demo'?null:snd;
  const lv=m==='week'?Math.min(2,save.diff+(week.day>=3&&save.diff<2&&week.day===4?1:0)):save.diff;const hard=m==='week'?.82+week.day*.05:save.diff===0?.8:1;
  G=Sim.create(a,b,{seed:seed||Date.now()%1e9,train:m==='train',mod:[1,m==='two'||m==='train'||m==='demo'?1:hard]});ai=[m==='demo'?AI.make(2):null,m==='two'||m==='train'?null:AI.make(m==='demo'?2:lv)];G.dummy=0;view.tick(G);
  snd.music(m==='demo'?'title':{g_field:'b1',g_roof:'b2',g_hall:'b3'}[stage]);acc=0;last=0;size();tshow();if(m!=='demo'){snd.voice('an_r1');setTimeout(()=>{if(G)snd.voice(G.f[0].id+'_in',.9)},700)}
  if(m==='train')tip(touchOn?'對手不會動・墨氣自動回滿・暫停可看招式表':'對手不會動・墨氣自動回滿・按 Esc 看招式表',1e9);else if(!save.seen&&m!=='two'&&m!=='demo'){tip(touchOn?'輕、重、絕技都能連著按；搖桿往後推是防禦':'移動 WASD 或方向鍵・J 輕 K 重 L 絕技 U 摔 I 大招・往後是防禦',9000);save.seen=1;store()}else if(m==='two')tip('一號：WASD＋J K L U I　　二號：方向鍵＋數字鍵 1 2 3 4 5（或 , . / N M）',9000)}
let tipT=0;function tip(s,ms){const o=$('#tip');if(o)o.remove();const d=el(`<div id="tip">${s}</div>`);ui.append(d);clearTimeout(tipT);if(ms<1e8)tipT=setTimeout(()=>d.remove(),ms)}
function stop(){G=null;over=0;paused=false;document.body.classList.remove('port');size();tshow()}
function moves(i){const T=touchOn,k=s=>s.split(' ').map(x=>({'輕':T?'輕':'J','重':T?'重':'K','絕技':T?'絕技':'L','摔':T?'摔':'U','大招':T?'大招':'I'}[x]||x)).map(x=>/特性|空中|往後|點兩下|前／後/.test(x)?x:`<kbd>${x}</kbd>`).join(' ');return`<h3>${Sim.CH[i].subj}　${Sim.CH[i].name}</h3><table class="mv">${MOVES[i].map(m=>`<tr><td>${k(m[0])}</td><td><b>${m[1]}</b></td><td>${m[2]}</td></tr>`).join('')}</table>`}
const basics=()=>{const T=touchOn;return`<h3>基本</h3><table class="mv">${BASIC.map(b=>`<tr><td>${T?b[0]:b[0].replace(/輕/g,'J').replace(/重/g,'K').replace(/摔/g,'U')}</td><td>${T?b[1]:b[1].replace('按摔','按 U')}</td></tr>`).join('')}</table>`};
const vols=()=>`<div class="vol">${[['m','配樂'],['s','音效'],['v','語音']].map(([k,n])=>`<label for="v${k}">${n}</label><input id="v${k}" type="range" min="0" max="1" step="0.05" value="${snd.vol[k]}">`).join('')}</div>`;
const bindV=d=>d.querySelectorAll('.vol input').forEach(r=>r.addEventListener('input',()=>{snd.vol[r.id[1]]=+r.value;snd.apply()}));
function pause(p){if(!G||over)return;paused=p;keys.clear(),late.clear();if(!p){show('');if(mode==='train')tip(touchOn?'對手不會動・墨氣自動回滿・暫停可看招式表':'對手不會動・墨氣自動回滿・按 Esc 看招式表',1e9);last=0;return}
  const D=['站著','蹲著','跳躍','防禦','會打人'];const d=show(`<div class="scr shade"><div class="pan"><h2>暫停</h2><div class="row" style="justify-content:flex-start"><button class="mb s" data-g="go">繼續</button><button class="mb s" data-g="re">重新開始</button><button class="mb s" data-g="quit">${mode==='week'?'放棄這週':'回標題'}</button></div>${mode==='train'?`<div class="row" style="justify-content:flex-start;margin-top:12px"><span class="lab">對手</span><span class="seg">${D.map((s,i)=>`<button data-m="${i}" class="${G.dummy===i?'on':''}">${s}</button>`).join('')}</span></div>`:''}${vols()}${moves(G.f[0].id)}${mode==='two'?moves(G.f[1].id):''}${basics()}</div></div>`,{back:()=>pause(false)});bindV(d);
  on(d,'[data-g]',b=>{const g=b.dataset.g;if(g==='go')pause(false);else if(g==='quit')title();else begin(G.f[0].id,G.f[1].id,mode,view.stage)});on(d,'[data-m]',b=>{G.dummy=+b.dataset.m;ai[1]=G.dummy===4?AI.make(save.diff):null;d.querySelectorAll('[data-m]').forEach(x=>x.classList.toggle('on',x===b))})}
function help(back){const T=touchOn;const d=show(`<div class="scr shade paper"><div class="pan"><div class="row" style="justify-content:space-between"><h2>操作與設定</h2><button class="mb s" data-b>返回</button></div>${vols()}<h3>按鍵</h3><table class="mv"><tr><td>移動、跳、蹲</td><td>${T?'左邊搖桿':'<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 或方向鍵'}</td></tr>${T?'<tr><td>攻擊</td><td>右邊按鍵：輕、重、絕技、摔、大招</td></tr>':'<tr><td>輕／重／絕技</td><td><kbd>J</kbd> <kbd>K</kbd> <kbd>L</kbd></td></tr><tr><td>摔／大招</td><td><kbd>U</kbd> <kbd>I</kbd>（墨氣滿了才能放）</td></tr><tr><td>雙人的二號</td><td>方向鍵＋數字鍵 1 2 3 4 5，或 <kbd>,</kbd><kbd>.</kbd><kbd>/</kbd><kbd>N</kbd><kbd>M</kbd></td></tr><tr><td>手把</td><td>X 輕、Y 重、A 或 B 絕技、LB／RB 摔、LT／RT 大招</td></tr>'}</table>${basics()}${IDS.map(moves).join('')}<p style="margin-top:14px;font-size:15px;color:#5c4c3c">圖像、配樂以本機模型產生；語音 Kokoro（Apache-2.0）；字型 Yuji Boku、霞鶩文楷（OFL）；音效 CC0。</p></div></div>`,{back});bindV(d);on(d,'[data-b]',back)}
function result(){const w=G.winner,two=mode==='two',a=G.f[0],b=G.f[1],W=w<0?null:G.f[w];if(mode==='week'){week.res.push(w===0?1:0);week.day++}
  const h=w<0?'平手':two?`${w?'二號':'一號'}　${W.C.name}　勝！`:w===0?`這節上${a.C.subj}！`:`課被${b.C.subj}搶走了`,s=a.stat;
  const d=show(`<div class="scr res"><div class="bx"><h2>${h}</h2>${W?`<div class="q">${W.C.name}：「${INFO[W.id].q}」</div>`:''}<div class="nu">最長連段 ${s.maxc}・總傷害 ${s.dmg}・摔 ${s.thr}${a.id==='ma'?'・反射 '+s.ctr:''}</div><div class="row">${mode==='week'?'<button class="mb s" data-g="week">看課表</button>':'<button class="mb s" data-g="re">再來一場</button><button class="mb s" data-g="sel">換科目</button>'}<button class="mb s" data-g="quit">回標題</button></div></div></div>`,{back:title});
  on(d,'button',b2=>{const g=b2.dataset.g;if(g==='week')weekScr();else if(g==='quit')title();else if(g==='sel')select(mode);else begin(a.id,b.id,mode,view.stage)})}
// ---------- 迴圈 ----------
const DT=1/60;
function stepOnce(){const i0=ai[0]?ai[0](G,0):input(0);let i1=ai[1]?ai[1](G,1):input(1);late.clear();if(mode==='train'&&!ai[1]){const f=G.f[1],o=G.f[0];i1={x:G.dummy===3?(o.x>f.x?-1:1):0,y:G.dummy===1?-1:G.dummy===2?1:0}}
  if(window.__in){const z=window.__in(G);if(z[0])Object.assign(i0,z[0]);if(z[1])Object.assign(i1,z[1])}
  Sim.step(G,i0,i1);for(const e of G.ev)if(e.t==='round'&&mode!=='demo'){const last=G.f.every(f=>f.wins===G.need-1);snd.voice(last?'an_r3':'an_r2')}
  for(const e of G.ev)if(e.t==='over'){over=1;const W=G.winner;if(W>=0&&mode!=='demo')setTimeout(()=>snd.voice(G&&G.f[W].id+'_win'),250);if(mode!=='demo'){tshow();setTimeout(()=>{if(G&&over)result()},900)}}
  view.tick(G)}
let raf=0;
function loop(t){raf=requestAnimationFrame(loop);if(!last){last=t;return}let d=(t-last)/1000;last=t;if(!G)return;if(d>.12)d=DT;frames.push(d);if(frames.length>240)frames.shift();
  if(!paused){slow=view.ko>18?.32:1;acc+=d*slow;let n=0;while(acc>=DT&&n<4){stepOnce();acc-=DT;n++;if(!G)return}if(n===4)acc=0}
  if(G){view.draw(G,paused?1:acc/DT,paused?0:Math.min(d,.05),vw);const r=G.f[0].mp>=100;if(touchOn&&hold.r!==r){hold.r=r;$('.tb.big').classList.toggle('rdy',r)}}
  adapt()}
// 自動降畫質：最近 90 格有一成以上超過 22ms 才降；不會自動升回，免得忽高忽低
let bad=0;function adapt(){if(window.__test||paused||frames.length<90||++bad<90)return;bad=0;const s=frames.slice(-90).filter(x=>x>.022).length;if(s>9){if(view.quality)view.quality=0;else if(view.res>.55)view.res*=.8,size();frames.length=0}}
// ---------- 載入 ----------
const lp=t=>$('#lt').textContent='研墨中… '+Math.round(t)+'%';
function pull(f,k=0){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=k?f+'?r='+k:f;s.onload=()=>{s.remove();ok()};s.onerror=()=>{s.remove();k<3?setTimeout(()=>pull(f,k+1).then(ok,no),500*k+300):no(new Error('網路不穩，請重新整理'))};document.head.append(s)})}
async function boot(){try{
  let got=0;const all=PKS.reduce((a,p)=>a+p[1],0);lp(0);await Promise.all(PKS.map(async([f,b])=>{await pull(f);got+=b;lp(got/all*90)}));
  await Promise.all(FONTS.map(async([n,b])=>{const u=Uint8Array.from(atob(b),c=>c.charCodeAt(0)),f=new FontFace(n,u);await f.load();document.fonts.add(f)}));
  const im={};let n=0;const ks=Object.keys(PACK.img);await Promise.all(ks.map(async k=>{const i=new Image();i.src=PACK.img[k];await i.decode();im[k]=i;lp(90+ ++n/ks.length*10)}));
  gl=new GL($('#cv'));const A={spr:{},tx:{},stage:{g_field:{hz:.76,ft:.9},g_roof:{hz:.7,ft:.88},g_hall:{hz:.66,ft:.88}}};Object.assign(A.stage,window.STAGE||{});for(const k of ks)if(k.startsWith('spr_')){const[,i,n]=k.split('_');(A.spr[i]=A.spr[i]||[])[+n]=im[k]}else if(!k.startsWith('p_'))A.tx[k]=im[k];
  document.documentElement.style.setProperty('--bar',`url(${PACK.img.bar})`);view=new View(gl,A);view.res=1;view.stage='g_field';size();window.Game={get G(){return G},view,begin,title,select,pause,snd,AI,frames,get over(){return over},get vw(){return vw},step:stepOnce,setAI(i,l){ai[i]=l===null?null:AI.make(l)}};title();$('#load').style.opacity=0;setTimeout(()=>$('#load').remove(),450);raf=requestAnimationFrame(loop);
 }catch(e){console.error(e);$('#lt').textContent=e.message==='no-webgl'?'這個瀏覽器不支援 WebGL，請換用 Chrome、Edge 或 Safari。':'載入失敗：'+e.message}}
boot();
})();
