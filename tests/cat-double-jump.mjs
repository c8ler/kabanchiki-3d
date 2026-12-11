import test from 'node:test';
import assert from 'node:assert/strict';
import {createModule} from '../src/runtime/player-jump.js';

test('cat has one airborne jump per landing, including just after takeoff', () => {
 const runtime = {
  started: true, life: 4, level: 1, vy: 0, catFormTime: 30,
  boy: {userData: {}, position: {x: 0, z: 0}},
  shakeOffSpiders() {}, softEffectTone() {}, waterAt: () => null,
 };
 const {queuePlayerJump, tryPlayerJump} = createModule(runtime).bindings;
 const queue = queuePlayerJump.get(), jump = tryPlayerJump.get();
 const press = (supported, grounded) => {
  queue();
  return jump(performance.now(), supported, grounded);
 };
 assert.equal(press(true, true), true);
 const upwardSpeed = runtime.vy;
 assert.equal(press(true, false), true);
 assert.ok(runtime.vy > upwardSpeed);
 const boostedSpeed = runtime.vy;
 assert.equal(press(true, false), false);
 assert.equal(runtime.vy, boostedSpeed);
 assert.equal(runtime.jump, false);

 assert.equal(jump(performance.now(), true, true), false);
 assert.equal(press(true, true), true);
 runtime.vy = -4;
 assert.equal(press(false, false), true);
 assert.ok(runtime.vy > 0);

 runtime.catFormTime = 0;
 assert.equal(press(false, false), false);
});
