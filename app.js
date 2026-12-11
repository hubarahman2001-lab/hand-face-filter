/* © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell. */
(()=>{
const $=s=>document.querySelector(s),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const cv=$('#cv'),ctx=cv.getContext('2d'),vid=$('#vid');
let W=0,H=0,DPR=1;
function resize(){DPR=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);}
addEventListener('resize',resize);resize();
const LOOKS=[['Crimson','#8f0f20','#ffb59a'],['Gold','#f2b53d','#fff1c4'],['Ice','#4fc3ff','#dff6ff'],['Violet','#a06bff','#eadbff']];
let look=0,fx='thread';
const rgba=(h,a)=>{const n=parseInt(h.slice(1),16);return'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')';};
// ---------- sound: a low hum that follows time ----------
let AC=null,hum=null,muted=false;
function audio(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return null;}}if(AC.state==='suspended')AC.resume();return AC;}
function humStart(){if(!audio()||hum)return;const o=AC.createOscillator(),o2=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();o.type='sawtooth';o2.type='sine';f.type='lowpass';f.frequency.value=500;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g);g.connect(AC.destination);o.start();o2.start();hum={o,o2,g,f};}
function humSet(ts){if(!hum)return;const t=AC.currentTime,a=Math.abs(ts);hum.o.frequency.setTargetAtTime(55*(1+a*.35)*(ts<0?.75:1),t,.1);hum.o2.frequency.setTargetAtTime(110*(1+a*.5),t,.1);hum.g.gain.setTargetAtTime(muted?0:Math.min(.09,a*.035),t,.15);hum.f.frequency.setTargetAtTime(300+a*500,t,.1);}
$('#snd').onclick=()=>{muted=!muted;$('#sndw').style.opacity=muted?0:1;audio();};
function paintLook(){if(fx==='frame'){$('#lname').textContent=FLOOKS[FR.look];$('#dot').style.background='#ff8fb1';$('#dot').style.boxShadow='0 0 10px #ff8fb1';}else{$('#lname').textContent=LOOKS[look][0];$('#dot').style.background=LOOKS[look][1];$('#dot').style.boxShadow='0 0 10px '+LOOKS[look][1];}}
$('#look').onclick=()=>{if(fx==='frame')FR.look=(FR.look+1)%FLOOKS.length;else look=(look+1)%LOOKS.length;paintLook();};
function setFx(m){fx=m;$('#fxname').textContent=m==='frame'?'Frame Window':'Red Thread';paintLook();hint(m==='frame'?'Hold both hands up, palms to the camera. A window opens between them and restyles what is inside. Tap the look button to switch between Psychedelic and Anime. No camera: drag a box.':'Hold both hands up. A circle sits in the gap between them. Hold still for a moment and it fills with red thread. Move your hands and it empties.',7000);}
$('#fx').onclick=()=>setFx(fx==='frame'?'thread':'frame');
// ---------- camera and hands ----------
const MP_VER='0.4.1675469240',CDNS=['https://cdn.jsdelivr.net/npm/@mediapipe/hands@'+MP_VER+'/','https://unpkg.com/@mediapipe/hands@'+MP_VER+'/'];
let camOn=false,model=null,busy=false,raw=[];
const status=(t,c)=>{$('#stxt').textContent=t;$('#status').className='pill st'+(c?' '+c:'');};
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{s.remove();no();};document.head.appendChild(s);});}
async function startCamera(){
  try{status('Asking for camera');const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720}},audio:false});vid.srcObject=st;await vid.play();camOn=true;}
  catch(e){status('No camera · use the mouse','err');hint('No camera. Use the mouse: move for the circle, the height sets time, hold the button to freeze.',6000);return;}
  status('Loading hand tracking');
  for(const b of CDNS){try{if(typeof Hands==='undefined')await loadScript(b+'hands.js');const h=new Hands({locateFile:f=>b+f});h.setOptions({maxNumHands:2,modelComplexity:1,minDetectionConfidence:.6,minTrackingConfidence:.5});h.onResults(r=>{raw=r.multiHandLandmarks||[];});await h.initialize();model=h;break;}catch(e){}}
  if(!model){status('Hand tracking blocked · use the mouse','err');return;}
  status('Show your hands','ok');
  (async function pump(){if(model&&vid.readyState>=2&&!busy){busy=true;try{await model.send({image:vid});}catch(e){}busy=false;}requestAnimationFrame(pump);})();
}
function camRect(){const vw=vid.videoWidth||1280,vh=vid.videoHeight||720,s=Math.max(W/vw,H/vh),dw=vw*s,dh=vh*s;return{ox:(W-dw)/2,oy:(H-dh)/2,dw,dh};}
function drawCam(filter){if(!camOn||vid.readyState<2)return;const m=camRect();ctx.save();if(filter)ctx.filter=filter;ctx.translate(m.ox+m.dw,m.oy);ctx.scale(-1,1);ctx.drawImage(vid,0,0,m.dw,m.dh);ctx.restore();}
const MS={x:W/2,y:H/2,down:false};
cv.addEventListener('pointermove',e=>{MS.x=e.clientX;MS.y=e.clientY;});cv.addEventListener('pointerdown',e=>{MS.x=e.clientX;MS.y=e.clientY;MS.down=true;});addEventListener('pointerup',()=>{MS.down=false;});
let hands=[];
function readHands(){
  const m=camRect(),list=raw.map(lm=>{
    const P=lm.map(p=>({x:m.ox+(1-p.x)*m.dw,y:m.oy+p.y*m.dh})),c=[0,5,9,13,17].reduce((a,i)=>({x:a.x+P[i].x/5,y:a.y+P[i].y/5}),{x:0,y:0});
    const d3=(a,b)=>Math.hypot(lm[a].x-lm[b].x,lm[a].y-lm[b].y,(lm[a].z-lm[b].z)*.6);
    const curled=[[8,6],[12,10],[16,14],[20,18]].filter(([t,p])=>d3(0,t)<d3(0,p)*1.1).length;
    const ex=[[8,6],[12,10],[16,14],[20,18]].map(([t,p])=>d3(0,t)>d3(0,p)*1.1);
    return{x:c.x,y:c.y,fist:curled>=4,pts:P,exts:ex,tip:P[8]};
  }).sort((a,b)=>a.x-b.x);
  if(!list.length&&!model)list.push({x:MS.x,y:MS.y,fist:MS.down,mouse:true,tip:{x:MS.x,y:MS.y}});
  hands=list;
}
// ---------- the frame window ----------
const FLOOKS=['Psychedelic','Anime','Rainbow warp','Cartoon face','Comic dots','Pixel','Neon','Glitch'];
const FR={q:null,tq:null,rect:null,tgt:null,vis:0,look:0,blink:0,blinkT:2,glitch:0,gs:[],lost:0,was:false,d:null};
const pxk=document.createElement('canvas'),pxc=pxk.getContext('2d'),dotk=document.createElement('canvas');dotk.width=dotk.height=8;{const c=dotk.getContext('2d');c.fillStyle='#14213d';c.beginPath();c.arc(4,4,2.1,0,7);c.fill();}
const isL=h=>!h.mouse&&h.exts&&h.exts[0]&&!h.exts[1]&&!h.exts[2]&&!h.exts[3];
cv.addEventListener('pointerdown',e=>{if(fx==='frame'&&!model)FR.d={x:e.clientX,y:e.clientY};});
cv.addEventListener('pointermove',e=>{if(!FR.d)return;FR.tgt={x:Math.min(FR.d.x,e.clientX),y:Math.min(FR.d.y,e.clientY),w:Math.abs(e.clientX-FR.d.x),h:Math.abs(e.clientY-FR.d.y)};});
addEventListener('pointerup',()=>{FR.d=null;});
function camFull(f){drawCam(f);}
function lookFace(x,y,w,h,t){
  const s=Math.min(w,h),cx=x+w/2,cy=y+h/2,bob=Math.sin(t*3)*s*.012;
  const g=ctx.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#ffb347');g.addColorStop(1,'#ff6f91');ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
  ctx.fillStyle='rgba(255,255,255,.16)';for(let i=0;i<9;i++){const a=t*.15+i*.7;ctx.beginPath();ctx.arc(cx+Math.cos(a)*w*.42,cy+Math.sin(a*1.3)*h*.42,s*(.03+.015*(i%3)),0,7);ctx.fill();}
  ctx.lineWidth=Math.max(2,s*.025);ctx.strokeStyle='#14213d';ctx.fillStyle='#7be0c3';ctx.beginPath();ctx.ellipse(cx,cy+bob,s*.44,s*.42,0,0,7);ctx.fill();ctx.stroke();
  const tp=hands.length&&hands[0].tip?hands[0].tip:{x:cx,y:cy},er=s*.115,ex=s*.17,ey=cy-s*.07+bob,bk=FR.blink>0?.1:1;
  const dx=clamp((tp.x-cx)/(W*.4),-1,1)*er*.42,dy=clamp((tp.y-cy)/(H*.4),-1,1)*er*.42*bk;
  [-1,1].forEach(sx=>{const X=cx+sx*ex;
    ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(X,ey,er,er*bk,0,0,7);ctx.fill();ctx.stroke();
    ctx.fillStyle='#14213d';ctx.beginPath();ctx.ellipse(X+dx,ey+dy,er*.5,er*.5*bk,0,0,7);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(X+dx-er*.15,ey+dy-er*.15*bk,er*.14,0,7);ctx.fill();
    ctx.strokeStyle='#14213d';ctx.beginPath();ctx.moveTo(X-er*.9,ey-er*1.45-Math.sin(t*2+sx)*s*.01);ctx.lineTo(X+er*.9,ey-er*1.6+sx*s*.015);ctx.stroke();
    ctx.fillStyle='rgba(255,111,145,.55)';ctx.beginPath();ctx.ellipse(cx+sx*s*.3,cy+s*.1+bob,s*.06,s*.04,0,0,7);ctx.fill();});
  const open=clamp((h/w-.95)*2,0,1),my=cy+s*.15+bob;
  if(open>.12){ctx.fillStyle='#14213d';ctx.beginPath();ctx.ellipse(cx,my+s*.04,s*.1,s*(.03+.1*open),0,0,7);ctx.fill();ctx.fillStyle='#ff6f91';ctx.beginPath();ctx.ellipse(cx,my+s*(.04+.07*open),s*.06,s*.03*open+1,0,0,7);ctx.fill();}
  else{ctx.beginPath();ctx.arc(cx,my-s*.06,s*.15,.15*Math.PI,.85*Math.PI);ctx.stroke();}
}
function lookDots(x,y,w,h){
  camFull('saturate(2.4) contrast(1.5) brightness(1.05)');
  ctx.save();ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.4;ctx.fillStyle=ctx.createPattern(dotk,'repeat');ctx.fillRect(x,y,w,h);ctx.restore();
  ctx.strokeStyle='#14213d';ctx.lineWidth=Math.max(3,Math.min(w,h)*.02);ctx.strokeRect(x,y,w,h);
}
function lookPixel(){
  const k=14,pw=Math.ceil(W/k),ph=Math.ceil(H/k);if(pxk.width!==pw||pxk.height!==ph){pxk.width=pw;pxk.height=ph;}
  if(!camOn||vid.readyState<2)return;
  const m=camRect();pxc.save();pxc.clearRect(0,0,pw,ph);pxc.translate((m.ox+m.dw)/k,m.oy/k);pxc.scale(-1/k,1/k);pxc.drawImage(vid,0,0,m.dw,m.dh);pxc.restore();
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.filter='saturate(1.7) contrast(1.25)';ctx.drawImage(pxk,0,0,pw*k,ph*k);ctx.restore();
}
function lookNeon(x,y,w,h,t){
  camFull('grayscale(1) contrast(2.6) brightness(.75)');
  ctx.save();ctx.globalCompositeOperation='color';ctx.fillStyle='hsl('+((t*50)%360)+',100%,55%)';ctx.fillRect(x,y,w,h);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35;camFull('grayscale(1) contrast(3) blur(7px) brightness(1.4)');ctx.restore();
  ctx.fillStyle='rgba(0,0,0,.18)';for(let yy=y;yy<y+h;yy+=4)ctx.fillRect(x,yy,w,1.5);
}
function lookGlitch(x,y,w,h){
  FR.glitch=Math.max(0,FR.glitch-.016);if(Math.random()<.07){FR.glitch=.3;FR.gs=[];}
  const B=18,n=Math.ceil(h/B);
  for(let i=0;i<n;i++){
    if(FR.gs[i]===undefined)FR.gs[i]=Math.random()<.45?(Math.random()-.5)*w*.14:0;
    const dx=FR.glitch>0?FR.gs[i]:0;
    ctx.save();ctx.beginPath();ctx.rect(x,y+i*B,w,B);ctx.clip();ctx.translate(dx,0);camFull('contrast(1.3) saturate(1.5)');ctx.restore();
  }
  ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=.32;
  ctx.translate(6,0);camFull('sepia(1) hue-rotate(-50deg) saturate(6)');ctx.translate(-12,0);camFull('sepia(1) hue-rotate(150deg) saturate(6)');ctx.restore();
  ctx.fillStyle='rgba(0,0,0,.16)';for(let yy=y;yy<y+h;yy+=3)ctx.fillRect(x,yy,w,1);
}
function lookRainbow(x,y,w,h,t){
  const B=10,n=Math.ceil(h/B);
  for(let i=0;i<n;i++){const dx=Math.sin(t*3.2+i*.42)*w*.045+Math.sin(t*1.3+i*.15)*w*.03;ctx.save();ctx.beginPath();ctx.rect(x,y+i*B,w,B+1);ctx.clip();ctx.translate(dx,0);camFull('saturate(2.6) contrast(1.5)');ctx.restore();}
  ctx.save();ctx.globalCompositeOperation='color';const g=ctx.createLinearGradient(x,y,x+w,y+h);for(let k=0;k<=6;k++)g.addColorStop(k/6,'hsl('+((t*90+k*60)%360)+',95%,55%)');ctx.fillStyle=g;ctx.globalAlpha=.85;ctx.fillRect(x,y,w,h);
  ctx.globalCompositeOperation='screen';ctx.globalAlpha=.3;ctx.translate(7,0);camFull('saturate(5) hue-rotate(120deg)');ctx.translate(-14,0);camFull('saturate(5) hue-rotate(240deg)');ctx.restore();
  if(!camOn){ctx.save();const bg=ctx.createLinearGradient(x,y,x+w,y+h);for(let k=0;k<=5;k++)bg.addColorStop(k/5,'hsl('+((t*70+k*65)%360)+',85%,48%)');ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);ctx.globalCompositeOperation='soft-light';for(let k=0;k<6;k++){ctx.fillStyle='hsl('+((t*60+k*70)%360)+',90%,60%)';ctx.beginPath();ctx.arc(x+w*(.5+.4*Math.sin(t+k)),y+h*(.5+.4*Math.cos(t*1.2+k*2)),Math.min(w,h)*.3,0,7);ctx.fill();}ctx.restore();}
}

