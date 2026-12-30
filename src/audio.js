// 聲音：音效與語音打包在 pack，配樂為獨立檔
(function(root){
'use strict';
class Audio2{
  constructor(){this.vol=Object.assign({m:.55,s:.9,v:1},JSON.parse(localStorage.getItem('bmqk.vol')||'{}'));this.buf={};this.last={};this.bg=null;this.cur='';this.vch={}}
  async unlock(){if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.ctx=new C();this.out=c.createDynamicsCompressor();this.out.threshold.value=-12;this.out.ratio.value=5;this.out.connect(c.destination);
    this.gs=c.createGain();this.gv=c.createGain();this.gs.connect(this.out);this.gv.connect(this.out);this.apply();if(this.want)this.music(this.want);
    for(const k in PACK.snd){const b=atob(PACK.snd[k]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);c.decodeAudioData(u.buffer).then(d=>{this.buf[k]=d},()=>{});if(Math.random()<.2)await 0}}
  apply(){if(this.gs){this.gs.gain.value=this.vol.s;this.gv.gain.value=this.vol.v*1.15}if(this.bg)this.bg.volume=this.vol.m;localStorage.setItem('bmqk.vol',JSON.stringify(this.vol))}
  play(k,g,r,o){const b=this.buf[k];if(!b||!this.ctx||this.ctx.state!=='running')return;const s=this.ctx.createBufferSource(),q=this.ctx.createGain();s.buffer=b;s.playbackRate.value=r||1;q.gain.value=g;s.connect(q);q.connect(o);s.start();return s}
  sfx(k,g=1,r=1){if(!this.ctx)return;const t=this.ctx.currentTime;if(t-(this.last[k]||-1)<.035)return;this.last[k]=t;this.play('s_'+k,g,r,this.gs)}
  voice(k,g=1){if(!this.ctx||!g)return;const ch=k.split('_')[0],old=this.vch[ch];if(old)try{old.stop()}catch(e){}this.vch[ch]=this.play('v_'+k,g,1,this.gv)}
  music(k){this.want=k;if(!this.ctx||this.cur===k)return;this.cur=k;const old=this.bg;if(old){const v=old.volume;let i=0;const h=setInterval(()=>{old.volume=Math.max(0,v*(1-++i/12));if(i>=12){clearInterval(h);old.pause()}},50)}if(!k){this.bg=null;return}const a=this.bg=new Audio('audio/'+k+'.mp3');a.loop=true;a.volume=this.vol.m;a.play().catch(()=>{this.cur=''})}
  hide(h){if(!this.ctx)return;if(h){this.ctx.suspend();if(this.bg)this.bg.pause()}else{this.ctx.resume();if(this.bg)this.bg.play().catch(()=>{})}}
}
root.Snd=Audio2;
})(window);
