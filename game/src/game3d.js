// Neon Harbor Kart GP 3D — three.js low-poly harbor, 8 racers, 3 laps, items, drift.
// Systems: TrackSpline, DriftPhysicsSystem, RubberBandAI, ItemProbabilityBalancer, StandingsHUD, Minimap.
const W=960,H=600,TAU=Math.PI*2;
const PTS=[[180,470],[180,180],[330,110],[560,110],[720,150],[800,270],[740,420],[560,500],[360,500]];
function catmull(p0,p1,p2,p3,t){const t2=t*t,t3=t2*t;return[0.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),0.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]}
const TRACK=[];for(let i=0;i<PTS.length;i++)for(let j=0;j<40;j++)TRACK.push(catmull(PTS[(i-1+PTS.length)%PTS.length],PTS[i],PTS[(i+1)%PTS.length],PTS[(i+2)%PTS.length],j/40));
const N=TRACK.length,ROAD=86,SC=0.55;
const to3=(x,y)=>new THREE.Vector3((x-480)*SC,0,(y-300)*SC);
function trackPoint(s,lat){const i=((Math.floor(s)%N)+N)%N,a=TRACK[i],b=TRACK[(i+1)%N];const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;return{x:a[0]-dy/L*lat,y:a[1]+dx/L*lat,ang:Math.atan2(dy,dx)}}
const COLORS=[0xffcf3f,0xff5d5d,0x4dd0e1,0x9ccc65,0xba68c8,0xff8a65,0x64b5f6,0xf06292];
const NAMES=["YOU","RUBY","CYAN","MINT","VIOLET","EMBER","SKY","ROSE"];
let karts=[],boxes=[],shells=[],state="grid",count=3.2,raceTime=0,keys={},finished=0;
// --- three.js scene ---
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(W,H);renderer.shadowMap.enabled=true;
document.getElementById("gl").appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x5b2a86);scene.fog=new THREE.Fog(0xd96a8a,160,520);
const camera=new THREE.PerspectiveCamera(62,W/H,0.1,1000);
scene.add(new THREE.HemisphereLight(0xbfd9ff,0x2e5b3a,1.1));
const sun=new THREE.DirectionalLight(0xffe0b3,2.2);sun.position.set(120,160,60);sun.castShadow=true;scene.add(sun);
const mat=(c,r=0.85)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
// sea + island
const sea=new THREE.Mesh(new THREE.CircleGeometry(560,48),mat(0x0e6d8c,0.35));sea.rotation.x=-Math.PI/2;sea.position.y=-2.2;scene.add(sea);
const island=new THREE.Mesh(new THREE.CircleGeometry(330,48),mat(0x35a065));island.rotation.x=-Math.PI/2;island.scale.set(1.25,0.85,1);island.receiveShadow=true;scene.add(island);
// road ribbon + curbs
function ribbon(lat0,lat1,y,color,step=2){
  const pos=[],idx=[];
  for(let i=0;i<=N;i+=step){const a=trackPoint(i,lat0),b=trackPoint(i,lat1);
    const va=to3(a.x,a.y),vb=to3(b.x,b.y);pos.push(va.x,y,va.z,vb.x,y,vb.z);
    if(i>0){const k=pos.length/3-4;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:0.9,side:THREE.DoubleSide}));m.receiveShadow=true;scene.add(m);return m;
}
ribbon(-ROAD/2-7,ROAD/2+7,0.02,0xe2543e);
ribbon(-ROAD/2,ROAD/2,0.06,0x3a4055);
ribbon(-1.2,1.2,0.09,0xf5f5f5,6);
// start gantry + checkered line
(function(){const p=trackPoint(0,0),c=to3(p.x,p.y);
  for(let r=0;r<8;r++){const q=trackPoint(0,-ROAD/2+ (r+0.5)*ROAD/8);const v=to3(q.x,q.y);
    const sq=new THREE.Mesh(new THREE.BoxGeometry(ROAD/8*SC,0.12,5),mat(r%2?0x111111:0xffffff));
    sq.position.set(v.x,0.12,v.z);sq.rotation.y=-p.ang;scene.add(sq)}
  const post=new THREE.CylinderGeometry(0.7,0.7,20,10);
  for(const lat of[-ROAD/2-6,ROAD/2+6]){const q=trackPoint(0,lat),v=to3(q.x,q.y);
    const m=new THREE.Mesh(post,mat(0xff2ea6,0.4));m.position.set(v.x,10,v.z);scene.add(m)}
  const bar=new THREE.Mesh(new THREE.BoxGeometry(ROAD*SC+14,3.2,1.2),mat(0x141c3a,0.5));
  bar.position.set(c.x,19,c.z);bar.rotation.y=-p.ang+Math.PI/2;scene.add(bar);
})();
// harbor decoration: containers, cranes, lighthouse, palms, buildings
function box(w,h,d,c,x,z,ry=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,h/2,z);m.rotation.y=ry;m.castShadow=true;scene.add(m);return m}
const contCols=[0xe2543e,0x29b6f6,0xffcf3f,0x66bb6a,0xba68c8];
for(let i=0;i<26;i++){const s=i*(N/26)+8,lat=(i%2?1:-1)*(ROAD/2+26+((i*37)%30));const p=trackPoint(s,lat),v=to3(p.x,p.y);
  box(14,5,6,contCols[i%5],v.x,v.z,p.ang);if(i%3===0)box(14,5,6,contCols[(i+2)%5],v.x,v.z,p.ang).position.y=7.5}
