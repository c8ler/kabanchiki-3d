import {DrivingAudio} from '../driving-audio.js?v=260';
import * as THREE from '../../vendor/three/three.module.min.js';
import {removeSceneObject,removeSceneObjects} from '../scene-resources.js?v=231';

import {garageSite} from '../village-content.js?v=254';

const cars={
 coupe:{name:'Купе «Искра»',color:0xe75d39,width:1.75,length:3.55,roof:.48,speed:32,power:15,grip:1.55},
 pickup:{name:'Пикап «Бурлак»',color:0x537980,width:2.05,length:4.7,roof:.8,speed:24,power:10,grip:1.65},
 rally:{name:'Ралли «Ветер»',color:0x5ca556,width:1.85,length:3.9,roof:.65,speed:29,power:17,grip:1.95}
};
const sessions=new WeakMap();
const courses={
 track:{width:3.7,points:[[34,0],[34,17],[28,30],[10,32],[-4,17],[-17,28],[-34,23],[-38,8],[-23,2],[-31,-12],[-27,-29],[-8,-34],[13,-32],[34,-23]]},
 rallyTrack:{width:3.15,points:[[31,0],[35,14],[26,24],[14,15],[7,31],[-17,35],[-34,20],[-38,1],[-24,-8],[-36,-22],[-18,-34],[-4,-23],[5,-33],[26,-31],[31,-16]]},
};
const regionName={village:'Деревня',track:'Асфальтовая трасса',rallyTrack:'Грунтовое ралли',city:'Город'};
const material=color=>new THREE.MeshLambertMaterial({color});

function box(parent,mat,x,y,z,w,h,d){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
 mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}

function makeCar(spec,key){
 const g=new THREE.Group(),paint=material(spec.color),rubber=material(0x191c21),metal=material(0x858d95);
 const glass=new THREE.MeshPhongMaterial({color:0x243b51,shininess:85}),white=material(0xffefd0),red=material(0xf33430),w=spec.width,l=spec.length;
 box(g,rubber,0,.33,0,w,.24,l);
 box(g,paint,0,.64,0,w,.46,l);
 box(g,glass,0,.90+spec.roof*.5,key==='pickup'?.28:-.20,w*.78,spec.roof,l*(key==='pickup'?.39:.49));
 box(g,paint,0,.91+spec.roof,key==='pickup'?.28:-.20,w*.8,.12,l*(key==='pickup'?.40:.48));
 for(const side of [-1,1]){
  box(g,white,side*w*.32,.68,l/2,.37,.20,.06);
  box(g,red,side*w*.35,.64,-l/2,.25,.17,.06);
  box(g,paint,side*w*.49,1.02,.29,.19,.12,.30);
  box(g,metal,side*w*.503,.76,-.22,.025,.055,.16);
 }
 for(const end of [-1,1])box(g,metal,0,.39,end*l*.5,w*.9,.14,.13);
 box(g,rubber,0,.56,l*.505,w*.37,.16,.07);
 if(key==='pickup'){
  box(g,rubber,0,.9,-l*.30,w*.86,.10,l*.30);
  for(const side of [-1,1])box(g,paint,side*w*.43,1.0,-l*.30,.15,.25,l*.34);
 }
 if(key==='rally'){
  for(const side of [-1,1])box(g,rubber,side*.44,1.0,-l*.43,.08,.28,.10);
  box(g,paint,0,1.17,-l*.43,w*.85,.09,.38);
  box(g,white,0,.89,l*.32,.21,.03,l*.31);
 }
 const wheels=[];
 for(const side of [-1,1])for(const end of [-1,1]){
  const pivot=new THREE.Group();pivot.position.set(side*w*.48,.33,end*l*.31);g.add(pivot);
  const axle=new THREE.Group();pivot.add(axle);
  for(const [radius,depth,mat,x] of [[.33,.26,rubber,0],[.19,.035,metal,side*.14]]){
   const wheel=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,depth,14),mat);
   wheel.rotation.z=Math.PI/2;wheel.position.x=x;axle.add(wheel);
  }
  wheels.push({pivot,axle,front:end===1});
 }
 return {g,wheels};
}

export function decorateGarage(root,position){
 for(const [i,[key,spec]] of Object.entries(cars).entries()){
  const {g}=makeCar(spec,key);
  g.position.set(position.x+(i-1)*2.85,position.y+.16,position.z);
  root.add(g);
 }
}

