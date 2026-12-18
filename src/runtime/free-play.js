import {gridPathSearch} from '../navigation.js?v=222';
import {decorateGarage,updateGarage} from './driving.js?v=255';
import {garageSite,villageHouses,villageHouseContains,villageTreeSites,villageTimes,villageMeals,villageOutfits,villageResidents,villagePond,villagePondRadius,villageFloorHeight,villageStoveX,villageStoveZ,villageTrailDistance,villageTrailContains} from '../village-content.js?v=254';
import {removeSceneObject} from '../scene-resources.js?v=231';
import * as THREE from '../../vendor/three/three.module.min.js';

export const VILLAGE_LEVEL = 8;
const sessions = new WeakMap();
const seasons = ['summer','autumn','winter','spring'];
const weatherStages = {clear:0,rain:2,storm:3,fog:0,snow:1};
const villageTimeHours={dawn:6,day:12,evening:18,night:22};
const hourSeconds=60;
const movementKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const actionNames = {bed:'Лечь спать',chair:'Сесть',table:'Поесть за столом',bath:'Принять ванну',toilet:'Сходить в туалет',bathSink:'Помыть руки',bathroomDoor:'Открыть дверь'};

export function freePlay(runtime) {
 return sessions.get(runtime);
}

export function inFreeVillage(runtime) {
 return runtime.level === VILLAGE_LEVEL && !!freePlay(runtime);
}

export function syncFreePlayMenu(runtime) {
 const unlocked = runtime.campaignProgress.completed;
 const button = runtime.$('startFree');
 button.disabled = !unlocked;
 runtime.$('freeLock').hidden = unlocked;
 runtime.$('endFree').hidden = !unlocked || !runtime.win || !!freePlay(runtime);
 runtime.$('villageClimate').hidden = !inFreeVillage(runtime);
 runtime.$('restart').hidden = !!freePlay(runtime);
 const creative=!!freePlay(runtime)&&!freePlay(runtime).prologue;
 runtime.$('freeTools').hidden = !creative;
 runtime.$('freeMaps').hidden = !creative;
 runtime.$('leaveFree').hidden = !freePlay(runtime);
}

export function startFreePlay(runtime, viaCheat = false, prologue = false) {
 if (freePlay(runtime)) return true;
 if ((!prologue && !viaCheat && !runtime.campaignProgress.completed) || runtime.cinematicRunning) return false;
 if (runtime.dreamVisit?.active) runtime.wakeFromDream();
 sessions.set(runtime,{prologue,packed:false,weather:'clear',season:'summer',time:'day',hour:12,nextHourAt:hourSeconds,hoursUntilWeather:3,watchDue:false,watchStart:null,nightCheck:20,rest:null,bombs:0,shirt:runtime.boy.children[2].material,trousers:runtime.boy.children[0].material});
 runtime.resetCheatMode();
 runtime.resetNature();
 runtime.resetMonsters();
 runtime.resetSpiders();
 runtime.craftWorld.clear();
 runtime.closeSecretMenu(false);
 runtime.clearInput();
 for (const id of ['intro','endScreen','difficultyScreen','pauseMenu','familyPopup','statsScreen']) runtime.$(id).style.display='none';
 runtime.started=true;
 runtime.win=runtime.endShown=runtime.deathSceneActive=runtime.deathSceneFinished=false;
 runtime.life=runtime.diffCfg().playerHP;
 runtime.score=runtime.totalTime=runtime.familyFound=0;
 runtime.statsData={fed:0,forage:0,berries:0,damage:0,family:0,minions:0,bossHits:0};
 if(!prologue)runtime.enterCheatMode();
 runtime.loadLevel(VILLAGE_LEVEL);
 runtime.setPause(false);
 if(viaCheat)runtime.notice('Свободный режим открыт. Текущее прохождение истории завершено.');
 syncFreePlayMenu(runtime);
 return true;
}

export function switchFreeRainbow(runtime, enabled) {
 const session=freePlay(runtime);
 if(!session)return false;
 if(session.rainbow){
  removeSceneObject(runtime.scene,session.rainbow);
  session.rainbow=null;
 }
 if(!enabled)return false;
 const rainbow=new THREE.Group();
 const bands=[0xf66b64,0xffa45f,0xffdd70,0x88d884,0x66c9ef,0x8592f1,0xc389ea];
 for(const [i,color] of bands.entries()){
  const band=new THREE.Mesh(new THREE.TorusGeometry(9.8-i*.48,.24,7,48,Math.PI),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide}));
  rainbow.add(band);
 }
 const p=runtime.boy.position;
 const x=p.x+Math.sin(runtime.yaw)*24,z=p.z+Math.cos(runtime.yaw)*24;
 rainbow.position.set(x,Math.max(runtime.terrainHeightAt(x,z),p.y)+2.4,z);
 rainbow.rotation.y=runtime.yaw;
 session.rainbow=rainbow;
 runtime.scene.add(rainbow);
 return true;
}

export function clearFreePlay(runtime) {
 if (!freePlay(runtime)) return false;
 const session=freePlay(runtime);
 leaveVillageRest(runtime);
 closeVillagePanel(runtime);
 if(session.landscape)removeSceneObject(runtime.scene,session.landscape);
 if(session.watch)session.watch.removeFromParent();
 switchFreeRainbow(runtime,false);
 runtime.boy.children[2].material=session.shirt;
 for(const i of [0,1])runtime.boy.children[i].material=session.trousers;
 for(const key of runtime.adventureCollected)if(key.startsWith('village-bomb-'))runtime.adventureCollected.delete(key);
 for (const item of [...runtime.craftWorld.items]) if (item.villageFixture || item.level === VILLAGE_LEVEL) runtime.craftWorld.remove(item);
 sessions.delete(runtime);
 syncFreePlayMenu(runtime);
 return true;
}

