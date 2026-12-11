import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCheatCode} from '../src/cheat-codes.js';
import {villageHouses,villageMeals,villagePond,villagePondDepth,villageResidents,villageTimes} from '../src/village-content.js';

test('each family member has a distinct set of conversation topics',()=>{
 const topics=villageResidents.flatMap(person=>person.topics);
 assert.deepEqual(villageResidents.map(person=>person.role),[0,1,2,3]);
 assert.ok(villageResidents.every(person=>person.topics.length>=3));
 assert.equal(new Set(topics.map(([,answer])=>answer)).size,topics.length);
});

test('the village has an accessible variety of homes, climate options and meals',()=>{
 assert.ok(villageHouses.some(house=>house.upper&&house.heat));
 assert.ok(new Set(villageHouses.map(house=>house.turn)).size>=3);
 assert.deepEqual(Object.keys(villageTimes),['dawn','day','evening','night']);
 assert.ok(villageTimes.night.sun<villageTimes.evening.sun);
 assert.ok(new Set(villageMeals.map(({food,life})=>[food,life].join(','))).size>=3);
 assert.ok(villagePondDepth(villagePond.x,villagePond.z)>.5);
 assert.equal(villagePondDepth(villagePond.x+villagePond.rx+.1,villagePond.z),0);
 assert.deepEqual(parseCheatCode('радуга'),{type:'rainbow'});
});

test('village hills leave a flat footprint and a walkable doorstep at each house',async()=>{
 const {villageElevation,villageFloorHeight,villageTrailContains}=await import('../src/village-content.js');
 for(const house of villageHouses){
  const front=(house.depth??4.8)/2+.4,angle=house.turn*Math.PI/2;
  const doorstep=villageElevation(house.x+Math.sin(angle)*front,house.z+Math.cos(angle)*front);
  assert.equal(doorstep,villageElevation(house.x,house.z));
 }
 assert.deepEqual([0,1,2].map(villageFloorHeight),[.16,2.98,5.8]);
 assert.equal(villageTrailContains(12,10.5),true);
 assert.equal(villageTrailContains(12,13),false);
});

test('the curved village paths are connected including both routes to the pond',async()=>{
 const {villageTrailContains}=await import('../src/village-content.js');
 const key=(x,z)=>x+','+z,seen=new Set(),pending=[[0,18]];
 for(let i=0;i<pending.length;i++){
  const [x,z]=pending[i],id=key(x,z);
  if(seen.has(id)||!villageTrailContains(x*.5,z*.5))continue;
  seen.add(id);
  pending.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);
 }
 for(const [x,z] of [[-48,46],[50,46],[-10,-52],[9,-52],[0,-26]])assert.ok(seen.has(key(x,z)),key(x,z));
});

test('village trees have room for their crowns off the paths',async()=>{
 const {villageTreeSites,villageTrailContains}=await import('../src/village-content.js');
 for(const [x,z] of villageTreeSites)assert.equal(villageTrailContains(x,z,1.9),false,`tree at ${x},${z}`);
});