const smooth=t=>t*t*(3-2*t);

// ---------- no-camera stand-in picture, and the picture-in-a-shape styles ----------
function demoScene(c){const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#c9a27a');g.addColorStop(1,'#7a5a44');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.fillStyle='#e8d6b6';c.fillRect(W*.62,H*.12,W*.28,H*.22);c.fillStyle='#4a3a30';c.fillRect(W*.05,H*.2,W*.18,H*.5);
  const cx=W*.5,cy=H*.42,r=Math.min(W,H)*.14;c.fillStyle='#2a1a16';c.beginPath();c.ellipse(cx,cy-r*.1,r*1.25,r*1.45,0,0,7);c.fill();c.fillStyle='#f0c2a0';c.beginPath();c.ellipse(cx,cy,r*.9,r*1.15,0,0,7);c.fill();
  c.fillStyle='#fff';[-1,1].forEach(s=>{c.beginPath();c.ellipse(cx+s*r*.38,cy-r*.1,r*.18,r*.1,0,0,7);c.fill();});c.fillStyle='#2a1a16';[-1,1].forEach(s=>{c.beginPath();c.arc(cx+s*r*.38,cy-r*.1,r*.07,0,7);c.fill();});
  c.fillStyle='#c8453f';c.beginPath();c.ellipse(cx,cy+r*.55,r*.22,r*.08,0,0,7);c.fill();c.fillStyle='#35425a';c.beginPath();c.ellipse(cx,cy+r*2.1,r*1.7,r*1.1,0,0,7);c.fill();}