export function leaveFreePlay(runtime) {
 if (!clearFreePlay(runtime)) return false;
 runtime.resetCheatMode();
 runtime.closeSecretMenu(false);
 runtime.craftUnlocked=runtime.homeUnlocked=false;
 runtime.resetNewRun(false);
 runtime.clearInput();
 runtime.stopMusic();
 runtime.leaveSandbox();
 runtime.started=false;
 runtime.win=runtime.endShown=false;
 runtime.life=runtime.diffCfg().playerHP;
 runtime.paused=false;
 for (const id of ['pauseMenu','endScreen','difficultyScreen']) runtime.$(id).style.display='none';
 runtime.$('pauseBtn').textContent='☰';
 runtime.loadLevel(1);
 runtime.$('intro').style.display='flex';
 syncFreePlayMenu(runtime);
 runtime.$('start').focus({preventScroll:true});
 return true;
}

export function loadFreeVillage(runtime) {
 const session=freePlay(runtime);
 if (!session) return false;
 // Reuse the sandbox transition to clear campaign actors and scenery.
 runtime.enterSandbox();
 runtime.leaveSandbox();
 runtime.level=VILLAGE_LEVEL;
 runtime.levelTime=0;
 session.nightCheck=20;
 session.nextHourAt=hourSeconds;
 session.watchDue=true;
 session.watchStart=null;
 runtime.opening=null;
 runtime.locationExit=null;
 runtime.currentSeason=session.season;
 runtime.craftWorld.visible(VILLAGE_LEVEL);
 runtime.roadSurface.visible=runtime.roadEdge.visible=false;
 runtime.seasonVisual.visible=true;
 runtime.rebuildWorldSurface();
 runtime.boy.position.set(0,runtime.terrainHeightAt(0,19),19);
 runtime.boy.rotation.set(0,Math.PI,0);
 runtime.py=runtime.vy=0;
 runtime.yaw=Math.PI;
 if (runtime.friend) {
  runtime.friend.g.position.set(2,0,20);
  runtime.settleBoarOnGround(runtime.friend);
 }
 if (!session.landscape)buildVillage(runtime,session);
 session.landscape.visible=true;
 if(!session.watch)session.watch=makeVillageWatch(runtime);
 session.watch.visible=true;
 syncVillageClock(runtime,session);
 runtime.worldEpoch++;
 runtime.wallCacheEpoch=-1;
 runtime.applySeason();
 if(session.prologue){
  runtime.craftUnlocked=runtime.homeUnlocked=false;
  Object.assign(runtime.adventureInventory,{wood:0,wool:0,bombs:0,backpack:false});
  runtime.food=runtime.foodCapacity();
  runtime.invuln=999;
 }else{
  runtime.refillCreative();
  runtime.adventureInventory.bombs=session.bombs;
  stockVillageFinds(runtime);
 }
 runtime.$('freeSeason').value=session.season;
 runtime.$('freeWeather').value=session.weather;
 runtime.$('freeTime').value=session.time;
 runtime.updateWeather(0,performance.now());
 syncFreePlayMenu(runtime);
 runtime.hud();
 runtime.notice(session.prologue?'Погуляй по деревне. Когда захочешь на пикник, подойди к корзине у дорожки.':'🏘️ Жилая деревня. Зайди в дом и нажми E рядом с мебелью.');
 return true;
}

