import { companionHouseAt, companionHouseZones } from './boar-navigation.js?v=229';
import {FriendTrail,sweptClear} from '../friend-trail.js?v=229';
import { capsuleCapsuleContact } from "../boar-physics.js?v=222";
import { FriendYield } from "../movement-geometry.js?v=222";
import { Knockback } from "../knockback.js?v=222";

// Owns 9 bindings. See docs/architecture.md for startup order.
export function createModule(runtime){
 let friendKnockbackActive,friendYield,friendYieldActive,friendYieldOwner;
 const friendTrail=new FriendTrail();
 let playerPace=0,lastPlayerPoint=null;

function companionOutdoorGoal(friend, x, z) {
 const house = companionHouseAt(companionHouseZones(runtime), x, z, .65);
 if (!house) return { x, z };
 const position = friend.g.position;
 const dx = position.x - house.x, dz = position.z - house.z;
 const localX = dx * house.cos - dz * house.sin;
 const localZ = dx * house.sin + dz * house.cos;
 const across = Math.abs(localX) / house.width > Math.abs(localZ) / house.depth;
 const edgeX = across ? (Math.sign(localX) || 1) * (house.width + 3.3) : Math.max(-house.width, Math.min(house.width, localX));
 const edgeZ = across ? Math.max(-house.depth, Math.min(house.depth, localZ)) : (Math.sign(localZ) || 1) * (house.depth + 3.3);
 return { x: house.x + edgeX * house.cos + edgeZ * house.sin, z: house.z - edgeX * house.sin + edgeZ * house.cos };
}

function bossRepelsFriend(boss,ally){
 if(!ally?.g||ally.flee)return;
 ally.knockback=new Knockback(ally.g.position.x-boss.g.position.x,ally.g.position.z-boss.g.position.z);
 ally.graze=0;friendYield.reset();friendYieldActive=false;runtime.friendAttack=Math.max(runtime.friendAttack,1.25);ally.b.rotation.x=.42;
}

function moveRecoilBoar(ally,dx,dz){
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.045)),sx=dx/count,sz=dz/count;
 for(let i=0;i<count;i++){
  const x=ally.g.position.x+sx,z=ally.g.position.z+sz;
  if(runtime.boarSceneryBlockedAt(ally,x,z))break;
  // Existing contact with the boss may shrink while the friend moves away from it.
  const oldPlayer=runtime.boarPlayerContact(ally),newPlayer=runtime.boarPlayerContact(ally,x,z);
  if(newPlayer&&(!oldPlayer||newPlayer.depth>oldPlayer.depth+.00001))break;
  const body=runtime.boarBody(ally,x,z),oldBody=runtime.boarBody(ally);let blocked=false;
  for(const other of runtime.boarBodies()){if(other===ally)continue;const hit=capsuleCapsuleContact(body,runtime.boarBody(other)),old=capsuleCapsuleContact(oldBody,runtime.boarBody(other));if(hit&&(!old||hit.depth>old.depth+.00001)){blocked=true;break}}
  if(blocked)break;ally.g.position.x=x;ally.g.position.z=z;
 }
}

function updateFriendKnockback(dt){
 if(!runtime.friend?.g||runtime.friend.flee||!runtime.friend.knockback?.active)return false;
 const recoil=runtime.friend.knockback,step=recoil.step(dt),facing=runtime.friend.g.rotation.y;
 if(runtime.mountedFriend){
  // The rider and mount travel together through the existing swept terrain solver.
  runtime.movePlayerCollision(step.dx,step.dz);runtime.friend.g.position.x=runtime.boy.position.x;runtime.friend.g.position.z=runtime.boy.position.z;
 }else{
  const distance=Math.hypot(step.dx,step.dz);
  if(distance>0)moveRecoilBoar(runtime.friend,step.dx,step.dz);
  runtime.friend.g.rotation.y=facing;
 }
 runtime.friend.b.rotation.x=.42*(1-step.progress);runtime.friend.b.position.y=Math.sin(step.progress*Math.PI)*.28;
 if(!recoil.active){runtime.friend.knockback=null;runtime.friend.b.position.y=0}
 return true;
}

function updateFriendYield(dx,dz,dt){
 friendYieldActive=false;if(!runtime.friend?.g||runtime.friend.flee||runtime.friend.exitBreaking||runtime.friend.windFlightUntil||runtime.friend.knockback?.active||friendKnockbackActive||runtime.mountedFriend||runtime.py>.58){friendYield.reset();return}
 if(friendYieldOwner!==runtime.friend){friendYieldOwner=runtime.friend;friendYield.reset()}
 const ox=runtime.friend.g.position.x,oz=runtime.friend.g.position.z;
 const canMove=(x,z)=>Math.abs(x)<42.7&&Math.abs(z)<42.7&&!runtime.boarSceneryBlockedAt(runtime.friend,x,z)&&!runtime.blockedByBoar(x,z,runtime.friend,.72);
 const result=friendYield.step({x:ox,z:oz,playerX:runtime.boy.position.x,playerZ:runtime.boy.position.z,dx,dz,dt,canMove});
 friendYieldActive=result.active&&result.moved;
 if(result.moved){runtime.friend.g.position.x=result.x;runtime.friend.g.position.z=result.z;const target=Math.atan2(result.x-ox,result.z-oz),angle=Math.atan2(Math.sin(target-runtime.friend.g.rotation.y),Math.cos(target-runtime.friend.g.rotation.y));const yaw=runtime.friend.g.rotation.y+angle*(1-Math.exp(-6*dt));if(!runtime.boarSceneryBlockedAt(runtime.friend,result.x,result.z,yaw)&&!runtime.blockedByBoar(result.x,result.z,runtime.friend,.72,yaw))runtime.friend.g.rotation.y=yaw;runtime.friend.graze=0;runtime.friend.b.rotation.x*=Math.exp(-10*dt);runtime.friend.b.position.y*=Math.exp(-10*dt)}
}


