import * as THREE from '../../vendor/three/three.module.min.js';
import {bossPhase, bossPhaseRules, METEOR_IMPACT, METEOR_AFTERMATH} from '../boss-phases.js?v=232';
import {boxObstacleShape} from '../exit-collisions.js?v=245';
import {removeSceneObject} from '../scene-resources.js?v=231';

const arenas = new WeakMap();
const scenes = new WeakMap();
const phaseLines = ['', 'Босс взревел и позвал кабанчиков!', 'Босс топнул и бросился в погоню!', 'Босс опустил голову. Уходи в сторону от рывка!'];
const stormSky = new THREE.Color(0x515b70);
const clearSky = new THREE.Color(0x91cafa);
const dustSky = new THREE.Color(0xb65a32);

export function bonusArena(runtime) {
 return arenas.get(runtime);
}

export function resetBossEncounter(runtime) {
 const arena = bonusArena(runtime);
 if (arena) removeSceneObject(runtime.scene, arena.root);
 arenas.delete(runtime);
 scenes.delete(runtime);
}

export function makeMeteorArena(runtime, boss) {
 const root = new THREE.Group();
 const effects = new THREE.Group();
 root.add(effects);
 const meteor = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2, 1),
  new THREE.MeshStandardMaterial({color: 0x412b37, emissive: 0xff4a00, emissiveIntensity: 1.6}));
 const fire = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 3, 5),
  new THREE.MeshBasicMaterial({color: 0xff591b}), 35);
 const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
  new THREE.MeshBasicMaterial({color: 0xcf8058, transparent: true, opacity: .43, depthWrite: false}), 28);
 effects.add(meteor, fire, dust);
 effects.visible = false;
 const basalt = new THREE.MeshStandardMaterial({color: 0x695a65});
 const rune = new THREE.MeshBasicMaterial({color: 0xffae65});
 const obstacles = [];
 for (let i = 0; i < 10; i++) {
  const angle = (i + .5) * Math.PI / 5;
  const x = Math.sin(angle) * 28, z = -3 + Math.cos(angle) * 28;
  const y = runtime.terrainHeightAt(x, z);
  const marker = new THREE.Group();
  marker.position.set(x, y, z);
  marker.rotation.y = angle + .2;
  const base = runtime.block(marker, basalt, 0, .6, 0, 1.15, 1.7, 1);
  const cap = runtime.block(marker, basalt, 0, 1.55, 0, .82, .35, .76);
  cap.rotation.y = .3;
  runtime.block(marker, rune, 0, 1.1, -.51, .17, .65, .025);
  root.add(marker);
  marker.updateWorldMatrix(true, true);
  for(const stone of [base,cap]){
   stone.geometry.computeBoundingBox();
   obstacles.push(boxObstacleShape(stone.geometry.boundingBox,stone.matrixWorld,marker));
  }
 }
 runtime.scene.add(root);
 runtime.roadSurface.visible = runtime.roadEdge.visible = false;
 runtime.ground.material.color.set(0xa6a27d);
 arenas.set(runtime, {root, effects, meteor, fire, dust, obstacles, warned: false, hit: false, matrix: new THREE.Matrix4()});

 // Keep the existing boss collision and animation rig beneath the cat model.
 for (const mesh of boss.b.children) mesh.visible = false;
 const fur = new THREE.MeshStandardMaterial({color: 0x49334e});
 const muzzle = new THREE.MeshStandardMaterial({color: 0xba849a});
 const claws = new THREE.MeshStandardMaterial({color: 0xe7d2af});
 const cat = new THREE.Group();
 boss.b.add(cat);
 runtime.block(cat, fur, 0, .83, -.28, 1.42, 1.12, 1.85);
 runtime.block(cat, fur, 0, 1.23, .79, 1.52, 1.15, 1.03);
 runtime.block(cat, muzzle, 0, .96, 1.39, .87, .4, .27);
 runtime.block(cat, fur, 0, 1.03, 1.55, .28, .18, .16);
 for (const side of [-1, 1]) {
  const x = side * .56;
  const ear = new THREE.Mesh(new THREE.ConeGeometry(.32, .68, 4), fur);
  ear.position.set(x, 1.98, .86);
  ear.rotation.z = -side * .19;
  cat.add(ear);
  runtime.block(cat, claws, x * .87, .82, 1.53, .13, .29, .13);
  for (const z of [-.88, .68]) runtime.block(cat, fur, x, .29, z, .48, .62, .55);
 }
 const tail = runtime.block(cat, fur, 0, 1.03, -1.42, .24, .26, .9);
 tail.rotation.x = .55;
 boss.g.scale.setScalar(3.2);
}

