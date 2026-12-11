/* © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell. */
(()=>{
const $=s=>document.querySelector(s),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const cv=$('#cv'),ctx=cv.getContext('2d'),vid=$('#vid');
let W=0,H=0,DPR=1;
function resize(){DPR=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);}
addEventListener('resize',resize);resize();
const LOOKS=[['Vermilion','#e8362f','#ffb59a'],['Gold','#f2b53d','#fff1c4'],['Ice','#4fc3ff','#dff6ff'],['Violet','#a06bff','#eadbff']];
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
function setFx(m){fx=m;$('#fxname').textContent=m==='frame'?'Frame Window':'Red Thread';paintLook();hint(m==='frame'?'Make an L with each hand: one low on the left, one high on the right. The frame fills between them. Tap the look button to change what shows inside. No camera: drag a box.':'Hold both hands up. Apart: bigger. Right hand higher: faster. Right hand lower: rewind. Fist: freeze.',7000);}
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
const FLOOKS=['Rainbow warp','Cartoon face','Comic dots','Pixel','Neon','Glitch'];
const FR={rect:null,tgt:null,vis:0,look:0,blink:0,blinkT:2,glitch:0,gs:[],lost:0,was:false,d:null};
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
const LOOKFN=[lookRainbow,lookFace,lookDots,lookPixel,lookNeon,lookGlitch];
const smooth=t=>t*t*(3-2*t);
function updateFrame(dt){
  const Ls=hands.filter(isL);let on=false;
  if(Ls.length>=2){const q=[];Ls.slice(0,2).forEach(h=>q.push(h.pts[4],h.pts[8],h.pts[5]));
    const xs=q.map(a=>a.x),ys=q.map(a=>a.y),t={x:Math.min(...xs),y:Math.min(...ys)};t.w=Math.max(...xs)-t.x;t.h=Math.max(...ys)-t.y;
    if(t.w>70&&t.h>70){FR.tgt=t;on=true;}
  }else if(!model&&FR.tgt&&FR.tgt.w>30&&FR.tgt.h>30)on=true;
  FR.lost=on?0:FR.lost+dt;
  FR.vis=clamp(FR.vis+(on||FR.lost<.35?dt*5:-dt*4),0,1);
  if(FR.vis<=0)FR.rect=null;
  else if(FR.tgt){if(!FR.rect)FR.rect={x:FR.tgt.x,y:FR.tgt.y,w:FR.tgt.w,h:FR.tgt.h};else{const a=clamp(dt*16,.2,1);['x','y','w','h'].forEach(k=>FR.rect[k]=lerp(FR.rect[k],FR.tgt[k],a));}}
  FR.blinkT-=dt;if(FR.blinkT<0){FR.blink=.16;FR.blinkT=2+Math.random()*3;}FR.blink=Math.max(0,FR.blink-dt);
  humSet(0);
}
function drawFrame(){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#0c0708';ctx.fillRect(0,0,W,H);
  if(!camOn){const g=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H)*.7);g.addColorStop(0,'#2a1230');g.addColorStop(1,'#0c0708');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
  drawCam('brightness(.55) saturate(.7)');
  const R=FR.rect;
  if(R&&FR.vis>.01){
    const v=smooth(FR.vis),sc=.9+.1*v,w=R.w*sc,h=R.h*sc,x=R.x+(R.w-w)/2,y=R.y+(R.h-h)/2,t=performance.now()/1000;
    ctx.save();ctx.globalAlpha=v;ctx.shadowColor='#ff8fb1';ctx.shadowBlur=36;ctx.fillStyle='#000';ctx.fillRect(x,y,w,h);ctx.shadowBlur=0;
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();LOOKFN[FR.look](x,y,w,h,t);ctx.restore();
    const L=Math.min(w,h)*.16;ctx.strokeStyle='#ff8fb1';ctx.lineWidth=4;ctx.lineCap='round';ctx.lineJoin='round';
    [[x,y,1,1],[x+w,y,-1,1],[x+w,y+h,-1,-1],[x,y+h,1,-1]].forEach(([a,b,sx,sy])=>{ctx.beginPath();ctx.moveTo(a+sx*L,b);ctx.lineTo(a,b);ctx.lineTo(a,b+sy*L);ctx.stroke();});
    ctx.restore();
  }
  hands.forEach(h=>{if(h.mouse)return;ctx.strokeStyle='rgba(255,70,70,.9)';ctx.lineWidth=1.8;[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]].forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(h.pts[a].x,h.pts[a].y);ctx.lineTo(h.pts[b].x,h.pts[b].y);ctx.stroke();});ctx.fillStyle='#3dff6a';h.pts.forEach(p=>{ctx.beginPath();ctx.arc(p.x,p.y,3.4,0,7);ctx.fill();});});
}
// ---------- the thread ----------
const N=70,S=[];for(let i=0;i<N;i++)S.push({k:2+Math.floor(Math.random()*5),a:3+Math.random()*16,p:Math.random()*6.283,w:(Math.random()-.5)*1.2,r:(Math.random()-.5)*10,al:.1+Math.random()*.22,lw:.6+Math.random()*1.3});
const ST={T:0,ts:1,cx:W/2,cy:H/2,R:120,ang:0,frozen:0,dust:[],fill:0};
// string art: hundreds of straight threads across the loop, dense where the picture is dark
const SZ=72,spc=document.createElement('canvas');spc.width=spc.height=SZ;const spx=spc.getContext('2d',{willReadFrequently:true}),CH=[],CD=new Float32Array(2600);
for(let i=0;i<2600;i++){const a=Math.random()*6.283;CH.push([a,a+Math.PI+(Math.random()-.5)*2.5]);}
function sampleFace(cx,cy,R){const k=SZ/(2*R);spx.save();spx.fillStyle='#808080';spx.fillRect(0,0,SZ,SZ);
  if(camOn&&vid.readyState>=2){const m=camRect();spx.scale(k,k);spx.translate(-(cx-R),-(cy-R));spx.translate(m.ox+m.dw,m.oy);spx.scale(-1,1);spx.drawImage(vid,0,0,m.dw,m.dh);}
  else{spx.fillStyle='#d8d8d8';spx.fillRect(0,0,SZ,SZ);spx.fillStyle='#222';spx.beginPath();spx.ellipse(SZ/2,SZ*.42,SZ*.3,SZ*.36,0,Math.PI,0);spx.fill();spx.fillStyle='#eee';spx.beginPath();spx.ellipse(SZ/2,SZ*.52,SZ*.22,SZ*.3,0,0,7);spx.fill();spx.fillStyle='#111';[-1,1].forEach(q=>{spx.beginPath();spx.ellipse(SZ/2+q*SZ*.09,SZ*.47,SZ*.04,SZ*.025,0,0,7);spx.fill();});spx.fillRect(SZ*.42,SZ*.64,SZ*.16,SZ*.02);spx.fillStyle='#333';spx.fillRect(SZ*.15,SZ*.86,SZ*.7,SZ*.2);}
  spx.restore();const d=spx.getImageData(0,0,SZ,SZ).data,L=new Float32Array(SZ*SZ);let mn=255,mx=0;for(let i=0;i<SZ*SZ;i++){const v=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;L[i]=v;if(v<mn)mn=v;if(v>mx)mx=v;}
  const rg=Math.max(40,mx-mn);for(let i=0;i<SZ*SZ;i++)L[i]=1-(L[i]-mn)/rg;return L;}
