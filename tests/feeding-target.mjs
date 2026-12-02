import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Vector3 } from '../vendor/three/three.module.min.js';
import { createModule } from '../src/runtime/feeding.js';

function targetFor(friendZ, enemyZ, { blockedZ, friendFlee = false } = {}) {
 const makeBoar = z => {
  const g = new Group();
  g.position.z = z;
  return { g };
 };
 const friend = makeBoar(friendZ);
 const enemy = makeBoar(enemyZ);
 friend.flee = friendFlee;
 const boy = new Group();
 boy.add(...Array.from({ length: 6 }, () => new Group()));
 const runtime = {
  started: true, life: 3, throwCooldown: 0, food: 1,
  yellowMushroomStock: 0, yellowAppleStock: 0, fishStock: 0,
  nextRegularFood: 'cabbage', yaw: 0, boy, friend, foes: [enemy],
  scene: new Group(), shots: [],
  clearWallLine: (_start, end) => end.z !== blockedZ,
  sphere: () => ({ scale: new Vector3() }),
  stopFishing() {}, effect() {}, notice() {}, hud() {},
  foodView: { kick() {} },
 };
 createModule(runtime).bindings.feed.get()();
 assert.equal(runtime.shots.length, 1);
 const target = runtime.shots[0].foe;
 return target === enemy ? 'enemy' : target === friend ? 'friend' : null;
}

test('feeding favors the enemy up to twice the distance to the friend', () => {
 assert.equal(targetFor(4, 4), 'enemy');
 assert.equal(targetFor(4, 7), 'enemy');
 assert.equal(targetFor(4, 8), 'enemy');
 assert.equal(targetFor(4, 8.1), 'friend');
 assert.equal(targetFor(10, 14), 'enemy');
 assert.equal(targetFor(10, 16), 'friend');
});

test('feeding respects walls, range and a fleeing companion', () => {
 assert.equal(targetFor(4, 5, { blockedZ: 5 }), 'friend');
 assert.equal(targetFor(4, 8, { blockedZ: 4 }), 'enemy');
 assert.equal(targetFor(4, 8, { friendFlee: true }), 'enemy');
 assert.equal(targetFor(15, 16), null);
});