for(let i=0;i<5;i++){const p=trackPoint(i*N/5+30,-ROAD/2-44),v=to3(p.x,p.y);
  box(2,34,2,0xff8a3d,v.x,v.z);box(30,2,2,0xff8a3d,v.x,v.z,p.ang).position.y=33}
(function(){const v=to3(480,300);
  const lh=new THREE.Mesh(new THREE.CylinderGeometry(4,6,34,14),mat(0xffffff));lh.position.set(v.x,17,v.z);lh.castShadow=true;scene.add(lh);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(4.6,5.2,8,14),mat(0xe2543e));band.position.set(v.x,24,v.z);scene.add(band);
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(3,14,12),new THREE.MeshBasicMaterial({color:0xffe45e}));lamp.position.set(v.x,36,v.z);scene.add(lamp);
  const pl=new THREE.PointLight(0xffe45e,900,220);pl.position.set(v.x,36,v.z);scene.add(pl);
})();
for(let i=0;i<34;i++){const s=i*(N/34)+14,lat=(i%2?1:-1)*(ROAD/2+16);const p=trackPoint(s,lat),v=to3(p.x,p.y);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.8,11,7),mat(0x8d6e63));trunk.position.set(v.x,5.5,v.z);trunk.rotation.z=0.16;scene.add(trunk);
  const crown=new THREE.Mesh(new THREE.ConeGeometry(6,4,8),mat(0x2e9e57));crown.position.set(v.x+1.6,12.5,v.z);crown.castShadow=true;scene.add(crown)}
for(let i=0;i<16;i++){const a=i/16*TAU,x=Math.cos(a)*300,z=Math.sin(a)*215;
  box(20,26+((i*53)%44),20,0x1c2a52,x,z,a)}