export function updateGarage(runtime,village){
 const near=village&&runtime.started&&!runtime.paused&&!runtime.cinematicRunning&&!runtime.endShown&&
  Math.hypot(runtime.boy.position.x-garageSite.x,runtime.boy.position.z-(garageSite.z+2.6))<5;
 runtime.$('garageAction').hidden=!near;
}

function makeDrivingMap(kind){
 const scene=new THREE.Scene();
 scene.background=new THREE.Color(kind==='city'?0xaad0e2:0xb6d8e6);
 scene.fog=new THREE.Fog(scene.background,74,155);
 scene.add(new THREE.HemisphereLight(0xfff1de,0x617c77,2.1));
 const sunlight=new THREE.DirectionalLight(0xffefd0,2);sunlight.position.set(-15,35,20);scene.add(sunlight);
 const grass=material(kind==='city'?0x899a80:0x78a453),asphalt=material(0x3f454b),line=material(0xf6e2b2),curb=material(0xadb4b5);
 box(scene,grass,0,-.12,0,180,.2,180);
 const blocks=[];
 const obstacle=(mat,x,z,w,d,h)=>{
  box(scene,mat,x,h/2,z,w,h,d);
  blocks.push({x,z,w,d});
 };
 const course=courses[kind];
 let samples=null;
 if(course){
  const curve=new THREE.CatmullRomCurve3(course.points.map(([x,z])=>new THREE.Vector3(x,0,z)),true);
  const count=192,positions=[],indices=[];
  samples=curve.getSpacedPoints(count).slice(0,count);
  const edge=material(kind==='track'?0xce493e:0xe9ae58);
  if(kind==='rallyTrack')asphalt.color.set(0xa47b50);
  for(let i=0;i<=count;i++){
   const point=samples[i%count],prev=samples[(i+count-1)%count],next=samples[(i+1)%count];
   const dx=next.x-prev.x,dz=next.z-prev.z,length=Math.hypot(dx,dz);
   const nx=dz/length,nz=-dx/length;
   for(const side of [-1,1])positions.push(point.x+nx*course.width*side,.025,point.z+nz*course.width*side);
   if(i===count)continue;
   const j=i*2;indices.push(j,j+2,j+1,j+1,j+2,j+3);
   if(i%2===0){
    for(const side of [-1,1]){
     const kerb=box(scene,i%4?edge:line,point.x+nx*course.width*side,.067,point.z+nz*course.width*side,.25,.10,1.5);
     kerb.rotation.y=Math.atan2(dx,dz);
    }
   }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  asphalt.side=THREE.DoubleSide;scene.add(new THREE.Mesh(geo,asphalt));
  const first=samples[0],next=samples[1];
  const heading=Math.atan2(next.x-first.x,next.z-first.z);
  const nx=Math.cos(heading),nz=-Math.sin(heading);
  const gantry=material(0x454954);
  for(const side of [-1,1])obstacle(gantry,first.x+nx*(course.width+.85)*side,first.z+nz*(course.width+.85)*side,.4,.4,3.8);
  const beam=box(scene,gantry,first.x,3.8,first.z,2*course.width+1.8,.46,.54);
  beam.rotation.y=heading;
  for(let i=0;i<10;i++){
   const offset=((i+.5)/10-.5)*course.width*2;
   const stripe=box(scene,i%2?line:curb,first.x+offset*nx,.056,first.z+offset*nz,course.width*.20,.05,.65);
   stripe.rotation.y=heading;
  }
  if(kind==='track')for(let i=0;i<4;i++)box(scene,curb,16,1+i*.36,5+i*.6,14,.32,.6);
  else for(const [x,z] of [[-12,8],[1,9],[14,-14],[-18,-17]])obstacle(curb,x,z,2.6,2.2,1.3);
 }else{
  const coordinates=[-40,-20,0,20,40],buildings=[0xb68b71,0x758ba3,0xc3b7a0,0x8e9b91].map(material),window=material(0xc3dce2);
  for(const coord of coordinates){
   box(scene,asphalt,coord,.011,0,7,.05,110);
   box(scene,asphalt,0,.012,coord,110,.05,7);
   for(let i=-48;i<=48;i+=4){
    if(coordinates.some(c=>Math.abs(c-i)<4))continue;
    box(scene,line,coord,.043,i,.10,.01,1.5);
    box(scene,line,i,.044,coord,1.5,.01,.10);
   }
  }
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
   const x=-30+col*20,z=-30+row*20,h=4+(row*7+col*5)%9;
   box(scene,curb,x,.02,z,12,.14,12);
   if(row===1&&col===1){
    const pool=material(0x539dba),trunk=material(0x67533f),leaves=material(0x517e46);
    obstacle(curb,x,z,4.4,4.4,.26);
    box(scene,pool,x,.28,z,3.9,.05,3.9);
    box(scene,curb,x,.72,z,.46,.95,.46);
    for(const dx of [-4,4])for(const dz of [-4,4]){
     obstacle(trunk,x+dx,z+dz,.42,.42,2.1);
     box(scene,leaves,x+dx,2.6,z+dz,1.94,1.66,1.81);
    }
    continue;
   }
   obstacle(buildings[(row+col)%4],x,z,8,8,h);
   for(let y=1.4;y<h-.5;y+=1.75)for(const offset of [-2.4,0,2.4]){
    box(scene,window,x+offset,y,z+4.015,1.25,.78,.065);
    box(scene,window,x-4.015,y,z+offset,.065,.78,1.25);
   }
  }
 }
 return {scene,blocks,samples,width:course?.width};
}