function buildVillage(runtime,session) {
 const place=(kind,x,z,rotation=0,height=0,design={})=>{
  if(kind==='flower'&&(villageTrailContains(x,z,.4)||villageHouseContains(x,z,.4)))return null;
  if(kind==='villageTree'&&(villageTrailContains(x,z,1.9)||villageHouseContains(x,z,.8)))return null;
  const y=runtime.terrainHeightAt(x,z)+height;
  return runtime.craftWorld.create(kind,x,y,z,VILLAGE_LEVEL,rotation,false,true,design);
 };
 for (const [i,design] of villageHouses.entries()) {
  const {x,z,turn,upper,heat}=design,angle=turn*Math.PI/2;
  const floors=design.floors??(upper?2:1);
  const house=place('house',x,z,angle,0,design);
  const position=(dx,dz)=>house.g.localToWorld(new THREE.Vector3(dx,0,dz));
  const inside=(kind,dx,dz,rot=0,floor=.16)=>{
   const p=position(dx,dz);
   return runtime.craftWorld.create(kind,p.x,p.y+floor,p.z,VILLAGE_LEVEL,angle+rot,false,true);
  };
  if(design.corridor){
   inside('standingLamp',1.8,1.6);
   session.familyHouse=house;
   session.familyBeds=[
    inside('bed',-4.13,-3.82),inside('bed',-2.31,-3.82),
    inside('bed',-4.13,3.82,Math.PI),inside('bed',-2.31,3.82,Math.PI)
   ];
   inside('bathroomDoor',1.35,-2.21,Math.PI/2);
   inside('bath',4.56,-3.80);
   inside('toilet',2.48,-4.65);
   inside('bathSink',4.75,-1.65,Math.PI);
   inside('standingLamp',2.04,-4.83);
   inside('wardrobe',-4.82,-2.0,Math.PI/2);
   inside('table',3.65,2.8);
   inside('chair',3.55,3.98,Math.PI);
   inside('fridge',4.70,-.48,-Math.PI/2);

   continue;
  }
  if(i%2===0&&floors<3)inside('bed',-.98,-.84);
  else if(floors<3){
   inside('table',-1.10,-.97);
   inside('chair',-1.12,.28,Math.PI);
  }
  if(heat)inside('stove',villageStoveX(design),villageStoveZ);
  else inside('fridge',upper?0:1.32,-1.43);
  const wardrobeWallX=(design.width??4.8)/2-.57;
  for(let floor=1;floor<floors;floor++){
   const height=villageFloorHeight(floor);
   inside('bed',floors===3?-2.4:-1.14,-.83,0,height);
   inside('wardrobe',-wardrobeWallX,1.35,Math.PI/2,height);
   inside('standingLamp',-.09,-.22,0,height);
  }
  if(floors===1){
   inside('wardrobe',wardrobeWallX,1,-Math.PI/2);
   inside('standingLamp',-1.41,1.45,0);
  }
  if(floors===3){
   inside('table',-2.65,-1.2);
   inside('chair',-2.65,.18,Math.PI);
   inside('fridge',1.07,-2.16);
  }
  const flower=position(-2.2,3.35);
  place('flower',flower.x,flower.z);
 }
 for (const resident of villageResidents) {
  const actor=place('human',resident.x,resident.z,0,0,{role:resident.role});
  actor.resident=resident;
  actor.familyBed=session.familyBeds[resident.role];
 }
 for (const [x,z] of [[-2,7],[6,10]]) place('cat',x,z);
 for (const [x,z] of [[1,6],[9,9]]) place('dog',x,z);
 for (const x of [-4,4]) {
  place('table',x,12);
  place('chair',x,13.2,Math.PI);
  place('flower',x+.6,10.6);
 }
 for(const [x,z] of villageTreeSites){
  place('villageTree',x,z,(x+z)*.12);
  place('flower',x+.9,z+.66);
 }
 for(let i=0;i<34;i++){
  const a=i*2.39996,x=Math.sin(a)*(5+i%4*1.6),z=-25+Math.cos(a)*(3+i%5);
  if(villagePondRadius(x,z)>1.16)place('flower',x,z);
 }
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8,x=Math.cos(a)*villagePond.rx,z=villagePond.z+Math.sin(a)*villagePond.rz;
  place('reed',x,z,a);
 }
 if(session.prologue){
  const picnic=place('table',2.62,16.7);
  picnic.picnic=true;
  runtime.block(picnic.g,runtime.mats.wood,0,1.05,0,.75,.25,.48);
  runtime.block(picnic.g,runtime.mats.gold,-.27,1.28,0,.08,.24,.10);
  runtime.block(picnic.g,runtime.mats.gold,.27,1.28,0,.08,.24,.10);
  runtime.block(picnic.g,runtime.mats.gold,0,1.40,0,.62,.075,.10);
 }
 const garage=place('house',garageSite.x,garageSite.z,0,0,garageSite);
 buildVillageLandscape(runtime,session);
 decorateGarage(session.landscape,garage.g.position);
}

function buildVillageFence(runtime){
 const edge=43.6,sections=40,spacing=edge*2/sections;
 const fence=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),runtime.mats.wood,sections*12);
 const transform=new THREE.Object3D(),start=new THREE.Vector3(),end=new THREE.Vector3(),direction=new THREE.Vector3();
 const axis=new THREE.Vector3(1,0,0);
 let instance=0;
 for(let side=0;side<4;side++){
  const point=(index,target)=>{
   const along=-edge+index*spacing;
   const x=side===0?along:side===1?edge:side===2?-along:-edge;
   const z=side===0?-edge:side===1?along:side===2?edge:-along;
   return target.set(x,runtime.terrainHeightAt(x,z),z);
  };
  for(let i=0;i<sections;i++){
   point(i,start);
   point(i+1,end);
   transform.position.copy(start);
   transform.position.y+=.49;
   transform.scale.set(.19,1.14,.19);
   transform.quaternion.identity();
   transform.updateMatrix();
   fence.setMatrixAt(instance++,transform.matrix);
   direction.subVectors(end,start);
   const length=direction.length();
   transform.quaternion.setFromUnitVectors(axis,direction.normalize());
   transform.scale.set(length+.02,.13,.12);
   for(const height of [.41,.82]){
    transform.position.copy(start).lerp(end,.5);
    transform.position.y+=height;
    transform.updateMatrix();
    fence.setMatrixAt(instance++,transform.matrix);
   }
  }
 }
 fence.receiveShadow=true;
 return fence;
}

function buildVillageLandscape(runtime,session){
 const g=new THREE.Group(),water=new THREE.Mesh(
  new THREE.CircleGeometry(1,48).rotateX(-Math.PI/2).scale(villagePond.rx,1,villagePond.rz),
  new THREE.MeshPhongMaterial({color:0x4ab4a8,shininess:85,transparent:true,opacity:.52,depthWrite:false})
 );
 water.position.set(villagePond.x,villagePond.y+.022,villagePond.z);
 g.add(water);
 session.pond=water;
 const rippleMaterial=new THREE.MeshBasicMaterial({color:0xc2ece4,transparent:true,opacity:.44,depthWrite:false,side:THREE.DoubleSide});
 const ripples=[];
 for(const [x,z,r] of [[-3,-31,1.24],[3,-33,1.6],[.6,-29,.72]]){
  const ring=new THREE.Mesh(new THREE.RingGeometry(r,r+.031,40).rotateX(-Math.PI/2),rippleMaterial);
  ring.position.set(x,villagePond.y+.029,z);g.add(ring);ripples.push(ring);
 }
 session.ripples=ripples;
 const trail=new THREE.Mesh(buildVillageTrailGeometry(runtime),new THREE.MeshLambertMaterial({color:0xc5a581}));
 g.add(trail,buildVillageFence(runtime));
 runtime.scene.add(g);
 session.landscape=g;
}