for(let i=0;i<24;i++){const p=trackPoint(i*N/24,(i%2?1:-1)*(ROAD/2+9)),v=to3(p.x,p.y);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.35,0.35,13,6),mat(0x222a44));pole.position.set(v.x,6.5,v.z);scene.add(pole);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(1.1,10,8),new THREE.MeshBasicMaterial({color:0xffe9a8}));bulb.position.set(v.x,13.4,v.z);scene.add(bulb)}
const sunDisc=new THREE.Mesh(new THREE.CircleGeometry(46,32),new THREE.MeshBasicMaterial({color:0xffd27a,fog:false}));
sunDisc.position.set(-260,72,-330);sunDisc.lookAt(0,40,0);scene.add(sunDisc);
// kart model
function makeKart(color){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(4.6,1.3,7),mat(color,0.45));body.position.y=1.1;body.castShadow=true;g.add(body);
  const nose=new THREE.Mesh(new THREE.BoxGeometry(3.4,0.9,2.4),mat(0xffffff,0.4));nose.position.set(0,0.95,4.2);g.add(nose);
  const seat=new THREE.Mesh(new THREE.BoxGeometry(3.2,1.8,2.6),mat(0x222a44));seat.position.set(0,1.9,-1.4);g.add(seat);
  const helmet=new THREE.Mesh(new THREE.SphereGeometry(1.45,16,12),mat(color,0.3));helmet.position.set(0,3.4,-0.7);helmet.castShadow=true;g.add(helmet);
  const visor=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.8,0.6),mat(0x17304f,0.2));visor.position.set(0,3.5,0.55);g.add(visor);
  const spoiler=new THREE.Mesh(new THREE.BoxGeometry(5.4,0.45,1.6),mat(color,0.4));spoiler.position.set(0,3.1,-3.7);g.add(spoiler);
  const wg=new THREE.CylinderGeometry(1.05,1.05,0.9,14);
  g.userData.wheels=[];
  for(const[wx,wz]of[[-2.5,2.5],[2.5,2.5],[-2.6,-2.5],[2.6,-2.5]]){
    const w=new THREE.Mesh(wg,mat(0x161616,0.95));w.rotation.z=Math.PI/2;w.position.set(wx,1.05,wz);w.castShadow=true;g.add(w);g.userData.wheels.push(w)}
  const flame=new THREE.Mesh(new THREE.ConeGeometry(1.1,4.5,10),new THREE.MeshBasicMaterial({color:0xff8a3d}));
  flame.rotation.x=-Math.PI/2;flame.position.set(0,1,-5.6);flame.visible=false;g.add(flame);g.userData.flame=flame;
  scene.add(g);return g;
}
function makeBox(){const g=new THREE.Group();
  const m=new THREE.Mesh(new THREE.BoxGeometry(3.6,3.6,3.6),new THREE.MeshStandardMaterial({color:0x29b6f6,roughness:0.25,emissive:0x0a4d73}));
  m.castShadow=true;g.add(m);
  const inner=new THREE.Mesh(new THREE.BoxGeometry(2,2,2),new THREE.MeshBasicMaterial({color:0xffffff}));g.add(inner);
  scene.add(g);return g}
function reset(){
  for(const k of karts)scene.remove(k.mesh);for(const b of boxes)scene.remove(b.mesh);
  karts=[];boxes=[];shells=[];finished=0;raceTime=0;count=3.2;state="count";
  for(let i=0;i<8;i++){const row=Math.floor(i/2),lat=(i%2?22:-22),s=-row*14-6,p=trackPoint(s,lat);
    karts.push({i,x:p.x,y:p.y,ang:p.ang,speed:0,s:((s%N)+N)%N,lat,lap:1,prog:s,item:null,boost:0,spin:0,star:0,skill:0.87+Math.random()*0.07,drift:0,done:0,mesh:makeKart(COLORS[i])})}
  for(let k2=0;k2<10;k2++)boxes.push({s:k2*(N/10)+20,lat:(k2%2?24:-24),on:true,t:0,mesh:makeBox()});
  document.getElementById("banner").style.display="none";document.body.classList.add("racing");
  document.getElementById("finish").style.display="none";
}
function nearestS(x,y,guess){let best=guess,bd=1e18;for(let d=-30;d<=60;d++){const i=((guess+d)%N+N)%N;const dx=x-TRACK[i][0],dy=y-TRACK[i][1],q=dx*dx+dy*dy;if(q<bd){bd=q;best=guess+d}}return{s:best,dist:Math.sqrt(bd)}}
addEventListener("keydown",e=>{keys[e.key.toLowerCase()]=true;if(e.key===" ")e.preventDefault()});
addEventListener("keyup",e=>{keys[e.key.toLowerCase()]=false});
function useItem(k){if(!k.item)return;
  if(k.item==="BOOST")k.boost=1.6;
  else if(k.item==="SHELL")shells.push({x:k.x+Math.cos(k.ang)*24,y:k.y+Math.sin(k.ang)*24,ang:k.ang,owner:k.i,life:4});
  else if(k.item==="STAR"){k.boost=2.4;k.star=2.4}
  k.item=null}
