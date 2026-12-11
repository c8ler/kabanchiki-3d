import {freePlay, updateVillageFurniture} from './free-play.js?v=249';
import {bossPhaseRules} from '../boss-phases.js?v=232';
import {bonusArena, hitEncounterBoss, moveChargingBoss, updateBossRageScene, updateMeteorArena} from './boss-encounter.js?v=245';
import { sweptClear } from '../friend-trail.js?v=229';
import { makeBossGroundGlow, conformBossGroundGlow, conformGroundIndicator } from './boss-fire.js?v=232';
import {removeSceneObject} from '../scene-resources.js?v=231';
import { windSpeedFactor, tornadoInfluence } from "../tornado-rules.js?v=222";
import * as THREE from "../../vendor/three/three.module.min.js";
import { BOAR_MAX_WATER_DEPTH, attacksPlayer } from "../boar-physics.js?v=222";
import { riverCenterAt, onRiverBridge, lakeRadiusAt, BRIDGE_DECK_HEIGHT } from "../world-surface.js?v=222";
import { distantActorDt } from "../render-budget.js?v=222";
import { findGridPath } from "../navigation.js?v=222";

// Owns 1 bindings. See docs/architecture.md for startup order.
export function createModule(runtime){


function chooseCompanionThreat(friend) {
 if (!attacksPlayer(runtime.boarFormTime + runtime.catFormTime)) return null;
 const x = friend.g.position.x, z = friend.g.position.z;
 const ignored=friend.combatIgnoredTarget;
 let target = null, bestScore = Infinity;
 for (const enemy of runtime.foes) {
  if (enemy === friend || enemy === ignored || enemy.flee || enemy.entering || !enemy.g.visible) continue;
  const distance = Math.hypot(enemy.g.position.x - x, enemy.g.position.z - z);
  if (distance > (enemy.isBoss ? 15 : 11)) continue;
  const towardPlayer = enemy.g.position.distanceTo(runtime.boy.position);
  const score = distance + towardPlayer * .35 - (enemy.isBoss ? 3 : 0);
  if (score < bestScore) { target = enemy; bestScore = score; }
 }
 return target;
}

function moveCompanionInCombat(friend, target, distance, dt) {
 const enemy = target.g.position, position = friend.g.position;
 const cooldown = runtime.friendAttack > .12;
 if(friend.combatTarget!==target){
  friend.combatTarget=target;
  friend.combatApproach=null;
  friend.combatFailures=[];
 }
 const failures=friend.combatFailures;
 for(let i=failures.length-1;i>=0;i--){
  failures[i].time-=dt;
  if(failures[i].time<=0)failures.splice(i,1);
 }

 let plan=friend.combatApproach;
 if(plan&&(Math.hypot(plan.enemyX-enemy.x,plan.enemyZ-enemy.z)>1.65||plan.cooldown!==cooldown)){
  plan=friend.combatApproach=null;
 }
 if(plan){
  const remaining=Math.hypot(position.x-plan.x,position.z-plan.z);
  if(remaining<plan.best-.18){plan.best=remaining;plan.stall=0}
  else plan.stall+=dt;
  if(plan.stall>1.3){
   failures.push({x:plan.x,z:plan.z,time:4});
   friend.route=null;friend.tightEscape=null;friend.escapeRetry=0;
   plan=friend.combatApproach=null;
  }
 }

 if(!plan){
  const blocked=runtime.companionNavBlocked(friend);
  const bearing=Math.atan2(position.x-enemy.x,position.z-enemy.z);
  const radius=runtime.boarRadius(friend)+runtime.boarRadius(target)+(cooldown?1.7:.6);
  const angles=cooldown||target.isBoss?[.7,-.7,1.3,-1.3,1.9,-1.9,0,Math.PI]:[0,.65,-.65,1.3,-1.3,2,-2,Math.PI];
  let best=Infinity;
  for(const offset of angles){
   const angle=bearing+offset,x=enemy.x+Math.sin(angle)*radius,z=enemy.z+Math.cos(angle)*radius;
   if(blocked(x,z)||failures.some(point=>Math.hypot(point.x-x,point.z-z)<1.15))continue;
   const yaw=Math.atan2(enemy.x-x,enemy.z-z);
   if(runtime.boarSceneryBlockedAt(friend,x,z,yaw))continue;
   const d=Math.hypot(position.x-x,position.z-z);
   const clear=sweptClear(position,{x,z},blocked);
   const score=d+(clear?0:4)+(cooldown&&Math.abs(offset)<.3?3:0);
   if(score<best){best=score;plan={x,z,enemyX:enemy.x,enemyZ:enemy.z,best:d,stall:0,cooldown}}
  }
  friend.combatApproach=plan;
 }
 if(!plan||failures.length>=3){
  friend.combatApproach=null;
  friend.combatIgnoredTarget=target;
  friend.combatIgnoreTime=2.2;
  companionIdle(friend,dt);
  return;
 }
 const atApproach=Math.hypot(position.x-plan.x,position.z-plan.z)<.55;
 if(atApproach&&cooldown)return;
 const goal=atApproach?enemy:plan;
 runtime.moveFriendAroundObstacles(goal.x,goal.z,distance>8?5.8:5.2,dt,false);
}

function companionIdle(friend, dt) {
 const player = runtime.boy.position, position = friend.g.position;
 if (runtime.friendFollowingNeeded()) {
  friend.idleGoal = null;
  runtime.moveFriendAroundObstacles(player.x, player.z, 3.6, dt);
  return;
 }
 if (friend.idleGoal) {
  const goal = friend.idleGoal;
  if (Math.hypot(position.x-goal.x,position.z-goal.z)<.25 || friend.followStall>.45) friend.idleGoal=null;
  else runtime.moveFriendAroundObstacles(goal.x,goal.z,2.1,dt);
  return;
 }
 if (friend.idleTimer <= 0) {
  friend.idleTimer = runtime.rand(3.2, 6);
  friend.idleAction = ((friend.idleAction ?? -1) + 1) % 3;
  if (friend.idleAction === 0) friend.graze = runtime.rand(1.3, 2.6);
  if (friend.idleAction === 1 && position.distanceTo(player)<3.1) {
   const angle=Math.atan2(position.x-player.x,position.z-player.z)+runtime.rand(.65,1.15)*(friend.idleSide||1);
   friend.idleSide=-(friend.idleSide||1);
   const goal={x:player.x+Math.sin(angle)*2.65,z:player.z+Math.cos(angle)*2.65};
   if(!runtime.boarSceneryBlockedAt(friend,goal.x,goal.z))friend.idleGoal=goal;
  }
 }
 if(friend.graze>0 || friend.idleGoal)return;
 const idleYaw=Math.atan2(player.x-position.x,player.z-position.z),turn=Math.atan2(Math.sin(idleYaw-friend.g.rotation.y),Math.cos(idleYaw-friend.g.rotation.y));
 const yaw=friend.g.rotation.y+turn*(1-Math.exp(-3.2*dt));
 if(!runtime.boarSceneryBlockedAt(friend,position.x,position.z,yaw))friend.g.rotation.y=yaw;
}

function updateSimulation(dt,now,activeElapsed){if(runtime.updateBedDream(activeElapsed))return;runtime.updateCheatMode();runtime.updateCreative(dt);runtime.updateFriendTrail(activeElapsed);runtime.updateCaravan(activeElapsed);runtime.updateNature(dt,activeElapsed);runtime.updateMonsters(dt,activeElapsed);runtime.updateSpiders(dt,activeElapsed);if(runtime.cinematicRunning||runtime.life<=0)return;runtime.updateCatForm(activeElapsed,now);runtime.levelTime+=activeElapsed;runtime.totalTime+=activeElapsed;if(updateMeteorArena(runtime)||updateBossRageScene(runtime,activeElapsed))return;runtime.updateFallingSigns(dt);runtime.updateBoarWater(dt);runtime.updateOpeningAdventure(dt);runtime.updateLakeExit(dt);runtime.updateLocationExit(dt);runtime.updateFamilyHouseReveal();runtime.updateHomeUI();runtime.updateWinterFreeze(dt);runtime.updateWeather(dt,now);runtime.updateRiverFlow(dt);runtime.updateFishing(dt,now);runtime.updateAdventureItems(activeElapsed);if(runtime.endShown)return;runtime.updateCraftCreatures(dt,now);runtime.updateCraftFires(dt,now);runtime.updateCraftDestruction(dt);if(updateVillageFurniture(runtime,dt))return;runtime.updateHurricaneCarry(dt,now);runtime.updateBoarForm(activeElapsed);for(const __b of [...runtime.friends,...runtime.foes]){if(__b?.g?.userData?.tailPivot)__b.g.userData.tailPivot.rotation.y=Math.sin(now*.006+__b.phase)*.42}if(runtime.level===1){runtime.forestVisual.rotation.z=Math.sin(now*.00045)*.0018;}if(runtime.level===2){runtime.lakeWaves.forEach((m,i)=>{m.material.opacity=.12+Math.sin(now*.0013+i)*.06;m.position.y=.145+Math.sin(now*.001+i)*.003});runtime.waterRippleMatA.opacity=.17+Math.sin(now*.0012)*.045;runtime.waterRippleMatB.opacity=.13+Math.sin(now*.00105+1.4)*.035;runtime.lakeGlint.scale.x=2.35+Math.sin(now*.0008)*.32;runtime.lakeGlint.material.opacity=.18+Math.sin(now*.0011)*.055;}runtime.throwCooldown=Math.max(0,runtime.throwCooldown-dt);runtime.friendAttack=Math.max(0,runtime.friendAttack-dt);runtime.forageTimer-=dt;if(runtime.forageTimer<=0){const activeFood=runtime.apples.filter(a=>!a.done&&!['berry','catberry'].includes(a.type)).length,activeBerries=runtime.apples.filter(a=>!a.done&&['berry','catberry'].includes(a.type)).length;if(activeFood<4){runtime.spawnForage();runtime.notice('🌱 Появилась новая еда! 🍎 Яблоки ищи на деревьях — до них нужно допрыгнуть.')}else if(activeBerries<1&&runtime.life<runtime.diffCfg().playerHP){runtime.spawnForage('berry');runtime.notice('🫐 Где-то появились лечебные ягоды!')}runtime.forageTimer=runtime.rand(14,22)}if(runtime.flashlightObj&&!runtime.hasFlashlight&&now>=runtime.flashlightDropUntil&&Math.hypot(runtime.flashlightObj.position.x-runtime.boy.position.x,runtime.flashlightObj.position.z-runtime.boy.position.z)<1.8){runtime.hasFlashlight=true;removeSceneObject(runtime.scene,runtime.flashlightObj);runtime.flashlightObj=null;runtime.torch.intensity=42;runtime.sound(900,.25);runtime.notice('🔦 Фонарик найден! Теперь можно идти в ночное логово.')} runtime.boy.children[5].rotation.x*=Math.max(0,1-dt*7);for(let i=runtime.shots.length-1;i>=0;i--){const sh=runtime.shots[i],previous=sh.g.position.clone();if(sh.foe===runtime.friend&&runtime.friend&&!runtime.friend.flee)sh.target.copy(runtime.friend.g.position).add(new THREE.Vector3(0,.8,0));sh.t+=dt*2.8;const t=Math.min(1,sh.t);sh.g.position.lerpVectors(sh.start,sh.target,t);sh.g.position.y+=Math.sin(Math.PI*t)*1.7;if(!runtime.clearWallLine(previous,sh.g.position)){removeSceneObject(runtime.scene,sh.g);runtime.shots.splice(i,1);continue}sh.g.rotation.y+=dt*9;if(t>=1){runtime.resolveMeat(sh);runtime.shots.splice(i,1)}}for(const f of runtime.familyMembers){if(!f.done){if(runtime.level===2&&lakeRadiusAt(f.g.position.x,f.g.position.z)<16.2){const q=runtime.nearestSafeSpawn(18,-4,.72)||[18,-4];f.g.position.x=f.x=q[0];f.g.position.z=f.z=q[1]}f.person.rotation.y=0;f.g.rotation.y=Math.atan2(runtime.boy.position.x-f.g.position.x,runtime.boy.position.z-f.g.position.z)}}// v165: classic shooter axes — W/S (or ↑/↓) move forward/back; A/D (or ←/→) strafe relative to camera yaw.
const forward=(runtime.keys.KeyW||runtime.keys.ArrowUp?1:0)-(runtime.keys.KeyS||runtime.keys.ArrowDown?1:0)-runtime.stick.y,side=(runtime.keys.KeyD||runtime.keys.ArrowRight?1:0)-(runtime.keys.KeyA||runtime.keys.ArrowLeft?1:0)+runtime.stick.x;const len=Math.max(1,Math.hypot(forward,side));let dx=(Math.sin(runtime.yaw)*forward-Math.cos(runtime.yaw)*side)/len,dz=(Math.cos(runtime.yaw)*forward+Math.sin(runtime.yaw)*side)/len;if(runtime.hurricaneCarry>0){dx=0;dz=0}// v87: pressing jump close to a friendly boar mounts it directly; no tree/wall pinning is needed.
if(!runtime.islandFlight.active&&runtime.boarFormTime<=0&&runtime.catFormTime<=0&&!runtime.mountedFriend&&runtime.jump&&runtime.friend?.g&&!runtime.friend.flee&&!runtime.friend.windFlightUntil&&runtime.py<.35&&Math.hypot(runtime.boy.position.x-runtime.friend.g.position.x,runtime.boy.position.z-runtime.friend.g.position.z)<2.65){runtime.jump=false;runtime.mountFriendNow(true)}
runtime.friendKnockbackActive=runtime.updateFriendKnockback(dt);if(runtime.friendKnockbackActive&&runtime.mountedFriend){dx=0;dz=0}
const moveSpeed=runtime.mountedFriend?8.6:6;let windSlow=tornadoInfluence(runtime.boy.position,runtime.tornadoState,runtime.shelteredFromWind()).speed;if(runtime.weatherStage>=2&&Math.hypot(dx,dz)>.05){const w=runtime.windVector(now),against=Math.max(0,-(dx*w.x+dz*w.z));windSlow*=windSpeedFactor(against,w.power)}let mx=dx*dt*moveSpeed*windSlow,mz=dz*dt*moveSpeed*windSlow;runtime.updateMountedHop(dt,dx,dz);
// v77 collision solver: trees (including branches), rocks, mountains and lair props use the same solid model.
// v86: while airborne, Timur may pass over the friendly boar so he can actually land on its back.
runtime.dismountLatch.observe(now,runtime.friend?Math.hypot(runtime.boy.position.x-runtime.friend.g.position.x,runtime.boy.position.z-runtime.friend.g.position.z):Infinity);runtime.updateFriendYield(dx,dz,dt);
const friendTouch=!runtime.mountedFriend&&runtime.py<.58&&runtime.friend?.g&&!runtime.friend.flee&&!runtime.friend.windFlightUntil&&Math.hypot(runtime.boy.position.x+mx-runtime.friend.g.position.x,runtime.boy.position.z+mz-runtime.friend.g.position.z)<1.50;
const blockingBoar=runtime.boarBodies().find(b=>b!==runtime.friend&&runtime.boarPlayerContact(b,b.g.position.x,b.g.position.z,b.g.rotation.y,runtime.boy.position.x+mx,runtime.boy.position.z+mz));
if(!friendTouch&&!blockingBoar)runtime.movePlayerCollision(mx,mz);
else if(blockingBoar||friendTouch){
 const body=blockingBoar||runtime.friend;
 const rx=runtime.boy.position.x-body.g.position.x,rz=runtime.boy.position.z-body.g.position.z,rl=Math.max(.001,Math.hypot(rx,rz));
 const tx=-rz/rl,tz=rx/rl,sign=(dx*tx+dz*tz)>=0?1:-1,mag=Math.hypot(mx,mz)*.68;
 const sx=tx*sign*mag,sz=tz*sign*mag;if(!runtime.playerWorldBlocked(runtime.boy.position.x+sx,runtime.boy.position.z+sz)&&(!friendTouch||Math.hypot(runtime.boy.position.x+sx-runtime.friend.g.position.x,runtime.boy.position.z+sz-runtime.friend.g.position.z)>=1.50))runtime.movePlayerCollision(sx,sz)
}
if(Math.hypot(dx,dz)>.05){runtime.boy.rotation.y=runtime.mobile?Math.atan2(dx,dz):runtime.yaw;const walk=Math.sin(now*.014);runtime.boy.children[0].rotation.x=walk*.24;runtime.boy.children[1].rotation.x=-walk*.24;if(runtime.throwCooldown<=.18)runtime.boy.children[5].rotation.x=-walk*.16;runtime.boy.children[6].rotation.x=walk*.16}else{runtime.boy.children[0].rotation.x=runtime.boy.children[1].rotation.x=0;if(runtime.throwCooldown<=.18){runtime.boy.children[5].rotation.x*=Math.max(0,1-dt*9);runtime.boy.children[6].rotation.x*=Math.max(0,1-dt*9)}}
if(runtime.mountedFriend&&(!runtime.friend||runtime.friend.flee)){runtime.mountedFriend=false;runtime.setRiderPose(false);runtime.boy.rotation.z=0;runtime.py=0;runtime.vy=0}
if(runtime.mountedFriend){
 if(runtime.jump){runtime.manualRideJump();runtime.jump=false;}
 {const nearLog=runtime.level===1?runtime.logObstacles.reduce((best,o)=>{const d=runtime.logDistance(o,runtime.boy.position.x,runtime.boy.position.z).distance-(o.r+.48);return Math.min(best,d)},99):99;const bumpTarget=nearLog<0?Math.min(.48,(-nearLog/.48)*.48):0;runtime.rideBump+=(bumpTarget-runtime.rideBump)*Math.min(1,dt*12);const ridingMoving=Math.hypot(dx,dz)>.05;runtime.rideGallop+=(ridingMoving?dt*11:dt*3.5);const gallop=ridingMoving?Math.abs(Math.sin(runtime.rideGallop))*.15:Math.sin(runtime.rideGallop)*.025;const bridgeLift=runtime.familyFloorAt(runtime.boy.position.x,runtime.boy.position.z)+(runtime.level===4&&onRiverBridge(runtime.boy.position.x,runtime.boy.position.z)?BRIDGE_DECK_HEIGHT:0);runtime.py=runtime.riderSeatHeight()+bridgeLift+runtime.rideBump+runtime.rideHop.height+gallop;runtime.vy=0;runtime.friend.g.position.x=runtime.boy.position.x;runtime.friend.g.position.z=runtime.boy.position.z;runtime.friend.g.position.y=bridgeLift+runtime.rideBump+runtime.rideHop.height+gallop*.48;runtime.friend.g.rotation.y=runtime.boy.rotation.y;runtime.friend.b.rotation.x=ridingMoving?Math.sin(runtime.rideGallop)*.08:0;runtime.boy.position.y=runtime.py;runtime.boy.rotation.z=ridingMoving?Math.sin(runtime.rideGallop)*.035:0;runtime.setRiderPose(true);const legKick=Math.sin(runtime.rideGallop)*.18;if(runtime.riderPoseParts.leftLeg)runtime.riderPoseParts.leftLeg.rotation.x=-1.02+legKick;if(runtime.riderPoseParts.rightLeg)runtime.riderPoseParts.rightLeg.rotation.x=-1.02-legKick;runtime.mountedFriendDefense()}
}else{
 // v122: a low fallen branch is a real step-over surface. When Timur walks into it from ground
 // level, lift his feet onto the visible branch instead of leaving the model sunk through it.
 const branchTop=runtime.branchStepHeightAt(runtime.boy.position.x,runtime.boy.position.z);
 if(runtime.py<=.08&&runtime.vy<=.05&&branchTop>0){runtime.py=branchTop;runtime.vy=0;runtime.boy.position.y=runtime.py}
 const onDeck=runtime.level===4&&onRiverBridge(runtime.boy.position.x,runtime.boy.position.z);
 if(onDeck&&runtime.py<BRIDGE_DECK_HEIGHT&&runtime.vy<=.12){runtime.py=BRIDGE_DECK_HEIGHT;runtime.vy=0;}
 const supportNow=runtime.playerSupportHeightAt(runtime.boy.position.x,runtime.boy.position.z),grounded=Math.abs(runtime.py-supportNow)<.13&&runtime.vy<=.12;
 if(grounded){runtime.boy.userData.lastGroundedAt=now;if(Math.abs(runtime.py-supportNow)<.13&&runtime.vy<=.05){runtime.py=supportNow;runtime.boy.position.y=runtime.py}}
 const jumpSupported=grounded||(now-(runtime.boy.userData.lastGroundedAt||0)<140);
 runtime.tryPlayerJump(now,jumpSupported,grounded);
 runtime.movePlayerVertical(dt);
 if(!runtime.islandFlight.active&&runtime.catFormTime<=0&&runtime.boarFormTime<=0&&runtime.friend?.g&&!runtime.friend.flee&&!runtime.friend.windFlightUntil&&runtime.py>.62&&runtime.py<2.35&&runtime.vy<=2.2&&Math.hypot(runtime.boy.position.x-runtime.friend.g.position.x,runtime.boy.position.z-runtime.friend.g.position.z)<1.95){runtime.mountFriendNow()}
}
// v134: lake depth affects Timur and boars. Staying fully submerged too long costs health.
const sink=runtime.lakeDepthAt(runtime.boy.position.x,runtime.boy.position.z)+runtime.puddleDepthAt(runtime.boy.position.x,runtime.boy.position.z);if(sink>0){const swimSink=sink;runtime.boy.position.y=runtime.py-swimSink;if(runtime.mountedFriend&&runtime.friend?.g)runtime.friend.g.position.y=runtime.rideBump+runtime.rideHop.height+(Math.abs(Math.sin(runtime.rideGallop))*.15)*.48-swimSink}for(const q of runtime.foes){if(!q.flee)q.g.position.y=-Math.min(runtime.lakeDepthAt(q.g.position.x,q.g.position.z),[2,4].includes(runtime.level)?Infinity:BOAR_MAX_WATER_DEPTH)}if(runtime.friend?.g&&!runtime.mountedFriend&&!runtime.friend.flee)runtime.friend.g.position.y=-Math.min(runtime.lakeDepthAt(runtime.friend.g.position.x,runtime.friend.g.position.z),[2,4].includes(runtime.level)?Infinity:BOAR_MAX_WATER_DEPTH);
runtime.updateUnderwater(dt);
runtime.invuln=Math.max(0,runtime.invuln-dt);
for(const f of runtime.familyMembers){if(!f.done&&f.g.visible&&!(runtime.level===1&&runtime.opening&&!runtime.opening.canRescue)&&Math.hypot(f.x-runtime.boy.position.x,f.z-runtime.boy.position.z)<2){f.done=true;removeSceneObject(runtime.scene,f.g);runtime.familyFound=Math.min(4,runtime.familyFound+1);runtime.statsData.family++;runtime.levelFamilyDone++;runtime.life=runtime.diffCfg().playerHP;runtime.food=runtime.foodCapacity();if(runtime.friend)runtime.friendHP=runtime.diffCfg().friendHP;runtime.invuln=3;runtime.score+=runtime.diffScore(50);runtime.sound(880,.25,'sine');if(runtime.level===1&&runtime.opening)runtime.opening.update({friend:!!runtime.friend,mounted:runtime.mountedFriend,rescued:true});runtime.showFamilyPopup(f.role,f)}}
for(let i=runtime.defeatedBoars.length-1;i>=0;i--){const f=runtime.defeatedBoars[i];f.fleeTime+=dt;runtime.moveBoarToward(f,f.g.position.x+f.fleeDir.x*10,f.g.position.z+f.fleeDir.z*10,(f.fleeSpeed||6.5)+f.fleeTime*1.8,dt);f.b.rotation.z=Math.sin(now*.025)*.08;f.b.position.y=Math.abs(Math.sin(now*.025))*.10;if(Math.abs(f.g.position.x)>55||Math.abs(f.g.position.z)>55){removeSceneObject(runtime.scene,f.g);runtime.defeatedBoars.splice(i,1)}}
if(runtime.friend&&!runtime.friend.monsterFocus&&!runtime.friend.spiderFear&&!runtime.friend.waterEscaping&&!runtime.friend.exitBreaking&&!runtime.mountedFriend&&!runtime.friendYieldActive&&!runtime.friendKnockbackActive&&!runtime.friend.knockback?.active){runtime.friend.b.rotation.z*=Math.max(0,1-dt*8);runtime.friend.b.position.y*=Math.max(0,1-dt*8);runtime.friend.blinkTimer-=dt;if(runtime.friend.blinkTimer<=0){for(const e of (runtime.friend.eyes||[]))e.scale.y=.012;setTimeout(()=>{if(runtime.friend)for(const e of (runtime.friend.eyes||[]))e.scale.y=.07},120);runtime.friend.blinkTimer=runtime.rand(2.2,5.5)}runtime.friend.idleTimer-=dt;if(runtime.friend.combatIgnoreTime>0){runtime.friend.combatIgnoreTime-=dt;if(runtime.friend.combatIgnoreTime<=0)runtime.friend.combatIgnoredTarget=null;}if(runtime.friend.graze>0){runtime.friend.graze-=dt;runtime.friend.b.rotation.x=.28+Math.sin(now*.004)*.06;runtime.friend.b.position.y=-.10;runtime.friend.g.rotation.y+=Math.sin(now*.0015)*dt*.25}else{runtime.friend.b.rotation.x*=Math.max(0,1-dt*5)}const target=chooseCompanionThreat(runtime.friend);if(target){runtime.friend.idleGoal=null;runtime.friend.graze=0;const td=runtime.friend.g.position.distanceTo(target.g.position);const combatYaw=Math.atan2(target.g.position.x-runtime.friend.g.position.x,target.g.position.z-runtime.friend.g.position.z),combatTurn=Math.atan2(Math.sin(combatYaw-runtime.friend.g.rotation.y),Math.cos(combatYaw-runtime.friend.g.rotation.y));if(runtime.boarsInContact(runtime.friend,target,.25)){const yaw=runtime.friend.g.rotation.y+combatTurn*(1-Math.exp(-7*dt));if(!runtime.boarSceneryBlockedAt(runtime.friend,runtime.friend.g.position.x,runtime.friend.g.position.z,yaw))runtime.friend.g.rotation.y=yaw;}if(!runtime.boarsInContact(runtime.friend,target,.25)||runtime.friendAttack>.12){moveCompanionInCombat(runtime.friend,target,td,dt)}else if(runtime.friendAttack<=0&&runtime.clearWallLine(runtime.friend.g.position.clone().add(new THREE.Vector3(0,.8,0)),target.g.position.clone().add(new THREE.Vector3(0,.8,0)))){runtime.friendAttack=.92;target.b.rotation.x=-.24;runtime.friend.b.rotation.x=-.18;
const ax=target.g.position.x-runtime.friend.g.position.x,az=target.g.position.z-runtime.friend.g.position.z,al=Math.max(.01,Math.hypot(ax,az));const counterDamage=target.ragePhase!==0;const braced=-ax/al*Math.sin(target.g.rotation.y)-az/al*Math.cos(target.g.rotation.y)>.25;if(target.isBoss)runtime.bossRepelsFriend(target,runtime.friend);else runtime.moveRecoilBoar(runtime.friend,-ax/al*.16,-az/al*.16);
runtime.bossBattleImpact((runtime.friend.g.position.x+target.g.position.x)/2,(runtime.friend.g.position.z+target.g.position.z)/2);runtime.sound(target.isBoss?105:145,.18,'triangle');
if(target.isBoss){hitEncounterBoss(runtime,target,ax,az,al)}else if(target.isMinion){runtime.hitBossMinion(target,ax,az,al)}else{runtime.foes.splice(runtime.foes.indexOf(target),1);runtime.sendBoarAway(target,'defeated');runtime.levelBoarsDone++;runtime.statsData.minions++;runtime.score+=runtime.diffScore(25);runtime.softBoarDefeatSound();runtime.notice('💚 Побеждённый кабанчик испугался и убегает!')}if(braced&&(!target.isBoss||counterDamage))runtime.friendHP--;if(runtime.friendHP<=0){removeSceneObject(runtime.scene,runtime.friend.g);runtime.friend=null;runtime.notice('💔 Кабанчик-друг пал в бою')}}}else{runtime.friend.combatTarget=null;companionIdle(runtime.friend,dt)}}

if(!freePlay(runtime)&&runtime.level===1){runtime.portalObj.g.visible=false;if(runtime.questsComplete()&&runtime.opening?.passageOpen&&Math.abs(runtime.boy.position.x)<3.5&&runtime.boy.position.z<-41){runtime.score+=Math.max(0,Math.round(120-runtime.levelTime));runtime.campaignProgress.enteredTutorial();runtime.loadLevel(2);runtime.notice('🌊 Вы вышли к озеру. Друг кабанчик идёт с Тимуром!')}}
else if(!freePlay(runtime)&&runtime.level===2){runtime.portalObj.g.visible=false;if(runtime.lakeExitReady()&&Math.abs(runtime.boy.position.x)<3.5&&runtime.boy.position.z<-41){runtime.score+=Math.max(0,Math.round(120-runtime.levelTime));runtime.loadLevel(3);runtime.notice('🏘️ Вы дошли до деревни. Ищи дом, где спрятался братик!')}}
else if(!freePlay(runtime)&&runtime.locationExit){runtime.portalObj.g.visible=false;if(runtime.locationExitReady()&&Math.abs(runtime.boy.position.x)<3.5&&runtime.boy.position.z<-41){runtime.score+=Math.max(0,Math.round(120-runtime.levelTime));const destination=runtime.locationExit.config.destination,hadFriend=!!runtime.friend;runtime.loadLevel(runtime.level+1);runtime.notice('🚶 Вы прошли '+destination.toLowerCase()+'.'+(hadFriend?' Кабанчик-друг идёт вместе с Тимуром.':''))}}
if(runtime.level===6&&runtime.bossVictoryTimer!==null&&!runtime.win){runtime.bossVictoryTimer=Math.max(0,runtime.bossVictoryTimer-dt);runtime.bossFireworkTimer-=dt;if(runtime.bossFireworkTimer<=0){runtime.spawnVictoryFirework();runtime.bossFireworkTimer=.32}if(runtime.bossVictoryTimer<=0)runtime.finishBossVictory()}
const actorFrameDt=dt;for(const f of runtime.foes){const distance=Math.hypot(f.g.position.x-runtime.boy.position.x,f.g.position.z-runtime.boy.position.z),distant=runtime.distanceOptimizations&&!f.isBoss&&!f.attackLeap&&!(f.stagger>0)&&distance>30&&!runtime.boarShouldChasePlayer(f,distance)&&(!runtime.friend||f.g.position.distanceToSquared(runtime.friend.g.position)>400)&&!runtime.shots.some(sh=>sh.g.position.distanceToSquared(f.g.position)<144);const dt=distantActorDt(f,actorFrameDt,distant);if(!dt)continue;if(f.monsterFocus||f.waterEscaping||f.spiderFear>0&&!f.exitBreaking)continue;if(f.entering){if(!f.entryPath)f.entryPath=findGridPath({x:f.g.position.x,z:f.g.position.z},{x:f.entryX,z:f.entryZ},runtime.companionNavBlocked(f),{step:.8,bound:43,maxNodes:22000});while(f.entryPath.length&&Math.hypot(f.entryPath[0].x-f.g.position.x,f.entryPath[0].z-f.g.position.z)<.5)f.entryPath.shift();const entryGoal=f.entryPath[0]||{x:f.entryX,z:f.entryZ};runtime.moveBoarToward(f,entryGoal.x,entryGoal.z,5,dt);f.b.position.y=Math.abs(Math.sin(now*.02))*.1;if(Math.hypot(f.g.position.x-f.entryX,f.g.position.z-f.entryZ)<1)f.entering=false;continue;}f.entryGrace=Math.max(0,(f.entryGrace||0)-dt);f.phase+=dt;f.stagger=Math.max(0,(f.stagger||0)-dt);if(f.isBoss){f.b.position.y=Math.sin(now*.004)*.035;f.b.rotation.z=Math.sin(now*.0032)*.018}const d=Math.hypot(f.g.position.x-runtime.boy.position.x,f.g.position.z-runtime.boy.position.z);const chasing=!!f.charge||runtime.boarShouldChasePlayer(f,d);f.bolt.visible=!f.flee&&(chasing||(attacksPlayer(runtime.boarFormTime+runtime.catFormTime)&&d<=1.05));if(chasing){const chaseSpeed=(f.openingBoar&&runtime.opening?1.4:f.isBoss?(f.baseSpeed??bossPhaseRules[f.ragePhase??0].speed)*runtime.bossRage:1.65)*(.65+runtime.diffCfg().speedMult*.55);if(!(f.stagger>0)){if(f.isBoss&&f.ragePhase===3)moveChargingBoss(runtime,f,dt,chaseSpeed);else runtime.moveBoarToward(f,runtime.boy.position.x,runtime.boy.position.z,chaseSpeed,dt);}}else if(!f.isBoss){
  f.roamTimer=(f.roamTimer??0)-dt; f.roamPause=(f.roamPause??0)-dt; f.blinkTimer=(f.blinkTimer??runtime.rand(1,4))-dt;
  if(f.blinkTimer<=0){for(const e of (f.eyes||[]))e.scale.y=.012; f._blink=.12; f.blinkTimer=runtime.rand(2.4,6)}
  if(f._blink>0){f._blink-=dt;if(f._blink<=0)for(const e of (f.eyes||[]))e.scale.y=.07}
  if(f.graze>0){f.graze-=dt;f.b.rotation.x=.25+Math.sin(now*.004+f.phase)*.05;f.b.position.y=-.08}
  else if(f.roamPause>0){f.b.rotation.x*=Math.max(0,1-dt*5)}
  else{
    if(f.roamTimer<=0||Math.hypot((f.roamX??f.g.position.x)-f.g.position.x,(f.roamZ??f.g.position.z)-f.g.position.z)<1){
      if(Math.random()<.38){f.graze=runtime.rand(1.4,3.2);f.roamPause=runtime.rand(.4,1.2)}
      const a=runtime.rand(0,Math.PI*2),r=runtime.rand(3,8);f.roamX=Math.max(-40,Math.min(40,f.g.position.x+Math.sin(a)*r));f.roamZ=Math.max(-40,Math.min(40,f.g.position.z+Math.cos(a)*r));f.roamTimer=runtime.rand(3.5,7.5)
    }
    if(f.graze<=0){runtime.moveBoarToward(f,f.roamX,f.roamZ,.75,dt)}
  }
}else{f.g.rotation.y+=dt*.2}if(attacksPlayer(runtime.boarFormTime+runtime.catFormTime)&&d<4){f.b.rotation.x=-.11;f.b.rotation.z=Math.sin(now*.035)*.045;f.b.position.z=Math.sin(now*.018)*.10}else{f.b.rotation.x=0;f.b.rotation.z=0;f.b.position.z=0}f.b.position.y=0;const attackDist=runtime.boarAttackDistance(f);f.attackLeap=attacksPlayer(runtime.boarFormTime+runtime.catFormTime)?Math.max(0,(f.attackLeap||0)-dt):0;const attackLine=runtime.clearWallLine(f.g.position.clone().add(new THREE.Vector3(0,.8,0)),runtime.boy.position.clone().add(new THREE.Vector3(0,1,0)));if(!(f.entryGrace>0)&&!f.attackLeap&&d<attackDist+1&&runtime.invuln<=0&&runtime.boarFormTime<=0&&runtime.catFormTime<=0&&attackLine&&!(f.stagger>0)&&!(f.openingBoar&&runtime.opening?.hit)&&(!f.isBoss||f.ragePhase!==3||f.charge&&f.charge.windup<=0))f.attackLeap=.6;if(f.attackLeap>0){const progress=1-f.attackLeap/.6;f.b.position.y=Math.sin(progress*Math.PI)*.55;f.b.rotation.x=-Math.sin(progress*Math.PI)*.18;if(!f.isBoss||f.ragePhase!==3)runtime.moveBoarToward(f,runtime.boy.position.x,runtime.boy.position.z,4,dt)}
if(f.attackLeap>0&&f.attackLeap<.2&&d<attackDist&&runtime.invuln<=0&&runtime.boarFormTime<=0&&runtime.catFormTime<=0&&runtime.clearWallLine(f.g.position.clone().add(new THREE.Vector3(0,.8,0)),runtime.boy.position.clone().add(new THREE.Vector3(0,1,0)))){if(f.openingBoar&&runtime.opening){runtime.opening.hit=true;runtime.life=Math.max(1,runtime.life-1)}else runtime.life--;runtime.damage++;runtime.statsData.damage++;runtime.invuln=3;runtime.softBoarAttackSound();runtime.playerHitFeedback('boar',f);
 if(f.isBoss){
   const ax=f.g.position.x-runtime.boy.position.x,az=f.g.position.z-runtime.boy.position.z,al=Math.max(.001,Math.hypot(ax,az));
   f.g.position.x+=ax/al*.85;f.g.position.z+=az/al*.85;f.stagger=1.15;f.charge=null;
   runtime.notice(runtime.life>0?'💥 Босс таранит! Он отшатнулся — уходи в сторону, пока есть окно!':'💔 Игра окончена.');
 }else runtime.notice(runtime.life>0?'💥 Кабан атаковал! Отбеги и брось еду 🍎':'💔 Игра окончена.');
 if(runtime.life<=0)runtime.showEnd(false)}}if(runtime.level===6){const boss=runtime.foes.find(f=>f.isBoss);if(boss){if(boss.ragePhase>=1)runtime.bossSummon-=dt;if(boss.ragePhase>=1&&runtime.bossSummon<=0){const minions=runtime.foes.filter(f=>!f.isBoss).length;if(minions<4){const count=Math.min(2,4-minions);for(let k=0;k<count;k++){if(!runtime.creatureRoom(1,true))break;const awayX=boss.g.position.x-runtime.boy.position.x,awayZ=boss.g.position.z-runtime.boy.position.z,a=Math.atan2(awayX,awayZ)+(k?-.12:.12),m=runtime.makeBoar(0,0,false);m.isMinion=true;
 const spawn=runtime.minionSpawnPoint(m,a);if(!spawn){removeSceneObject(runtime.scene,m.g);continue}
 m.g.position.set(spawn.x,0,spawn.z);m.g.rotation.y=Math.atan2(-spawn.x,-spawn.z);
 // Summoned boars use the same route controller as combat immediately.
 // A separate fixed entry target could be inside a skull, tree or another boar.
 m.entering=false;m.entryGrace=2;m.isMinion=true;m.hp=1;m.maxHp=1;m.stagger=0;runtime.settleBoarOnGround(m);runtime.foes.push(m)}runtime.notice(`👑 Босс призвал ${count} кабанчика-миньона! Накорми одного, чтобы получить друга.`)}runtime.bossSummon=runtime.rand(8,13)}if(!boss.eyeGlow){const eyeMat=new THREE.MeshBasicMaterial({color:0xff4a16}),catBoss=!!bonusArena(runtime);boss.eyeGlow=[];for(const side of [-1,1])boss.eyeGlow.push(runtime.sphere(boss.b,eyeMat,side*(catBoss?.28:.34),catBoss?1.505:1.01,catBoss?1.30:1.39,catBoss?.07:.10));boss.rageLight=runtime.makeEffectLight(0xff5420,0,24,1.35);boss.rageLight.userData.primary=true;boss.rageLight.position.set(0,1.08,1.48);boss.b.add(boss.rageLight);boss.aura.visible=false;boss.auraGlow=makeBossGroundGlow();boss.g.add(boss.auraGlow);boss.crownLight=runtime.makeEffectLight(0xff2d00,8,28,1.25);boss.crownLight.position.set(0,2.2,0);boss.g.add(boss.crownLight)}const eyePower=.18+(boss.ragePhase??0)*.27;for(const e of boss.eyeGlow)e.scale.setScalar(1+eyePower*.55);boss.rageLight.intensity=8+eyePower*13+(boss.hp<=2?7:0);boss.crownLight.intensity=7+eyePower*10+(boss.hp<=2?5:0);boss.auraGlow.material.opacity=.42+eyePower*.38+Math.sin(now*.008)*.06;boss.attackCd-=dt;const bossBoyDist=Math.hypot(boss.g.position.x-runtime.boy.position.x,boss.g.position.z-runtime.boy.position.z);if(attacksPlayer(runtime.boarFormTime+runtime.catFormTime)&&boss.attackCd<=0&&bossBoyDist>6.5&&boss.ragePhase>0&&runtime.fireballs.length<6&&!(boss.stagger>0)){const {spread,fireDelay}=bossPhaseRules[boss.ragePhase],shotsN=Math.min(spread.length,6-runtime.fireballs.length);for(let k=0;k<shotsN;k++){const a=Math.atan2(runtime.boy.position.x-boss.g.position.x,runtime.boy.position.z-boss.g.position.z)+spread[k];const fg=new THREE.Group(),core=new THREE.Mesh(runtime.fireballAssets.coreGeometry,runtime.fireballAssets.coreMaterial),flame=new THREE.Mesh(runtime.fireballAssets.flameGeometry,runtime.fireballAssets.flameMaterial),light=runtime.makeEffectLight(0xff5a18,9,9);fg.add(core,flame,light);const launchHeight=bonusArena(runtime)?3.1:1.35;fg.position.set(boss.g.position.x+Math.sin(a),boss.g.position.y+launchHeight,boss.g.position.z+Math.cos(a));runtime.scene.add(fg);runtime.fireballs.push({g:fg,a,flame,light,launchHeight})}boss.attackCd=fireDelay;runtime.effect('fire');runtime.notice(shotsN>1?'🔥 Босс выпускает веер огня!':'🔥 Босс швыряет огонь!')}}runtime.updateBossFireballs(dt,now);for(const [t,b] of runtime.burningTrees){b.time-=dt;runtime.updateLivingFire(t,b,now);if(Math.hypot(t.position.x-runtime.boy.position.x,t.position.z-runtime.boy.position.z)<b.damageRadius&&runtime.invuln<=0){runtime.life--;runtime.statsData.damage++;runtime.invuln=2.4;runtime.playerHitFeedback('fire');runtime.notice(runtime.life>0?'🔥 Слишком близко к горящему дереву! -1❤️':'🔥 Тимур обжёгся у горящего дерева.');if(runtime.life<=0)runtime.showEnd(false)}if(b.time<=0){t.remove(b.light);if(b.flames)t.remove(b.flames);for(const a of runtime.apples){if(!a.done&&(a.tree===t||a.g?.userData?.appleTree===t)){a.done=true;removeSceneObject(runtime.scene,a.g)}}t.visible=false;runtime.makeCharredTreeRemains(t.position.x,t.position.z,1);runtime.burningTrees.delete(t);runtime.notice('🪵 Дерево сгорело — остался метровый обгоревший пень с обломанными ветвями.')}}}for(let i=runtime.battleFx.length-1;i>=0;i--){const fx=runtime.battleFx[i];fx.t+=dt;const k=fx.t/.42;fx.g.scale.setScalar(1+k*3.2);fx.ring.material.opacity=Math.max(0,1-k);for(let j=1;j<fx.g.children.length;j++){const p=fx.g.children[j];p.position.y+=dt*1.5;p.material.opacity=Math.max(0,1-k);p.material.transparent=true}if(k>=1){removeSceneObject(runtime.scene,fx.g);runtime.battleFx.splice(i,1)}}
if(runtime.friend){(!runtime.friend.waterEscaping&&runtime.repairCompanion(runtime.mountedFriend?runtime.playerBoarBody():runtime.friend));if(runtime.mountedFriend){runtime.friend.g.position.x=runtime.boy.position.x;runtime.friend.g.position.z=runtime.boy.position.z}}for(const f of [...runtime.boarBodies(),...runtime.defeatedBoars])if(!(runtime.mountedFriend&&f===runtime.friend)){runtime.resolveBoarClearance(f);if(!f.waterEscaping)runtime.repairCompanion(f);}if(runtime.mountedFriend||runtime.boarFormTime>0){runtime.resolveBoarClearance(runtime.playerBoarBody(),false);if(runtime.mountedFriend&&runtime.friend){runtime.friend.g.position.x=runtime.boy.position.x;runtime.friend.g.position.z=runtime.boy.position.z}}
if(runtime.level===1&&runtime.opening?.passageStarted&&!runtime.opening.passageOpen&&runtime.friend){const t=runtime.opening.passageTime;runtime.friend.b.rotation.x=t<1.1?-.16*Math.sin(t/1.1*Math.PI):Math.sin((t-1.1)*7)*.1;}
for(const f of runtime.boarBodies()){const calm=f.graze>0&&!f.flee&&!f.attackLeap&&!(f.stagger>0)&&runtime.lakeDepthAt(f.g.position.x,f.g.position.z)<.08&&(runtime.currentSeason==='summer'||runtime.currentSeason==='spring')&&(f===runtime.friend?!runtime.mountedFriend&&!runtime.friendYieldActive&&!runtime.friendKnockbackActive&&runtime.friend.g.position.distanceTo(runtime.boy.position)<3&&!runtime.foes.some(q=>q!==runtime.friend&&q.g.position.distanceTo(runtime.friend.g.position)<10):!runtime.boarShouldChasePlayer(f,Math.hypot(f.g.position.x-runtime.boy.position.x,f.g.position.z-runtime.boy.position.z)));runtime.updateBoarChewing(f,now,calm)}
if(runtime.fishingTarget)runtime.boy.rotation.y=Math.atan2(runtime.fishingTarget.x-runtime.boy.position.x,runtime.fishingTarget.z-runtime.boy.position.z);runtime.boy.position.y+=runtime.terrainHeightAt(runtime.boy.position.x,runtime.boy.position.z);for(const q of new Set([...runtime.boarBodies(),...runtime.defeatedBoars])){if(runtime.mountedFriend&&q===runtime.friend)q.g.position.y+=runtime.terrainHeightAt(q.g.position.x,q.g.position.z);else runtime.settleBoarOnGround(q);if(q.auraGlow)conformBossGroundGlow(q,runtime.groundSurfaceHeightAt);else if(q.aura?.visible&&q.g.visible)conformGroundIndicator(q.g,q.aura,runtime.groundSurfaceHeightAt,.045);}for(const a of runtime.apples){if(runtime.level===4&&!a.done&&Math.abs(a.z-riverCenterAt(a.x))<4.6){a.done=true;removeSceneObject(runtime.scene,a.g);continue}if(runtime.canCollectForage(a))runtime.collectForageItem(a)}runtime.act=false;runtime.hud(false)}
 return {
  bindings:{
"updateSimulation":{get:()=>updateSimulation}
  },
  initialize(){

  }
 };

}