function changeRegion(runtime,state,region){
 state.car.g.removeFromParent();
 // The car is reused across maps. Only release the terrain and scenery.
 if(state.map)removeSceneObjects(state.map.scene,state.map.scene.children);
 state.region=region;
 for(const button of runtime.$('drivingHud').querySelectorAll('[data-region]')){
  button.setAttribute('aria-pressed',String(button.dataset.region===region));
 }
 state.map=region==='village'?null:makeDrivingMap(region);
 const scene=state.map?.scene??runtime.scene;
 scene.add(state.car.g);
 const first=state.map?.samples?.[0],next=state.map?.samples?.[1];
 const x=region==='village'?garageSite.x:first?.x??0;
 const z=region==='village'?garageSite.z+7:first?.z??-43;
 state.yaw=first?Math.atan2(next.x-first.x,next.z-first.z):0;
 state.speed=0;state.last=null;
 state.car.g.position.set(x,state.map?0:runtime.terrainHeightAt(x,z),z);
 state.car.g.rotation.set(0,state.yaw,0);
 state.camera.position.set(x-Math.sin(state.yaw)*8,5,z-Math.cos(state.yaw)*8);
 state.laps=0;state.checkpoint=0;state.lapStarted=null;state.bestLap=Infinity;
}

function yieldVillageTraffic(runtime,position,heading,speed,dt){
 const direction=Math.sign(speed),dx=Math.sin(heading)*direction,dz=Math.cos(heading)*direction;
 const actors=[...runtime.craftWorld.items,...runtime.natureFauna.items].filter(item=>item.level===runtime.level&&item.living&&item.g.visible&&!item.familySleeping);
 const companions=[...runtime.friends,runtime.friend].filter(item=>item?.g.visible);
 if(Math.abs(speed)<.4)return [...actors,...companions];
 const reach=Math.min(15,5+Math.abs(speed)*.45);
 for(const actor of new Set([...actors,...companions])){
  const p=actor.g.position,rx=p.x-position.x,rz=p.z-position.z;
  if(Math.hypot(rx,rz)>reach||Math.abs(p.y-position.y)>1.6)continue;
  const forward=rx*dx+rz*dz,side=rx*dz-rz*dx;
  if(forward<-2.5||Math.abs(side)>3.8)continue;
  const sign=side<0?-1:1;
  for(const escape of [sign,-sign]){
   const step=dt*3.6,x=p.x+dz*escape*step+dx*step*.18,z=p.z-dx*escape*step+dz*step*.18;
   const y=runtime.terrainHeightAt(x,z);
   if(Math.abs(x)>42||Math.abs(z)>42||runtime.craftWorld.blocked(x,z,y,.27,1.35)||
      runtime.circleHitsTreeGeometry(x,z,.27)||runtime.rockPositions.some(([, , ,rock])=>rock?.visible&&runtime.rockFootprintHit(rock,x,z,.27,false)))continue;
   actor.g.rotation.y=Math.atan2(x-p.x,z-p.z);
   p.set(x,y,z);
   const person=actor.resident&&actor.g.children[0]?.children[0];
   if(person){
    const stride=Math.sin(performance.now()*.017)*.42;
    for(const [i,factor] of [[0,1],[1,-1]])if(person.children[i])person.children[i].rotation.x=stride*factor;
   }
   break;
  }
 }
 return [...actors,...companions];
}