export function updateMeteorArena(runtime) {
 const arena = bonusArena(runtime);
 if (!arena) return false;
 const elapsed = runtime.levelTime;
 const clear = Math.min(1, elapsed / 420);
 const aftermath = Math.max(0, elapsed - METEOR_IMPACT);
 const impactAmount = Math.min(1, aftermath / 3);
 runtime.scene.background.copy(stormSky).lerp(clearSky, clear).lerp(dustSky, impactAmount);
 runtime.scene.fog.color.copy(runtime.scene.background);
 runtime.scene.fog.near = THREE.MathUtils.lerp(17 + clear * 17, 3, impactAmount);
 runtime.scene.fog.far = THREE.MathUtils.lerp(62 + clear * 40, 23, impactAmount);
 runtime.sun.intensity = THREE.MathUtils.lerp(.55 + clear * 2.4, .3, impactAmount);
 runtime.hemi.intensity = .85 + clear * .85;
 runtime.sunDisc.visible = runtime.sunHalo.visible = elapsed >= 420 && elapsed < METEOR_IMPACT;
 runtime.moon.visible = false;
 runtime.moonLight.intensity = 0;
 if (elapsed < METEOR_IMPACT - 12) return false;
 if (!arena.warned) {
  arena.warned = true;
  runtime.notice('☄️ Метеорит приближается! Победи кота до удара.');
 }
 const fall = Math.min(1, (elapsed - METEOR_IMPACT + 12) / 12);
 const ground = runtime.terrainHeightAt(0, -8);
 arena.effects.visible = true;
 arena.meteor.visible = fall < 1;
 arena.fire.visible = arena.dust.visible = fall >= 1;
 arena.meteor.position.set(-68 * (1 - fall), ground + 135 * (1 - fall), -8 - 37 * (1 - fall));
 arena.meteor.rotation.set(fall * 9, fall * 6, 0);
 if (fall < 1) return false;
 if (!arena.hit) {
  arena.hit = true;
  runtime.sound(48, .9, 'triangle');
  runtime.notice('☄️ Удар! Огонь и пыль накрывают арену.');
 }
 for (const [mesh, flame] of [[arena.fire, true], [arena.dust, false]]) {
  for (let i = 0; i < mesh.count; i++) {
   const angle = i * 2.39996 + (flame ? 0 : aftermath * .22);
   const radius = (i / mesh.count) * (4 + aftermath * 11);
   const x = Math.sin(angle) * radius, z = -8 + Math.cos(angle) * radius;
   const scale = flame ? .7 + .45 * Math.sin(i + aftermath * 11) : 1 + aftermath * .9;
   arena.matrix.makeScale(scale, scale * (flame ? 1.4 : .62), scale);
   arena.matrix.setPosition(x, runtime.terrainHeightAt(x, z) + (flame ? 1.2 : 1 + aftermath * .7), z);
   mesh.setMatrixAt(i, arena.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
 }
 if (aftermath < METEOR_AFTERMATH) return true;
 scenes.delete(runtime);
 runtime.lastDeathCause = 'meteor';
 runtime.showEnd(false);
 return true;
}

export function hitEncounterBoss(runtime, boss, dx, dz, distance, mounted = false) {
 if (boss.hp <= 0 || scenes.has(runtime) || bonusArena(runtime)?.hit) return false;
 boss.hp--;
 runtime.bossHits++;
 runtime.statsData.bossHits++;
 const phase = bossPhase(boss.maxHp - boss.hp, boss.difficulty ?? runtime.selectedDiff);
 if (boss.hp > 0 && phase > (boss.ragePhase ?? 0)) {
  boss.ragePhase = phase;
  boss.charge = null;
  boss.attackCd = bossPhaseRules[phase].fireDelay;
  if (phase === 1) runtime.bossSummon = 0;
  scenes.set(runtime, {boss, phase, time: 0});
  runtime.notice(phaseLines[phase]);
  runtime.sound(phase === 1 ? 88 : phase === 2 ? 68 : 54, .38, 'triangle');
 } else {
  runtime.notice(`${mounted ? '🏇 ' : '⚔️ '}Друг ударил босса! Осталось ${boss.hp}/${boss.maxHp}`);
 }
 runtime.moveBoarToward(boss, boss.g.position.x + dx / distance * 5, boss.g.position.z + dz / distance * 5, .95, 1);
 boss.stagger = Math.max(boss.stagger || 0, 1);
 if (boss.hp <= 0) {
  runtime.score += runtime.diffScore(200);
  runtime.onBossDefeated(boss);
 }
 return true;
}

export function updateBossRageScene(runtime, elapsed) {
 const scene = scenes.get(runtime);
 if (!scene) return false;
 scene.time += elapsed;
 if (scene.time >= 1.75) {
  scene.boss.b.rotation.set(0, 0, 0);
  scene.boss.b.position.y = 0;
  scenes.delete(runtime);
  return false;
 }
 return true;
}

export function frameBossRageScene(runtime) {
 const scene = scenes.get(runtime);
 if (!scene) return;
 const {boss, phase, time} = scene;
 const pose = Math.sin(time / 1.75 * Math.PI);
 boss.b.rotation.x = phase === 1 ? -.34 * pose : phase === 2 ? Math.sin(time * 17) * .17 * pose : .32 * pose;
 boss.b.rotation.z = phase === 2 ? Math.sin(time * 20) * .13 * pose : 0;
 boss.b.position.y = phase === 2 ? Math.abs(Math.sin(time * 10)) * .34 * pose : 0;
 const {x, y, z} = boss.g.position;
 const angle = boss.g.rotation.y + (phase === 1 ? -.63 : phase === 2 ? .85 : .16) + time * .24;
 const distance = boss.g.scale.x * (phase === 3 ? 2.2 : 3.4);
 const cx = x + Math.sin(angle) * distance, cz = z + Math.cos(angle) * distance;
 runtime.camera.up.set(0, 1, 0);
 runtime.camera.position.set(cx, Math.max(y, runtime.terrainHeightAt(cx, cz)) + (phase === 3 ? 2.25 : 4.6), cz);
 runtime.camera.lookAt(x, y + boss.g.scale.y * .83, z);
}

export function moveChargingBoss(runtime, boss, dt, speed) {
 const p = boss.g.position;
 if (!boss.charge) {
  const yaw = Math.atan2(runtime.boy.position.x - p.x, runtime.boy.position.z - p.z);
  boss.charge = {yaw, windup: .65, remaining: 1.25};
  runtime.notice('🐾 Босс готовится к рывку!');
 }
 const charge = boss.charge;
 if (charge.windup > 0) {
  charge.windup -= dt;
  const difference = charge.yaw - boss.g.rotation.y;
  const turn = Math.atan2(Math.sin(difference), Math.cos(difference));
  const yaw = boss.g.rotation.y + THREE.MathUtils.clamp(turn, -dt * 4, dt * 4);
  if (!runtime.boarSceneryBlockedAt(boss, p.x, p.z, yaw)) boss.g.rotation.y = yaw;
  if (charge.windup <= 0) charge.yaw = boss.g.rotation.y;
  return;
 }
 const nx = p.x + Math.sin(charge.yaw) * speed * dt, nz = p.z + Math.cos(charge.yaw) * speed * dt;
 if (Math.abs(nx) > 40 || Math.abs(nz) > 40 || runtime.boarSceneryBlockedAt(boss, nx, nz, charge.yaw)) charge.remaining = 0;
 else {p.x = nx; p.z = nz}
 charge.remaining -= dt;
 if (charge.remaining <= 0) {
  boss.charge = null;
  boss.stagger = .65;
 }
}

export function frameMeteorImpact(runtime) {
 if (!bonusArena(runtime)?.hit || runtime.paused || runtime.cinematicRunning || runtime.endShown) return;
 const t = Math.min(1, (runtime.levelTime - METEOR_IMPACT) / METEOR_AFTERMATH);
 const {x, y, z} = runtime.boy.position;
 runtime.camera.up.set(0, 1, 0);
 runtime.camera.position.set(x + 6 + t * 5, y + 6 + t * 4, z + 8);
 runtime.camera.lookAt(x * .68, y + 2, z * .68 - 2.56);
}
