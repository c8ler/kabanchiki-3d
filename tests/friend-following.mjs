import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {FriendTrail,sweptClear} from '../src/friend-trail.js';import {CraftWorld} from '../src/craft-world.js';
test('footsteps stay bounded and reset across locations',()=>{const t=new FriendTrail();for(let i=0;i<1000;i++)t.record({x:i*.4,z:.13},3);assert.equal(t.points.length,256);t.record({x:0,z:0},4);assert.equal(t.points.length,1)});
test('off-grid passage follows the exact safe path',()=>{const t=new FriendTrail(),blocked=(x,z)=>Math.abs(z)<4&&(x<.06||x>.2);for(let z=7;z>=-7;z-=.32)t.record({x:.13,z},3);let p={x:.13,z:7};for(let i=0;i<250;i++){const q=t.target(p,{x:.13,z:-7},blocked);assert.ok(q);const d=Math.hypot(q.x-p.x,q.z-p.z),step=Math.min(.12,d);if(d){p.x+=(q.x-p.x)/d*step;p.z+=(q.z-p.z)/d*step}assert.equal(blocked(p.x,p.z),false)}assert.ok(p.z<-6.5)});
test('newly closed barriers invalidate old footsteps',()=>{const t=new FriendTrail();for(let x=0;x<3;x+=.32)t.record({x,z:0},3);const blocked=(x,z)=>x>.9&&x<1.1;assert.equal(sweptClear({x:0,z:0},{x:2,z:0},blocked),false);const q=t.target({x:0,z:0},{x:2,z:0},blocked);if(q)assert.equal(sweptClear({x:0,z:0},q,blocked),true)});
test('a crafted door also responds to the companion',()=>{const material=new T.MeshLambertMaterial(),mats=new Proxy({},{get:()=>material}),world=new CraftWorld(new T.Scene(),mats,{}),house=world.create('house',0,0,0,3),far={x:20,y:0,z:20};world.update(.05,0,3,()=>0,()=>false,far,{x:0,y:0,z:1});assert.equal(house.doorRig.closed,false);world.update(.05,.1,3,()=>0,()=>false,far,null);assert.equal(house.doorRig.closed,true)});

import {createModule as navigation} from '../src/runtime/boar-navigation.js';
test('gate clearance uses the same compact radius as path planning',()=>{const runtime={locationExit:{},locationExitReady:()=>false,level:3,opening:null,boarScale:()=>1,boarTreeContacts:()=>[],boarWallContacts:()=>[],boarPlayerContact:()=>null};const f={g:{position:{x:0,z:-36.75}},passageMode:true,passageRadius:.38};navigation(runtime).bindings.resolveBoarClearance.get()(f,false);assert.equal(f.g.position.z,-36.75)});

test('companion house exclusion follows a rotated doorway and ignores other levels', async () => {
 const { companionHouseAt, companionHouseZones } = await import('../src/runtime/boar-navigation.js');
 const house = new T.Group();
 house.position.set(6, 0, 4);
 house.rotation.y = Math.PI / 2;
 const runtime = { level: 3, familyHideout: house, craftWorld: { items: [] } };
 const zones = companionHouseZones(runtime);
 assert.ok(companionHouseAt(zones, 8.3, 4, .48));
 assert.equal(companionHouseAt(zones, 9.2, 4, .48), undefined);
 assert.equal(companionHouseZones({ ...runtime, level: 4 }).length, 0);
});