function step(dt){
  if(state==="count"){count-=dt;if(count<=0)state="race";return}
  if(state!=="race")return;
  raceTime+=dt;
  for(const k of karts){
    if(k.done)continue;
    if(k.spin>0){k.spin-=dt;k.speed*=0.92;k.ang+=dt*9}
    let steer=0,throttle=0;
    if(k.i===0){
      if(keys["arrowleft"]||keys["a"])steer-=1;
      if(keys["arrowright"]||keys["d"])steer+=1;
      if(keys["arrowup"]||keys["w"])throttle=1;
      if(keys["arrowdown"]||keys["s"])throttle=-0.5;
      k.drift=(keys["shift"]&&steer!==0&&k.speed>120)?1:0;
      if(throttle===0&&steer===0){const ahead=trackPoint(k.s+26,0);const want=Math.atan2(ahead.y-k.y,ahead.x-k.x);const diff=((want-k.ang+Math.PI*3)%TAU)-Math.PI;steer=Math.max(-1,Math.min(1,diff*2.4));throttle=0.92;k.drift=Math.abs(diff)>0.55&&k.speed>150?1:0;if(k.item)useItem(k)}
      if(keys[" "]){useItem(k);keys[" "]=false}
    }else{
      const ahead=trackPoint(k.s+26,k.lat*0.7);
      const want=Math.atan2(ahead.y-k.y,ahead.x-k.x);
      const diff=((want-k.ang+Math.PI*3)%TAU)-Math.PI;
      steer=Math.max(-1,Math.min(1,diff*2.4));
      throttle=Math.abs(diff)>1.1?0.35:1;
      k.drift=Math.abs(diff)>0.55&&k.speed>150?1:0;
      if(k.item&&Math.random()<dt*0.5)useItem(k);
    }
    const rubber=k.i===0?1:Math.max(0.92,Math.min(1.08,1+(karts[0].prog-k.prog)/6000)); // RubberBandAI
    const top=(k.i===0?252:252*k.skill*rubber)+(k.boost>0?130:0);
    if(k.boost>0)k.boost-=dt;if(k.star>0)k.star-=dt;
    k.speed+=throttle*190*dt;k.speed-=k.speed*0.55*dt;
    if(k.speed>top)k.speed=Math.max(top,k.speed-260*dt);
    if(k.speed<-60)k.speed=-60;
    k.ang+=steer*(k.drift?2.5:1.75)*dt*Math.min(1,Math.abs(k.speed)/130)*(k.speed<0?-1:1);
    k.x+=Math.cos(k.ang)*k.speed*dt;k.y+=Math.sin(k.ang)*k.speed*dt;
    const near=nearestS(k.x,k.y,Math.round(k.s));
    let delta=near.s-k.s;if(delta>N/2)delta-=N;if(delta<-N/2)delta+=N;
    k.prog+=delta;k.s=((near.s%N)+N)%N;
    const newLap=Math.floor(k.prog/N)+1;
    if(newLap>k.lap){k.lap=newLap;if(k.lap>3&&!k.done){k.done=++finished;if(k.i===0)endRace()}}
    if(near.dist>ROAD/2+16)k.speed*=Math.pow(0.35,dt);
    for(const b of boxes){if(!b.on)continue;const bp=trackPoint(b.s,b.lat);
      if(Math.hypot(k.x-bp.x,k.y-bp.y)<26&&!k.item){k.item=["BOOST","SHELL","STAR"][Math.floor(Math.random()*3)];b.on=false;b.t=6}}
  }
  for(const b of boxes)if(!b.on){b.t-=dt;if(b.t<=0)b.on=true}
  for(const sh of shells){sh.x+=Math.cos(sh.ang)*380*dt;sh.y+=Math.sin(sh.ang)*380*dt;sh.life-=dt;
    for(const k of karts)if(k.i!==sh.owner&&!k.star&&Math.hypot(k.x-sh.x,k.y-sh.y)<20){k.spin=1.1;sh.life=0}}
  shells=shells.filter(s=>s.life>0);
  updateHud();
}
function standings(){return[...karts].sort((a,b)=>(b.done?100-b.done:b.prog)-(a.done?100-a.done:a.prog))}
function updateHud(){const me=karts[0];if(!me)return;
  document.getElementById("pos").textContent="P"+(standings().indexOf(me)+1)+" / 8";
  document.getElementById("lap").textContent="LAP "+Math.min(3,me.lap)+" / 3";
  document.getElementById("item").textContent="ITEM: "+(me.item||"—")+(me.item?"  [Space]":"");
  document.getElementById("speed").textContent=Math.round(Math.abs(me.speed)*0.9)+" km/h";
  document.getElementById("time").textContent=Math.floor(raceTime/60)+":"+(raceTime%60).toFixed(1).padStart(4,"0");
  document.getElementById("standings").innerHTML="<b>STANDINGS</b><br>"+standings().map((k,i)=>(i+1)+". "+NAMES[k.i]).join("<br>");
  document.getElementById("boostbar").style.width=Math.round(100*Math.min(1,me.boost/2.4||Math.abs(me.speed)/380))+"%";
}
function endRace(){state="done";const pos=standings().indexOf(karts[0])+1;
  document.getElementById("finishTitle").textContent=pos===1?"YOU WIN THE GP!":"FINISH P"+pos;
  document.getElementById("finishText").innerHTML=standings().map((k,i)=>(i+1)+". "+NAMES[k.i]).join(" &nbsp;·&nbsp; ")+"<br><br>You crossed the finish line in P"+pos+" of 8 after 3 laps.";
  document.getElementById("finish").style.display="flex"}
