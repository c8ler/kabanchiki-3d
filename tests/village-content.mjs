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
