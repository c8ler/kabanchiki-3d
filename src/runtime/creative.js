import {freePlay, startFreePlay, VILLAGE_LEVEL, syncFreePlayMenu, inFreeVillage, leaveVillage, switchFreeRainbow} from './free-play.js?v=244';
import {bonusArena, resetBossEncounter} from './boss-encounter.js?v=232';
import {captureSceneResources,disposeDetachedResources,removeSceneObject} from '../scene-resources.js?v=231';
import * as THREE from '../../vendor/three/three.module.min.js';
import {parseCheatCode} from '../cheat-codes.js?v=235';
import {createIsland,islandDepth,SECRET_LEVEL} from '../creative-island.js?v=222';
import {SecretEntry} from '../secret-entry.js?v=222';
export function createModule(runtime){
 const secretEntry=new SecretEntry(),mainSecretEntry=new SecretEntry();
 let secretMenuOpen=false;
 const undoState=new Map();
 function openSecretMenu({craftOnly=false,maps=false,tools=false}={}){
  if(!runtime.started||runtime.cinematicRunning||runtime.endShown||runtime.win||runtime.life<=0)return false;
  if(!craftOnly&&!freePlay(runtime)&&!startFreePlay(runtime,true))return false;
  if(!craftOnly||freePlay(runtime)){
   const count=runtime.$('cheatButtons').querySelectorAll('[data-maps] [data-cheat]').length;
   runtime.$('mainLocationCount').textContent=count+' локаций';
  }
  runtime.$('secretMenu').dataset.view=maps?'maps':tools?'tools':craftOnly&&!freePlay(runtime)?'craft':'all';
  runtime.$('freeToolsTitle').textContent=maps?'Выбрать карту':tools?'Инструменты':craftOnly&&!freePlay(runtime)?'Мастерская':'Свободный режим';
  runtime.$('cheatResult').textContent='';
  craftUnlocked=true;runtime.syncCraftUI();runtime.$('craftPanel').open=true;runtime.setPause(true);secretMenuOpen=true;markCurrentMap();runtime.$('pauseMenu').style.display='none';runtime.$('secretMenu').style.display='grid';runtime.$('secretMenu').firstElementChild.scrollTop=0;return true;
 }
 function markCurrentMap(){
  const current=runtime.level===VILLAGE_LEVEL?'VILLAGE':runtime.level===7?'SANDBOX':bonusArena(runtime)?'METEOR':'LEVEL'+runtime.level;
  for(const button of runtime.$('cheatButtons').querySelectorAll('[data-maps] [data-cheat]')){
   if(button.dataset.cheat===current)button.setAttribute('aria-current','location');
   else button.removeAttribute('aria-current');
  }
 }
 function closeSecretMenu(backToPause=true){
  secretMenuOpen=false;secretEntry.reset();runtime.$('secretMenu').style.display='none';
  if(backToPause&&runtime.started&&!runtime.cinematicRunning&&!runtime.endShown)runtime.setPause(true);
 }

 let sandboxReturnSeason=null;
 let craftUnlocked,homeUnlocked,sandboxMode,sandboxVisual,creativeNight;
 function refillCreative(){runtime.adventureInventory.wood=200;runtime.adventureInventory.wool=200;runtime.adventureInventory.bombs=20;runtime.food=runtime.foodCapacity();runtime.life=runtime.diffCfg().playerHP;runtime.invuln=999}
 function leaveSandbox(){
  runtime.stopIslandFlight();
  if(!sandboxMode)return;sandboxMode=false;if(sandboxReturnSeason)runtime.currentSeason=sandboxReturnSeason;
  if(sandboxVisual){sandboxVisual.visible=false;for(const m of sandboxVisual.userData.solids){const index=runtime.treeSolidMeshes.indexOf(m);if(index>=0)runtime.treeSolidMeshes.splice(index,1)}for(const entry of sandboxVisual.userData.rocks){const index=runtime.rockPositions.indexOf(entry);if(index>=0)runtime.rockPositions.splice(index,1)}}
  runtime.syncSeasonChoices();runtime.weatherBaseSky=null;runtime.worldEpoch++;runtime.wallCacheEpoch=-1;
 }
 function enterSandbox(dream=false){leaveVillage(runtime);resetBossEncounter(runtime);const previousResources=captureSceneResources(runtime.scene);try{runtime.resetCaravan(7);
  runtime.stopIslandFlight();
  if(!dream){if(runtime.dreamVisit?.active)runtime.wakeFromDream();leaveSandbox();sandboxReturnSeason=runtime.currentSeason;runtime.loadLevel(2)}else sandboxReturnSeason=runtime.currentSeason;sandboxMode=true;craftUnlocked=homeUnlocked=true;runtime.level=SECRET_LEVEL;syncFreePlayMenu(runtime);
  for(const actors of [runtime.foes,runtime.familyMembers,runtime.friends]){
   if(dream){for(const actor of actors)actor.g.visible=false;actors.length=0}
   else runtime.clearEntities(actors);
  }
  runtime.locationExit=null;runtime.opening=null;if(runtime.lakeExitProps)runtime.lakeExitProps.visible=false;
  for(const props of runtime.locationExitProps.values())props.visible=false;
  for(const h of runtime.houseObjects)h.visible=false;
  runtime.homeYard.visible=false;for(const p of runtime.homePiles)p.visible=false;
  runtime.lakeVisual.visible=runtime.riverVisual.visible=runtime.forestVisual.visible=runtime.forestGround.visible=false;
  for(const t of runtime.treeObjects)t.visible=false;for(const [,,,m]of runtime.rockPositions)if(m)m.visible=false;
  for(const o of runtime.biomeObjects)o.visible=false;
  for(const a of runtime.apples){if(dream)a.g.visible=false;else removeSceneObject(runtime.scene,a.g)}runtime.apples.length=0;
  for(const a of runtime.adventurePickups)if(dream)a.g.visible=false;else runtime.disposePickupVisual(a.g);runtime.adventurePickups.length=0;
  sandboxVisual??=createIsland(THREE,runtime.mats);if(!sandboxVisual.parent)runtime.scene.add(sandboxVisual);sandboxVisual.visible=true;for(const q of sandboxVisual.userData.supplies){q.left=0;q.g.visible=true}for(const m of sandboxVisual.userData.mushrooms){m.spent=false;m.left=null;for(const part of m.parts)part.visible=true;m.cap.scale.y=.45}
  runtime.treeSolidMeshes.push(...sandboxVisual.userData.solids);runtime.rockPositions.push(...sandboxVisual.userData.rocks);
  for(const [,,,m]of sandboxVisual.userData.rocks)m.visible=true;
  runtime.craftWorld.visible(SECRET_LEVEL);runtime.catLife.root.visible=false;runtime.birdLife.root&&(runtime.birdLife.root.visible=false);
  runtime.portalObj.g.visible=false;runtime.roadSurface.visible=runtime.roadEdge.visible=false;runtime.syncArrivalCamp(7);
  runtime.currentSeason='summer';runtime.seasonVisual.visible=false;runtime.levelTime=0;runtime.weatherStage=0;runtime.weatherGroup.visible=false;runtime.tornadoState.reset();
  runtime.$('pauseSeason').closest('label').hidden=true;creativeNight=false;runtime.scene.background.set(0xb1a8e0);runtime.scene.fog.color.copy(runtime.scene.background);runtime.scene.fog.near=40;runtime.scene.fog.far=120;
  runtime.sun.color.set(0xffefd7);runtime.sun.intensity=2;runtime.hemi.intensity=1.8;runtime.ground.material.color.set(0xcbd2eb);
  runtime.boy.position.set(0,0,12);runtime.py=runtime.vy=0;runtime.yaw=Math.PI;runtime.worldEpoch++;runtime.wallCacheEpoch=-1;
  runtime.rebuildWorldSurface();runtime.refreshBlastSurface();runtime.adventureInventory.wood=runtime.adventureInventory.wool=runtime.adventureInventory.bombs=0;runtime.life=runtime.diffCfg().playerHP;runtime.invuln=999;runtime.syncCraftUI();runtime.hud();
  runtime.notice('✨ Секретный остров. В меню читов создавай зверьков и строй всё, что захочешь. Припасы подбирай из цветных ящиков на острове.');
  return true;
 }finally{disposeDetachedResources(previousResources,runtime.scene)}}
 function updateCreative(dt){if(!sandboxMode)return;for(const q of sandboxVisual.userData.supplies){if(q.left>0){q.left=Math.max(0,q.left-dt);q.g.visible=q.left===0;continue}if(q.g.position.distanceTo(runtime.boy.position)>1.6)continue;if(q.kind==='food'&&runtime.food>=runtime.foodCapacity())continue;if(q.kind==='food')runtime.food=Math.min(runtime.foodCapacity(),runtime.food+q.count);else runtime.adventureInventory[q.kind==='bomb'?'bombs':q.kind]+=q.count;q.left=45;q.g.visible=false;runtime.notice(({wood:'🪵 Ветки',wool:'🧶 Шерсть',food:'🍎 Еда',bomb:'💣 Бомбочки'})[q.kind]+' +'+q.count);runtime.syncCraftUI();runtime.hud()}for(const m of sandboxVisual.userData.mushrooms){if(m.spent)continue;if(m.left===null&&Math.hypot(runtime.boy.position.x-m.x,runtime.boy.position.z-m.z)<3.6){m.left=1.8;runtime.notice('🍄 Гриб сейчас взорвётся! Отойди!')}if(m.left!==null){m.left-=dt;m.cap.scale.y=.45+Math.sin(m.left*22)*.07;if(m.left<=0){m.spent=true;for(const part of m.parts)part.visible=false;const index=runtime.treeSolidMeshes.indexOf(m.stem);if(index>=0)runtime.treeSolidMeshes.splice(index,1);const g=runtime.bombModel(runtime.scene),ring=new THREE.Mesh(new THREE.RingGeometry(1,1.1,8),runtime.blastRingMat);runtime.scene.add(ring);runtime.explodeAdventureBomb({x:m.x,y:runtime.terrainHeightAt(m.x,m.z),z:m.z,g,ring,environmental:true});runtime.worldEpoch++}}}runtime.life=runtime.diffCfg().playerHP;runtime.invuln=999;runtime.weatherGroup.visible=false;if(sandboxVisual?.userData.ring)sandboxVisual.userData.ring.rotation.z+=dt*.08}
 function applyCheat(value){
  const code=parseCheatCode(value),result=runtime.$('cheatResult');
  if(!code){result.textContent='Неизвестный код.';return false}
  if(!runtime.started||runtime.endShown||runtime.win||runtime.life<=0||runtime.cinematicRunning){result.textContent='Открой читы в меню паузы во время игры.';return false}
  if((['level','sandbox','meteorArena','village'].includes(code.type))&&runtime.dreamVisit?.active){runtime.wakeFromDream();runtime.paused=true}
  if(!freePlay(runtime)&&!startFreePlay(runtime,true))return false;runtime.enterCheatMode();if(['caravan','rainbow'].includes(code.type)&&runtime.cheatSession.has(code.type)){undoCheat(value);return true}runtime.keys={};runtime.stick.x=runtime.stick.y=0;runtime.jump=false;runtime.stopFishing();
  if(!undoState.has(code.type))undoState.set(code.type,{level:runtime.level,life:runtime.life,food:runtime.food,wood:runtime.adventureInventory.wood,wool:runtime.adventureInventory.wool,homeWood:runtime.home.wood});
  const supply=()=>{runtime.adventureInventory.wood=200;runtime.adventureInventory.wool=200;runtime.food=runtime.foodCapacity();runtime.home.wood=Math.max(8,runtime.home.wood)};
  if(code.type==='village'){runtime.loadLevel(VILLAGE_LEVEL);result.textContent='Жилая деревня готова. Нажми «В игру».'}
  else if(code.type==='sandbox'){enterSandbox();result.textContent='✨ Секретный остров открыт. Нажми «Продолжить».'}
  else if(code.type==='level'||code.type==='meteorArena'){
   for(const shot of runtime.shots)removeSceneObject(runtime.scene,shot.g);runtime.shots.length=0;runtime.throwCooldown=0;runtime.endBoarForm();
   runtime.life=runtime.diffCfg().playerHP;runtime.invuln=3;runtime.py=runtime.vy=0;runtime.hasFlashlight=false;runtime.torch.intensity=0;runtime.loadLevel(code.level??6,{meteorArena:code.type==='meteorArena'});
   result.textContent=bonusArena(runtime)?'☄️ Арена кота-монстра открыта. Удар метеорита в 8:00. Нажми «Продолжить».':'Локация '+code.level+': '+runtime.levels[code.level-1]+'. Нажми «Продолжить».';
  }else if(code.type==='craft'){craftUnlocked=true;supply();runtime.$('craftPanel').hidden=false;runtime.$('craftPanel').open=true;result.textContent='⚒ Мастерская открыта. Создай предмет и вернись в игру: T — поставить, Z — повернуть.'}
  else if(code.type==='home'){homeUnlocked=true;supply();if(sandboxMode){runtime.craftWorld.addStock('house');result.textContent='🏠 Домик подготовлен: T — поставить.'}else{runtime.syncHomeVisual();runtime.syncHomeLocation(runtime.level);result.textContent='🏠 Стройка включена. В деревне иди к площадке «Мой домик»; B — строить.'}}
  else if(code.type==='caravan'){const made=runtime.spawnCaravan();result.textContent=made?'🛞 Караван вызван. Подъедь верхом на кабанчике и нажми E или кнопку у повозки. Повторное нажатие или × убирает караван.':'Не нашлось свободной сухой дороги или достигнут лимит 16 существ. Попробуй на открытом месте, например в деревне.';if(!made)return false}
  else if(code.type==='supplies'){supply();result.textContent='🎒 Припасы пополнены.'}
  else if(code.type==='heal'){runtime.spiderLife.cure();runtime.life=runtime.diffCfg().playerHP;result.textContent='💚 Здоровье восстановлено.'}
  else if(code.type==='clear'){runtime.resetCaravan();runtime.cheatSession.stop({type:'caravan'});runtime.resetMonsters();runtime.flyingInsects.clear(null,{onlyCheats:true});runtime.spiderLife.clearCheats();for(const item of [...runtime.craftWorld.items])if(!item.villageFixture)runtime.craftWorld.remove(item);runtime.craftWorld.stock={};runtime.craftWorld.selected='';runtime.worldEpoch++;runtime.wallCacheEpoch=-1;result.textContent='🧹 Созданные предметы и спутники убраны.'}
  else if(['spawnBee','spawnMosquito','spawnButterfly'].includes(code.type)){const kind={spawnBee:'bee',spawnMosquito:'mosquito',spawnButterfly:'butterfly'}[code.type],n=runtime.spawnFlying(kind,kind==='mosquito'?3:2,true);result.textContent=n?'Выпущено: '+n+'. Бабочки мирные, пчёлы и комарики очень редко жалят и кусают.':'Лимит: не больше 16 существ на карте, либо рядом преграда.'}
  else if(['spawnZombie','spawnScreamer','spawnBrute'].includes(code.type)){const kind={spawnZombie:'zombie',spawnScreamer:'screamer',spawnBrute:'brute'}[code.type],made=runtime.spawnMonster(kind);result.textContent=made?'Монстр появился! Защищайся с помощью кабанчиков. Зомби преследует, скример поджидает, громила охраняет место.':'Нет свободного места или достигнут лимит 16 существ.'}
  else if(code.type==='spawnSpider'){const n=runtime.spawnCheatSpiders();result.textContent=n?'🕷 Выпущено пауков: '+n+'. Они плетут паутину и опасно кусаются. Прыжок стряхивает паука с Тимура.':'🕷 Не получилось выпустить: лимит 12 пауков или рядом только вода.'}
  else if(code.type==='spawnCat'||code.type==='spawnDog'){craftUnlocked=true;const added=runtime.craftWorld.addStock(code.type==='spawnCat'?'cat':'dog');result.textContent=added?'Спутник подготовлен. Вернись в игру: T — выпустить перед собой.':'🐾 Лимит: всего два читерских котика и собаки, включая подготовленных.'}
  else if(code.type==='friend'){
   if(!runtime.friend&&!runtime.creatureRoom(1,true)){result.textContent='Лимит: 16 существ на карте.';return false}if(runtime.friend?.g)removeSceneObject(runtime.scene,runtime.friend.g);const q=runtime.nearestSafeSpawn(runtime.boy.position.x+3,runtime.boy.position.z,.9,{allowRoad:true})||[0,12];
   runtime.friend=runtime.makeBoar(q[0],q[1],true);runtime.friendHP=runtime.diffCfg().friendHP;result.textContent='🐗 Кабанчик-друг рядом.';
  }else if(code.type==='rainbow'){switchFreeRainbow(runtime,true);result.textContent='🌈 Радуга появилась впереди. Повторное нажатие убирает её.';}
  else if(code.type==='tornado'){const made=runtime.tornadoState.schedule(runtime.levelTime);result.textContent=made?'🌪 Торнадо появится через 15 секунд игры. Нажми «В игру».':'🌪 Торнадо уже вызвано.';if(made)runtime.notice('🌪 До вызванного торнадо 15 секунд!')}
  else if(code.type==='bomb'){if(inFreeVillage(runtime)){result.textContent='В деревне бомбочки можно только найти.';return false}runtime.adventureInventory.bombs++;result.textContent='💣 Получена 1 бомбочка. Нажми «Продолжить», затем G или кнопку 💣.'}
  else if(code.type==='light'){runtime.hasFlashlight=!runtime.hasFlashlight;runtime.torch.intensity=runtime.hasFlashlight?42:0;if(runtime.hasFlashlight){if(runtime.flashlightObj){removeSceneObject(runtime.scene,runtime.flashlightObj);runtime.flashlightObj=null}result.textContent='Фонарик получен.';}else{if(runtime.flashlightObj)removeSceneObject(runtime.scene,runtime.flashlightObj);const point=runtime.nearestSafeSpawn(runtime.boy.position.x+Math.sin(runtime.yaw)*2.8,runtime.boy.position.z+Math.cos(runtime.yaw)*2.8,.5)||[runtime.boy.position.x,runtime.boy.position.z];runtime.flashlightObj=runtime.group(point[0],point[1]);runtime.flashlightObj.position.y=runtime.terrainHeightAt(point[0],point[1]);runtime.block(runtime.flashlightObj,runtime.mats.gold,0,.45,0,.35,.35,.8);runtime.block(runtime.flashlightObj,runtime.mats.white,0,.45,.55,.28,.28,.28);runtime.flashlightDropUntil=performance.now()+3000;result.textContent='Фонарик выброшен рядом. Его можно подобрать или вернуть кодом LIGHT.';}}
  else {runtime.cheatSession.mark(code);if(code.form==='boar')runtime.startBoarForm();else if(code.form==='cat')runtime.startCatForm();else runtime.endBoarForm();result.textContent=code.form==='human'?'Тимур снова мальчик.':'Превращение действует, пока не отключишь его кнопкой ×.'}
  runtime.cheatSession.mark(code);markCurrentMap();runtime.updateCheatMode();runtime.hud();return true;
 }
 function undoCheat(value){
  const code=parseCheatCode(value);if(!code)return;const saved=undoState.get(code.type);
  if(['spawnBee','spawnMosquito','spawnButterfly'].includes(code.type))runtime.flyingInsects.clear({spawnBee:'bee',spawnMosquito:'mosquito',spawnButterfly:'butterfly'}[code.type],{onlyCheats:true});
  else if(['spawnZombie','spawnScreamer','spawnBrute'].includes(code.type))runtime.monsterLife.clear({spawnZombie:'zombie',spawnScreamer:'screamer',spawnBrute:'brute'}[code.type]);
  else if(code.type==='spawnSpider'){runtime.spiderLife.clearCheats()}
  else if(code.type==='spawnCat'||code.type==='spawnDog'){const kind=code.type==='spawnCat'?'cat':'dog';for(const item of [...runtime.craftWorld.items])if(item.kind===kind&&!item.villageFixture)runtime.craftWorld.remove(item);delete runtime.craftWorld.stock[kind];if(runtime.craftWorld.selected===kind)runtime.craftWorld.selected=''}
  else if(code.type==='caravan'){runtime.resetCaravan()}
  else if(code.type==='rainbow'){switchFreeRainbow(runtime,false)}
  else if(code.type==='tornado'){runtime.tornadoState.cancel();runtime.tornadoVisual.reset()}
  else if(code.type==='friend'){if(runtime.mountedFriend){runtime.mountedFriend=false;runtime.setRiderPose(false);runtime.rideHop.reset();runtime.py=runtime.vy=0;runtime.boy.position.y=runtime.terrainHeightAt(runtime.boy.position.x,runtime.boy.position.z);runtime.dismountLatch.leave(performance.now())}if(runtime.friend){removeSceneObject(runtime.scene,runtime.friend.g);runtime.friend=null}}
  else if(code.type==='bomb'&&!inFreeVillage(runtime)){runtime.adventureInventory.bombs=0;for(const b of runtime.armedBombs){runtime.disposePickupVisual(b.g);b.ring.removeFromParent();b.ring.geometry.dispose()}runtime.armedBombs.length=0}
  else if(code.type==='form'){if(code.form==='cat'&&runtime.catFormTime>0||code.form==='boar'&&runtime.boarFormTime>0)runtime.endBoarForm()}
  else if(code.type==='craft'){craftUnlocked=false;runtime.$('craftPanel').open=false}
  else if(code.type==='home'){homeUnlocked=false;runtime.syncHomeVisual();runtime.syncHomeLocation(runtime.level)}
  else if(code.type==='supplies'&&saved){runtime.adventureInventory.wood=saved.wood;runtime.adventureInventory.wool=saved.wool;runtime.food=saved.food;runtime.home.wood=saved.homeWood}
  else if(code.type==='heal'&&saved)runtime.life=Math.max(1,Math.min(runtime.diffCfg().playerHP,saved.life));
  else if(code.type==='light'){runtime.hasFlashlight=false;runtime.torch.intensity=0}
  else if(['sandbox','level','meteorArena','village'].includes(code.type)){const n=saved?.level;if(n===7)enterSandbox();else runtime.loadLevel(n||1)}
  runtime.cheatSession.stop(code);runtime.updateCheatMode();undoState.delete(code.type);runtime.worldEpoch++;runtime.wallCacheEpoch=-1;runtime.syncCraftUI();runtime.hud();runtime.$('cheatResult').textContent='Эффект выбранного чита убран.';
 }
 return {bindings:{
 "secretMenuOpen":{get:()=>secretMenuOpen},
 "openSecretMenu":{get:()=>openSecretMenu},
 "closeSecretMenu":{get:()=>closeSecretMenu},
 "craftUnlocked":{get:()=>craftUnlocked,set:v=>{craftUnlocked=v}},
 "homeUnlocked":{get:()=>homeUnlocked,set:v=>{homeUnlocked=v}},
 "sandboxMode":{get:()=>sandboxMode},
 "sandboxVisual":{get:()=>sandboxVisual},
 "creativeNight":{get:()=>creativeNight},
 "refillCreative":{get:()=>refillCreative},"leaveSandbox":{get:()=>leaveSandbox},"enterSandbox":{get:()=>enterSandbox},"updateCreative":{get:()=>updateCreative},"applyCheat":{get:()=>applyCheat}
 },initialize(){
 for(const button of runtime.$('cheatButtons').querySelectorAll('[data-cheat]')){const value=button.dataset.cheat;if(value==='CLEAR'||value==='TIMUR')continue;const undo=document.createElement('button');undo.type='button';undo.dataset.undoCheat=value;undo.textContent='×';undo.title='Убрать этот чит';undo.setAttribute('aria-label','Убрать: '+button.textContent);undo.onclick=()=>undoCheat(value);const pair=document.createElement('div');pair.className='cheatPair';button.replaceWith(pair);pair.append(button,undo);button.style.cssText='flex:1;min-width:0';undo.className='cheatUndo'}
 const categories=[['🗺 Локации',['VILLAGE','LEVEL1','LEVEL2','LEVEL3','LEVEL4','LEVEL5','LEVEL6','SANDBOX','METEOR']],['🐾 Животные',['SPAWNCAT','DOG','FRIEND','SPIDERS','BEES','MOSQUITOES','BUTTERFLIES']],['👻 Страшилки',['ZOMBIE','SCREAMER','BRUTE']],['🧰 Предметы и припасы',['HOME','SUPPLIES','BOMB','LIGHT','HEAL','CLEAR']],['✨ Погода и превращения',['RAINBOW','TORNADO','BOAR','CAT','TIMUR']],['🎭 Шутки',['CARAVAN']]];
 const host=runtime.$('cheatButtons');host.className='cheatGroups';
 const labels={RAINBOW:'🌈 Радуга',CARAVAN:'🛞 Грабить караваны',BEES:'🐝 Пчёлы',MOSQUITOES:'🦟 Комарики',BUTTERFLIES:'🦋 Бабочки',ZOMBIE:'🧟 Зомби',SCREAMER:'👻 Скример',BRUTE:'👹 Громила',SANDBOX:'✨ Остров',SPAWNCAT:'🐈 Котик',DOG:'🐕 Собака',FRIEND:'🐗 Друг',SPIDERS:'🕷 Пауки',HOME:'🏠 Домик',SUPPLIES:'🎒 Припасы',BOMB:'💣 Бомба',LIGHT:'🔦 Фонарик',HEAL:'💚 Здоровье',CLEAR:'🧹 Очистить всё',TORNADO:'🌪 Торнадо · 15 с',BOAR:'🐗 Кабанчик',CAT:'🐱 Кот',TIMUR:'🧍 Тимур'};
 for(const button of host.querySelectorAll('[data-cheat]'))if(labels[button.dataset.cheat]){button.title=button.textContent;button.textContent=labels[button.dataset.cheat]}

 for(const [title,values]of categories){const group=document.createElement('details'),summary=document.createElement('summary'),grid=document.createElement('div');group.className='cheatGroup';if(values.includes('VILLAGE'))group.dataset.maps='';group.open=true;summary.textContent=title;grid.className='cheatGroupGrid';group.append(summary,grid);for(const value of values){const button=host.querySelector('[data-cheat="'+value+'"]');if(button)grid.append(button.closest('.cheatPair')||button)}host.append(group)}
 runtime.$("versionSecret").textContent=runtime.GAME_VERSION;
 runtime.$('freeTools').onclick=()=>openSecretMenu({tools:true});
 runtime.$('freeMaps').onclick=()=>openSecretMenu({maps:true});
 runtime.$('mainVersionSecret').onclick=()=>{
  if(runtime.started||runtime.cinematicRunning||runtime.gameInformation.isOpen)return;
  if(mainSecretEntry.tap(performance.now())&&startFreePlay(runtime,true))openSecretMenu();
 };
 runtime.$("versionSecret").onclick=()=>{if(runtime.paused&&secretEntry.tap(performance.now()))openSecretMenu()};
 runtime.$("secretBack").onclick=()=>closeSecretMenu();
 runtime.$("secretResume").onclick=()=>{closeSecretMenu(false);runtime.setPause(false);runtime.requestDesktopMouseLock()};
 craftUnlocked=false;homeUnlocked=false;sandboxMode=false;sandboxVisual=null;creativeNight=false;syncFreePlayMenu(runtime)}}
}
