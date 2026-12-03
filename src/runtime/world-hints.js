import {remainingExitTasks} from "../exit-hints.js?v=222";
import * as THREE from "../../vendor/three/three.module.min.js";

// Owns 2 bindings. See docs/architecture.md for startup order.
export function createModule(runtime){
 let hintPoint;

function updateAdventureHints(now){
 runtime.syncCaravanUI();runtime.updateBedDream(0);const active=runtime.started&&!runtime.paused&&!runtime.cinematicRunning&&!runtime.endShown&&runtime.life>0;runtime.adventureHud.active(active);runtime.$('bombAction').hidden=!active||runtime.mountedFriend||runtime.adventureInventory.bombs<=0;runtime.$('dismountAction').hidden=!active||!runtime.mountedFriend;if(!active)return;
 runtime.camera.updateMatrixWorld();
 const screen=(x,y,z)=>{hintPoint.set(x,y,z).project(runtime.camera);if(hintPoint.z<-1||hintPoint.z>1||Math.abs(hintPoint.x)>.95||Math.abs(hintPoint.y)>.9)return null;return {x:(hintPoint.x*.5+.5)*innerWidth,y:(-.5*hintPoint.y+.5)*innerHeight}};
 let goal=null,exitHint=null;
 const boss=runtime.level===6?runtime.foes.find(f=>f.isBoss):null;
 const player=runtime.boy.position;
 const opacity=(distance,near,far)=>.82*Math.max(0,Math.min(1,(far-distance)/(far-near)));
 const dreamTimer=runtime.$('dreamWakeTimer');
 dreamTimer.hidden=!runtime.dreamVisit.active;
 if(runtime.dreamVisit.active){
  const text='💤 '+runtime.formatTime(runtime.dreamVisit.remaining)+' · Проснуться';
  if(dreamTimer.textContent!==text)dreamTimer.textContent=text;
 }else if(boss){
  const point=screen(boss.g.position.x,boss.g.position.y+4.6,boss.g.position.z);
  if(point)goal={...point,text:'Босс · '+boss.hp+'/'+boss.maxHp,ratio:boss.hp/boss.maxHp,kind:'boss'};
 }else if(runtime.level<6){
  const z=runtime.level===1?-33:-37,point=screen(0,3.1,z);
  const alpha=opacity(Math.hypot(player.x,player.z-z),22,52);
  if(point&&alpha>0){
   const tasks=remainingExitTasks({level:runtime.level,boarsDone:runtime.levelBoarsDone,boarsTotal:runtime.levelBoarsTotal,familyDone:runtime.levelFamilyDone,familyTotal:runtime.levelFamilyTotal,missingRoles:runtime.familyMembers.filter(f=>!f.done).map(f=>f.role)});
   const open=runtime.level===1?runtime.opening?.passageOpen:runtime.level===2?runtime.lakeExitReady():runtime.locationExitReady();
   exitHint={...point,text:tasks.length?'Осталось: '+tasks.join(' · '):open?'Путь открыт →':'Друг открывает путь',kind:'exit',opacity:alpha};
  }
  const member=runtime.familyMembers.find(f=>!f.done&&f.g.visible);
  if(member){
   const p=member.g.position,alpha=opacity(p.distanceTo(player),13,28);
   const at=alpha>0&&screen(p.x,p.y+2.5,p.z);
   if(at)goal={...at,text:['Мама','Папа','Братик','Бабушка'][member.role]+' · подойди',kind:'goal',opacity:alpha};
  }
 }
 runtime.adventureHud.hint('goal',goal);
 runtime.adventureHud.hint('exit',exitHint);
 let ally=null;if(runtime.friend?.g&&runtime.friend.g.position.distanceTo(runtime.boy.position)<16&&!runtime.mountedFriend){const point=screen(runtime.friend.g.position.x,runtime.friend.g.position.y+2.5*runtime.boarScale(runtime.friend),runtime.friend.g.position.z);if(point)ally={...point,text:'Друг · '+runtime.friendHP+'/'+runtime.diffCfg().friendHP,ratio:runtime.friendHP/runtime.diffCfg().friendHP};}runtime.adventureHud.hint('friend',ally);
 const gain=runtime.adventureHud.gain,point=gain&&now<gain.until?screen(runtime.boy.position.x,runtime.boy.position.y+2.2,runtime.boy.position.z):null;runtime.adventureHud.hint('reward',point?{...point,text:gain.text,kind:'reward'}:null);
}
 return {
  bindings:{
"hintPoint":{get:()=>hintPoint},
"updateAdventureHints":{get:()=>updateAdventureHints}
  },
  initialize(){


/* init:const */ hintPoint = new THREE.Vector3();
  }
 };

}