function stringArt(cx,cy,R,c1,fill){
  const L=sampleFace(cx,cy,R),h=SZ/2,B=[[],[],[],[]];
  for(let i=0;i<CH.length;i++){const a=CH[i][0],b=CH[i][1],x0=h+Math.cos(a)*(h-1),y0=h+Math.sin(a)*(h-1),x1=h+Math.cos(b)*(h-1),y1=h+Math.sin(b)*(h-1);let d=0;
    for(let t=.12;t<.9;t+=.19){const x=Math.round(x0+(x1-x0)*t),y=Math.round(y0+(y1-y0)*t);d+=L[y*SZ+x];}d/=4;CD[i]+=(d-CD[i])*.35;
    const al=clamp((CD[i]-.48)*2.6,0,1)*fill;if(al>.08)B[Math.min(3,Math.floor(al*4))].push(i);}
  ctx.lineCap='round';B.forEach((arr,bi)=>{if(!arr.length)return;ctx.strokeStyle=rgba(c1,.1+bi*.1);ctx.lineWidth=.6+bi*.15;ctx.beginPath();arr.forEach(i=>{const a=CH[i][0],b=CH[i][1];ctx.moveTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);ctx.lineTo(cx+Math.cos(b)*R,cy+Math.sin(b)*R);});ctx.stroke();});}