function bgScene(){if(camOn&&vid.readyState>=2)drawCam();else demoScene(ctx);}
const sc=document.createElement('canvas'),sx=sc.getContext('2d',{willReadFrequently:true});
function sampleCamTo(x,y,w,h,k){const sw=Math.max(8,Math.round(w*k)),sh=Math.max(8,Math.round(h*k));sc.width=sw;sc.height=sh;sx.save();sx.scale(sw/w,sh/h);sx.translate(-x,-y);
  if(camOn&&vid.readyState>=2){const m=camRect();sx.translate(m.ox+m.dw,m.oy);sx.scale(-1,1);sx.drawImage(vid,0,0,m.dw,m.dh);}else demoScene(sx);sx.restore();return sx.getImageData(0,0,sw,sh);}
function hsl2rgb(h,s,l){const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1));};return[f(0)*255,f(8)*255,f(4)*255];}
const PAL=new Uint8Array(360*3);for(let i=0;i<360;i++){const c=hsl2rgb(i,1,.56);PAL[i*3]=c[0];PAL[i*3+1]=c[1];PAL[i*3+2]=c[2];}
function putStyled(im,x,y,w,h){sx.putImageData(im,0,0);ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(sc,x,y,w,h);ctx.restore();}
// the psychedelic look: brightness is turned into rainbow bands, edges are inked in
function lookPsy(x,y,w,h,t){
  const k=Math.min(1,260/Math.max(w,h)),im=sampleCamTo(x,y,w,h,k),d=im.data,sw=im.width,sh=im.height,Lm=new Float32Array(sw*sh),shift=Math.floor(t*70);
  for(let i=0;i<sw*sh;i++)Lm[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255;
  for(let yy=0;yy<sh;yy++)for(let xx=0;xx<sw;xx++){const i=yy*sw+xx,l=Lm[i],gx=Lm[yy*sw+Math.min(sw-1,xx+1)]-Lm[yy*sw+Math.max(0,xx-1)],gy=Lm[Math.min(sh-1,yy+1)*sw+xx]-Lm[Math.max(0,yy-1)*sw+xx],g=Math.min(1,(Math.abs(gx)+Math.abs(gy))*5);
    const hi=Math.floor((l*820+shift+g*90)%360),sh2=1-g*.75;d[i*4]=PAL[hi*3]*sh2;d[i*4+1]=PAL[hi*3+1]*sh2;d[i*4+2]=PAL[hi*3+2]*sh2;d[i*4+3]=255;}
  putStyled(im,x,y,w,h);}
// the illustrated look: flat colours, smooth skin, inked outlines
function lookAnime(x,y,w,h,t){
  const k=Math.min(1,210/Math.max(w,h)),im=sampleCamTo(x,y,w,h,k),d=im.data,sw=im.width,sh=im.height,o=new Uint8ClampedArray(d.length),Lm=new Float32Array(sw*sh);
  for(let yy=0;yy<sh;yy++)for(let xx=0;xx<sw;xx++){let r=0,g=0,b=0,n=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=Math.min(sw-1,Math.max(0,xx+dx)),Y=Math.min(sh-1,Math.max(0,yy+dy)),j=(Y*sw+X)*4;r+=d[j];g+=d[j+1];b+=d[j+2];n++;}
    r/=n;g/=n;b/=n;const m=(r+g+b)/3;r=m+(r-m)*1.45;g=m+(g-m)*1.45;b=m+(b-m)*1.45;const q=v=>Math.round(Math.max(0,Math.min(255,v*1.06))/255*5)/5*255,i=(yy*sw+xx)*4;o[i]=q(r);o[i+1]=q(g);o[i+2]=q(b);o[i+3]=255;Lm[yy*sw+xx]=(r*.3+g*.59+b*.11)/255;}
  for(let yy=0;yy<sh;yy++)for(let xx=0;xx<sw;xx++){const i=yy*sw+xx,gx=Lm[yy*sw+Math.min(sw-1,xx+1)]-Lm[yy*sw+Math.max(0,xx-1)],gy=Lm[Math.min(sh-1,yy+1)*sw+xx]-Lm[Math.max(0,yy-1)*sw+xx],g=Math.abs(gx)+Math.abs(gy);
    if(g>.1){const a=Math.min(1,(g-.1)*7);o[i*4]*=1-a*.9;o[i*4+1]*=1-a*.9;o[i*4+2]*=1-a*.88;}}
  im.data.set(o);putStyled(im,x,y,w,h);}
