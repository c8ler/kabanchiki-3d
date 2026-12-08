import * as THREE from '../../vendor/three/three.module.min.js';

export const VILLAGE_LEVEL = 8;
const sessions = new WeakMap();
const seasons = ['summer','autumn','winter','spring'];
const weatherStages = {clear:0,rain:2,storm:3,fog:0,snow:1};
const actionNames = {bed:'Лечь спать',chair:'Сесть',table:'Поесть за столом'};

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
 runtime.$('freeVillageSettings').hidden = !inFreeVillage(runtime);
 runtime.$('freeTools').hidden = !freePlay(runtime);
 runtime.$('freeMaps').hidden = !freePlay(runtime);
 runtime.$('leaveFree').hidden = !freePlay(runtime);
}

export function startFreePlay(runtime, viaCheat = false) {
 if (freePlay(runtime)) return true;
 if ((!viaCheat && !runtime.campaignProgress.completed) || runtime.cinematicRunning) return false;
 if (runtime.dreamVisit?.active) runtime.wakeFromDream();
 sessions.set(runtime,{weather:'clear',season:'summer',rest:null});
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
 runtime.enterCheatMode();
 runtime.loadLevel(VILLAGE_LEVEL);
 runtime.setPause(false);
 if(viaCheat)runtime.notice('Свободный режим открыт. Текущее прохождение истории завершено.');
 syncFreePlayMenu(runtime);
 return true;
}

