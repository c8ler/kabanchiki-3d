import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Vector3 } from '../vendor/three/three.module.min.js';
import { createModule } from '../src/runtime/feeding.js';

function targetFor(friendPosition, enemyPosition, { blockedZ, friendFlee = false, facing = 0 } = {}) {
 const makeBoar = ([x, z]) => {
  const g = new Group();
  g.position.set(x, 0, z);
  return { g };
 };
 const friend = makeBoar(friendPosition);
 const enemy = makeBoar(enemyPosition);
 friend.flee = friendFlee;
 const boy = new Group();
 boy.rotation.y = facing;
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

test('turning Timur changes the target even when the camera yaw stays fixed', () => {
 assert.equal(targetFor([0, 3], [6, 0]), 'friend');
 assert.equal(targetFor([0, 3], [6, 0], { facing: Math.PI / 2 }), 'enemy');
 assert.equal(targetFor([2, 3], [0, 7]), 'enemy');
});

test('feeding picks the closer boar on the same line and skips unreachable targets', () => {
 assert.equal(targetFor([0, 4], [0, 8]), 'friend');
 assert.equal(targetFor([0, 8], [0, 4]), 'enemy');
 assert.equal(targetFor([0, 4], [0, 5], { blockedZ: 4 }), 'enemy');
 assert.equal(targetFor([0, 4], [0, 8], { friendFlee: true }), 'enemy');
 assert.equal(targetFor([0, -4], [0, 16]), null);
});