function compactFriend(f,on){
 if(!f?.g||!!f.passageMode===on)return;f.passageMode=on;f.passageRadius=runtime.PLAYER_RADIUS;f.passageCooldown=.8;f.tightEscape=null;
}
function prepareFriendPassage(f,tx,tz,dt){
 if(!f?.g||!f.followManaged)return;
 f.passageCooldown=Math.max(0,(f.passageCooldown||0)-dt);
 if(!f.passageMode){if(runtime.boarSceneryBlockedAt(f,f.g.position.x,f.g.position.z)||f.route?.stuck>.35)compactFriend(f,true);return}
 if(f.passageCooldown>0)return;f.passageCooldown=.35;
 const p=f.g.position,d=Math.hypot(tx-p.x,tz-p.z),q=d>.01?{x:p.x+(tx-p.x)/d*2,z:p.z+(tz-p.z)/d*2}:p,wide=runtime.companionNavBlocked(f,true);
 if(wide(p.x,p.z)||!sweptClear(p,q,wide))return;
 f.passageMode=false;const safe=!runtime.boarSceneryBlockedAt(f,p.x,p.z)&&!runtime.blockedByBoar(p.x,p.z,f)&&(runtime.mountedFriend||!runtime.boarPlayerContact(f));f.passageMode=true;
 if(safe)compactFriend(f,false);
}
function resetFriendTrail(){friendTrail.reset(runtime.level);playerPace=0;lastPlayerPoint=null}
function updateFriendTrail(dt){
 if(friendTrail.level!==runtime.level)resetFriendTrail();
 const {x,z}=runtime.boy.position;
 const distance=lastPlayerPoint?Math.hypot(x-lastPlayerPoint.x,z-lastPlayerPoint.z):0;
 const pace=dt>0&&distance<2?Math.min(8.2,distance/dt):0;
 playerPace+=(pace-playerPace)*(1-Math.exp(-9*dt));
 lastPlayerPoint={x,z};
 if(runtime.py<.6&&!runtime.mountedFriend&&!runtime.hurricaneCarry&&!runtime.islandFlight.active)friendTrail.record(runtime.boy.position,runtime.level);
 if(runtime.friend?.g){runtime.friend.followManaged=true;if(runtime.friend.passageMode)prepareFriendPassage(runtime.friend,runtime.boy.position.x,runtime.boy.position.z,dt)}
}
function friendFollowingNeeded(){
 if(!runtime.friend?.g)return false;const a=runtime.friend.g.position,b=runtime.boy.position;
 const outdoor=companionOutdoorGoal(runtime.friend,b.x,b.z);
 if(outdoor.x!==b.x||outdoor.z!==b.z)return Math.hypot(a.x-outdoor.x,a.z-outdoor.z)>.65;
 const distance=Math.hypot(a.x-b.x,a.z-b.z);
 const line=runtime.clearWallLine({x:a.x,y:a.y+.8,z:a.z},{x:b.x,y:b.y+.8,z:b.z});
 const threshold=runtime.friend.followingPlayer?(playerPace>.35?2.45:2.9):3.1;
 runtime.friend.followingPlayer=distance>threshold||!line;
 return runtime.friend.followingPlayer;
}
function recoverFollower(friend, goal, distance, dt) {
 const progress=friend.followProgress;
 if(!progress||Math.hypot(progress.x-goal.x,progress.z-goal.z)>2||distance<progress.best-.35){
  friend.followProgress={...goal,best:distance,time:0};
  return false;
 }
 progress.time+=dt;
 if(distance>3.5&&progress.time>1.15&&!progress.replanned){
  progress.replanned=true;friend.followUseRoute=true;
  friend.route=null;friend.tightEscape=null;friend.escapeRetry=0;
 }
 if(distance<7||progress.time<5)return false;
 progress.time=0;
 const blocked=runtime.companionNavBlocked(friend);
 for(const radius of [3.2,4.6])for(let i=0;i<12;i++){
  const angle=i*Math.PI/6,x=goal.x+Math.sin(angle)*radius,z=goal.z+Math.cos(angle)*radius;
  const yaw=Math.atan2(goal.x-x,goal.z-z);
  if(!sweptClear({x,z},goal,blocked)||runtime.boarSceneryBlockedAt(friend,x,z,yaw)||runtime.boarPlayerContact(friend,x,z,yaw)||runtime.blockedByBoar(x,z,friend,.78,yaw)||!runtime.clearWallLine(
   {x,y:runtime.terrainHeightAt(x,z)+.8,z},{x:goal.x,y:runtime.terrainHeightAt(goal.x,goal.z)+.8,z:goal.z}))continue;
  friend.g.position.x=x;friend.g.position.z=z;friend.g.rotation.y=yaw;
  runtime.settleBoarOnGround(friend);
  friend.route=null;friend.tightEscape=null;friend.followUseRoute=false;friend.followStall=0;
  friend.followProgress=null;
  friend.followRecoveries=(friend.followRecoveries||0)+1;
  return true;
 }
 return false;
}