function buildVillageTrailGeometry(runtime){
 const source=runtime.surfaceGeometry;
 const position=source.attributes.position;
 const {width,height,widthSegments,heightSegments}=source.parameters;
 const row=widthSegments+1;
 const renderedHeight=(x,z)=>{
  const u=(x+width/2)*widthSegments/width,v=(z+height/2)*heightSegments/height;
  const i=Math.floor(u),j=Math.floor(v),fx=u-i,fz=v-j;
  const a=position.getZ(j*row+i),b=position.getZ((j+1)*row+i),c=position.getZ((j+1)*row+i+1),d=position.getZ(j*row+i+1);
  return fx+fz<=1?a+(d-a)*fx+(b-a)*fz:c+(b-c)*(1-fx)+(d-c)*(1-fz);
 };
 const step=.25,span=86,cells=span/step,grid=[],vertices=[];
 for(let j=0;j<=cells;j++)for(let i=0;i<=cells;i++){
  const x=-span/2+i*step,z=-span/2+j*step;
  grid.push({x,z,d:villageTrailDistance(x,z)});
 }
 const draw=(a,b,c)=>{
  const corners=[a,b,c],shape=[];
  for(let i=0;i<3;i++){
   const p=corners[i],q=corners[(i+1)%3];
   if(p.d<=0)shape.push(p);
   if((p.d<=0)!==(q.d<=0)){
    const t=p.d/(p.d-q.d);
    shape.push({x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t});
   }
  }
  for(let i=1;i+1<shape.length;i++)for(const p of [shape[0],shape[i],shape[i+1]]){
   vertices.push(p.x,renderedHeight(p.x,p.z)+.037,p.z);
  }
 };
 for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){
  const k=j*(cells+1)+i,a=grid[k],b=grid[k+cells+1],c=grid[k+cells+2],d=grid[k+1];
  if(a.d>0&&b.d>0&&c.d>0&&d.d>0)continue;
  draw(a,b,d);
  draw(b,c,d);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 geometry.computeVertexNormals();
 return geometry;
}

function stockVillageFinds(runtime){
 for(const [i,[x,z]] of [[-25,24],[25,-24],[-11,-34]].entries()){
  const key='village-bomb-'+i;
  if(runtime.adventureCollected.has(key))continue;
  const g=runtime.bombModel(runtime.scene);
  g.position.set(x,runtime.terrainHeightAt(x,z)+.11,z);
  runtime.adventurePickups.push({g,kind:'bomb',key});
 }
}

export function changeFreeVillageClimate(runtime, changedControl) {
 if (!inFreeVillage(runtime)) return;
 const session=freePlay(runtime);
 const season=runtime.$('freeSeason').value;
 const weather=runtime.$('freeWeather').value,time=runtime.$('freeTime').value;
 if (!seasons.includes(season) || !Object.hasOwn(weatherStages,weather)||!Object.hasOwn(villageTimes,time)) return;
 if(session.season!==season){
  session.season=runtime.currentSeason=season;
  runtime.applySeason();
  runtime.refreshBlastSurface();
 }
 if(changedControl==='freeWeather'||session.weather!==weather)session.hoursUntilWeather=3;
 session.weather=weather;
 if(changedControl==='freeTime'||session.time!==time){
  session.hour=villageTimeHours[time];
  session.nextHourAt=runtime.levelTime+hourSeconds;
  session.watchDue=false;
  session.watchStart=null;
  setVillageTime(runtime,session,time);
  syncVillageClock(runtime,session);
 }
 runtime.weatherBaseSky=null;
 runtime.weatherStage=weatherStages[weather];
 runtime.puddleRain=0;
 runtime.updateWeather(0,performance.now());
 runtime.hud();
}

function makeVillageWatch(runtime){
 const wrist=new THREE.Group(),arm=runtime.boy.children[5];
 wrist.position.y=-.265;
 runtime.block(wrist,runtime.mats.black,0,0,0,.244,.09,.253);
 runtime.block(wrist,runtime.mats.gold,0,0,.139,.118,.115,.032);
 arm.add(wrist);
 return wrist;
}

function clockText(hour){
 return String(hour).padStart(2,'0')+':00';
}

function syncVillageClock(runtime,session){
 const time=clockText(session.hour);
 runtime.$('villageClock').value=time;
 runtime.$('villageHudClock').value='⌚ '+time;
}

function setVillageTime(runtime,session,time){
 if(session.time===time)return;
 session.time=time;
 runtime.$('freeTime').value=time;
 session.nightCheck=runtime.levelTime+20;
 if(time!=='night')for(const monster of [...runtime.monsterLife.items]){
  if(monster.villageNight)runtime.monsterLife.remove(monster);
 }
}

function villageMoving(runtime){
 return movementKeys.some(key=>runtime.keys[key])||Math.hypot(runtime.stick.x,runtime.stick.y)>.12||runtime.jump;
}