function stop(runtime){
 const state=sessions.get(runtime);
 if(!state)return;
 state.audio?.stop();
 const scene=state.map?.scene??runtime.scene;
 removeSceneObject(scene,state.car.g);
 if(state.map)removeSceneObjects(scene,scene.children);
 sessions.delete(runtime);
 document.body.classList.remove('driving');
 runtime.$('drivingHud').hidden=true;
 runtime.boy.visible=state.boyVisible;
 runtime.clearInput();runtime.setPause(false);
}

export function installDriving(runtime){
 const dialog=runtime.$('garageDialog'),select=runtime.$('garageCar');
 for(const [id,spec] of Object.entries(cars))select.add(new Option(spec.name,id));
 const keys=new Set();
 const garageAction=runtime.$('garageAction');
 garageAction.textContent=runtime.mobile?'Гараж':'Гараж · E';
 const updateDescription=()=>{
  const spec=cars[select.value];
  runtime.$('garageSpec').textContent=spec===cars.coupe?'Быстрое купе для асфальта.':spec===cars.pickup?'Пикап с открытым кузовом. Лучше держится на грунте.':'Раллийная машина с быстрым разгоном и цепкими шинами.';
 };
 select.onchange=updateDescription;updateDescription();
 garageAction.onclick=()=>{
  runtime.setPause(true);
  runtime.$('pauseMenu').style.display='none';
  runtime.$('garageAction').hidden=true;
  dialog.showModal();
 };
 dialog.addEventListener('close',()=>{if(!sessions.has(runtime))runtime.setPause(false)});
 runtime.$('garageStart').onclick=()=>{
  const spec=cars[select.value];
  const state={spec,car:makeCar(spec,select.value),camera:new THREE.PerspectiveCamera(56,1,.1,180),boyVisible:runtime.boy.visible,keys};
  try{state.audio=new DrivingAudio(runtime)}catch{}
  keys.clear();sessions.set(runtime,state);runtime.clearInput();
  runtime.boy.visible=false;
  document.body.classList.add('driving');
  changeRegion(runtime,state,'village');
  dialog.close();runtime.$('garageAction').hidden=true;runtime.$('drivingHud').hidden=false;
 };
 runtime.$('driveExit').onclick=()=>stop(runtime);
 const horn=()=>{if(sessions.has(runtime))runtime.softEffectTone(248,.24,'triangle',.07,0,215);};
 runtime.$('driveHorn').onclick=horn;
 for(const button of runtime.$('drivingHud').querySelectorAll('[data-region]')){
  button.onclick=()=>{const state=sessions.get(runtime);if(state&&state.region!==button.dataset.region){keys.clear();changeRegion(runtime,state,button.dataset.region);}};
 }
 const keyMap={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'brake'};
 document.addEventListener('keydown',event=>{
  if(!sessions.has(runtime)){
   if(event.code==='KeyE'&&!event.repeat&&!garageAction.hidden&&!runtime.paused&&!runtime.cinematicRunning){
    event.preventDefault();event.stopImmediatePropagation();garageAction.click();
   }
   return;
  }
  if(event.code==='Escape'){event.preventDefault();event.stopImmediatePropagation();stop(runtime);return;}
  if(event.code==='KeyH'&&!event.repeat){event.preventDefault();event.stopImmediatePropagation();horn();return;}
  if(keyMap[event.code]){event.preventDefault();event.stopImmediatePropagation();keys.add(keyMap[event.code]);}
 },true);
 document.addEventListener('keyup',event=>{
  if(sessions.has(runtime)&&keyMap[event.code])keys.delete(keyMap[event.code]);
 },true);
 for(const button of runtime.$('drivingHud').querySelectorAll('[data-drive]')){
  const release=()=>keys.delete(button.dataset.drive);
  button.onpointerdown=event=>{
   event.preventDefault();button.setPointerCapture(event.pointerId);keys.add(button.dataset.drive);
  };
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=release;
 }
 addEventListener('blur',()=>keys.clear());
}

