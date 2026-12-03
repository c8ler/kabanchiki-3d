import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCheatCode} from '../src/cheat-codes.js';
import {bossPhase, bossPhaseRules, bonusWeatherStage, METEOR_IMPACT} from '../src/boss-phases.js';

test('boss rage changes after the correct number of successful hits on each difficulty', () => {
 for (const [difficulty, hitsPerPhase] of [1, 2, 3, 3, 3].entries()) {
  for (let phase = 1; phase <= 3; phase++) {
   const threshold = phase * hitsPerPhase;
   assert.equal(bossPhase(threshold - 1, difficulty), phase - 1);
   assert.equal(bossPhase(threshold, difficulty), phase);
  }
  assert.equal(bossPhase(100, difficulty), 3);
 }
 assert.deepEqual(bossPhaseRules.map(rule => rule.spread.length), [0, 1, 2, 3]);
 for (let phase = 1; phase <= 3; phase++) {
  assert.ok(bossPhaseRules[phase].speed > bossPhaseRules[phase - 1].speed);
  assert.ok(bossPhaseRules[phase].fireDelay < bossPhaseRules[phase - 1].fireDelay);
 }
});

test('the meteor cheat starts with stormy weather and clears one minute before impact', () => {
 assert.deepEqual(parseCheatCode(' METEOR '), {type: 'meteorArena'});
 assert.deepEqual(parseCheatCode('метеорит'), {type: 'meteorArena'});
 assert.deepEqual([0,105,210,315,419,420,479].map(bonusWeatherStage), [4,3,2,1,1,0,0]);
 assert.equal(METEOR_IMPACT, 480);
});
