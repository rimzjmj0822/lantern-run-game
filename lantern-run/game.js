const $=id=>document.getElementById(id), cv=$('c'), g=cv.getContext('2d');
let W,H,hz,gy,lw;
function size(){
  const d=Math.min(devicePixelRatio||1,2);
  W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);
  hz=H*.3;gy=H*.82;lw=Math.min(W*.29,H*.17,150);
}
addEventListener('resize',size);size();

let state='ready',lane,px,jy,vy,speed,dist,coins,things,nextRow,t=0,overAt=0,best=0;
try{best=+localStorage.getItem('lanternBest')||0}catch(e){}
function reset(){lane=0;px=0;jy=0;vy=0;speed=14;dist=0;coins=0;things=[];nextRow=30}
reset();

// Each row keeps at least one lane without a pillar, so there is always a way through.
function spawn(z){
  const L=[-1,0,1].sort(()=>Math.random()-.5);
  const n=Math.random()<Math.min(.6,.2+dist/2000)?2:1;
  for(let i=0;i<n;i++)things.push({type:Math.random()<.5?'log':'pillar',lane:L[i],z});
  const c=L[2], arc=Math.random()<.2;
  for(let i=0;i<4;i++)things.push({type:'coin',lane:c,z:z-3+i*2,h:arc?[.2,.8,.8,.2][i]:0});
}
function start(){reset();state='run';$('panel').hidden=true}
function over(){
  state='over';overAt=performance.now();
  const s=score(); if(s>best){best=s;try{localStorage.setItem('lanternBest',best)}catch(e){}}
  $('title').textContent='You crashed';
  $('msg').innerHTML=`Score ${s}, coins ${coins}<br>Best ${best}`;
  $('btn').textContent='Run again';$('panel').hidden=false;
  navigator.vibrate&&navigator.vibrate(120);
}
const score=()=>Math.floor(dist)+coins*10;
const move=d=>{if(state==='run')lane=Math.max(-1,Math.min(1,lane+d))};
const jump=()=>{if(state==='run'&&jy===0)vy=5.5};

let sx,sy,used=true;
cv.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;used=false;cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{
  if(used)return;
  const dx=e.clientX-sx,dy=e.clientY-sy;
  if(Math.abs(dx)>28&&Math.abs(dx)>Math.abs(dy)){move(Math.sign(dx));used=true}
  else if(dy<-28){jump();used=true}
});
cv.addEventListener('pointerup',()=>{if(!used)jump();used=true});
cv.addEventListener('pointercancel',()=>used=true);
addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft')move(-1);
  if(e.key==='ArrowRight')move(1);
  if(e.key===' '||e.key==='ArrowUp'){if(state==='run'){e.preventDefault();jump()}}
});
$('btn').onclick=()=>{if(performance.now()-overAt>500){$('btn').blur();start()}};

function update(dt){
  speed=Math.min(34,speed+.35*dt);
  const step=speed*dt;dist+=step;t+=step;nextRow-=step;
  if(nextRow<=0){spawn(70);nextRow+=Math.max(13,speed*.8)}
  px+=Math.max(-12*dt,Math.min(12*dt,lane-px));
  if(vy||jy){jy+=vy*dt-8.5*dt*dt;vy-=17*dt;if(jy<=0){jy=0;vy=0}}
  for(const o of things){
    const prev=o.z;o.z-=step;
    if(Math.abs(o.lane-px)>.55)continue;
    if(o.type==='coin'){
      if(!o.got&&prev>-.8&&o.z<.8&&Math.abs(o.h-jy)<.55){o.got=true;coins++}
    }else if(prev>-.5&&o.z<.5&&(o.type==='pillar'||jy<.35)){over();return}
  }
  things=things.filter(o=>o.z>-5&&!o.got);
}

const D=8;
const P=(x,z,h=0)=>{const s=D/(D+z);return[W/2+x*lw*s,hz+(gy-hz)*s-h*lw*s,s]};
function poly(c,pts){g.fillStyle=c;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.fill()}
function oval(c,x,y,rx,ry){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()}
function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}

function draw(){
  const sky=g.createLinearGradient(0,0,0,hz);
  sky.addColorStop(0,'#1d1633');sky.addColorStop(1,'#d96b4f');
  rect(sky,0,0,W,hz+1);
  oval('#ffd98a',W*.72,hz-H*.07,H*.04,H*.04);
  rect('#153f3c',0,hz,W,H-hz);
  poly('#a98562',[P(-1.6,90),P(1.6,90),P(1.6,-4),P(-1.6,-4)]);
  for(let z=80-(t%6);z>-4;z-=6){
    poly('#96734f',[P(-1.6,z+2.5),P(1.6,z+2.5),P(1.6,z),P(-1.6,z)]);
  }
  for(const x of[-.5,.5])poly('#d9bc8c',[P(x-.02,90),P(x+.02,90),P(x+.02,-4),P(x-.02,-4)]);
  for(let z=72-(t%12);z>-3;z-=12)for(const x of[-2.1,2.1]){
    const[a,b,s]=P(x,z),u=lw*s;
    rect('#3a2b3f',a-u*.05,b-u*1.4,u*.1,u*1.4);
    oval('#ffb23844',a,b-u*1.5,u*.35,u*.35);
    oval('#ffc93c',a,b-u*1.5,u*.14,u*.18);
  }
  let drawn=false;
  for(const o of[...things].sort((a,b)=>b.z-a.z)){
    if(!drawn&&o.z<0){runner();drawn=true}
    const[x,y,s]=P(o.lane,o.z),u=lw*s;
    if(o.type==='coin'){
      const cy=y-u*(.35+o.h),r=u*.17*(.45+.55*Math.abs(Math.cos(t*.5+o.z)));
      oval('#b97a10',x,cy,r,u*.17);oval('#ffc93c',x,cy,r*.65,u*.12);
    }else if(o.type==='log'){
      rect('#5a3018',x-u*.45,y-u*.3,u*.9,u*.3);
      rect('#8a4f26',x-u*.45,y-u*.3,u*.9,u*.09);
      oval('#d39a5c',x-u*.45,y-u*.15,u*.07,u*.15);
    }else{
      rect('#575070',x-u*.38,y-u*1.3,u*.76,u*1.3);
      rect('#8179a0',x-u*.44,y-u*1.4,u*.88,u*.18);
      rect('#e4553a',x-u*.38,y-u*.8,u*.76,u*.12);
    }
  }
  if(!drawn)runner();
}
function runner(){
  const[x]=P(px,0),u=lw,y=gy-jy*u,a=jy?0.6:Math.sin(t*1.6);
  oval('#0005',x,gy,u*(.3-jy*.08),u*.07);
  g.lineCap='round';g.lineWidth=u*.11;
  const limb=(c,x1,y1,x2,y2)=>{g.strokeStyle=c;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()};
  for(const k of[-1,1]){
    limb('#241a35',x+k*u*.1,y-u*.4,x+k*u*.13,y-u*.06-Math.max(0,a*k)*u*.2);
    limb('#e8a678',x+k*u*.19,y-u*.72,x+k*u*.32,y-u*(.46+a*k*.14));
  }
  oval('#e4553a',x,y-u*.57,u*.21,u*.25);
  oval('#e8a678',x,y-u*.93,u*.14,u*.14);
  oval('#241a35',x,y-u*.96,u*.15,u*.12);
}

let last=0;
function loop(now){
  const dt=Math.min((now-last)/1000,.05);last=now;
  if(state==='run')update(dt);
  draw();
  $('score').textContent=score();$('coins').textContent=coins;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
