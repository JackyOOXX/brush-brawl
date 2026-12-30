// 自製小型 WebGL 批次繪圖：貼圖四邊形、變形網格、筆刷帶。顏色採預乘透明；add=1 為加亮。
(function(root){
'use strict';
const VS=`attribute vec2 p;attribute vec2 u;attribute vec4 c;uniform vec4 v;varying vec2 U;varying vec4 C;void main(){U=u;C=c;gl_Position=vec4((p*v.xy+v.zw)*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`;
// C.rgb>1 不行，故 mode：a 通道負值代表剪影(只取貼圖透明度，顏色全用 C)
const FS=`precision mediump float;uniform sampler2D t;uniform float s;varying vec2 U;varying vec4 C;void main(){vec4 q=texture2D(t,U);gl_FragColor=mix(q*C,C*q.a,s);}`;
const MAX=6000;
class GL{
  constructor(cv){
    const g=this.g=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
    if(!g)throw new Error('no-webgl');
    this.cv=cv;this.f=new Float32Array(MAX*8);this.n=0;this.ix=new Uint16Array(MAX*3);this.m=0;this.tex=null;this.sil=0;this.add=0;this.calls=0;
    this.st=[];this.M=[1,0,0,1,0,0];this.A=1;
    this.init();
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=1});
    cv.addEventListener('webglcontextrestored',()=>{this.lost=0;this.init();for(const t of this.all)this.up(t)});
    this.all=this.all||[];
  }
  init(){const g=this.g,sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)&&!g.isContextLost())throw new Error(g.getShaderInfoLog(o));return o},p=this.p=g.createProgram();
    g.attachShader(p,sh(g.VERTEX_SHADER,VS));g.attachShader(p,sh(g.FRAGMENT_SHADER,FS));['p','u','c'].forEach((k,i)=>g.bindAttribLocation(p,i,k));g.linkProgram(p);g.useProgram(p);
    this.uv=g.getUniformLocation(p,'v');this.us=g.getUniformLocation(p,'s');
    g.bindBuffer(g.ARRAY_BUFFER,this.vb=g.createBuffer());g.bufferData(g.ARRAY_BUFFER,this.f.byteLength,g.DYNAMIC_DRAW);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.ib=g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,this.ix.byteLength,g.DYNAMIC_DRAW);
    for(let i=0;i<3;i++)g.enableVertexAttribArray(i);g.vertexAttribPointer(0,2,g.FLOAT,false,32,0);g.vertexAttribPointer(1,2,g.FLOAT,false,32,8);g.vertexAttribPointer(2,4,g.FLOAT,false,32,16);
    g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);this.tex=null}
  texture(src,o={}){const t={src,o,w:src.width,h:src.height};this.all=this.all||[];this.all.push(t);this.up(t);return t}
  up(t){const g=this.g;if(this.m&&this.tex)this.flush();t.id=g.createTexture();g.bindTexture(g.TEXTURE_2D,t.id);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,t.src);
    const pot=v=>(v&(v-1))===0,mm=pot(t.w)&&pot(t.h);if(mm)g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mm?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
    const w=mm&&t.o.repeat?g.REPEAT:g.CLAMP_TO_EDGE;g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,w);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,w);this.tex=null}
  begin(w,h){const g=this.g;this.calls=0;g.viewport(0,0,this.cv.width,this.cv.height);g.useProgram(this.p);g.uniform4f(this.uv,1/w,1/h,0,0);this.W=w;this.H=h;this.st.length=0;this.M=[1,0,0,1,0,0];this.A=1;this.add=0;this.setSil(0,1)}
  flush(){if(!this.m)return;const g=this.g;g.bindTexture(g.TEXTURE_2D,this.tex.id);g.bufferSubData(g.ARRAY_BUFFER,0,this.f.subarray(0,this.n*8));g.bufferSubData(g.ELEMENT_ARRAY_BUFFER,0,this.ix.subarray(0,this.m));g.drawElements(g.TRIANGLES,this.m,g.UNSIGNED_SHORT,0);this.n=this.m=0;this.calls++}
  setSil(s,force){if(s!==this.sil||force){this.flush();this.sil=s;this.g.uniform1f(this.us,s)}}
  need(t,v,i){if(t!==this.tex||this.n+v>MAX||this.m+i>MAX*3){this.flush();this.tex=t}}
  push(){this.st.push(this.M.slice(),this.A)}pop(){this.A=this.st.pop();this.M=this.st.pop()}
  move(x,y){const m=this.M;m[4]+=m[0]*x+m[2]*y;m[5]+=m[1]*x+m[3]*y}
  scale(x,y=x){const m=this.M;m[0]*=x;m[1]*=x;m[2]*=y;m[3]*=y}
  rot(a){const m=this.M,c=Math.cos(a),s=Math.sin(a),[p,q,r,t]=m;m[0]=p*c+r*s;m[1]=q*c+t*s;m[2]=r*c-p*s;m[3]=t*c-q*s}
  vert(x,y,u,v,r,g,b,a){const m=this.M,f=this.f,k=this.n++*8;a*=this.A;f[k]=m[0]*x+m[2]*y+m[4];f[k+1]=m[1]*x+m[3]*y+m[5];f[k+2]=u;f[k+3]=v;f[k+4]=r*a;f[k+5]=g*a;f[k+6]=b*a;f[k+7]=this.add?0:a}
  // 貼圖：s=[x,y,w,h] 來源像素(可省)，c=[r,g,b,a]
  img(t,x,y,w,h,s,c){if(!t)return;this.need(t,4,6);const n=this.n,[r,g,b,a]=c||WHITE;let u0=0,v0=0,u1=1,v1=1;if(s){u0=s[0]/t.w;v0=s[1]/t.h;u1=(s[0]+s[2])/t.w;v1=(s[1]+s[3])/t.h}
    this.vert(x,y,u0,v0,r,g,b,a);this.vert(x+w,y,u1,v0,r,g,b,a);this.vert(x+w,y+h,u1,v1,r,g,b,a);this.vert(x,y+h,u0,v1,r,g,b,a);const I=this.ix;let k=this.m;I[k++]=n;I[k++]=n+1;I[k++]=n+2;I[k++]=n;I[k++]=n+2;I[k++]=n+3;this.m=k}
  // 左右兩排頂點的帶狀網格：L,R=[[x,y]…]，uv 函式回傳每列左右貼圖座標(0..1)
  strip(t,L,R,uvL,uvR,c){const N=L.length;if(N<2||!t)return;this.need(t,N*2,(N-1)*6);const n=this.n;for(let i=0;i<N;i++){const q=Array.isArray(c[0])?c[i]:c;this.vert(L[i][0],L[i][1],uvL[i][0],uvL[i][1],q[0],q[1],q[2],q[3]);this.vert(R[i][0],R[i][1],uvR[i][0],uvR[i][1],q[0],q[1],q[2],q[3])}
    const I=this.ix;let k=this.m;for(let i=0;i<N-1;i++){const a=n+i*2;I[k++]=a;I[k++]=a+1;I[k++]=a+2;I[k++]=a+1;I[k++]=a+3;I[k++]=a+2}this.m=k}
  // 沿路徑畫一筆：wf(u) 半寬；貼圖橫向＝筆畫方向；s 為貼圖列 [x,y,w,h]
  brush(t,pts,wf,c,s,u0=0,u1=1){const N=pts.length;if(N<2||!t)return;const L=[],R=[],A=[],B=[];const x0=s?s[0]/t.w:0,y0=s?s[1]/t.h:0,w=s?s[2]/t.w:1,h=s?s[3]/t.h:1;
    for(let i=0;i<N;i++){const a=pts[i?i-1:0],b=pts[i<N-1?i+1:i],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(a[1]-b[1])/d,ny=(b[0]-a[0])/d,u=i/(N-1),q=typeof wf==='function'?wf(u):wf;L.push([pts[i][0]+nx*q,pts[i][1]+ny*q]);R.push([pts[i][0]-nx*q,pts[i][1]-ny*q]);const U=x0+w*(u0+(u1-u0)*u);A.push([U,y0]);B.push([U,y0+h])}
    this.strip(t,L,R,A,B,c)}
}
const WHITE=[1,1,1,1];
root.GL=GL;root.hex=(h,a=1)=>{const n=parseInt(h.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255,a]};
})(window);
