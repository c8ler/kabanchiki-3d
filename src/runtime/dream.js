import * as THREE from '../../vendor/three/three.module.min.js';
import {DreamVisit} from '../dream-visit.js?v=222';
export function createModule(runtime){
 let dreamVisit;
 const fields=['level','levelTime','worldEpoch','score','familyFound','levelBoarsDone','levelBoarsTotal','levelFamilyDone','levelFamilyTotal','life','food','nextRegularFood','fishStock','yellowAppleStock','yellowMushroomStock','friend','friendHP','invuln','hasFlashlight','craftUnlocked','homeUnlocked','catFormTime','boarFormTime','weatherStage','weatherBaseSky','nextLightningAt','forageTimer','locationExit','opening','yaw','pitch','camMode'];
 const lists=['foes','friends','familyMembers','apples','adventurePickups'];
 function nearBed(){if(runtime.level!==3||!runtime.familyHideout.visible||runtime.mountedFriend||runtime.py>1.2)return false;const p=runtime.insideBed.getWorldPosition(new THREE.Vector3()),q=runtime.familyHideout.worldToLocal(runtime.boy.position.clone());return Math.abs(q.x)<2.35&&Math.abs(q.z)<2.1&&Math.hypot(p.x-runtime.boy.position.x,p.z-runtime.boy.position.z)<1.65}
 function snapshot(){const nodes=[];runtime.scene.traverse(o=>nodes.push([o,o.visible]));return{state:Object.fromEntries(fields.map(k=>[k,runtime[k]])),lists:Object.fromEntries(lists.map(k=>[k,runtime[k].map(item=>({item,parent:item.g?.parent}))])),nodes,position:runtime.boy.position.clone(),rotation:runtime.boy.rotation.clone(),bombs:[...runtime.armedBombs],effects:[...runtime.blastEffects],shots:[...runtime.shots],inventory:{...runtime.adventureInventory},homeWood:runtime.home.wood,stats:{...runtime.statsData},tornado:{...runtime.tornadoState},sky:runtime.scene.background.clone(),fog:{color:runtime.scene.fog.color.clone(),near:runtime.scene.fog.near,far:runtime.scene.fog.far},sun:{color:runtime.sun.color.clone(),intensity:runtime.sun.intensity},hemi:runtime.hemi.intensity,ground:runtime.ground.material.color.clone(),exposure:runtime.renderer.toneMappingExposure}}
 function startBedDream(){
  if(!runtime.started||runtime.paused||runtime.cinematicRunning||runtime.endShown||runtime.life<=0||dreamVisit.active||!nearBed())return false;
  const saved=snapshot();dreamVisit.enter(saved);runtime.clearInput();runtime.stopFishing();runtime.$('sleepAction').hidden=true;
  runtime.playCinematic('sleep',()=>{if(saved.state.friend?.g)saved.state.friend.g.visible=false;for(const b of saved.bombs){b.g.removeFromParent();b.ring.removeFromParent()}runtime.armedBombs.length=0;for(const b of saved.effects)b.g.removeFromParent();runtime.blastEffects.length=0;for(const shot of saved.shots)shot.g.removeFromParent();runtime.shots.length=0;runtime.friend=null;runtime.enterSandbox(true);runtime.playCinematic('dream',()=>{runtime.paused=false;runtime.notice('💤 У тебя две минуты на острове. Прыгни, чтобы взлететь!');runtime.hud()},{form:'human'})},{form:runtime.catFormTime>0?'cat':runtime.boarFormTime>0?'boar':'human'});return true;
 }
 function wakeFromDream(showScene=false){
  if(!dreamVisit.active)return false;const visitedIsland=runtime.level===7;const saved=dreamVisit.leave();if(runtime.cinematicRunning){runtime.cinematicRunning=false;runtime.cinematicFinish=null;runtime.cineClear();runtime.$('cinematic').style.display='none';runtime.stopCinematicMusic()}
  runtime.leaveSandbox();runtime.stopFishing();runtime.endBoarForm();if(runtime.friend&&runtime.friend!==saved.state.friend)runtime.friend.g.removeFromParent();
  for(const b of runtime.armedBombs){runtime.disposePickupVisual(b.g);b.ring.removeFromParent();b.ring.geometry.dispose()}runtime.armedBombs.length=0;runtime.armedBombs.push(...saved.bombs);for(const b of saved.bombs)runtime.scene.add(b.g,b.ring);
  for(const b of runtime.blastEffects){b.g.removeFromParent();b.g.geometry.dispose();b.g.material.dispose()}runtime.blastEffects.length=0;runtime.blastEffects.push(...saved.effects);for(const b of saved.effects)runtime.scene.add(b.g);
  for(const shot of runtime.shots)shot.g.removeFromParent();runtime.shots.length=0;runtime.shots.push(...saved.shots);for(const shot of saved.shots)runtime.scene.add(shot.g);
  for(const k of lists){
   for(const item of runtime[k])item.g?.removeFromParent();
   runtime[k].length=0;
   for(const {item,parent} of saved.lists[k]){
    runtime[k].push(item);
    if(parent&&item.g.parent!==parent)parent.add(item.g);
   }
  }
  for(const [k,v]of Object.entries(saved.state)){const descriptor=Object.getOwnPropertyDescriptor(runtime,k);if(descriptor?.set)runtime[k]=v}
  Object.assign(runtime.adventureInventory,saved.inventory);runtime.home.wood=saved.homeWood;Object.assign(runtime.statsData,saved.stats);Object.assign(runtime.tornadoState,saved.tornado);runtime.tornadoVisual.reset();
  for(const [node,visible]of saved.nodes)node.visible=visible;
  runtime.scene.background.copy(saved.sky);runtime.scene.fog.color.copy(saved.fog.color);runtime.scene.fog.near=saved.fog.near;runtime.scene.fog.far=saved.fog.far;runtime.sun.color.copy(saved.sun.color);runtime.sun.intensity=saved.sun.intensity;runtime.hemi.intensity=saved.hemi;runtime.ground.material.color.copy(saved.ground);runtime.renderer.toneMappingExposure=saved.exposure;
  runtime.boy.position.copy(saved.position);runtime.boy.rotation.copy(saved.rotation);runtime.py=runtime.familyFloorAt(saved.position.x,saved.position.z);runtime.vy=0;runtime.mountedFriend=false;runtime.setRiderPose(false);runtime.clearInput();runtime.paused=false;runtime.wallCacheEpoch=-1;runtime.sceneryEpoch=-1;runtime.rebuildWorldSurface();runtime.refreshBlastSurface();runtime.craftWorld.visible(runtime.level);runtime.spiderLife.visit(runtime.level);runtime.syncCraftUI();const hasRoom=runtime.food+runtime.fishStock+runtime.yellowAppleStock+runtime.yellowMushroomStock<runtime.foodCapacity();
  if(visitedIsland&&hasRoom){runtime.food++;runtime.nextRegularFood='apple';}
  runtime.hud();
  const afterWake=()=>{
   runtime.paused=false;
   runtime.notice(visitedIsland&&hasRoom?'🌤 Тимур проснулся. Подарок совы: яблоко 🍎':'🌤 Тимур проснулся у кровати. Вот это приснилось!');
  };
  if(showScene&&visitedIsland)runtime.playCinematic('wake',afterWake);
  else afterWake();
  return true;
 }
 function updateBedDream(seconds=0){const active=runtime.started&&!runtime.paused&&!runtime.cinematicRunning&&!runtime.endShown&&runtime.life>0;runtime.$('sleepAction').hidden=!active||dreamVisit.active||!nearBed();if(dreamVisit.active&&active&&dreamVisit.step(seconds))return wakeFromDream(true);return false}
 return{bindings:{dreamVisit:{get:()=>dreamVisit},startBedDream:{get:()=>startBedDream},wakeFromDream:{get:()=>wakeFromDream},updateBedDream:{get:()=>updateBedDream}},initialize(){dreamVisit=new DreamVisit();runtime.$('sleepAction').onclick=startBedDream;runtime.$('dreamWakeTimer').onclick=()=>{if(!runtime.paused&&!runtime.cinematicRunning)wakeFromDream(true)}}}
}