function updateFrame(dt){
  let on=false;const hs=hands.filter(h=>!h.mouse);
  if(hs.length>=2){const A=hs[0],B=hs[hs.length-1];FR.tq=[A.pts[7],B.pts[7],B.pts[4],A.pts[4]].map(p=>({x:p.x,y:p.y}));on=true;}
  else if(!model&&FR.tgt&&FR.tgt.w>30&&FR.tgt.h>30){const t=FR.tgt;FR.tq=[{x:t.x,y:t.y},{x:t.x+t.w,y:t.y},{x:t.x+t.w,y:t.y+t.h},{x:t.x,y:t.y+t.h}];on=true;}
  FR.lost=on?0:FR.lost+dt;FR.vis=clamp(FR.vis+(on||FR.lost<.3?dt*6:-dt*5),0,1);
  if(FR.vis<=0)FR.q=null;else if(FR.tq){if(!FR.q)FR.q=FR.tq.map(p=>({x:p.x,y:p.y}));else{const a=clamp(dt*22,.25,1);FR.q.forEach((p,i)=>{p.x=lerp(p.x,FR.tq[i].x,a);p.y=lerp(p.y,FR.tq[i].y,a);});}}
  humSet(0);
}
const LOOKFN=[lookPsy,lookAnime,lookRainbow,lookFace,lookDots,lookPixel,lookNeon,lookGlitch];
const BONES=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
function skeleton(){hands.forEach(h=>{if(h.mouse)return;ctx.lineCap='round';ctx.strokeStyle='#ff2d2d';ctx.lineWidth=4;BONES.forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(h.pts[a].x,h.pts[a].y);ctx.lineTo(h.pts[b].x,h.pts[b].y);ctx.stroke();});ctx.fillStyle='#37ff44';h.pts.forEach(p=>{ctx.beginPath();ctx.arc(p.x,p.y,5.2,0,7);ctx.fill();});});}
function drawFrame(){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#0c0708';ctx.fillRect(0,0,W,H);bgScene();
  const q=FR.q;
  if(q&&FR.vis>.01){const xs=q.map(p=>p.x),ys=q.map(p=>p.y),bx=Math.min(...xs),by=Math.min(...ys),bw=Math.max(...xs)-bx,bh=Math.max(...ys)-by;
    if(bw>6&&bh>3){ctx.save();ctx.globalAlpha=smooth(FR.vis);ctx.beginPath();q.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();LOOKFN[FR.look](bx,by,bw,bh,performance.now()/1000);ctx.restore();}}
  skeleton();
}

