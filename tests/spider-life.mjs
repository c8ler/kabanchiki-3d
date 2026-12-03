import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';import {SpiderLife,SPIDER_LIMIT,WEB_LIMIT} from '../src/spider-life.js';import {parseCheatCode} from '../src/cheat-codes.js';
function fixture(mobile=false){const scene=new T.Scene(),life=new SpiderLife(scene,{mobile}),env={ground:()=>0,wet:()=>false,player:null,clear:()=>true,damage:()=>true};return{scene,life,env}}
function advance(life,env,time,fps=30){for(let i=0;i<Math.ceil(time*fps);i++)life.update(1/fps,env)}
test('spiders are a separate explicit cheat action',()=>{for(const code of ['SPIDERS','SPIDER','пауки','Паук'])assert.deepEqual(parseCheatCode(code),{type:'spawnSpider'})});
test('spiders share one instanced low-poly model and cannot grow without a limit',()=>{const{life}=fixture();for(let i=0;i<SPIDER_LIMIT;i++)assert.ok(life.spawn(i,0,0));assert.equal(life.spawn(0,0,0),null);assert.equal(life.spiders.length,SPIDER_LIMIT);for(const s of life.spiders){assert.equal(s.g.children.length,1);assert.equal(s.mesh.count,22);assert.equal(s.mesh.geometry,life.assets.body);assert.equal(s.mesh.material,life.assets.material)}});
test('ground spiders move, avoid deep water and remain inside the map',()=>{const{life,env}=fixture(),s=life.spawn(0,0,0);s.direction.set(1,0,0);s.wait=999;env.wet=x=>x>1;advance(life,env,6);assert.ok(s.p.x<=1&&s.p.distanceTo(new T.Vector3())>.2);for(const v of s.mesh.instanceMatrix.array)assert.ok(Number.isFinite(v))});
test('spiders climb a real wall, turn over its upper edge and keep their feet on the mesh',()=>{const{life,env,scene}=fixture(),mesh=new T.Mesh(new T.BoxGeometry(2,2,.3),new T.MeshBasicMaterial());mesh.position.set(0,1,-1);scene.add(mesh);mesh.updateWorldMatrix(true,true);const q={root:mesh,mesh,box:new T.Box3().setFromObject(mesh)};life.setSurfaces([q]);const s=life.spawn(0,0,0);s.direction.set(0,0,-1);s.wait=999;let wall=false,top=false;for(let i=0;i<240;i++){life.update(.05,env);wall ||=s.mode==='surface'&&Math.abs(s.normal.z)>.9;top ||=s.mode==='surface'&&s.normal.y>.9;assert.ok(Number.isFinite(s.p.x+s.p.y+s.p.z))}assert.ok(wall&&top);assert.ok(life.stats.climbs>=2)});
test('a spider crawls upside down and can spin a web on a ceiling',()=>{const{life,env,scene}=fixture(),mesh=new T.Mesh(new T.BoxGeometry(4,.2,4),new T.MeshBasicMaterial());mesh.position.y=2.5;scene.add(mesh);mesh.updateWorldMatrix(true,true);const q={root:mesh,mesh,box:new T.Box3().setFromObject(mesh)},s=life.spawn(0,2.35,0);life.setSurfaces([q]);life.enterFace(s,q,'y',-1);s.wait=999;advance(life,env,.5);assert.ok(s.normal.y<-.99&&s.p.y>2);assert.equal(life.weave(s),true);assert.ok(life.webs[0].normal.y<-.99)});
test('a spider can wander, leave harmlessly, or bite only once at different frame rates',()=>{
 for(const fps of [5,30,60]){
  const {scene,life,env}=fixture(),player=new T.Group();
  scene.add(player);env.player=player;
  const damage=[];env.damage=kind=>{damage.push(kind);return true};
  const biter=life.spawn(.1,0,0);
  life.attach(biter,player);biter.willBite=true;biter.bite=2.4;
  advance(life,env,1,fps);
  assert.equal(biter.host,player);assert.deepEqual(damage,[]);
  advance(life,env,3,fps);
  assert.equal(biter.host,null);assert.deepEqual(damage,['bite']);
  advance(life,env,12,fps);assert.deepEqual(damage,['bite']);
  const harmless=life.spawn(.1,0,0);
  life.attach(harmless,player);harmless.willBite=false;harmless.bite=2.4;
  advance(life,env,3,fps);assert.equal(harmless.host,null);assert.deepEqual(damage,['bite']);
  life.attach(harmless,player);assert.equal(life.shake(player,env),1);
 }
});
test('changing locations drops attached spiders and resets their bite cooldown',()=>{
 const {scene,life,env}=fixture(),player=new T.Group();
 scene.add(player);env.player=player;
 const s=life.spawn(0,0,0);life.attach(s,player);life.biteCooldown=8;
 life.visit(2);
 assert.equal(life.biteCooldown,0);assert.equal(s.host,null);
 assert.equal(life.threat(new T.Vector3()),null);
 life.visit(1);assert.equal(life.inspect().count,1);
});
test('webs expire and their count is bounded on desktop and mobile',()=>{for(const mobile of [false,true]){const{life,env,scene}=fixture(mobile),mesh=new T.Mesh(new T.BoxGeometry(4,.2,4),new T.MeshBasicMaterial());mesh.position.y=3;scene.add(mesh);mesh.updateWorldMatrix(true,true);const s=life.spawn(0,2.8,0),q={root:mesh,mesh,box:new T.Box3().setFromObject(mesh)};life.enterFace(s,q,'y',-1);for(let i=0;i<80;i++)life.weave(s);assert.ok(life.webs.length<=(mobile?18:WEB_LIMIT));assert.equal(new Set(life.webs.map(w=>w.g.geometry)).size,1);s.level=2;advance(life,env,91,10);assert.equal(life.webs.length,0);life.clear();assert.equal(life.root.children.length,0)}});
test('surface orientation never produces invalid transforms even when heading equals the normal',()=>{const{life}=fixture(),s=life.spawn(0,0,0);for(const normal of [new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(0,-1,0)]){s.normal.copy(normal);s.visualNormal.copy(normal);s.direction.copy(normal);life.pose(s,.05);for(const n of s.g.quaternion.toArray())assert.ok(Number.isFinite(n))}});

