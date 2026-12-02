import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSS_HITS, riverCenterAt, riverDepthAt, WorldSurface, roadCenterAt, roadHalfWidthAt, lakePointAt, lakeRadiusAt, lakeDepth, bridgeRailBlocked, weatherDeadline, rainFillLimit, rainFillRate, lakeInletCenterAt, lakeInletHalfWidthAt, lakeInletDepthAt } from '../src/world-surface.js';

test('boss difficulty ranges from five to twenty hits', () => {
  assert.equal(BOSS_HITS.length, 5);
  assert.equal(BOSS_HITS[0], 5); assert.equal(BOSS_HITS.at(-1), 20);
  for (let i = 1; i < 5; i++) assert.ok(BOSS_HITS[i] > BOSS_HITS[i - 1]);
});
test('river has dry bridge, shallow ford, deep centre and dry banks', () => {
  assert.equal(riverDepthAt(0, riverCenterAt(0)), 0);
  assert.equal(riverDepthAt(28, riverCenterAt(28)), .2);
  assert.equal(riverDepthAt(15, riverCenterAt(15)), 1.35);
  assert.equal(riverDepthAt(15, riverCenterAt(15) + 5), 0);
});
test('routes add distance and climb with gentle grades on each level', () => {
  const layouts = new Set();
  for (let level = 1; level <= 6; level++) {
    const surface = new WorldSurface(level);
    const start = level === 1 ? 24 : 34;
    const end = level === 6 ? -15 : -33;
    let length = 0, highest = 0;
    const samples = [];
    for (let z = end; z < start; z += .25) {
      const x = roadCenterAt(level, z);
      const next = roadCenterAt(level, z + .25);
      const distance = Math.hypot(next - x, .25);
      const y = surface.height(x, z);
      length += distance;
      highest = Math.max(highest, y);
      samples.push(x);
      assert.ok(Math.abs(surface.height(next, z + .25) - y) / distance < .48);
      for (const edge of [-1, 0, 1]) {
        const px = x + edge * roadHalfWidthAt(z);
        if (level === 2) {
          assert.equal(lakeDepth(px, z), 0);
          assert.equal(lakeInletDepthAt(px, z), 0);
        }
        if (level === 4) assert.equal(riverDepthAt(px, z), 0);
      }
    }
    assert.ok(length > (start - end) * 1.15, `level ${level}: ${length}`);
    assert.ok(highest >= 2, `level ${level}: ${highest}`);
    assert.equal(roadCenterAt(level, start), 0);
    assert.equal(surface.height(0, start), 0);
    assert.equal(roadCenterAt(level, end), 0);
    assert.equal(surface.height(0, end), 0);
    layouts.add(samples.join(','));
  }
  assert.equal(layouts.size, 6);
});

test('foundations, the river bridge and the tutorial crossing stay level', () => {
  for (let level = 1; level <= 6; level++) {
    const surface = new WorldSurface(level, [{ x: 20, z: 20, r: 3 }]);
    assert.equal(surface.height(20, 20), 0);
  }
  const river = new WorldSurface(4);
  for (let z = -19; z <= -9; z++) {
    assert.equal(roadCenterAt(4, z), 0);
    assert.equal(river.height(0, z), 0);
  }
  const forest = new WorldSurface(1);
  assert.equal(roadCenterAt(1, 5), 0);
  assert.equal(forest.height(0, 5), 0);
  const firstBend = roadCenterAt(1, 16);
  assert.ok(firstBend >= 7 && forest.height(firstBend, 16) >= 2.5);
});

test('basins are lower than their rims and water locations remain flat', () => {
  const s = new WorldSurface(1, [], [{ x: 22, z: 10, r: 4 }]);
  assert.ok(s.height(22, 10) < s.height(26, 10) - .3);
  assert.equal(new WorldSurface(2).height(-18, -17), 0);
  assert.equal(new WorldSurface(4).height(15, riverCenterAt(15)), 0);
});

test('elongated irregular lake shares its visible bank and depth',()=>{let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;for(let i=0;i<180;i++){const a=i/180*Math.PI*2,p=lakePointAt(a);assert.ok(Math.abs(lakeRadiusAt(p.x,p.z)-13.6)<1e-10);assert.ok(lakeDepth(p.x,p.z)<1e-10);const inside=lakePointAt(a,8),outside=lakePointAt(a,15);assert.ok(lakeDepth(inside.x,inside.z)>.3);assert.equal(lakeDepth(outside.x,outside.z),0);minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z)}assert.ok(maxZ-minZ>(maxX-minX)*1.4);assert.equal(lakeDepth(-18,-17),2.4)});

test('bridge rails block both sides but leave entrances and centre open',()=>{assert.ok(bridgeRailBlocked(2.5,-14));assert.ok(bridgeRailBlocked(-2.5,-14));assert.equal(bridgeRailBlocked(0,-14),false);assert.equal(bridgeRailBlocked(2.5,-7),false)});
test('five minute deadline never ends a boss fight in any season',()=>{for(const season of ['summer','autumn','winter'])assert.equal(weatherDeadline(season,6,900),null);assert.equal(weatherDeadline('winter',4,301),'freeze');assert.equal(weatherDeadline('summer',4,301),'carry');assert.equal(weatherDeadline('autumn',4,299),null)});
test('rain increases basin capacity and fill speed at every stage',()=>{for(let i=1;i<=4;i++){assert.ok(rainFillLimit(i)>rainFillLimit(i-1));assert.ok(rainFillRate(i)>rainFillRate(i-1))}});
test('lake inlet connects to the lake and river ends within world bounds',()=>{assert.ok(lakeInletDepthAt(-35,lakeInletCenterAt(-35))>.5);assert.ok(lakeDepth(-22,lakeInletCenterAt(-22))>.3);assert.equal(lakeInletDepthAt(-47,-27),0);assert.equal(riverDepthAt(47,riverCenterAt(47)),0)});

test('lake tributary shares the river width and depth profile and has flat banks',()=>{const s=new WorldSurface(2);for(const x of [-45,-40,-35,-30,-25]){const z=lakeInletCenterAt(x);assert.equal(lakeInletHalfWidthAt(x),4.2);assert.equal(lakeInletDepthAt(x,z),1.35);for(const d of [0,1,2,3,4,4.2,5])assert.ok(Math.abs(lakeInletDepthAt(x,z+d)-1.35*Math.max(0,1-d/4.2)**2)<1e-10);assert.equal(s.height(x,z),0);assert.equal(s.height(x,z+5),0)}assert.ok(lakeDepth(-22,lakeInletCenterAt(-22))>.3)});