function updateVillageClock(runtime,session){
 if(runtime.levelTime>=session.nextHourAt){
  const elapsedHours=Math.floor((runtime.levelTime-session.nextHourAt)/hourSeconds)+1;
  session.nextHourAt+=elapsedHours*hourSeconds;
  session.hour=(session.hour+elapsedHours)%24;
  const hour=session.hour;
  setVillageTime(runtime,session,hour<5||hour>=21?'night':hour<9?'dawn':hour<17?'day':'evening');
  syncVillageClock(runtime,session);
  session.hoursUntilWeather-=elapsedHours;
  if(session.hoursUntilWeather<=0){
   const weather=session.season==='winter'?['clear','clear','snow','fog']:['clear','clear','rain','fog','storm'];
   session.weather=weather[Math.floor(runtime.rand(0,weather.length))];
   runtime.$('freeWeather').value=session.weather;
   session.hoursUntilWeather=3;
  }
  session.watchDue=true;
 }
 const canCheck=!villageMoving(runtime)&&!session.rest&&!runtime.$('villageDialog').open&&
  !runtime.fishingTarget&&!runtime.mountedFriend&&runtime.catFormTime<=0&&runtime.boarFormTime<=0&&
  Math.abs(runtime.vy)<.1&&runtime.throwCooldown<=.18;
 if(!canCheck)session.watchStart=null;
 if(!canCheck||!session.watchDue)return;
 session.watchDue=false;
 session.watchStart=runtime.levelTime;

}

export function applyVillageWatchPose(runtime){
 const session=freePlay(runtime);
 if(!inFreeVillage(runtime)||session.watchStart===null||runtime.paused||runtime.camMode===9)return;
 const elapsed=runtime.levelTime-session.watchStart;
 if(elapsed>=1.55)return;
 const amount=Math.min(1,elapsed/.33,(1.55-elapsed)/.35);
 const arm=runtime.boy.children[5],head=runtime.boy.children[3];
 const {x,z}=arm.rotation,pitch=head.rotation.x;
 arm.rotation.x=-1.52*amount;
 arm.rotation.z=.92*amount;
 head.rotation.x=pitch+.19*amount;
 return ()=>{arm.rotation.x=x;arm.rotation.z=z;head.rotation.x=pitch;};
}

export function villageWeather(runtime,dt,now) {
 if(!inFreeVillage(runtime))return null;
 const {weather,time,pond,ripples}=freePlay(runtime);
 const lighting=villageTimes[time];
 const sky={rain:0x788b9e,storm:0x535f78,fog:0xbac4c3,snow:0xb0c3d6};
 runtime.scene.background.set(lighting.sky);
 if(weather!=='clear')runtime.scene.background.lerp(new THREE.Color(sky[weather]),time==='night'?.18:.52);
 runtime.scene.fog.color.copy(runtime.scene.background);
 runtime.scene.fog.near=weather==='fog'?5:23;
 runtime.scene.fog.far=weather==='fog'?31:weather==='storm'?64:110;
 runtime.sun.color.set(lighting.tint);
 runtime.sun.intensity=lighting.sun*(weather==='storm'?.35:weather==='clear'?1:.58);
 runtime.hemi.intensity=lighting.ambient;
 runtime.sunDisc.visible=runtime.sunHalo.visible=weather==='clear'&&time!=='night';
 runtime.moon.visible=time==='night'&&weather!=='storm'&&weather!=='fog';
 runtime.moonLight.intensity=runtime.moon.visible?.45:0;
 if(pond){
  pond.material.opacity=runtime.currentSeason==='winter'?.87:.52;
  pond.material.color.set(runtime.currentSeason==='winter'?0xb7e6eb:time==='night'?0x2d687e:0x4ab4a8);
  for(const [i,ring] of ripples.entries()){
   ring.visible=runtime.currentSeason!=='winter';
   ring.scale.setScalar(1+Math.sin(now*.0018+i)*.16);
  }
 }
 if(weather==='snow'){
  runtime.updateSnow(dt,now);
  return -1;
 }
 runtime.snowGroup.visible=false;
 return weatherStages[weather];
}

function nearestFurniture(runtime) {
 const p=runtime.boy.position;
 const eyes=new THREE.Vector3(p.x,p.y+1.12,p.z);
 let best=null, nearest=2.2;
 for (const item of runtime.craftWorld.items) {
  if(!item.g.visible||item.familySleeping||item.familyOccupant)continue;
  if(!item.resident&&!(item.kind in actionNames)&&!['fridge','stove','wardrobe','standingLamp'].includes(item.kind))continue;
  const q=item.g.position;
  const distance=Math.hypot(p.x-q.x,p.z-q.z);
  if(distance>=nearest||Math.abs(p.y-q.y)>1.16)continue;
  const doorSide=item.kind==='bathroomDoor'?Math.sign(item.g.worldToLocal(p.clone()).z):0;
  const front=item.g.localToWorld(new THREE.Vector3(0,1.12,doorSide?doorSide*.24:item.resident?0:.72));
  if(!runtime.clearWallLine(eyes,front))continue;
  best=item;
  nearest=distance;
 }
 return best;
}

export function leaveVillageRest(runtime) {
 const session=freePlay(runtime);
 if(!session?.rest)return false;
 const {position,rotation,scale,py,legs,shins,water:sessionRestWater}=session.rest;
 session.rest=null;
 if(sessionRestWater)sessionRestWater.visible=false;
 runtime.boy.position.copy(position);
 runtime.boy.rotation.copy(rotation);
 runtime.boy.scale.copy(scale);
 runtime.py=py;
 runtime.vy=0;
 for(const [leg,angle,position,scale] of legs){
  leg.rotation.x=angle;
  leg.position.copy(position);
  leg.scale.copy(scale);
 }
 for(const shin of shins)shin.removeFromParent();
 return true;
}

