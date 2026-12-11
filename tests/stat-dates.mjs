import test from 'node:test';
import assert from 'node:assert/strict';
import {statDate} from '../src/stat-dates.js';

test('world timestamps cross midnight in Moscow regardless of browser time zone',()=>{
 assert.deepEqual(statDate('2026-11-01T21:13:41.431659+00:00'),{date:'02.11.2026',time:'00:13'});
 assert.deepEqual(statDate('2026-11-01T16:13:41-05:00'),{date:'02.11.2026',time:'00:13'});
});

test('legacy calendar dates keep their original value without inventing a time',()=>{
 assert.deepEqual(statDate(undefined,'11/1/2026'),{date:'11/1/2026',time:'время неизвестно'});
 assert.deepEqual(statDate('2026-11-01T21:13:41'),{date:'—',time:''});
});