// ---------- the thread: a thin circle between the hands that fills with red string art ----------
const ST={cx:W/2,cy:H/2,R:110,fill:0,has:false,tcx:W/2,tcy:H/2,tR:110};
const SZ=84,spc=document.createElement('canvas');spc.width=spc.height=SZ;const spx=spc.getContext('2d',{willReadFrequently:true}),CH=[],CD=new Float32Array(5200);
for(let i=0;i<5200;i++){const a=Math.random()*6.283;CH.push([a,a+Math.PI+(Math.random()-.5)*2.7]);}
function sampleFace(cx,cy,R){const k=SZ/(2*R);spx.save();spx.fillStyle='#808080';spx.fillRect(0,0,SZ,SZ);spx.scale(k,k);spx.translate(-(cx-R),-(cy-R));
  if(camOn&&vid.readyState>=2){const m=camRect();spx.translate(m.ox+m.dw,m.oy);spx.scale(-1,1);spx.drawImage(vid,0,0,m.dw,m.dh);}else demoScene(spx);
  spx.restore();const d=spx.getImageData(0,0,SZ,SZ).data,Lm=new Float32Array(SZ*SZ);let mn=255,mx=0;for(let i=0;i<SZ*SZ;i++){const v=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;Lm[i]=v;if(v<mn)mn=v;if(v>mx)mx=v;}
  const rg=Math.max(40,mx-mn);for(let i=0;i<SZ*SZ;i++)Lm[i]=1-(Lm[i]-mn)/rg;return Lm;}
