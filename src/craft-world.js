import {villageFloorHeight,villageStoveX,villageStoveZ} from './village-content.js?v=254';
import {PetRivalry} from './pet-rivalry.js?v=222';
import {createDog,DogCompanion} from './companion-dog.js?v=241';
import * as T from '../vendor/three/three.module.min.js';
const villageWindow=new T.MeshPhongMaterial({color:0xbce7ed,transparent:true,opacity:.27,depthWrite:false,shininess:85});
export const PROP_FOOTPRINTS={flower:[.6,.6],house:[4.8,4.8],wall:[3,.25],floor:[3,3],roof:[3.5,3.5],block:[1,1],bed:[1.6,2.2],chair:[.7,.7],table:[1.8,1.2],standingLamp:[.5,.5],wardrobe:[1.5,.7],stove:[1.2,1.2],palm:[.7,.7]};
export class CraftWorld{
 constructor(scene,materials,builders){this.scene=scene;this.materials=materials;this.builders=builders;this.rivalry=new PetRivalry();this.petPair=null;this.petPreparedAt=-1;this.items=[];this.stock={};this.selected='';this.epoch=0}
 petCount(){return this.items.filter(i=>(i.kind==='cat'||i.kind==='dog')&&!i.villageFixture).length+(this.stock.cat||0)+(this.stock.dog||0)}
 addStock(kind){if((kind==='cat'||kind==='dog')&&this.petCount()>=2)return false;this.stock[kind]=(this.stock[kind]||0)+1;this.selected=kind;return true}
 preparePetPlay(dt,now,level,terrain,blocked,player,nativeCats=[]){if(now===this.petPreparedAt)return;this.petPreparedAt=now;const dogs=this.items.filter(i=>i.kind==='dog'&&i.level===level&&i.g.visible&&!i.airborne),cats=[...this.items.filter(i=>i.catActor&&i.level===level&&i.g.visible&&!i.airborne).map(i=>i.catActor),...nativeCats.filter(c=>c.g.visible)];for(const c of cats){c.petPlan=null;c.petChaseTarget=null}for(const d of dogs)d.dog.petPlan=null;const dog=dogs[0],eligible=dog?cats.filter(c=>(!c.jump||this.petPair?.cat===c&&c.jump.obstacle)&&!['roof','hide','ride'].includes(c.state)&&(Math.abs(c.g.position.y-dog.g.position.y)<.8||this.petPair?.cat===c&&c.jump?.obstacle)):[],cat=eligible.find(c=>c===this.petPair?.cat)||eligible.sort((a,b)=>a.g.position.distanceToSquared(dog.g.position)-b.g.position.distanceToSquared(dog.g.position))[0];if(!dog||!cat||cat.g.position.distanceTo(dog.g.position)>22){this.petPair=null;this.rivalry.reset();return}if(this.petPair?.cat!==cat||this.petPair?.dog!==dog){this.petPair={cat,dog};this.rivalry.reset()}const plans=this.rivalry.update(dt,cat.g.position,dog.g.position,{blocked,ground:(x,z)=>terrain(x,z),anchor:player});cat.petPlan=plans.cat;dog.dog.petPlan=plans.dog;this.petPair.phase=plans.phase;}
 stopPetPlay(){if(this.petPair){this.petPair.cat.petPlan=null;this.petPair.cat.petChaseTarget=null;this.petPair.dog.dog.petPlan=null}this.petPair=null;this.petPreparedAt=-1;this.rivalry.reset()}
 clear(){this.onClear?.();this.stopPetPlay();for(const item of [...this.items])this.remove(item);this.stock={};this.selected=''}
 remove(item){this.onRemove?.(item);if(this.petPair&&(this.petPair.dog===item||this.petPair.cat===item.catActor))this.stopPetPlay();item.g.removeFromParent();item.g.traverse(mesh=>{if(mesh.isMesh&&!mesh.userData.sharedCraftGeometry)mesh.geometry.dispose()});const i=this.items.indexOf(item);if(i>=0)this.items.splice(i,1);this.epoch++}
 create(kind,x,y,z,level,rotation=0,preview=false,villageFixture=false,design={}){if(!preview&&!villageFixture&&['cat','dog','human','worm','snail'].includes(kind)&&this.canCreateCreature&&!this.canCreateCreature(kind,level))return null;if(!preview&&!villageFixture&&(kind==='cat'||kind==='dog')&&this.items.filter(i=>(i.kind==='cat'||i.kind==='dog')&&!i.villageFixture).length>=2)return null;let g=new T.Group();const m=this.materials,solids=[],supports=[];let living=false,light=null,doorRig=null,steps=[],fridge=null,wardrobe=null,stoveGlow=null;
 const box=(material,bx,by,bz,w,h,d,solid=true,support=true)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(bx,by,bz);mesh.castShadow=false;mesh.receiveShadow=true;g.add(mesh);if(solid)solids.push(mesh);if(support)supports.push(mesh);return mesh};
 const legs=(w,d,h)=>{for(const a of [-1,1])for(const b of [-1,1])box(m.wood,a*w*.4,h/2,b*d*.4,.1,h,.1)};
 if(kind==='cat'||kind==='human'){const actor=this.builders[kind](design.role);if(kind==='cat')g=actor;else g.add(actor);living=true}
 else if(kind==='dog'){g=createDog(m);living=true}
 else if(kind==='worm'){g.scale.setScalar(.38);for(let i=0;i<7;i++)box(m.pink,Math.sin(i)*.04,.09,(i-3)*.12,.14,.14,.14,false,false);living=true}
 else if(kind==='snail'){box(m.gold,0,.1,0,.25,.15,.6,false,false);const shell=new T.Mesh(new T.SphereGeometry(.24,8,6),m.wood);shell.position.y=.3;g.add(shell);for(const a of [-1,1]){box(m.gold,a*.1,.27,.26,.04,.25,.04,false,false);box(m.black,a*.1,.4,.26,.06,.05,.05,false,false)}living=true}
 else if(kind==='house'){
  const style={stone:m.stone,cream:m.white,blue:m.shirt,wood:m.wood}[design.style]||m.wood;
  const floors=design.floors??(design.upper?2:1), width=design.width??4.8,depth=design.depth??4.8;
  const front=depth/2-.1,side=width/2-.1;
  if(villageFixture)g.userData.villageInterior={width,depth,height:villageFloorHeight(floors-1)+2.6};
  // Keep the slab faces behind the facade, including where both meet at ground level.
  const floorInset=villageFixture?.04:0;
  const baseFloor=box(m.wood,0,.08,0,width-2*floorInset,.16,depth-2*floorInset,false);
  if(villageFixture)box(style,0,-.04,0,width,.28,depth,false,false);
  baseFloor.userData.solidInterior=villageFixture;
  baseFloor.userData.villageFloor=villageFixture;
  const pier=(x,y,w)=>{
   if(!villageFixture){box(style,x,y+1.4,front,w,2.6,.2);return;}
   const opening=Math.min(.88,w-.18),trim=(w-opening)/2;
   box(style,x,y+.55,front,w,.9,.2);
   box(style,x,y+2.32,front,w,.76,.2);
   for(const direction of [-1,1])box(style,x+direction*(opening/2+trim/2),y+1.47,front,trim,.94,.2);
   box(villageWindow,x,y+1.47,front,opening,.94,.045,true,false);
   box(m.wood,x,y+1,front+.105,opening+.06,.055,.16,false,false);
   box(m.wood,x,y+1.94,front+.105,opening+.06,.055,.16,false,false);
   box(m.wood,x,y+1.47,front+.105,.056,.94,.10,false,false);
  };
  for(let floor=0;floor<floors;floor++){
   const height=floor===0?0:villageFloorHeight(floor)-.1;
   if(floor>0){
    const floorY=villageFloorHeight(floor),deckWidth=width-.08,deckDepth=depth-.08;
    const openingWidth=floors===3?3.04:1.56,openingEdge=deckWidth/2-openingWidth,landingEdge=1.53;
    const main=box(m.wood,-openingWidth/2,floorY-.17,0,deckWidth-openingWidth,.34,deckDepth);
    main.userData.solidInterior=villageFixture;
    main.userData.villageFloor=villageFixture;
    // Continue the facade across the recessed floor deck.
    const wallTop=floor===1?2.7:villageFloorHeight(floor-1)+2.6;
    const seamHeight=floorY-wallTop,seamY=wallTop+seamHeight/2;
    for(const direction of [-1,1]){
     box(style,0,seamY,direction*front,width,seamHeight,.2,true,false);
     box(style,direction*side,seamY,0,.2,seamHeight,depth-.4,true,false);
    }
    for(const direction of [-1,1]){
     const depth=deckDepth/2-landingEdge;
     const landing=box(m.wood,openingEdge+openingWidth/2,floorY-.17,direction*(landingEdge+depth/2),openingWidth,.34,depth,false);
     landing.userData.solidInterior=villageFixture;
     landing.userData.villageFloor=villageFixture;
     steps.push(landing);
    }
    const rail=box(m.wood,openingEdge-.055,floorY+.38,0,.11,.73,2.32,true,false);
    rail.userData.solidInterior=villageFixture;
   }
   const halfDoor=design.garage?width/2-.26:1;
   const pierWidth=width/2-halfDoor;
   for(const direction of [-1,1]){
    if(design.garage)box(style,direction*(halfDoor+pierWidth/2),1.4,front,pierWidth,2.6,.2);
    else pier(direction*(halfDoor+pierWidth/2),height,pierWidth);
    box(style,direction*side,height+1.4,0,.2,2.6,depth-(villageFixture?.4:.2));
   }
   box(style,0,height+1.4,-front,width,2.6,.2);
   if(floor===0)box(style,0,2.58,front,halfDoor*2,.25,.20);
   else box(style,0,height+1.4,front,2,2.6,.2);
   if(floor+1<floors){
    const bottom=villageFloorHeight(floor),top=villageFloorHeight(floor+1),count=12;
    const direction=floor%2?-1:1,run=3.12/count;
    const stairX=side-.73-(floor%2?1.48:0);
    for(let i=0;i<count;i++){
     const y=bottom+(top-bottom)*(i+1)/count-(i===count-1?.026:0),z=direction*(1.56-run*(i+.5));
     const step=box(m.wood,stairX,y-.08,z,1.2,.16,run+.026,false);
     step.userData.solidInterior=villageFixture;
     step.userData.villageFloor=villageFixture;
     steps.push(step);
    }
    const rise=top-bottom,length=Math.hypot(run*count,rise);
    for(const edge of floor%2?[-1,1]:[-1]){
     const x=stairX+edge*.65;
     for(let i=3;i<count-1;i+=2){
      const y=bottom+rise*i/count,z=direction*(1.56-run*i);
      const post=box(m.wood,x,y+.31,z,.095,.85,.095,true,false);
      post.userData.solidInterior=true;
     }
     const rail=box(m.wood,x,(bottom+top)/2+.78,0,.13,.12,length,false,false);
     rail.rotation.x=direction*Math.atan2(rise,run*count);
     rail.userData.solidInterior=true;
    }
   }
  }
  const roofY=floors===1?(villageFixture?2.81:2.9):villageFloorHeight(floors-1)+2.71;
  box(m.roof,0,roofY,0,width+.4,.26,depth+.4);
  if(villageFixture){
   const peak=design.style==='stone'?.76:1.04,roof=new T.Shape(),edge=width/2+.19;
   roof.moveTo(-edge,0);roof.lineTo(0,peak);roof.lineTo(edge,0);roof.closePath();
   const gable=new T.Mesh(new T.ExtrudeGeometry(roof,{depth:depth+.36,bevelEnabled:false}),m.roof);
   gable.position.set(0,roofY+.125,-depth/2-.18);g.add(gable);
   if(design.heat){
    const x=villageStoveX(design),bottom=villageFloorHeight(0)+1.2,top=roofY+1.27;
    const chimney=box(m.stone,x,(bottom+top)/2,villageStoveZ,.54,top-bottom,.54,true,false);
    chimney.userData.solidInterior=true;
    box(m.stone,x,top,villageStoveZ,.72,.15,.72,false,false);
   }
  }
  if(design.corridor){
   box(style,3.36,1.42,-1.24,3.85,2.52,.14,true,false);
   const tile=new T.Mesh(new T.BoxGeometry(3.70,.016,4.02),m.stone);
   tile.position.set(3.35,.166,-3.32);tile.userData.solidInterior=true;tile.userData.villageFloor=true;g.add(tile);
   for(const direction of [-1,1]){
    for(const [z,length] of [[-4.2,2.05],[-.2,2.1],[4.0,2.55]]){
     box(style,direction*1.35,1.42,z,.14,2.52,length,true,false);
    }
    box(style,direction*1.35,2.48,0,.14,.42,depth-.5,true,false);
   }
  }
  if(design.garage){
   for(const [x,width,length] of [[-2.85,1.75,3.55],[0,2.05,4.7],[2.85,1.85,3.9]])box(style,x,.76,0,width,1.2,length,true,false).visible=false;
  }else{
  const hinge=new T.Group();hinge.position.set(-1,.16,front+.12);g.add(hinge);
  const slab=new T.Mesh(new T.BoxGeometry(2,2.3,.12),m.wood);slab.position.set(1,1.15,0);hinge.add(slab);
  const knob=new T.Mesh(new T.SphereGeometry(.065,6,4),m.gold);knob.position.set(1.72,1.15,.11);hinge.add(knob);
  doorRig={hinge,slab,closed:true};
  }
 }
 else if(kind==='flower'){for(let k=0;k<3;k++){const x=(k-1)*.18,z=k%2*.14,h=.3+k*.055;box(m.leaf,x,h/2,z,.035,h,.035,false,false);box(m.gold,x,h,z,.08,.06,.08,false,false);for(let i=0;i<4;i++){const a=i*Math.PI/2;box(m.pink,x+Math.cos(a)*.09,h,z+Math.sin(a)*.09,.12,.035,.12,false,false)}}}
 else if(kind==='block')box(m.wood,0,.5,0,1,1,1);
 else if(kind==='wall')box(m.wood,0,1.35,0,3,2.7,.25);
 else if(kind==='floor')box(m.wood,0,.08,0,3,.16,3,false);
 else if(kind==='roof'){box(m.roof,0,.14,0,3.5,.28,3.5);}
 else if(kind==='table'){box(m.wood,0,.85,0,1.8,.15,1.2);legs(1.8,1.2,.8)}
 else if(kind==='bathroomDoor'){
  const hinge=new T.Group();hinge.position.set(-.93,0,0);g.add(hinge);
  const slab=new T.Mesh(new T.BoxGeometry(1.86,2.09,.09),m.wood);
  slab.position.set(.93,1.045,0);hinge.add(slab);
  for(const side of [-1,1]){
   const knob=new T.Mesh(new T.SphereGeometry(.064,8,5),m.gold);
   knob.position.set(1.62,1.02,side*.075);hinge.add(knob);
  }
  doorRig={hinge,slab,closed:true};
 }
 else if(kind==='bath'){
  box(m.white,0,.21,0,1.05,.42,2.1);
  for(const x of [-.47,.47])box(m.white,x,.51,0,.13,.24,2.1);
  for(const z of [-.985,.985])box(m.white,0,.51,z,.83,.24,.13);
  box(m.stone,0,.70,-.95,.1,.18,.10,false,false);
  box(m.stone,0,.78,-.85,.1,.06,.23,false,false);
  box(m.shirt,0,.465,0,.79,.018,1.8,false,false).visible=false;
 }
 else if(kind==='toilet'){
  box(m.white,0,.20,.05,.46,.4,.55);
  box(m.white,0,.40,.13,.64,.16,.69);
  box(m.stone,0,.484,.13,.37,.015,.42,false,false);
  box(m.white,0,.61,-.31,.63,.69,.34);
  box(m.stone,.24,.88,-.11,.08,.045,.08,false,false);
 }
 else if(kind==='bathSink'){
  box(m.white,0,.34,-.06,.38,.68,.37);
  box(m.white,0,.72,0,.78,.18,.62);
  box(m.stone,0,.814,.025,.51,.02,.38,false,false);
  box(m.stone,0,.92,-.20,.08,.22,.08,false,false);
  box(m.stone,0,1.015,-.14,.08,.055,.21,false,false);
  box(m.shirt,0,.91,-.045,.027,.16,.027,false,false).visible=false;
 }
 else if(kind==='chair'){box(m.wood,0,.45,0,.7,.12,.7);box(m.wood,0,.85,-.3,.7,.75,.12);legs(.7,.7,.4)}
 else if(kind==='bed'){box(m.wood,0,.28,0,1.6,.4,2.2);box(m.white,0,.55,0,1.5,.2,2.1);box(m.white,0,.72,-.65,1.2,.16,.5)}
 else if(kind==='wardrobe'){
  box(m.wood,0,.99,-.24,1.5,2,.22);
  for(const side of [-1,1])box(m.wood,side*.69,.99,0,.12,2,.65);
  for(const y of [.13,1.12,1.93])box(m.wood,0,y,0,1.28,.12,.65);
  for(const [x,mat] of [[-.36,m.red],[0,m.shirt],[.36,m.leaf]])box(mat,x,.67,.04,.21,.53,.27,false,false);
  const hinge=new T.Group();hinge.position.set(-.73,0,.33);g.add(hinge);
  const door=new T.Mesh(new T.BoxGeometry(1.46,1.88,.075),m.wood);door.position.set(.73,1,0);hinge.add(door);
  const handle=new T.Mesh(new T.BoxGeometry(.07,.20,.09),m.gold);handle.position.set(1.29,1,.063);hinge.add(handle);
  wardrobe={hinge,open:false};
 }
 else if(kind==='standingLamp'){box(m.stone,0,.05,0,.5,.1,.5);box(m.wood,0,.9,0,.08,1.7,.08);box(m.gold,0,1.85,0,.6,.35,.6,false,false);light=preview?new T.PointLight(0,0):this.builders.light();light.position.set(0,1.8,0);if(villageFixture)light.intensity=0;g.add(light)}
 else if(kind==='fridge'){
  box(m.white,0,.99,-.04,1.05,1.98,.93);
  const hinge=new T.Group();hinge.position.set(-.53,0,.46);g.add(hinge);
  const door=new T.Mesh(new T.BoxGeometry(1.05,1.94,.09),m.white);door.position.set(.53,.99,.04);hinge.add(door);
  const handle=new T.Mesh(new T.BoxGeometry(.07,.38,.09),m.stone);handle.position.set(.9,1.21,.12);hinge.add(handle);
  for(const height of [.74,1.32])box(m.stone,0,height,.45,.82,.055,.16,false,false);
  for(const [x,y,mat] of [[-.19,.94,m.red],[.17,.92,m.leaf],[0,1.53,m.gold]]){const food=new T.Mesh(new T.SphereGeometry(.12,7,5),mat);food.position.set(x,y,.51);g.add(food)}
  fridge={hinge,open:false};
 }
 else if(kind==='stove'){box(m.stone,0,.6,0,1.2,1.2,1.2);box(m.black,0,.45,.62,.8,.6,.04,false,false);stoveGlow=box(m.gold,0,.4,.65,.5,.3,.02,false,false);if(villageFixture)stoveGlow.visible=false;if(!villageFixture)box(m.stone,.3,1.8,-.3,.35,1.6,.35);light=preview?new T.PointLight(0,0):this.builders.light();light.position.set(0,.5,1);g.add(light)}
 else if(kind==='villageTree'){
  box(m.wood,0,1.4,0,.45,2.8,.45);
  for(const [x,y,z,scale] of [[0,2.85,0,2.9],[-.66,3.35,.2,2.25],[.5,3.55,-.33,2]])box(y>3?m.leaf2:m.leaf,x,y,z,scale,1.2,scale*.86,false,false);
 }
 else if(kind==='reed'){
  for(let i=0;i<6;i++){const x=Math.sin(i*2.4)*.36,z=Math.cos(i*2.4)*.32,h=.48+(i%3)*.17;box(m.leaf,x,h/2,z,.046,h,.046,false,false);if(i%2===0)box(m.wood,x,h,z,.09,.19,.09,false,false)}
 }
 else if(kind==='palm'){box(m.wood,0,2,0,.45,4,.45);for(let i=0;i<6;i++){const leaf=box(m.leaf,Math.sin(i*Math.PI/3)*1.2,4,Math.cos(i*Math.PI/3)*1.2,.6,.18,2.7,false,false);leaf.rotation.y=i*Math.PI/3;leaf.rotation.x=.2}}
 g.position.set(x,y,z);g.rotation.y=rotation;this.scene.add(g);g.updateWorldMatrix(true,true);const bounds=solids.map(mesh=>new T.Box3().setFromObject(mesh)),platforms=supports.map(mesh=>new T.Box3().setFromObject(mesh)),item={g,kind,level,living,solids:bounds,supports:platforms,home:{x,y,z},phase:this.items.length*2.4,light,doorRig,stairs:steps.map(mesh=>new T.Box3().setFromObject(mesh)),fridge,wardrobe,stoveGlow,villageFixture,design};if(doorRig){doorRig.box=new T.Box3().setFromObject(doorRig.slab);item.solids.push(doorRig.box)}if(kind==='dog')item.dog=new DogCompanion(g,item.home);if(kind==='cat')item.catActor=g.craftedCatActor;
 if(!preview){this.items.push(item);this.epoch++}return item;
 }
 visible(level){for(const item of this.items)item.g.visible=item.level===level}
 blocked(x,z,y,r=.43,height=1.65){return this.items.some(item=>item.g.visible&&!item.living&&item.solids.some(b=>x>b.min.x-r&&x<b.max.x+r&&z>b.min.z-r&&z<b.max.z+r&&y<b.max.y-.025&&y+height>b.min.y+.03))}
 stairSupport(x,z,feet){
  let top=-Infinity;
  for(const item of this.items)if(item.g.visible)for(const step of item.stairs){
   if(x<step.min.x||x>step.max.x||z<step.min.z||z>step.max.z)continue;
   if(step.max.y<=feet+.29&&step.max.y>=feet-.17)top=Math.max(top,step.max.y);
  }
  return top;
 }
 support(x,z,feet){let top=-Infinity;for(const item of this.items)if(item.g.visible&&!item.living)for(const b of item.supports)if(x>b.min.x+.03&&x<b.max.x-.03&&z>b.min.z+.03&&z<b.max.z-.03&&feet>=b.max.y-.12)top=Math.max(top,b.max.y);return top}
 walls(){return this.items.filter(item=>item.g.visible&&!item.living).flatMap(item=>item.solids.map(box=>({root:item.g,box,polygon:[{x:box.min.x,z:box.min.z},{x:box.max.x,z:box.min.z},{x:box.max.x,z:box.max.z},{x:box.min.x,z:box.max.z}]})))}
 update(dt,now,level,terrain,blocked,player,companion=null){
  this.preparePetPlay(dt,now,level,terrain,blocked,player);
  for(const item of this.items){
   if(item.kind==='house'&&item.doorRig&&item.level===level&&item.g.visible&&player){const p=item.g.worldToLocal(new T.Vector3(player.x,player.y||0,player.z)),near=Math.abs(p.x)<2.3&&p.z>(item.design.corridor?item.design.depth/2-2.3:-.5)&&p.z<(item.design.corridor?item.design.depth/2+2.5:5),inside=Math.abs(p.x)<(item.design.width??4.8)/2-.14&&Math.abs(p.z)<(item.design.depth??4.8)/2-.14,buddy=companion?item.g.worldToLocal(new T.Vector3(companion.x,companion.y||0,companion.z)):null,buddyNear=buddy&&Math.abs(buddy.x)<2.3&&buddy.z>-2.25&&buddy.z<5,closed=!(near||inside||buddyNear||item.familyDoorOpen);if(item.doorRig.closed!==closed){item.doorRig.closed=closed;item.doorRig.hinge.rotation.y=closed?0:-Math.PI/2;item.g.updateWorldMatrix(true,true);item.doorRig.box.setFromObject(item.doorRig.slab);this.epoch++}}
   if(item.level!==level||!item.g.visible||!item.living||item.airborne||item.catActor)continue;
   if(item.familyJourney||item.familySleeping)continue;
   if(item.conversation?.panel.open){
    item.moving=false;
    const person=item.g.children[0]?.children[0];
    for(const leg of person?.children.slice(0,2)||[])leg.rotation.x=0;
    continue;
   }
   if(item.dog){const other=item.dog.petPlan?.active?item.dog.petPlan.partner:null,petBlocked=(x,z,y,r=.36,h=1.25)=>blocked(x,z,y,r,h)||(item.dog.petPlan?.active&&player&&Math.hypot(x-player.x,z-player.z)<r+.43&&Math.hypot(x-player.x,z-player.z)<Math.hypot(item.g.position.x-player.x,item.g.position.z-player.z))||(other&&Math.hypot(x-other.x,z-other.z)<r+.32&&Math.hypot(x-other.x,z-other.z)<Math.hypot(item.g.position.x-other.x,item.g.position.z-other.z));item.dog.update(dt,terrain,petBlocked,player,this.epoch);continue}
   const p=item.g.position,small=item.kind==='worm'||item.kind==='snail',speed=item.kind==='worm'?.3:item.kind==='snail'?.16:item.kind==='dog'?2.6:1.1;
   item.age=(item.age||0)+Math.max(0,dt);
   const t=item.age,following=item.kind==='dog'&&Math.hypot(p.x-player.x,p.z-player.z)>3;
   const target=following?player:{x:item.home.x+Math.sin(t*.14+item.phase)*3,z:item.home.z+Math.cos(t*.17+item.phase)*3};
   const d=Math.hypot(target.x-p.x,target.z-p.z),desired=Math.atan2(target.x-p.x,target.z-p.z);
   if(d>.08){
    const step=Math.min(d,Math.max(0,dt)*speed),base=item.detourUntil>t?item.heading:desired;
    let moved=false;
    // Keep a chosen detour for a while; retrying opposite sides every frame causes shaking.
    for(const turn of [0,.65,-.65,1.3,-1.3,Math.PI]){
     const angle=base+turn,x=p.x+Math.sin(angle)*step,z=p.z+Math.cos(angle)*step,y=terrain(x,z,p.y);
     const radius=item.kind==='snail'?.24:small?.055:.25,height=item.kind==='snail'?.56:small?.08:1.6,reach=item.kind==='worm'?.125:item.kind==='snail'?.12:0;
     if(Math.abs(y-p.y)>.3||[0,-reach,reach].some(offset=>blocked(x+Math.sin(angle)*offset,z+Math.cos(angle)*offset,y,radius,height,item)))continue;
     p.set(x,y,z);item.heading=angle;
     if(turn!==0)item.detourUntil=t+2;
     item.g.rotation.y=angle;item.g.rotation.z=small?0:Math.sin(t*7+item.phase)*.02;
     moved=true;break;
    }
    item.moving=moved;
   }
   if(item.resident){
    const person=item.g.children[0]?.children[0];
    const stride=item.moving?Math.sin(item.age*8+item.phase)*.23:0;
    for(const [index,sign] of [[0,1],[1,-1]])if(person?.children[index])person.children[index].rotation.x=sign*stride;
   }
   if(item.kind==='worm')for(let i=0;i<item.g.children.length;i++){
    const segment=item.g.children[i],wave=t*6-i*.9;
    segment.position.x=Math.sin(wave)*.045;segment.position.y=.09+Math.sin(wave)*.014;
    segment.scale.z=1+Math.sin(wave)*.14;
   }
   if(item.kind==='snail'){
    // The foot ripples under a steady shell; eyestalks sway independently.
    item.g.children[0].scale.z=1+Math.sin(t*3)*.08;
    for(const eye of item.g.children.slice(2))eye.rotation.z=Math.sin(t*2+item.phase)*.055;
   }
  }
 }
}
