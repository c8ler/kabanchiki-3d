import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../vendor/three/three.module.min.js';
import {CraftWorld} from '../src/craft-world.js';
import {villageFloorHeight, villageHouses} from '../src/village-content.js';

test('village floor and wall faces have distinct depths from outside', () => {
 const scene = new THREE.Scene();
 const material = new THREE.MeshBasicMaterial();
 const world = new CraftWorld(scene, {stone: material, wood: material, white: material, shirt: material, roof: material, gold: material}, {});
 for (const design of villageHouses) {
  const {width = 4.8, depth = 4.8} = design;
  const {g} = world.create('house', 0, 0, 0, 8, 0, false, true, design);
  const hitsFromSide = z => new THREE.Raycaster(
   new THREE.Vector3(width / 2 + 1, .13, z), new THREE.Vector3(-1, 0, 0),
  ).intersectObject(g, true).filter((hit, i, hits) => hits.findIndex(other => other.object === hit.object) === i);

  for (const z of [.3, depth / 2 - .14, -depth / 2 + .14]) {
   const [wall, slab] = hitsFromSide(z);
   assert.ok(slab.object.userData.villageFloor);
   assert.ok(slab.distance - wall.distance >= .039, 'floor face must sit behind the wall');
  }

  const threshold = new THREE.Raycaster(
   new THREE.Vector3(.2, .4, depth / 2 - .1), new THREE.Vector3(0, -1, 0),
  ).intersectObject(g, true).find(hit => hit.object.userData.villageFloor);
  assert.ok(Math.abs(threshold.point.y - villageFloorHeight(0)) < 1e-6);
  world.remove(world.items[0]);
 }
});
