import test from 'node:test';import assert from 'node:assert/strict';
import {TornadoState,stormClock,capturedByTornado,orbitPose,BOAR_JUMP_SPEED,windSpeedFactor} from '../src/tornado-rules.js';
import {craftResult,blastDamage,advanceFuse,BOMB_FUSE} from '../src/crafting-rules.js';
import {WorldSurface} from '../src/world-surface.js';
test('tornado warns at four minutes and spawns at five without capturing a distant player',()=>{for(const level of [1,2,3,4,5]){const t=new TornadoState(),p={x:0,z:20};assert.equal(t.step(0,239,level,p).warning,false);assert.equal(t.step(0,240,level,p).warning,true);assert.equal(t.step(0,241,level,p).warning,false);assert.equal(t.active,false);assert.equal(t.step(0,300,level,p).spawn,true);assert.equal(capturedByTornado(p,t),false);assert.equal(capturedByTornado({x:t.x+1,z:t.z},t),true);assert.equal(stormClock(300,level).remaining,0)}});
test('the boss location has no storm deadline',()=>{const t=new TornadoState();t.step(1,999,6,{x:0,z:0});assert.equal(t.active,false);assert.equal(stormClock(999,6).visible,false)});
test('the vortex stays finite and debris rises at variable frame rates',()=>{for(const fps of [2,15,30,60,144]){const t=new TornadoState();for(let i=0;i<fps*8;i++){t.step(1/fps,300+i/fps,3,{x:0,z:0});const q=orbitPose(t,i/fps,i%24);assert.ok(Object.values(q).every(Number.isFinite));assert.ok(q.y>=.2);assert.ok(Math.abs(t.x)<30&&Math.abs(t.z)<35)}}});
test('a boar hops below a human jump and headwind preserves at least 84 percent speed',()=>{assert.ok(BOAR_JUMP_SPEED**2/36<.4);for(const a of [0,.5,1,2])for(const p of [0,.5,1,2])assert.ok(windSpeedFactor(a,p)>=.84)});
test('crafting consumes the exact inventory and cannot create stock when resources are missing',()=>{const s={wood:4,food:3,bombs:0};assert.deepEqual(craftResult('bomb',s),{wood:2,food:2,bombs:1});assert.deepEqual(s,{wood:4,food:3,bombs:0});assert.equal(craftResult('bomb',{wood:1,food:3,bombs:0}),null);assert.equal(craftResult('missing',s),null)});
test('bomb fuses cannot run backward and blast damage has an actual safe boundary',()=>{assert.equal(advanceFuse(BOMB_FUSE,5),0);assert.equal(advanceFuse(3,-1),3);assert.equal(blastDamage(0,4),4);assert.ok(blastDamage(5,4)>0);assert.equal(blastDamage(6,4),0);assert.equal(blastDamage(12,4),0)});
test('exit walking corridors have one flat terrain support',()=>{for(const level of [1,2,3,4,5])for(const x of [-6,-4,0,4,6])for(const z of [-31,-34,-37,-42,-45])assert.equal(new WorldSurface(level).height(x,z),0)});

test('rare finds roll independently at exactly one percent per kind', async () => {
 const { rollRareBonuses } = await import('../src/crafting-rules.js');
 const draws = [.0099, .01, 0, .5, .99, .003];
 assert.deepEqual(rollRareBonuses(() => draws.shift()), ['cat', 'bomb', 'supplies']);
 assert.equal(draws.length, 0);
 assert.equal(rollRareBonuses(() => .01).length, 0);
 assert.equal(rollRareBonuses(() => 0).length, 6);
});