function restOnFurniture(runtime,item) {
 if(runtime.catFormTime>0||runtime.boarFormTime>0||runtime.mountedFriend){
  runtime.notice('Чтобы пользоваться мебелью, вернись в облик Тимура и спешись.');
  return true;
 }
 const boy=runtime.boy,sleeping=item.kind==='bed';
 const bathroom=['bath','toilet','bathSink'].includes(item.kind);
 const handwashing=item.kind==='bathSink';
 const legs=[0,1].map(i=>{const leg=boy.children[i];return [leg,leg.rotation.x,leg.position.clone(),leg.scale.clone()]});
 const rest={position:boy.position.clone(),rotation:boy.rotation.clone(),scale:boy.scale.clone(),py:runtime.py,legs,shins:[],sleeping,bed:sleeping?item:null,elapsed:0,bathroom:bathroom?item.kind:null};
 freePlay(runtime).rest=rest;
 runtime.clearInput();
 runtime.stopFishing();
 if(bathroom&&item.kind!=='toilet'){
  rest.water=item.g.children.at(-1);
  rest.water.visible=true;
 }
 if(handwashing){
  boy.rotation.y=item.g.rotation.y+Math.PI;
  runtime.notice('Тимур моет руки.');
  return true;
 }
 const seatHeight=(item.kind==='toilet'?.49:item.kind==='bath'?.61:.525)-.8*boy.scale.y;
 const pose=item.g.localToWorld(new THREE.Vector3(0,sleeping?.96:seatHeight,sleeping?1.06:item.kind==='toilet'?.28:item.kind==='bath'?-.35:.035));
 boy.position.copy(pose);
 if(sleeping)boy.scale.multiplyScalar(.84);
 boy.rotation.set(sleeping?-Math.PI/2:0,item.g.rotation.y,0,'YXZ');
 const knee=(.36+.165*boy.scale.z-.035)/boy.scale.z;
 for(const [leg] of legs){
  leg.rotation.x=sleeping?0:Math.PI/2;
  if(sleeping)continue;
  leg.position.set(leg.position.x,1,knee/2);
  leg.scale.y=knee;
  rest.shins.push(runtime.block(boy,leg.material,leg.position.x,.58,knee,.34,.52,.33));
 }
 runtime.notice(bathroom?(item.kind==='bath'?'Тимур принимает ванну.':'Тимур сел на унитаз.'):sleeping?'💤 Тимур лёг спать. Движение или кнопка «Проснуться» разбудит его.':'Тимур сел. Двигайся или нажми «Встать».');
 return true;
}

export function closeVillagePanel(runtime){
 const panel=runtime.$('villageDialog');
 if(panel.open)panel.close();
}

function showVillagePanel(runtime,title,choices){
 const panel=runtime.$('villageDialog'),list=runtime.$('villageChoices'),copy=runtime.$('villageDialogText');
 runtime.clearInput();
 runtime.$('villageDialogTitle').textContent=title;
 copy.textContent='';
 list.replaceChildren(...choices.map(([label,action])=>{
  const button=document.createElement('button');
  button.type='button';
  button.textContent=label;
  button.onclick=()=>action(copy,panel);
  return button;
 }));
 if(!panel.open){
  panel.showModal();
  (document.exitPointerLock||document.webkitExitPointerLock)?.call(document);
 }
 return true;
}

export function leaveVillage(runtime){
 const session=freePlay(runtime);
 if(!session)return;
 leaveVillageRest(runtime);
 closeVillagePanel(runtime);
 if(!inFreeVillage(runtime))return;
 session.bombs=runtime.adventureInventory.bombs;
 if(session.landscape)session.landscape.visible=false;
 if(session.watch)session.watch.visible=false;
}

function mealMenu(runtime,source) {
 return showVillagePanel(runtime,source==='table'?'Что заказать к столу?':'Что взять из холодильника?',villageMeals.map(meal=>[
  meal.name,(_,panel)=>{
   runtime.food=Math.min(runtime.foodCapacity(),runtime.food+meal.food);
   runtime.life=Math.min(runtime.diffCfg().playerHP,runtime.life+meal.life);
   runtime.sound(520,.15,'sine');
   panel.close();
   runtime.notice('🍽️ Тимур выбрал '+meal.name.toLowerCase()+'.');
   runtime.hud();
  }
 ]));
}

function outfitMenu(runtime) {
 return showVillagePanel(runtime,'Выбрать одежду',villageOutfits.map(([,label,shirt,trousers])=>[
  label,(copy)=>{
   runtime.boy.children[2].material=runtime.mats[shirt];
   for(const i of [0,1])runtime.boy.children[i].material=runtime.mats[trousers];
   copy.textContent='Тимур переоделся.';
  }
 ]));
}

function hasSecondaryAction(item){
 return item?.kind==='stove'||item?.fridge?.open||item?.wardrobe?.open;
}

