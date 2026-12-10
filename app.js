/* © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell. */
(()=>{
const $=s=>document.querySelector(s),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const cv=$('#cv'),ctx=cv.getContext('2d'),vid=$('#vid');
let W=0,H=0,DPR=1;
function resize(){DPR=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);}
addEventListener('resize',resize);resize();
const LOOKS=[['Vermilion','#e8362f','#ffb59a'],['Gold','#f2b53d','#fff1c4'],['Ice','#4fc3ff','#dff6ff'],['Violet','#a06bff','#eadbff']];
let look=0;
const rgba=(h,a)=>{const n=parseInt(h.slice(1),16);return'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')';};
// ---------- sound: a low hum that follows time ----------
let AC=null,hum=null,muted=false;
function audio(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return null;}}if(AC.state==='suspended')AC.resume();return AC;}
function humStart(){if(!audio()||hum)return;const o=AC.createOscillator(),o2=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();o.type='sawtooth';o2.type='sine';f.type='lowpass';f.frequency.value=500;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g);g.connect(AC.destination);o.start();o2.start();hum={o,o2,g,f};}
function humSet(ts){if(!hum)return;const t=AC.currentTime,a=Math.abs(ts);hum.o.frequency.setTargetAtTime(55*(1+a*.35)*(ts<0?.75:1),t,.1);hum.o2.frequency.setTargetAtTime(110*(1+a*.5),t,.1);hum.g.gain.setTargetAtTime(muted?0:Math.min(.09,a*.035),t,.15);hum.f.frequency.setTargetAtTime(300+a*500,t,.1);}
$('#snd').onclick=()=>{muted=!muted;$('#sndw').style.opacity=muted?0:1;audio();};
$('#look').onclick=()=>{look=(look+1)%LOOKS.length;$('#lname').textContent=LOOKS[look][0];$('#dot').style.background=LOOKS[look][1];$('#dot').style.boxShadow='0 0 10px '+LOOKS[look][1];};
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
    return{x:c.x,y:c.y,fist:curled>=4,pts:P};
  }).sort((a,b)=>a.x-b.x);
  if(!list.length&&!model)list.push({x:MS.x,y:MS.y,fist:MS.down,mouse:true});
  hands=list;
}
// ---------- the thread ----------
const N=70,S=[];for(let i=0;i<N;i++)S.push({k:2+Math.floor(Math.random()*5),a:3+Math.random()*16,p:Math.random()*6.283,w:(Math.random()-.5)*1.2,r:(Math.random()-.5)*10,al:.1+Math.random()*.22,lw:.6+Math.random()*1.3});
const ST={T:0,ts:1,cx:W/2,cy:H/2,R:120,ang:0,frozen:0,dust:[]};
function update(dt){
  let cx=W/2,cy=H/2,R=Math.min(W,H)*.22,target=1,fist=false;
  if(hands.length>=2){const a=hands[0],b=hands[hands.length-1];cx=(a.x+b.x)/2;cy=(a.y+b.y)/2;R=clamp(Math.hypot(a.x-b.x,a.y-b.y)/2,50,Math.min(W,H)*.48);target=clamp((a.y-b.y)/(H*.22),-1,1)*3+0;fist=hands.some(h=>h.fist);}
  else if(hands.length===1){const h=hands[0];cx=h.x;cy=h.y;R=Math.min(W,H)*.22;target=clamp((H*.5-h.y)/(H*.3),-1,1)*3;fist=h.fist;}
  if(hands.length&&Math.abs(target)<.3)target=1;
  if(fist)target=0;
  ST.ts=lerp(ST.ts,target,clamp(dt*5,0,1));ST.T+=dt*ST.ts;
  ST.cx=lerp(ST.cx,cx,clamp(dt*12,0,1));ST.cy=lerp(ST.cy,cy,clamp(dt*12,0,1));ST.R=lerp(ST.R,R,clamp(dt*10,0,1));ST.frozen=lerp(ST.frozen,fist?1:0,clamp(dt*6,0,1));
  humSet(ST.ts);
  if(Math.abs(ST.ts)>.3&&Math.random()<.5){const a=Math.random()*6.283;ST.dust.push({a,r:ST.R+(Math.random()-.5)*24,l:1,s:(Math.random()-.5)*.6});}
  ST.dust.forEach(d=>{d.a+=d.s*ST.ts*dt;d.l-=dt*.7;});ST.dust=ST.dust.filter(d=>d.l>0);
}
function draw(){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#0c0708';ctx.fillRect(0,0,W,H);
  drawCam('brightness(.3) saturate(.35) sepia(.5)');
  const g=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H)*.75);g.addColorStop(0,'rgba(12,7,8,0)');g.addColorStop(1,'rgba(12,7,8,.8)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const [,c1,c2]=LOOKS[look],{cx,cy,R,T}=ST;
  ctx.globalCompositeOperation='lighter';
  // soft glow inside the loop
  const gg=ctx.createRadialGradient(cx,cy,R*.6,cx,cy,R*1.5);gg.addColorStop(0,rgba(c1,.0));gg.addColorStop(.55,rgba(c1,.16));gg.addColorStop(1,rgba(c1,0));ctx.fillStyle=gg;ctx.beginPath();ctx.arc(cx,cy,R*1.5,0,7);ctx.fill();
  S.forEach((s,i)=>{
    ctx.beginPath();const steps=90;
    for(let j=0;j<=steps;j++){const th=j/steps*6.283,rr=R+s.r+s.a*Math.sin(s.k*th+s.p+T*s.w*2.2)*(R/150)+Math.sin(th*3-T*.7+i)*3;const x=cx+Math.cos(th+T*.05*s.w)*rr,y=cy+Math.sin(th+T*.05*s.w)*rr;j?ctx.lineTo(x,y):ctx.moveTo(x,y);}
    ctx.closePath();ctx.strokeStyle=rgba(i%7===0?c2:c1,s.al*(1-ST.frozen*.25));ctx.lineWidth=s.lw;ctx.stroke();
  });
  ctx.strokeStyle=rgba(c2,.55);ctx.lineWidth=1.4;ctx.beginPath();for(let j=0;j<=120;j++){const th=j/120*6.283,rr=R+Math.sin(th*4+T*1.6)*5;const x=cx+Math.cos(th)*rr,y=cy+Math.sin(th)*rr;j?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.stroke();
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
let hintT=0;function hint(t,ms=5200){const e=$('#hint');e.textContent=t;e.classList.remove('hide');e.style.opacity=1;clearTimeout(hintT);hintT=setTimeout(()=>{e.style.opacity=0;},ms);}
$('#start').onclick=()=>{$('#intro').classList.add('hide');$('#hud').classList.remove('hide');audio();humStart();startCamera();hint('Hold both hands up. Apart: bigger. Right hand higher: faster. Right hand lower: rewind. Fist: freeze.',7000);};
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;if($('#intro').classList.contains('hide')){readHands();if(camOn&&model)status(hands.length>1?'Two hands':hands.length?'One hand':'Show your hands','ok');update(dt);draw();}requestAnimationFrame(frame);}
requestAnimationFrame(frame);
})();