export function renderDriving(runtime,now){
 const s=sessions.get(runtime);
 if(!s)return false;
 const dt=s.last===null?0:Math.min(.045,(now-s.last)/1000);
 s.last=now;
 const {g,wheels}=s.car,p=g.position,{spec,keys}=s;
 const pedal=Number(keys.has('up'))-Number(keys.has('down'));
 const steer=Number(keys.has('left'))-Number(keys.has('right'));
 const samples=s.map?.samples;
 let sample=0,dist2=Infinity;
 if(samples)for(let i=0;i<samples.length;i++){
  const point=samples[i],distance=(p.x-point.x)**2+(p.z-point.z)**2;
  if(distance<dist2){sample=i;dist2=distance;}
 }
 const onCourse=samples&&dist2<s.map.width**2;
 const loose=s.region==='village'||s.region==='rallyTrack'||samples&&!onCourse;
 const speedLimit=spec.speed*(loose?(spec===cars.pickup?.83:.66):1);
 s.speed=THREE.MathUtils.clamp(s.speed+pedal*spec.power*dt,-8,speedLimit);
 s.speed*=Math.exp(-dt*(keys.has('brake')?8:pedal?.25:1.15));
 s.yaw+=steer*spec.grip*dt*THREE.MathUtils.clamp(s.speed/5,-1,1)*(keys.has('brake')?1.32:1);
 const dx=Math.sin(s.yaw),dz=Math.cos(s.yaw),x=p.x+dx*s.speed*dt,z=p.z+dz*s.speed*dt;
 const y=s.map?0:runtime.terrainHeightAt(x,z);
 const extent=s.map?56:42;
 const actors=s.map?[]:yieldVillageTraffic(runtime,p,s.yaw,s.speed,dt);
 const blocked=(xx,zz)=>s.map?s.map.blocks.some(b=>Math.abs(xx-b.x)<b.w/2+.92&&Math.abs(zz-b.z)<b.d/2+.92):
  actors.some(actor=>Math.abs(actor.g.position.y-y)<1.6&&Math.hypot(actor.g.position.x-xx,actor.g.position.z-zz)<1.28)||runtime.craftWorld.blocked(xx,zz,y,.92,1.45)||runtime.circleHitsTreeGeometry(xx,zz,.92)||runtime.rockPositions.some(([, , ,m])=>m?.visible&&runtime.rockFootprintHit(m,xx,zz,.92,false));
 if(Math.abs(x)<extent&&Math.abs(z)<extent&&
   [0,-spec.length*.33,spec.length*.33].every(offset=>!blocked(x+dx*offset,z+dz*offset))){
  p.set(x,y,z);
 }else{
  s.audio?.bump(Math.abs(s.speed));
  s.speed*=-.23;
 }
 s.audio?.update(s.speed,pedal,steer,loose,keys.has('brake'));
 g.rotation.y=s.yaw;
 for(const {pivot,axle,front} of wheels){
  if(front)pivot.rotation.y=steer*.36;
  axle.rotation.x+=s.speed*dt/.33;
 }
 if(onCourse){
  const sector=Math.floor(sample*8/samples.length);
  if(sector===0&&s.lapStarted===null)s.lapStarted=now;
  if(s.lapStarted!==null&&sector===(s.checkpoint+1)%8){
   s.checkpoint=sector;
   if(sector===0){
    s.laps++;
    s.bestLap=Math.min(s.bestLap,now-s.lapStarted);
    s.lapStarted=now;
   }
  }
 }
 const timing=samples?' · Круги: '+s.laps+(Number.isFinite(s.bestLap)?' · Лучший: '+(s.bestLap/1000).toFixed(1)+' с':''):'';
 const status=regionName[s.region]+' · '+Math.round(Math.abs(s.speed)*3.6)+' км/ч'+timing;
 const output=runtime.$('driveStatus');
 if(output.value!==status)output.value=status;
 const camera=s.camera,goal=new THREE.Vector3(p.x-dx*7.6,p.y+4.4,p.z-dz*7.6);
 camera.aspect=runtime.camera.aspect;camera.updateProjectionMatrix();
 camera.position.lerp(goal,1-Math.exp(-dt*7));
 camera.lookAt(p.x+dx*2,p.y+.9,p.z+dz*2);
 runtime.renderer.render(s.map?.scene??runtime.scene,camera);
 return true;
}