function update(dt){
  if(fx==='frame'){updateFrame(dt);return;}
  let cx=W/2,cy=H/2,R=Math.min(W,H)*.22,target=1,fist=false;
  if(hands.length>=2){const a=hands[0],b=hands[hands.length-1];cx=(a.x+b.x)/2;cy=(a.y+b.y)/2;R=clamp(Math.hypot(a.x-b.x,a.y-b.y)/2,50,Math.min(W,H)*.48);target=clamp((a.y-b.y)/(H*.22),-1,1)*3+0;fist=hands.some(h=>h.fist);}
  else if(hands.length===1){const h=hands[0];cx=h.x;cy=h.y;R=Math.min(W,H)*.22;target=clamp((H*.5-h.y)/(H*.3),-1,1)*3;fist=h.fist;}
  if(hands.length&&Math.abs(target)<.3)target=1;
  if(fist)target=0;
  ST.ts=lerp(ST.ts,target,clamp(dt*5,0,1));ST.T+=dt*ST.ts;
  {const mv=(Math.hypot(cx-ST.cx,cy-ST.cy)+Math.abs(R-ST.R))/Math.max(dt,.001),can=hands.length>=2||!camOn;ST.fill=clamp(ST.fill+(can&&mv<260?dt/1.1:-dt/.6),0,1);}
  ST.cx=lerp(ST.cx,cx,clamp(dt*12,0,1));ST.cy=lerp(ST.cy,cy,clamp(dt*12,0,1));ST.R=lerp(ST.R,R,clamp(dt*10,0,1));ST.frozen=lerp(ST.frozen,fist?1:0,clamp(dt*6,0,1));
  humSet(ST.ts);
  if(Math.abs(ST.ts)>.3&&Math.random()<.5){const a=Math.random()*6.283;ST.dust.push({a,r:ST.R+(Math.random()-.5)*24,l:1,s:(Math.random()-.5)*.6});}
  ST.dust.forEach(d=>{d.a+=d.s*ST.ts*dt;d.l-=dt*.7;});ST.dust=ST.dust.filter(d=>d.l>0);
}
function draw(){
  if(fx==='frame'){drawFrame();return;}
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#0c0708';ctx.fillRect(0,0,W,H);
  drawCam('brightness(.3) saturate(.35) sepia(.5)');
  const g=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H)*.75);g.addColorStop(0,'rgba(12,7,8,0)');g.addColorStop(1,'rgba(12,7,8,.8)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const [,c1,c2]=LOOKS[look],{cx,cy,R,T}=ST;
  ctx.globalCompositeOperation='lighter';
  // soft glow inside the loop
  const gg=ctx.createRadialGradient(cx,cy,R*.6,cx,cy,R*1.5);gg.addColorStop(0,rgba(c1,.0));gg.addColorStop(.55,rgba(c1,.16));gg.addColorStop(1,rgba(c1,0));ctx.fillStyle=gg;ctx.beginPath();ctx.arc(cx,cy,R*1.5,0,7);ctx.fill();
  if(ST.fill>.02)stringArt(cx,cy,R,'#e8362f'===c1?'#ff3b30':c1,smoothF(ST.fill));
  S.forEach((s,i)=>{
    ctx.beginPath();const steps=90;
    for(let j=0;j<=steps;j++){const th=j/steps*6.283,rr=R+s.r+s.a*Math.sin(s.k*th+s.p+T*s.w*2.2)*(R/150)+Math.sin(th*3-T*.7+i)*3;const x=cx+Math.cos(th+T*.05*s.w)*rr,y=cy+Math.sin(th+T*.05*s.w)*rr;j?ctx.lineTo(x,y):ctx.moveTo(x,y);}
    ctx.closePath();ctx.strokeStyle=rgba(i%7===0?c2:c1,s.al*(1-ST.frozen*.25)*(1-ST.fill*.65));ctx.lineWidth=s.lw;ctx.stroke();
  });
  ctx.strokeStyle='rgba(255,255,255,'+(.75-ST.fill*.3)+')';ctx.lineWidth=1.4;ctx.beginPath();for(let j=0;j<=120;j++){const th=j/120*6.283,rr=R+Math.sin(th*4+T*1.6)*5;const x=cx+Math.cos(th)*rr,y=cy+Math.sin(th)*rr;j?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.stroke();
  ST.dust.forEach(d=>{ctx.fillStyle=rgba(c2,d.l*.8);ctx.beginPath();ctx.arc(cx+Math.cos(d.a)*d.r,cy+Math.sin(d.a)*d.r,1.8,0,7);ctx.fill();});
  // the hands
  hands.forEach(h=>{if(h.mouse)return;ctx.strokeStyle=rgba(c2,.25);ctx.lineWidth=1.4;[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]].forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(h.pts[a].x,h.pts[a].y);ctx.lineTo(h.pts[b].x,h.pts[b].y);ctx.stroke();});});
  if(hands.length>=2){ctx.strokeStyle=rgba(c1,.3);ctx.setLineDash([3,8]);ctx.beginPath();ctx.moveTo(hands[0].x,hands[0].y);ctx.lineTo(hands[hands.length-1].x,hands[hands.length-1].y);ctx.stroke();ctx.setLineDash([]);}
  ctx.globalCompositeOperation='source-over';
  // the time dial
  const dx=W/2,dy=H-96,dr=44,ts=ST.ts;
  ctx.strokeStyle='rgba(244,235,224,.25)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(dx,dy,dr,Math.PI,0);ctx.stroke();
  for(let k=-3;k<=3;k++){const a=Math.PI+(k+3)/6*Math.PI;ctx.beginPath();ctx.moveTo(dx+Math.cos(a)*(dr-6),dy+Math.sin(a)*(dr-6));ctx.lineTo(dx+Math.cos(a)*(dr+2),dy+Math.sin(a)*(dr+2));ctx.stroke();}
  const na=Math.PI+(clamp(ts,-3,3)+3)/6*Math.PI;ctx.strokeStyle=c1;ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(dx,dy);ctx.lineTo(dx+Math.cos(na)*(dr-8),dy+Math.sin(na)*(dr-8));ctx.stroke();
  ctx.fillStyle='#f4ebe0';ctx.textAlign='center';ctx.font='15px Georgia,serif';ctx.fillText(Math.abs(ts)<.08?'time stopped':(ts<0?'rewinding ':'')+Math.abs(ts).toFixed(1)+'x',dx,dy+26);
}
const smoothF=t=>t*t*(3-2*t);
let hintT=0;function hint(t,ms=5200){const e=$('#hint');e.textContent=t;e.classList.remove('hide');e.style.opacity=1;clearTimeout(hintT);hintT=setTimeout(()=>{e.style.opacity=0;},ms);}
function begin(m){$('#intro').classList.add('hide');$('#hud').classList.remove('hide');audio();humStart();startCamera();setFx(m);}
$('#start').onclick=()=>begin('thread');$('#startf').onclick=()=>begin('frame');
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;if($('#intro').classList.contains('hide')){readHands();if(camOn&&model)status(hands.length>1?'Two hands':hands.length?'One hand':'Show your hands','ok');update(dt);draw();}requestAnimationFrame(frame);}
requestAnimationFrame(frame);
})();