test('large sloping roofs use the real surface instead of floating at the top of their bounds',()=>{const{life,env,scene}=fixture(),mesh=new T.Mesh(new T.BoxGeometry(8,.2,6),new T.MeshBasicMaterial());mesh.rotation.z=.5;mesh.position.y=3;scene.add(mesh);mesh.updateWorldMatrix(true,true);const q={root:mesh,mesh,box:new T.Box3().setFromObject(mesh)},s=life.spawn(-3,5,0);env.ground=()=>-2;life.setSurfaces([q]);life.enterFace(s,q,'y',1);s.direction.set(.1,0,0).normalize();s.wait=999;life.update(.05,env);const local=mesh.worldToLocal(s.p.clone());assert.ok(local.y>.1&&local.y<.2,JSON.stringify({local:local.toArray(),world:s.p.toArray()}))});

test('host rendering follows movement in the same frame without applying extra bites',()=>{const{life,scene,env}=fixture(),host=new T.Group();scene.add(host);env.player=host;const s=life.spawn(0,0,0);life.attach(s,host);life.root.visible=true;life.syncHosts();const before=s.p.clone(),bites=life.stats.bites;host.position.set(3,1,-2);life.syncHosts();assert.ok(s.p.clone().sub(before).distanceTo(new T.Vector3(3,1,-2))<1e-8);assert.equal(life.stats.bites,bites)});

test('clearing releases per-spider GPU buffers while preserving the shared assets for reuse',()=>{const{life}=fixture();let released=0,geometry=null;for(let run=0;run<8;run++){for(let i=0;i<3;i++){const s=life.spawn(i,0,0);s.mesh.addEventListener('dispose',()=>released++);geometry??=s.mesh.geometry;assert.equal(s.mesh.geometry,geometry)}life.clear();assert.equal(life.spiders.length,0)}assert.equal(released,24);assert.equal(life.assets.body,geometry)});

test('a spider on its web moves continuously without flipping or disappearing',()=>{
 const {life,env,scene}=fixture(),wall=new T.Mesh(new T.BoxGeometry(4,.25,4),new T.MeshBasicMaterial());
 wall.position.y=3;scene.add(wall);
 const q={root:wall,mesh:wall,box:new T.Box3().setFromObject(wall)};
 life.setSurfaces([q]);
 const s=life.spawn(0,2.7,0);life.enterFace(s,q,'y',-1);
 assert.ok(life.weave(s));assert.equal(s.mode,'web');
 let last=s.p.clone();
 for(let i=0;i<80;i++){
  life.update(.05,env);
  assert.equal(s.mode,'web');assert.equal(s.g.visible,true);
  assert.ok(s.p.distanceTo(last)<.2);last=s.p.clone();
 }
});
