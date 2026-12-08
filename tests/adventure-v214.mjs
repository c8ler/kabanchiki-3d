import {readGameSource} from '../scripts/game-source.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {CampaignProgress,cinematicLines,INTRO_LESSONS} from '../src/campaign-progress.js';
import {tornadoInfluence} from '../src/tornado-rules.js';import {BlastTerrain,bombFlight} from '../src/blast-terrain.js';
import {RECIPES,craftResult} from '../src/crafting-rules.js';import {CraftWorld} from '../src/craft-world.js';import * as T from '../vendor/three/three.module.min.js';import {CatLife} from '../src/cat-life.js';
test('intro and tutorial are shown once and a new browser starts a fresh tutorial',()=>{const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},first=new CampaignProgress(storage);assert.equal(first.firstLevel,1);first.sawIntro();first.enteredTutorial();const next=new CampaignProgress(storage);assert.equal(next.introSeen,true);assert.equal(next.firstLevel,2);assert.equal(new CampaignProgress().firstLevel,1);assert.ok(INTRO_LESSONS.some(s=>s.text.includes('крафт')))});
test('bomb, storm and other deaths never use family meeting copy',()=>{for(const kind of ['death','storm'])for(const cause of ['bomb','fire','water','ice','wind']){const lines=cinematicLines(kind,{cause});assert.ok(lines.length>=2);assert.ok(lines.every(([line])=>!line.includes('нашёл родного')))}assert.match(cinematicLines('death',{cause:'bomb'})[0][0],/Взрыв/)});
test('tornado pulls before capture and becomes progressively stronger near the eye',()=>{const eye={x:0,z:0,active:true};let previous=0;for(const distance of [31,24,16,8,5]){const q=tornadoInfluence({x:distance,z:0},eye);assert.ok(q.x<0);assert.ok(q.strength>previous);assert.ok(q.speed<1);previous=q.strength}assert.equal(tornadoInfluence({x:2,z:0},eye,true).strength,0);assert.equal(tornadoInfluence({x:35,z:0},eye).strength,0)});
test('craters affect only their own level, have a smooth edge and survive a revisit',()=>{const terrain=new BlastTerrain();terrain.add(2,10,12,3,.9);assert.equal(terrain.depression(2,10,12),.9);assert.equal(terrain.depression(3,10,12),0);assert.equal(terrain.depression(2,13,12),0);assert.ok(terrain.depression(2,12.99,12)<.001);terrain.clear();assert.equal(terrain.depression(2,10,12),0)});
test('bomb throw follows an arc and lands on water or a high roof without rejecting placement',()=>{for(const y of [0,3.5]){const start={x:0,y:1,z:0};const mid=bombFlight(start,0,.4,()=>y),last=bombFlight(start,0,.8,()=>y);assert.ok(mid.y>Math.max(start.y,y));assert.equal(last.landed,true);assert.equal(last.y,y);assert.equal(last.z,9)}});
test('all requested recipes consume materials and wool can be used for a backpack',()=>{const wanted=['cat','human','dog','wool','worm','snail','backpack','house','block','wall','floor','roof','bed','chair','table','standingLamp','wardrobe','stove','palm'];for(const key of wanted){assert.ok(RECIPES[key]);const next=craftResult(key,{wood:20,food:20,wool:20,bombs:0});assert.ok(next);assert.ok(next.wood<=20&&next.food<=20)}assert.equal(craftResult('backpack',{wood:5,food:5,wool:1,bombs:0}),null);assert.equal(craftResult('wool',{wood:0,food:2,wool:0,bombs:0}).wool,2)});
test('crafted house door opens near Timur while its walls and roof remain solid',()=>{const m=new T.MeshLambertMaterial(),materials=Object.fromEntries(['wood','roof','white','black','stone','gold','leaf','pink','boar'].map(k=>[k,m])),world=new CraftWorld(new T.Scene(),materials,{});world.create('house',0,0,0,2);assert.equal(world.blocked(0,2.3,0),true);world.update(.05,0,2,()=>0,()=>false,{x:0,y:0,z:4});assert.equal(world.blocked(0,2.3,0),false);assert.equal(world.blocked(2.3,0,0),true);assert.ok(world.support(0,0,4)>3);world.visible(3);assert.equal(world.blocked(2.3,0,0),false);world.clear()});
test('a rotated crafted wall has a rotated collision footprint',()=>{const m=new T.MeshLambertMaterial(),world=new CraftWorld(new T.Scene(),{wood:m},{});world.create('wall',0,0,0,2,Math.PI/2);assert.equal(world.blocked(0,1,0),true);assert.equal(world.blocked(1,0,0),false);world.clear()});
test('cats split sealed route searches across frames instead of searching every step',()=>{const cats=new CatLife(T,new T.Scene()),c=cats.cats[1];cats.terrain=()=>0;let queries=0,max=0;cats.blocked=(x,z)=>{queries++;return Math.abs(x)<.4||Math.hypot(x-15,z-15)<2};c.g.position.set(-15,0,-15);for(let i=0;i<120;i++){const before=queries;cats.move(c,{x:15,z:15},1/60,3);max=Math.max(max,queries-before)}assert.ok(max<1300,'per-frame geometry queries '+max);assert.ok(c.navigation.plans<5)});
import fs from 'node:fs';
const source=readGameSource();function extract(name){const i=source.indexOf('function '+name+'(');let start=source.indexOf('{',i),depth=1,end=start+1;for(;depth;end++){if(source[end]==='{')depth++;if(source[end]==='}')depth--}return source.slice(i,end)}
test('player boar opens the exit alone only after all quests and an actual nearby impact',()=>{const props={userData:{breakerTime:0}},boy={position:{x:0,z:-35.4}};let complete=false,hits=0;const update=new Function('boarFormTime','questsComplete','boy','bossBattleImpact','effect','notice','animateBreakableExit',extract('updateExitBreaker')+';return updateExitBreaker')(30,()=>complete,boy,()=>hits++,()=>{},()=>{},()=>{});assert.equal(update(props,.5,-39),false);assert.equal(hits,0);complete=true;boy.position.x=15;assert.equal(update(props,.5,-39),false);boy.position.x=0;assert.equal(update(props,.5,-39),false);assert.equal(update(props,.5,-39),true);assert.equal(hits,1);assert.equal(props.userData.breaker,undefined)});

test('free play unlock persists after completing the story',()=>{
 const map=new Map(),storage={getItem:key=>map.get(key),setItem:(key,value)=>map.set(key,value)};
 const progress=new CampaignProgress(storage);
 progress.sawIntro();
 progress.enteredTutorial();
 assert.equal(new CampaignProgress(storage).completed,false);
 progress.completedStory();
 const restored=new CampaignProgress(storage);
 assert.equal(restored.completed,true);
 assert.equal(restored.firstLevel,2);
});

test('only a previously recorded full story victory unlocks free play',()=>{
 const key='kabanchiki3d_results';
 const results=[{win:true,level:6,family:2},{win:false,level:6,family:4}];
 const storage={getItem:name=>name===key?JSON.stringify(results):null};
 assert.equal(new CampaignProgress(storage).completed,false);
 results.push({win:true,level:6,family:4});
 assert.equal(new CampaignProgress(storage).completed,true);
});
