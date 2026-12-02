import {removeSceneObject} from '../scene-resources.js?v=231';
import * as THREE from "../../vendor/three/three.module.min.js";

// Owns 6 bindings. See docs/architecture.md for startup order.
export function createModule(runtime){

function makeFoodModel(type,parent,x,y,z){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);if(type==='fish'){const m=runtime.sphere(g,new THREE.MeshLambertMaterial({color:0x9fbcc4}),0,0,0,.25);m.scale.set(.5,.6,1.5);const tail=runtime.block(g,runtime.mats.white,0,0,-.4,.25,.22,.07);tail.rotation.z=.6;runtime.sphere(g,runtime.mats.black,.1,.04,.22,.035)}else if(type==='apple'){const red=new THREE.MeshLambertMaterial({color:0xd83a32}),darkRed=new THREE.MeshLambertMaterial({color:0xb92522}),green=new THREE.MeshLambertMaterial({color:0x4f9a3f});runtime.sphere(g,red,-.12,0,0,.25);runtime.sphere(g,red,.12,0,0,.25);runtime.sphere(g,darkRed,0,-.08,0,.23);runtime.block(g,runtime.mats.wood,0,.31,0,.055,.20,.055);const leaf=runtime.block(g,green,.13,.35,0,.22,.055,.13);leaf.rotation.z=-.35}else if(type==='mushroom'){const cap=new THREE.MeshLambertMaterial({color:0xd92f2f}),spot=new THREE.MeshLambertMaterial({color:0xfff6dc});runtime.block(g,runtime.mats.white,0,.02,0,.18,.38,.18);const capMesh=new THREE.Mesh(new THREE.SphereGeometry(.34,12,8,0,Math.PI*2,0,Math.PI/2),cap);capMesh.position.y=.18;capMesh.scale.y=.62;g.add(capMesh);for(const [sx,sz,ss] of [[-.13,.05,.055],[.11,.08,.045],[.02,-.12,.05],[-.05,.16,.04]])runtime.sphere(g,spot,sx,.34,sz,ss)}else{const green=new THREE.MeshLambertMaterial({color:0x65a94f});runtime.sphere(g,green,0,0,0,.34);for(const [a,b] of [[.2,0],[-.2,0],[0,.2],[0,-.2]])runtime.sphere(g,green,a,.03,b,.23)}g.userData.foodType=type;return g}

function foodLabel(type){return type==='fish'?'рыбу 🐟':type==='apple'?'яблоко 🍎':type==='mushroom'?'гриб 🍄':'капусту 🥬'}

function nextFoodKind(){return runtime.yellowMushroomStock>0?'mushroom':runtime.yellowAppleStock>0?'apple':runtime.fishStock>0?'fish':runtime.food>0?runtime.nextRegularFood:null}

function chooseFeedingTarget(start, direction, aim) {
 const player = runtime.boy.position;
 const firstPerson = runtime.camMode === 9;
 let best = null, bestAlignment = .5, bestDistance = Infinity;
 for (const boar of [runtime.friend, ...runtime.foes]) {
  if (!boar || boar.flee || !boar.g.visible) continue;
  const position = boar.g.position;
  const distance = position.distanceToSquared(player);
  if (distance >= 81 && position.distanceToSquared(aim) >= 20.25) continue;

  const mouth = position.clone().add(new THREE.Vector3(0, .8, 0));
  const offset = mouth.clone().sub(start);
  if (!firstPerson) offset.y = 0;
  const alignment = offset.normalize().dot(direction);
  if (alignment < bestAlignment || (alignment === bestAlignment && distance >= bestDistance)) continue;
  if (!runtime.clearWallLine(start, mouth)) continue;
  best = boar;
  bestAlignment = alignment;
  bestDistance = distance;
 }
 return best;
}