export function clearFreePlay(runtime) {
 if (!freePlay(runtime)) return false;
 leaveVillageRest(runtime);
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

const houseSites = [[-18,-16],[-6,-16],[6,-16],[18,-16],[-18,1],[-6,1],[6,1],[18,1],[-18,17],[18,17]];

export function loadFreeVillage(runtime) {
 const session=freePlay(runtime);
 if (!session) return false;
 // Reuse the sandbox transition to clear campaign actors and scenery.
 runtime.enterSandbox();
 runtime.leaveSandbox();
 runtime.level=VILLAGE_LEVEL;
 runtime.levelTime=0;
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
 if (!runtime.craftWorld.items.some(item=>item.villageFixture)) buildVillage(runtime);
 runtime.worldEpoch++;
 runtime.wallCacheEpoch=-1;
 runtime.applySeason();
 runtime.refillCreative();
 runtime.$('freeSeason').value=session.season;
 runtime.$('freeWeather').value=session.weather;
 syncFreePlayMenu(runtime);
 runtime.hud();
 runtime.notice('🏘️ Жилая деревня. Зайди в дом и нажми E рядом с мебелью.');
 return true;
}

function buildVillage(runtime) {
 const place=(kind,x,z,rotation=0,height=0)=>{
  const y=runtime.terrainHeightAt(x,z)+height;
  return runtime.craftWorld.create(kind,x,y,z,VILLAGE_LEVEL,rotation,false,true);
 };
 for (const [i,[x,z]] of houseSites.entries()) {
  place('house',x,z);
  if (i%2===0) {
   place('bed',x-1.06,z-.8,0,.16);
   place('wardrobe',x+1.25,z-1.55,0,.16);
   place('standingLamp',x+1.62,z+.91,0,.16);
  } else {
   place('table',x-1,z-.85,0,.16);
   place('chair',x-.95,z+.38,Math.PI,.16);
   if(i%4===1) place('fridge',x+1.29,z-1.24,0,.16);
   else place('stove',x+1.29,z-1.24,0,.16);
  }
  place('flower',x+2.5,z+3.1);
 }
 for (const [x,z] of [[-12,-9],[12,-9],[-12,8],[12,8],[0,-21]]) place('human',x,z);
 for (const [x,z] of [[-9,6],[9,9]]) place('cat',x,z);
 for (const [x,z] of [[-14,11],[14,12]]) place('dog',x,z);
 for (const x of [-4,4]) {
  place('table',x,12);
  place('chair',x,13.2,Math.PI);
  place('flower',x+.6,10.6);
 }
}

export function changeFreeVillageClimate(runtime) {
 if (!inFreeVillage(runtime)) return;
 const session=freePlay(runtime);
 const season=runtime.$('freeSeason').value;
 const weather=runtime.$('freeWeather').value;
 if (!seasons.includes(season) || !Object.hasOwn(weatherStages,weather)) return;
 if(session.season!==season){
  session.season=runtime.currentSeason=season;
  runtime.applySeason();
  runtime.refreshBlastSurface();
 }
 session.weather=weather;
 runtime.weatherBaseSky=null;
 runtime.weatherStage=weatherStages[weather];
 runtime.puddleRain=0;
 runtime.updateWeather(0,performance.now());
 runtime.hud();
}

export function villageWeather(runtime,dt,now) {
 if(!inFreeVillage(runtime))return null;
 const {weather}=freePlay(runtime);
 const sky={clear:0x9ec9e9,rain:0x788b9e,storm:0x535f78,fog:0xbac4c3,snow:0xb0c3d6};
 runtime.scene.background.set(sky[weather]);
 runtime.scene.fog.color.copy(runtime.scene.background);
 runtime.scene.fog.near=weather==='fog'?5:23;
 runtime.scene.fog.far=weather==='fog'?31:weather==='storm'?64:110;
 runtime.sun.intensity=weather==='clear'?2.4:weather==='storm'?.55:1.04;
 runtime.hemi.intensity=weather==='clear'?1.65:1.2;
 runtime.sunDisc.visible=runtime.sunHalo.visible=weather==='clear';
 runtime.moon.visible=false;
 runtime.moonLight.intensity=0;
 if(weather==='snow'){
  runtime.updateSnow(dt,now);
  return -1;
 }
 runtime.snowGroup.visible=false;
 return weatherStages[weather];
}

function nearestFurniture(runtime) {
 const p=runtime.boy.position;
 let best=null, nearest=2.15;
 for (const item of runtime.craftWorld.items) {
  if (!item.g.visible || !(item.kind in actionNames || item.kind==='fridge' || item.kind==='stove')) continue;
  const q=item.g.position;
  const distance=Math.hypot(p.x-q.x,p.z-q.z);
  if(distance>=nearest || Math.abs(p.y-q.y)>1.65)continue;
  if(!runtime.clearWallLine(new THREE.Vector3(p.x,p.y+1.2,p.z),new THREE.Vector3(q.x,q.y+1.2,q.z))) {
   // The cabinet itself can block a line through its centre. Check its front.
   const front=item.g.localToWorld(new THREE.Vector3(0,1.2,item.kind==='fridge'?.64:.68));
   if(!runtime.clearWallLine(new THREE.Vector3(p.x,p.y+1.2,p.z),front))continue;
  }
  best=item;
  nearest=distance;
 }
 return best;
}

export function leaveVillageRest(runtime) {
 const session=freePlay(runtime);
 if(!session?.rest)return false;
 const {position,rotation,scale,py,legs}=session.rest;
 session.rest=null;
 runtime.boy.position.copy(position);
 runtime.boy.rotation.copy(rotation);
 runtime.boy.scale.copy(scale);
 runtime.py=py;
 runtime.vy=0;
 for(const [i,angle,position] of legs){runtime.boy.children[i].rotation.x=angle;runtime.boy.children[i].position.copy(position)}
 return true;
}

function restOnFurniture(runtime,item) {
 if(runtime.catFormTime>0||runtime.boarFormTime>0||runtime.mountedFriend){
  runtime.notice('Чтобы пользоваться мебелью, вернись в облик Тимура и спешись.');
  return true;
 }
 const boy=runtime.boy;
 const sleeping=item.kind==='bed';
 const legs=[0,1].map(i=>[i,boy.children[i].rotation.x,boy.children[i].position.clone()]);
 freePlay(runtime).rest={position:boy.position.clone(),rotation:boy.rotation.clone(),scale:boy.scale.clone(),py:runtime.py,legs,sleeping,elapsed:0};
 runtime.clearInput();
 const centre=item.g.position;
 boy.position.set(centre.x,centre.y+(sleeping?.96:.04),centre.z+(sleeping?1.06:0));
 if(sleeping)boy.scale.multiplyScalar(.84);
 boy.rotation.set(sleeping?-Math.PI/2:0,item.g.rotation.y,0,'YXZ');
 for(const [i] of legs){
  boy.children[i].rotation.x=sleeping?0:-Math.PI/2;
  if(!sleeping)boy.children[i].position.set(i?.18:-.18,.48,.30);
 }
 runtime.notice(sleeping?'💤 Тимур лёг спать. Движение или кнопка «Проснуться» разбудит его.':'Тимур сел. Можно встать кнопкой или начать двигаться.');
 return true;
}

function eat(runtime,source) {
 runtime.food=runtime.foodCapacity();
 runtime.life=runtime.diffCfg().playerHP;
 runtime.sound(520,.15,'sine');
 runtime.notice(source==='table'?'🍽️ Тимур поел за столом.':'🍎 Тимур перекусил из холодильника.');
 runtime.hud();
}

export function useVillageFurniture(runtime, secondary=false) {
 if(!inFreeVillage(runtime)||runtime.paused||runtime.cinematicRunning||runtime.endShown)return false;
 if(freePlay(runtime).rest)return leaveVillageRest(runtime);
 const item=nearestFurniture(runtime);
 if(!item)return false;
 if(item.kind==='chair'||item.kind==='bed')return restOnFurniture(runtime,item);
 if(item.kind==='table'){eat(runtime,item.kind);return true;}
 if(item.kind==='fridge'){
  if(item.fridge.open&&!secondary){eat(runtime,item.kind);return true;}
  item.fridge.open=!item.fridge.open;
  item.fridge.hinge.rotation.y=item.fridge.open?Math.PI*.61:0;
  runtime.notice(item.fridge.open?'Холодильник открыт. Можно перекусить.':'Холодильник закрыт.');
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

export function updateVillageFurniture(runtime,dt) {
 if(!inFreeVillage(runtime))return false;
 for(const item of runtime.craftWorld.items){
  if(item.kind!=='stove'||!item.g.visible)continue;
  if(item.stoveOn)item.fuel=Math.max(0,item.fuel-dt);
  if(!item.fuel)item.stoveOn=false;
  item.light.intensity=item.stoveOn?8:0;
  item.stoveGlow.visible=!!item.stoveOn;
 }
 const session=freePlay(runtime);
 if(!session.rest)return false;
 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(key=>runtime.keys[key])||Math.hypot(runtime.stick.x,runtime.stick.y)>.12||runtime.jump){
  leaveVillageRest(runtime);
  return false;
 }
 session.rest.elapsed+=dt;
 if(session.rest.sleeping&&session.rest.elapsed>=3.5){
  leaveVillageRest(runtime);
  runtime.life=runtime.diffCfg().playerHP;
  runtime.notice('☀️ Тимур выспался.');
  return false;
 }
 return true;
}

export function updateVillageActions(runtime) {
 const active=inFreeVillage(runtime)&&runtime.started&&!runtime.paused&&!runtime.cinematicRunning&&!runtime.endShown&&!runtime.win;
 const button=runtime.$('villageUse'), extra=runtime.$('villageExtra');
 const rest=active&&freePlay(runtime).rest;
 const item=active&&!rest&&nearestFurniture(runtime);
 button.hidden=!rest&&!item;
 extra.hidden=!(item?.kind==='stove'||item?.kind==='fridge'&&item.fridge.open);
 if(rest)button.textContent=rest.sleeping?'Проснуться':'Встать';
 if(!item)return;
 button.textContent=actionNames[item.kind]||(item.kind==='fridge'?(item.fridge.open?'Взять еду':'Открыть холодильник'):(item.stoveOn?'Выключить печку':'Включить печку'));
 if(!extra.hidden)extra.textContent=item.kind==='stove'?'Подложить дрова':'Закрыть холодильник';
}
