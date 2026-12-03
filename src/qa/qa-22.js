import * as T from '../../vendor/three/three.module.min.js';
export function createQaPart(runtime){
 let bad=0,compact=false,restore=[];
 const state=()=>({distance:Math.hypot(runtime.friend.g.position.x-runtime.boy.position.x,runtime.friend.g.position.z-runtime.boy.position.z),position:runtime.friend.g.position.toArray(),compact:!!runtime.friend.passageMode,everCompact:compact,bad,hp:runtime.friendHP,water:runtime.waterAt(runtime.friend.g.position.x,runtime.friend.g.position.z)});
 function wall(x,z,w,d){const g=new T.Mesh(new T.BoxGeometry(w,3,d),new T.MeshLambertMaterial({color:0x927157}));g.position.set(x,1.5,z);runtime.scene.add(g);runtime.craftWorld.items.push({g,kind:'wall',level:3,living:false,solids:[new T.Box3().setFromObject(g)],supports:[]});runtime.craftWorld.epoch++;runtime.worldEpoch++}
 function seed(points){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.32);for(let j=0;j<=n;j++)runtime.friendTrail.record({x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n},runtime.level)}}
 function setup(n=3){
  for(const [g,v]of restore)g.visible=v;restore=[];runtime.resetCheatMode();this.v222Setup(n);runtime.started=true;runtime.paused=true;runtime.$('intro').style.display=runtime.$('pauseMenu').style.display='none';runtime.clearEntities(runtime.foes);runtime.catLife.root.visible=false;runtime.resetNature();runtime.craftWorld.clear();runtime.mountedFriend=false;runtime.py=runtime.vy=0;
  for(const g of [...runtime.houseObjects,...runtime.treeObjects,...runtime.rockPositions.map(r=>r[3])])if(g){restore.push([g,g.visible]);g.visible=false}
  if(runtime.friend)runtime.friend.g.removeFromParent();runtime.friend=runtime.makeBoar(.13,7,true);runtime.friend.g.rotation.y=Math.PI;runtime.friend.followManaged=true;runtime.friendHP=runtime.diffCfg().friendHP;runtime.resetFriendTrail();runtime.worldEpoch++;runtime.wallCacheEpoch=-1;bad=0;compact=false;runtime.camMode=1;runtime.yaw=Math.PI;
 }
 function step(seconds=15){for(let i=0;i<Math.ceil(seconds/.05);i++){runtime.boarCollisionEpoch++;runtime.updateFriendTrail(.05);runtime.updateBoarWater(.05);if(runtime.friendFollowingNeeded())runtime.moveFriendAroundObstacles(runtime.boy.position.x,runtime.boy.position.z,3.25,.05);runtime.settleBoarOnGround(runtime.friend);compact||=!!runtime.friend.passageMode;if(runtime.boarSceneryBlockedAt(runtime.friend,runtime.friend.g.position.x,runtime.friend.g.position.z))bad++}return state()}
 return{
 v229Setup(kind='gap'){setup.call(this);if(kind==='gap'){wall(-1.66,0,2.68,8);wall(1.79,0,2.42,8);runtime.boy.position.set(.13,0,-7);seed([{x:.13,z:8},{x:.13,z:-7}])}else if(kind==='near'){wall(0,0,6,.25);runtime.friend.g.position.set(0,0,1.2);runtime.boy.position.set(0,0,-1.2);seed([{x:0,z:1.2},{x:4,z:2},{x:4,z:-2},{x:0,z:-1.2}])}else{wall(0,-1,8,2);wall(-3.5,1.5,1,7);wall(3.5,1.5,1,7);runtime.friend.g.position.set(0,0,2);runtime.boy.position.set(0,0,-6);seed([{x:0,z:2},{x:0,z:6},{x:5,z:6},{x:5,z:-6},{x:0,z:-6}])}return{needed:runtime.friendFollowingNeeded(),...state()}},
 v229Step:step,
 v229Expand(){runtime.boy.position.set(.13,0,-14);return step(7)},
 v229Door(){setup.call(this);const item=runtime.craftWorld.create('house',0,0,0,3);runtime.friend.g.position.set(0,0,8);runtime.boy.position.set(0,0,-.5);for(let i=0;i<200;i++){runtime.craftWorld.update(.05,i*.05,3,()=>0,()=>false,runtime.boy.position,runtime.friend.g.position);step(.05)}return{closed:item.doorRig.closed,...state()}},
 v229Water(){setup.call(this,2);runtime.friend.g.position.set(0,0,0);runtime.boy.position.set(18,0,18);const before=runtime.friendHP;for(let i=0;i<600;i++){runtime.updateBoarWater(.1);runtime.settleBoarOnGround(runtime.friend)}return{before,escaping:runtime.friend.waterEscaping,...step(15)}},
 v229SteadyWalk(fps=60){
  setup.call(this,3);
  const dt=1/fps;
  runtime.boy.position.set(0,0,20);
  runtime.friend.g.position.set(0,0,23.2);
  runtime.friend.g.rotation.y=Math.PI;
  runtime.resetFriendTrail();
  let stops=0,low=Infinity,high=0,backwards=0;
  for(let i=0;i<5*fps;i++){
   runtime.boarCollisionEpoch++;
   runtime.boy.position.z-=4.2*dt;
   runtime.updateFriendTrail(dt);
   const p=runtime.friend.g.position,before=p.z;
   if(runtime.friendFollowingNeeded())runtime.moveFriendAroundObstacles(runtime.boy.position.x,runtime.boy.position.z,3.6,dt);
   runtime.settleBoarOnGround(runtime.friend);
   const advance=(before-p.z)/dt;
   if(i>=2*fps){
    if(advance<.3)stops++;
    if(advance<-.01)backwards++;
    low=Math.min(low,advance);high=Math.max(high,advance);
   }
  }
  return {fps,stops,backwards,low,high,...state()};
 },
 v229Orbit(n=1,fps=30,reverse=false,aroundRock=false){
  setup.call(this,n);
  const x=12,z=25,dt=1/fps,r=4.8,steps=Math.ceil(9/dt);
  if(aroundRock){
   const rock=new T.Mesh(runtime.rockGeo,runtime.mats.stone);
   rock.position.set(x,runtime.terrainHeightAt(x,z)+.9,z);rock.scale.set(1.7,1.3,1.55);
   runtime.scene.add(rock);runtime.rockPositions.push([x,z,1.7,rock]);runtime.worldEpoch++;
  }
  runtime.boy.position.set(x,0,z+r);runtime.friend.g.position.set(x+2.6,0,z+r);
  runtime.friend.g.rotation.y=-Math.PI/2;runtime.settleBoarOnGround(runtime.friend);
  let minGap=Infinity,maxGap=0,stalled=0,longestStall=0;
  try{
   for(let frame=0;frame<steps+Math.ceil(9/dt);frame++){
    runtime.boarCollisionEpoch++;
    let mx=0,mz=0;
    if(frame<steps){
     const time=frame*dt,s=(reverse&&time>4.5)?9-time:time,a=s*.72;
     mx=x+Math.sin(a)*r-runtime.boy.position.x;
     mz=z+Math.cos(a)*r-runtime.boy.position.z;
     const limit=Math.max(1,Math.hypot(mx,mz)/(.18*30*dt));mx/=limit;mz/=limit;
    }
    runtime.updateFriendTrail(dt);
    runtime.updateFriendYield(mx/dt,mz/dt,dt);
    // Match the normal simulation's near-friend guard before invoking the scenery solver.
    const fp=runtime.friend.g.position,bp=runtime.boy.position;
    if(Math.hypot(mx,mz)>.001&&Math.hypot(bp.x+mx-fp.x,bp.z+mz-fp.z)>=1.50)runtime.movePlayerCollision(mx,mz);
    runtime.updateBoarWater(dt);
    const p=runtime.friend.g.position,ox=p.x,oz=p.z;
    const shouldFollow=runtime.friendFollowingNeeded();
    if(shouldFollow&&!runtime.friendYieldActive)runtime.moveFriendAroundObstacles(runtime.boy.position.x,runtime.boy.position.z,3.6,dt);
    runtime.settleBoarOnGround(runtime.friend);
    if(runtime.boarSceneryBlockedAt(runtime.friend,p.x,p.z))bad++;
    stalled=shouldFollow&&Math.hypot(p.x-ox,p.z-oz)<.008?stalled+dt:0;
    longestStall=Math.max(longestStall,stalled);
    const gap=Math.hypot(p.x-runtime.boy.position.x,p.z-runtime.boy.position.z);
    minGap=Math.min(minGap,gap);maxGap=Math.max(maxGap,gap);
   }
   return {level:n,fps,reverse,aroundRock,minGap,maxGap,longestStall,recoveries:runtime.friend.followRecoveries||0,...state()};
  }finally{
   if(aroundRock){const item=runtime.rockPositions.pop();item[3].removeFromParent()}
  }
 },
 v229CombatRock(){
  setup.call(this,6);
  runtime.invuln=999;runtime.bossSummon=999;runtime.boy.position.set(1,0,11);
  runtime.friend.g.position.set(0,0,7);runtime.friendHP=20;
  const boss=runtime.makeBoar(0,-4,false);boss.isBoss=true;boss.g.scale.setScalar(2.3);boss.hp=boss.maxHp=15;boss.baseSpeed=0;boss.attackCd=999;runtime.foes.push(boss);runtime.settleBoarOnGround(boss);
  const rock=new T.Mesh(runtime.rockGeo,runtime.mats.stone);
  rock.position.set(0,1.5,1.5);rock.scale.set(2.4,1.8,2.1);
  runtime.scene.add(rock);runtime.rockPositions.push([0,1.5,2.4,rock]);
  try{
   let hitRock=0,maxSide=0;
   const now=performance.now();
   for(let i=0;i<480&&boss.hp>0&&runtime.friend;i++){
    runtime.updateSimulation(.04,now+i*40,.04);
    const pos=runtime.friend?.g.position;
    if(!pos)break;
    maxSide=Math.max(maxSide,Math.abs(pos.x));
    if(runtime.rockEllipse(rock,pos.x,pos.z,0).n<1)hitRock++;
   }
   return {damage:15-boss.hp,maxSide,hitRock,friend:!!runtime.friend};
  }finally{runtime.rockPositions.pop();rock.removeFromParent();}
 },
 v229Menu(){runtime.openSecretMenu();return [...runtime.$('cheatButtons').querySelectorAll('.cheatGroup summary')].map(g=>g.textContent)}
 };
}