function feed(){if(!runtime.started||runtime.paused||runtime.win||runtime.life<=0||runtime.throwCooldown>0)return;if(runtime.food<=0&&runtime.fishStock<=0&&runtime.yellowMushroomStock<=0&&runtime.yellowAppleStock<=0){runtime.notice('🍎 Еда закончилась! Яблоки растут на деревьях — подпрыгни, чтобы сорвать. Грибы и капуста растут на земле.');runtime.sound(170,.2);return}runtime.stopFishing();const hasYellowReady=runtime.yellowMushroomStock>0||runtime.yellowAppleStock>0; const useFish=!hasYellowReady&&runtime.fishStock>0;const start=runtime.boy.position.clone().add(new THREE.Vector3(0,1,0));const dir=new THREE.Vector3(Math.sin(runtime.boy.rotation.y),0,Math.cos(runtime.boy.rotation.y));if(runtime.camMode===9){runtime.camera.getWorldDirection(dir);start.copy(runtime.camera.position).addScaledVector(dir,.25);}const target=start.clone().addScaledVector(dir,10);const near=chooseFeedingTarget(start,dir,target);if(near)target.copy(near.g.position).add(new THREE.Vector3(0,.8,0));if(hasYellowReady&&!near){runtime.notice('🟡 Наведи еду на кабанчика или босса.');return;}if(useFish)runtime.fishStock--;else if(!hasYellowReady)runtime.food--;runtime.throwCooldown=.6;const useYellow=runtime.yellowMushroomStock>0&&!!near,useYellowApple=!useYellow&&runtime.yellowAppleStock>0&&!!near;if(useYellow)runtime.yellowMushroomStock--;else if(useYellowApple)runtime.yellowAppleStock--;else if(hasYellowReady&&runtime.food>0)runtime.food--;else if(hasYellowReady&&!near){runtime.notice('🟡 Жёлтые припасы нужно бросить именно в кабанчика или босса.');return}const types=['apple','mushroom','cabbage'],type=useFish?'fish':useYellow?'mushroom':useYellowApple?'apple':runtime.nextRegularFood,foodObj=makeFoodModel(type,runtime.scene,start.x,start.y,start.z);if(useYellow||useYellowApple)foodObj.traverse(o=>{if(o.isMesh&&o.material?.color){o.material=o.material.clone();o.material.color.set(0xffdf32)}});runtime.shots.push({g:foodObj,start,target,t:0,foe:near,type,specialYellow:useYellow,specialYellowApple:useYellowApple});if(!useFish&&!useYellow&&!useYellowApple)runtime.nextRegularFood=types[Math.floor(Math.random()*types.length)];runtime.foodView.kick();runtime.boy.children[5].rotation.x=-1.1;runtime.effect('throw');runtime.notice(near?`Тимур бросил ${foodLabel(type)}!`:`${foodLabel(type)} летит вперёд — целься в кабана!`);runtime.hud()}

function sendBoarAway(f,reason='defeated'){if(!f||!f.g)return;runtime.updateBoarChewing(f,0,false);f.graze=0;f.flee=true;f.fleeTime=0;f.fleeReason=reason;f.aura.visible=false;f.bolt.visible=false;const away=new THREE.Vector3(f.g.position.x-runtime.boy.position.x,0,f.g.position.z-runtime.boy.position.z);if(away.lengthSq()<.1)away.set(runtime.rand(-1,1),0,runtime.rand(-1,1));away.normalize();f.fleeDir=away;runtime.defeatedBoars.push(f)}