export function useVillageFurniture(runtime, secondary=false) {
 if(!inFreeVillage(runtime)||runtime.paused||runtime.cinematicRunning||runtime.endShown||runtime.$('villageDialog').open)return false;
 if(freePlay(runtime).rest)return !secondary&&leaveVillageRest(runtime);
 const item=nearestFurniture(runtime);
 if(!item||(secondary&&!hasSecondaryAction(item)))return false;
 if(item.picnic){
  const session=freePlay(runtime);
  return showVillagePanel(runtime,'Пикник у озера',session.packed?[
   ['Поехать на пикник',(_,panel)=>{
    panel.close();
    runtime.showIntroStory(()=>runtime.openDifficultyChoice('picnic'));
   }]
  ]:[
   ['Собрать корзину',(_,panel)=>{
    session.packed=true;
    panel.close();
    runtime.hud();
    runtime.notice('Корзина готова. Подойди к столу, чтобы отправиться на пикник.');
   }]
  ]);
 }
 if(item.resident){
  const {name,topics}=item.resident,p=runtime.boy.position,q=item.g.position;
  item.g.rotation.y=Math.atan2(p.x-q.x,p.z-q.z);
  runtime.boy.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);
  if(runtime.camMode===9)runtime.yaw=runtime.boy.rotation.y;
  runtime.stopFishing();
  const panel=runtime.$('villageDialog'),conversation={panel};
  item.conversation=conversation;
  panel.addEventListener('close',()=>{if(item.conversation===conversation)item.conversation=null},{once:true});
  const choices=topics.map(([question,answer])=>[question,copy=>{copy.textContent=answer}]);
  if(freePlay(runtime).prologue&&item.resident.role===0){
   choices.unshift(['Когда поедем на пикник?',copy=>{copy.textContent='Как соберёшь корзину у дорожки, можем ехать. А пока можешь погулять.';}]);
  }
  return showVillagePanel(runtime,name,choices);
 }
 if(item.kind==='bathroomDoor'){
  const door=item.doorRig;
  const angle=door.closed?-Math.PI/2:0;
  const previous=door.hinge.rotation.y;
  door.hinge.rotation.y=angle;
  item.g.updateWorldMatrix(true,true);
  const bounds=new THREE.Box3().setFromObject(door.slab);
  const p=runtime.boy.position;
  if(p.x>bounds.min.x-.43&&p.x<bounds.max.x+.43&&p.z>bounds.min.z-.43&&p.z<bounds.max.z+.43){
   door.hinge.rotation.y=previous;
   runtime.notice('Отойди немного, чтобы освободить дверь.');
   return true;
  }
  door.closed=!door.closed;
  door.box.copy(bounds);
  runtime.craftWorld.epoch++;
  return true;
 }
 if(['chair','bed','bath','toilet','bathSink'].includes(item.kind))return restOnFurniture(runtime,item);
 if(item.kind==='table')return mealMenu(runtime,'table');
 if(item.kind==='standingLamp'){
  item.light.intensity=item.light.intensity>0?0:9;
  return true;
 }
 if(item.kind==='fridge'||item.kind==='wardrobe'){
  const fixture=item.kind==='fridge'?item.fridge:item.wardrobe;
  if(fixture.open&&!secondary)return item.kind==='fridge'?mealMenu(runtime,'fridge'):outfitMenu(runtime);
  fixture.open=!fixture.open;
  // With the hinge on the left, a negative turn swings the door toward Timur.
  fixture.hinge.rotation.y=fixture.open?-Math.PI*.43:0;
  return true;
 }
 if(secondary){
  if(runtime.adventureInventory.wood<1){runtime.notice('Нужны дрова. Припасы можно взять в инструментах свободного режима.');return true;}
  runtime.adventureInventory.wood--;
  item.fuel=(item.fuel||0)+60;
  runtime.notice('🪵 Тимур подложил дрова в печку.');
 }else if(!item.stoveOn&&!item.fuel){
  runtime.notice('Сначала подложи дрова.');
 }else{
  item.stoveOn=!item.stoveOn;
  runtime.notice(item.stoveOn?'🔥 Печка включена.':'Печка выключена.');
 }
 return true;
}

function updateVillageNight(runtime,session){
 if(session.time!=='night'||runtime.levelTime<session.nightCheck)return;
 session.nightCheck=runtime.levelTime+20;
 if(runtime.rand(0,1)>=.12||!runtime.creatureRoom()||runtime.monsterLife.items.filter(m=>m.villageNight).length>=2)return;
 const p=runtime.boy.position;
 const sites=[[-29,10],[28,17],[-12,-26],[12,-25],[9,27],[-15,26]];
 const candidates=sites.filter(([x,z])=>{
  const d=Math.hypot(x-p.x,z-p.z);
  return d>9&&d<32&&!runtime.craftWorld.blocked(x,z,runtime.terrainHeightAt(x,z),.9,2.4);
 });
 if(!candidates.length)return;
 const [x,z]=candidates[Math.floor(runtime.rand(0,candidates.length))];
 const kind=runtime.rand(0,1)<.64?'screamer':'zombie';
 const monster=runtime.monsterLife.spawn(kind,x,runtime.terrainHeightAt(x,z),z,VILLAGE_LEVEL);
 if(monster)monster.villageNight=true;
}