function moveFriendAroundObstacles(tx,tz,speed,dt,followTrail=true){
 const f=runtime.friend;if(!f?.g)return false;f.followManaged=true;const outdoor=companionOutdoorGoal(f,tx,tz);tx=outdoor.x;tz=outdoor.z;prepareFriendPassage(f,tx,tz,dt);
 const p=f.g.position,key=runtime.worldEpoch+':'+runtime.craftWorld.epoch+':'+runtime.familyDoor?.userData.closed+':'+runtime.homeParts?.door?.userData.closed+':'+Math.round(p.y*5);
 f.followNavAge=(f.followNavAge||0)+dt;const changed=key!==f.followNavKey;
 if(changed||!f.followNav||f.followNavAge>.35){f.followNav=runtime.companionNavBlocked(f);f.followNavKey=key;f.followNavAge=0}
 f.trailThink=(f.trailThink||0)-dt;if(changed||f.trailThink<=0||(f.trailTarget&&Math.hypot(p.x-f.trailTarget.x,p.z-f.trailTarget.z)<.16)){f.trailTarget=friendTrail.target(p,{x:tx,z:tz},f.followNav);f.trailDirect=f.trailTarget?.x===tx&&f.trailTarget?.z===tz;f.trailThink=.18}
 const isFollowing=followTrail&&Math.hypot(tx-runtime.boy.position.x,tz-runtime.boy.position.z)<.1;
 const d=Math.hypot(tx-p.x,tz-p.z);
 if(isFollowing&&recoverFollower(f,{x:tx,z:tz},d,dt))return true;
 const target=followTrail&&f.trailTarget&&!f.followUseRoute?{...f.trailTarget}:null;
 if(isFollowing&&target&&f.trailDirect){
  // Use the live position during open-ground following, even between trail searches.
  if(d<=2.55)return false;
  target.x=tx-(tx-p.x)/d*2.55;
  target.z=tz-(tz-p.z)/d*2.55;
  speed=Math.max(0,Math.min(8.2,playerPace+(d-2.85)*2.1));
  if(speed<.08)return false;
 }else if(isFollowing){
  speed=Math.max(speed,Math.min(8.2,5.4+Math.max(0,d-5)*.35));
 }
 f.friendTrailTarget=target;f.graze=0;
 try{
  const moved=runtime.moveBoarToward(f,tx,tz,speed,dt);
  f.followStall=moved?0:(f.followStall||0)+dt;
  f.followUseRoute=f.followStall>.35||!!(f.followUseRoute&&(f.route?.path.length||followTrail&&f.followProgress?.replanned));
  return moved;
 }finally{f.friendTrailTarget=null}
}

 return {
  bindings:{
"friendTrail":{get:()=>friendTrail},
"compactFriend":{get:()=>compactFriend},
"prepareFriendPassage":{get:()=>prepareFriendPassage},
"resetFriendTrail":{get:()=>resetFriendTrail},
"updateFriendTrail":{get:()=>updateFriendTrail},
"friendFollowingNeeded":{get:()=>friendFollowingNeeded},
"friendKnockbackActive":{get:()=>friendKnockbackActive,set:value=>{friendKnockbackActive=value}},
"bossRepelsFriend":{get:()=>bossRepelsFriend},
"moveRecoilBoar":{get:()=>moveRecoilBoar},
"updateFriendKnockback":{get:()=>updateFriendKnockback},
"friendYield":{get:()=>friendYield},
"friendYieldActive":{get:()=>friendYieldActive,set:value=>{friendYieldActive=value}},
"friendYieldOwner":{get:()=>friendYieldOwner,set:value=>{friendYieldOwner=value}},
"updateFriendYield":{get:()=>updateFriendYield},
"moveFriendAroundObstacles":{get:()=>moveFriendAroundObstacles}
  },
  initialize(){


/* init:let */ friendKnockbackActive = false;

// v133: when the friendly boar cannot follow Timur directly, probe a fan of detours and keep
// the best free heading. This prevents it from repeatedly pushing into the same tree/rock/house.
/* init:const */ friendYield = new FriendYield();

/* init:let */ friendYieldActive = false;
/* init:let */ friendYieldOwner = null;
  }
 };

}