function stringArt(cx,cy,R,col,p){
  const Lm=sampleFace(cx,cy,R),h=SZ/2,B=[[],[],[],[]],n=Math.floor(CH.length*p);
  for(let i=0;i<n;i++){const a=CH[i][0],b=CH[i][1],x0=h+Math.cos(a)*(h-1),y0=h+Math.sin(a)*(h-1),x1=h+Math.cos(b)*(h-1),y1=h+Math.sin(b)*(h-1);let d=0;
    for(let t=.1;t<.95;t+=.17){const x=Math.round(x0+(x1-x0)*t),y=Math.round(y0+(y1-y0)*t);d+=Lm[y*SZ+x];}d/=5;CD[i]+=(d-CD[i])*.3;
    const al=clamp((CD[i]-.5)*3,0,1);if(al>.06)B[Math.min(3,Math.floor(al*4))].push(i);}
  ctx.lineCap='round';B.forEach((arr,bi)=>{if(!arr.length)return;ctx.strokeStyle=rgba(col,.08+bi*.06);ctx.lineWidth=.7;ctx.beginPath();arr.forEach(i=>{const a=CH[i][0],b=CH[i][1];ctx.moveTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);ctx.lineTo(cx+Math.cos(b)*R,cy+Math.sin(b)*R);});ctx.stroke();});}