function resolveMeat(shot){runtime.effect('eat');removeSceneObject(runtime.scene,shot.g);const f=shot.foe;if(!f)return;if(shot.start&&!runtime.clearWallLine(shot.start,f.g.position.clone().add(new THREE.Vector3(0,.8,0)))){runtime.notice('🧱 Еда не проходит сквозь стену.');return}const label=foodLabel(shot.type||'apple');if(shot.specialYellow)runtime.setBoarYellow(f);if(shot.specialYellowApple)runtime.growBoarFromApple(f);if(f===runtime.friend){if(runtime.friendHP<runtime.diffCfg().friendHP){runtime.friendHP=Math.min(runtime.diffCfg().friendHP,runtime.friendHP+1);runtime.statsData.fed++;runtime.score+=2;runtime.sound(520,.16,'sine');runtime.notice(`💚 Друг съел ${label}: 🐗❤️ ${runtime.friendHP}/${runtime.diffCfg().friendHP}`);runtime.hud()}else{runtime.statsData.fed++;runtime.sound(520,.16,'sine');runtime.notice('💚 Друг съел '+label+' и довольно хрюкнул.');runtime.hud()}return}if(!runtime.foes.includes(f))return;if(f.isBoss){runtime.bossRage=Math.max(.72,runtime.bossRage-.28);runtime.statsData.fed++;runtime.score+=5;runtime.sound(360,.22,'triangle');runtime.notice(`👑 Босс съел ${label} и успокоился — здоровье не восстановилось, для победы нужно ${f.maxHp} ударов.`)}else{runtime.statsData.fed++;runtime.foes.splice(runtime.foes.indexOf(f),1);if(runtime.friend&&runtime.friend!==f){const oldFriend=runtime.friend;const wasMounted=runtime.mountedFriend&&oldFriend===runtime.friend;if(wasMounted){runtime.mountedFriend=false;runtime.setRiderPose(false);runtime.py=0;runtime.vy=0;runtime.boy.position.y=0;const a=runtime.boy.rotation.y;const dx=Math.sin(a)*1.35,dz=Math.cos(a)*1.35;if(!runtime.playerWorldBlocked(runtime.boy.position.x+dx,runtime.boy.position.z+dz,.04)){runtime.boy.position.x+=dx;runtime.boy.position.z+=dz}}runtime.friend=null;sendBoarAway(oldFriend,'jealous');runtime.notice('💔 Старый кабанчик обиделся и убежал: Тимур накормил другого!')}f.flee=false;f.fleeTime=0;f.friendly=true;for(const eye of f.g.userData.enemyEyes||[])eye.visible=false;runtime.levelBoarsDone++;f.aura.visible=true;f.aura.material.color.set(0x4cff72);f.aura.material.opacity=.24;f.bolt.visible=false;runtime.friend=f;runtime.friendHP=runtime.diffCfg().friendHP;if(runtime.level===1&&runtime.opening){runtime.opening.update({friend:true});runtime.notice('💚 Кабанчик стал другом! Подойди и нажми Пробел, чтобы сесть.')}
const fd=Math.hypot(f.g.position.x-runtime.boy.position.x,f.g.position.z-runtime.boy.position.z);
if(fd<2.25){
  let ax=f.g.position.x-runtime.boy.position.x,az=f.g.position.z-runtime.boy.position.z;
  if(Math.hypot(ax,az)<.01){ax=Math.sin(runtime.yaw+Math.PI);az=Math.cos(runtime.yaw+Math.PI)}
  const al=Math.max(.01,Math.hypot(ax,az));
  f.g.position.x=runtime.boy.position.x+ax/al*2.25;
  f.g.position.z=runtime.boy.position.z+az/al*2.25;
}
if(runtime.level===1&&runtime.opening)runtime.guideRefresh();runtime.score+=runtime.diffScore(20);runtime.sound(740,.22);runtime.notice(`🐗 Кабан съел ${label} и стал другом!`)}runtime.hud()}
 return {
  bindings:{
"makeFoodModel":{get:()=>makeFoodModel},
"foodLabel":{get:()=>foodLabel},
"nextFoodKind":{get:()=>nextFoodKind},
"feed":{get:()=>feed},
"sendBoarAway":{get:()=>sendBoarAway},
"resolveMeat":{get:()=>resolveMeat}
  },
  initialize(){

  }
 };

}