function updateFamilyBedtime(runtime,session,dt){
 const house=session.familyHouse;
 if(!house)return;
 const night=session.time==='night';
 let goingThroughDoor=false;
 for(const actor of runtime.craftWorld.items){
  const bed=actor.familyBed;
  if(!bed||!actor.g.visible||actor.conversation?.panel.open)continue;
  if(actor.familySleeping&&night)continue;
  if(actor.familySleeping){
   actor.g.position.copy(actor.familyBedside);
   actor.g.rotation.set(0,bed.g.rotation.y,0);
   actor.familySleeping=false;
   bed.familyOccupant=null;
   actor.familyJourney={night:false};
  }
  if(night&&actor.familyJourney?.night!==true)actor.familyJourney={night:true};
  if(!night&&actor.familyJourney?.night===true)actor.familyJourney={night:false};
  const journey=actor.familyJourney;
  if(!journey)continue;
  goingThroughDoor=true;
  if(house.doorRig.closed)continue;
  const p=actor.g.position;
  const goal=night?bed.g.localToWorld(new THREE.Vector3(0,0,1.52)):actor.home;
  if(night&&(!bed.g.visible||!runtime.craftWorld.items.includes(bed)))continue;
  const blocked=(x,z)=>runtime.craftWorld.blocked(x,z,runtime.terrainHeightAt(x,z)+.16,.23,1.4);
  if(Math.hypot(p.x-goal.x,p.z-goal.z)<.47){
   if(night&&session.rest?.bed===bed)continue;
   actor.familyJourney=null;
   if(night){
    const person=actor.g.children[0]?.children[0];
    for(const leg of person?.children.slice(0,2)||[])leg.rotation.x=0;
    actor.familyBedside=p.clone();
    actor.familySleeping=true;
    bed.familyOccupant=actor;
    actor.g.position.copy(bed.g.localToWorld(new THREE.Vector3(0,1.02,.81)));
    actor.g.rotation.set(-Math.PI/2,bed.g.rotation.y,0,'YXZ');
   }
   continue;
  }
  if(!journey.path?.length){
   journey.retry=(journey.retry??0)-dt;
   if(journey.retry>0)continue;
   journey.search??=gridPathSearch({x:p.x,z:p.z},goal,blocked,{step:.4,batchSize:92});
   const result=journey.search.next();
   if(!result.done)continue;
   journey.search=null;
   journey.path=result.value;
   journey.retry=.6;
  }
  const target=journey.path[0];
  if(!target)continue;
  const dx=target.x-p.x,dz=target.z-p.z,distance=Math.hypot(dx,dz);
  if(distance<.055){journey.path.shift();continue;}
  const step=Math.min(1.65*dt,distance),x=p.x+dx*step/distance,z=p.z+dz*step/distance;
  if(blocked(x,z)){journey.path=[];continue;}
  p.set(x,runtime.terrainHeightAt(x,z),z);
  actor.g.rotation.y=Math.atan2(dx,dz);
  journey.stride=(journey.stride??0)+dt*9;
  const person=actor.g.children[0]?.children[0];
  for(const [i,sign] of [[0,1],[1,-1]])if(person?.children[i])person.children[i].rotation.x=Math.sin(journey.stride)*.26*sign;
 }
 house.familyDoorOpen=goingThroughDoor;
}

export function updateVillageFurniture(runtime,dt) {
 if(!inFreeVillage(runtime))return false;
 const session=freePlay(runtime);
 updateVillageClock(runtime,session);
 if(runtime.$('villageDialog').open)return true;
 for(const item of runtime.craftWorld.items){
  if(item.kind!=='stove'||!item.g.visible)continue;
  if(item.stoveOn)item.fuel=Math.max(0,item.fuel-dt);
  if(!item.fuel)item.stoveOn=false;
  item.light.intensity=item.stoveOn?8:0;
  item.stoveGlow.visible=!!item.stoveOn;
 }
 if(!session.prologue)updateVillageNight(runtime,session);
 updateFamilyBedtime(runtime,session,dt);
 if(!session.rest)return false;
 if(villageMoving(runtime)){
  leaveVillageRest(runtime);
  return false;
 }
 session.rest.elapsed+=dt;
 if(session.rest.bathroom&&session.rest.elapsed>=3){
  const done={bath:'Тимур искупался.',toilet:'Готово.',bathSink:'Руки чистые.'}[session.rest.bathroom];
  leaveVillageRest(runtime);
  runtime.notice(done);
  return false;
 }
 if(session.rest.sleeping&&session.rest.elapsed>=3.5){
  leaveVillageRest(runtime);
  runtime.life=runtime.diffCfg().playerHP;
  runtime.notice('☀️ Тимур выспался.');
  return false;
 }
 return true;
}

export function updateVillageActions(runtime) {
 updateGarage(runtime,inFreeVillage(runtime)&&!freePlay(runtime).prologue);
 const active=inFreeVillage(runtime)&&runtime.started&&!runtime.paused&&!runtime.cinematicRunning&&!runtime.endShown&&!runtime.win&&!runtime.$('villageDialog').open;
 const clock=runtime.$('villageHudClock'),session=active?freePlay(runtime):null;
 clock.hidden=!active;
 clock.classList.toggle('checking',session?.watchStart!=null&&runtime.levelTime-session.watchStart<2.8);
 const button=runtime.$('villageUse'),extra=runtime.$('villageExtra');
 const rest=active&&freePlay(runtime).rest;
 const item=active&&!rest&&nearestFurniture(runtime);
 button.hidden=!rest&&!item;
 extra.hidden=!hasSecondaryAction(item);
 if(!rest&&!item)return;
 let label;
 if(rest)label=rest.sleeping?'Проснуться':rest.bathroom==='bathSink'?'Закончить':'Встать';
 else if(item.kind==='bathroomDoor')label=item.doorRig.closed?'Открыть дверь':'Закрыть дверь';
 else if(item.picnic)label=freePlay(runtime).packed?'Поехать на пикник':'Собрать корзину';
 else if(item.resident)label='Поговорить · '+item.resident.name;
 else if(item.kind==='fridge')label=item.fridge.open?'Выбрать еду':'Открыть холодильник';
 else if(item.kind==='wardrobe')label=item.wardrobe.open?'Переодеться':'Открыть шкаф';
 else if(item.kind==='standingLamp')label=item.light.intensity>0?'Выключить лампу':'Включить лампу';
 else label=actionNames[item.kind]||(item.stoveOn?'Выключить печку':'Включить печку');
 button.textContent=runtime.mobile?label:'[E] '+label;
 if(!extra.hidden){
  const secondary=item.kind==='stove'?'Подложить дрова':item.kind==='wardrobe'?'Закрыть шкаф':'Закрыть холодильник';
  extra.textContent=runtime.mobile?secondary:'[X] '+secondary;
 }
}