function update(dt){
  if(fx==='frame'){updateFrame(dt);return;}
  const hs=hands.filter(h=>!h.mouse);let act=false;
  if(hs.length>=2){const A=hs[0],B=hs[hs.length-1],iL=Math.max(...A.pts.map(p=>p.x)),iR=Math.min(...B.pts.map(p=>p.x));
    let D=iR-iL,cx=(iL+iR)/2;if(D<50){D=Math.hypot(A.x-B.x,A.y-B.y)*.6;cx=(A.x+B.x)/2;}
    ST.tcx=cx;ST.tcy=(A.y+B.y)/2;ST.tR=clamp(D/2,28,Math.min(W,H)*.48);act=true;}
  else if(!model){ST.tcx=MS.x;ST.tcy=MS.y;ST.tR=Math.min(W,H)*.22;act=true;}
  if(act){ST.has=true;const mv=(Math.hypot(ST.tcx-ST.cx,ST.tcy-ST.cy)+Math.abs(ST.tR-ST.R))/Math.max(dt,.001);
    ST.fill=clamp(ST.fill+(mv<260?dt/1.7:mv>700?-dt/.45:0),0,1);
    const k=1-Math.exp(-dt*14);ST.cx=lerp(ST.cx,ST.tcx,k);ST.cy=lerp(ST.cy,ST.tcy,k);ST.R=lerp(ST.R,ST.tR,k);}
  humSet(0);
}
function draw(){
  if(fx==='frame'){drawFrame();return;}
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#0c0708';ctx.fillRect(0,0,W,H);bgScene();
  if(!ST.has)return;const {cx,cy,R}=ST,f=ST.fill;
  if(f>.02){ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.clip();ctx.fillStyle='rgba(243,234,222,'+Math.min(1,f*4)+')';ctx.fillRect(cx-R,cy-R,2*R,2*R);
    stringArt(cx,cy,R,LOOKS[look][1],clamp((f-.12)/.88,0,1));ctx.restore();
    ctx.fillStyle='rgba(170,30,40,'+Math.min(1,f*3)*.8+')';for(let i=0;i<220;i++){const a=i/220*6.283;ctx.beginPath();ctx.arc(cx+Math.cos(a)*(R-1.5),cy+Math.sin(a)*(R-1.5),1.1,0,7);ctx.fill();}}
  ctx.strokeStyle='rgba(255,255,255,.92)';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.stroke();
}

const smoothF=t=>t*t*(3-2*t);
let hintT=0;function hint(t,ms=5200){const e=$('#hint');e.textContent=t;e.classList.remove('hide');e.style.opacity=1;clearTimeout(hintT);hintT=setTimeout(()=>{e.style.opacity=0;},ms);}
function begin(m){$('#intro').classList.add('hide');$('#hud').classList.remove('hide');audio();humStart();startCamera();setFx(m);}
$('#start').onclick=()=>begin('thread');$('#startf').onclick=()=>begin('frame');
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;if($('#intro').classList.contains('hide')){readHands();if(camOn&&model)status(hands.length>1?'Two hands':hands.length?'One hand':'Show your hands','ok');update(dt);draw();}requestAnimationFrame(frame);}
requestAnimationFrame(frame);
})();