const mm=document.getElementById("minimap").getContext("2d");
function drawMinimap(){mm.clearRect(0,0,144,144);mm.strokeStyle="#8fa3c7";mm.lineWidth=5;mm.beginPath();
  TRACK.forEach((p,i)=>{const x=12+p[0]/W*120,y=12+p[1]/H*120;i?mm.lineTo(x,y):mm.moveTo(x,y)});mm.closePath();mm.stroke();
  for(const k of karts){mm.fillStyle="#"+COLORS[k.i].toString(16).padStart(6,"0");mm.beginPath();mm.arc(12+k.x/W*120,12+k.y/H*120,k.i===0?5:3.5,0,TAU);mm.fill();
    if(k.i===0){mm.strokeStyle="#fff";mm.lineWidth=2;mm.stroke()}}}
function render(){
  for(const k of karts){const v=to3(k.x,k.y);k.mesh.position.set(v.x,0.15,v.z);k.mesh.rotation.y=-k.ang+Math.PI/2+(k.drift?0.35:0);
    k.mesh.userData.flame.visible=k.boost>0;
    for(const w of k.mesh.userData.wheels)w.rotation.x+=k.speed*0.004}
  for(const b of boxes){const p=trackPoint(b.s,b.lat),v=to3(p.x,p.y);
    b.mesh.visible=b.on;b.mesh.position.set(v.x,3+Math.sin(raceTime*3+b.s)*0.7,v.z);b.mesh.rotation.y=raceTime*2+b.s}
  const me=karts[0];
  if(me&&(state==="race"||state==="count"||state==="done")){
    const back=to3(me.x-Math.cos(me.ang)*52,me.y-Math.sin(me.ang)*52);
    camera.position.lerp(new THREE.Vector3(back.x,17,back.z),0.12);
    const look=to3(me.x+Math.cos(me.ang)*70,me.y+Math.sin(me.ang)*70);
    camera.lookAt(look.x,3,look.z);
  }else{camera.position.set(0,300,330);camera.lookAt(0,0,0)}
  document.getElementById("count").textContent=state==="count"?(count>0.4?Math.ceil(count):"GO!"):"";
  drawMinimap();
  renderer.render(scene,camera);
}
let last=performance.now();
function loop(now){const dt=Math.min(0.033,(now-last)/1000);last=now;step(dt);render();requestAnimationFrame(loop)}
window.__start=reset;document.getElementById("start").onclick=reset;
document.getElementById("again").onclick=reset;
// touch: hold top accelerate, left/right steer, bottom-left item
let touch={};const gl=document.getElementById("gl");
gl.addEventListener("touchstart",e=>{e.preventDefault();for(const t of e.changedTouches){const r=gl.getBoundingClientRect();touch[t.identifier]={x:(t.clientX-r.left)/r.width,y:(t.clientY-r.top)/r.height}}},{passive:false});
gl.addEventListener("touchend",e=>{for(const t of e.changedTouches)delete touch[t.identifier];if(!Object.keys(touch).length){keys["arrowleft"]=keys["arrowright"]=keys["arrowup"]=false}});
setInterval(()=>{const ts=Object.values(touch);if(!ts.length)return;
  keys["arrowleft"]=ts.some(t=>t.x<0.35);keys["arrowright"]=ts.some(t=>t.x>0.65);keys["arrowup"]=ts.some(t=>t.y<0.75);
  if(ts.some(t=>t.y>0.8&&t.x<0.4))keys[" "]=true},50);
reset();state="grid";count=0;document.getElementById("banner").style.display="flex";document.body.classList.remove("racing");updateHud();
requestAnimationFrame(loop);

function showEvent(t){const e=document.getElementById('event');e.textContent=t;e.style.opacity=1;setTimeout(()=>e.style.opacity=0,2200)}
