import {nextCameraView,cameraViewLabel,cameraViewName} from '../camera-views.js?v=242';
import {freePlay,startFreePlay, leaveFreePlay, inFreeVillage, changeFreeVillageClimate, useVillageFurniture, syncFreePlayMenu} from './free-play.js?v=260';
import {bonusArena} from './boss-encounter.js?v=245';
import { stormClock } from "../tornado-rules.js?v=222";
import { briefNotice } from "../adventure-hud.js?v=222";
import { parseCheatCode } from "../cheat-codes.js?v=235";

// Owns 5 bindings. See docs/architecture.md for startup order.
export function createModule(runtime){
 let lastHudUpdate;

function notice(t){runtime.adventureHud.log(t);const m=runtime.$('message');m.textContent=briefNotice(t);m.classList.remove('hidden');runtime.flash=3;clearTimeout(runtime.noticeTimer);runtime.noticeTimer=setTimeout(()=>m.classList.add('hidden'),3200)}

function hud(force=true){const now=performance.now();if(!force&&now-lastHudUpdate<150)return;lastHudUpdate=now;runtime.syncCraftUI();
 runtime.adventureHud.update({life: runtime.life,maxLife:runtime.diffCfg().playerHP,food:runtime.food+runtime.fishStock+runtime.yellowAppleStock+runtime.yellowMushroomStock,maxFood:runtime.foodCapacity(),form:runtime.catFormTime>0?'cat':runtime.boarFormTime>0?'boar':null,formPinned:runtime.cheatSession.has('form:cat')||runtime.cheatSession.has('form:boar'),seconds:Math.max(runtime.catFormTime,runtime.boarFormTime),storm:runtime.tornadoState.clock(runtime.levelTime,runtime.level)},now);
 runtime.$('stats').textContent=`${(inFreeVillage(runtime)?'🏘️ Жилая деревня':bonusArena(runtime)?'☄️ Арена кота-монстра':runtime.level===7?'✨ Секретный остров':runtime.levels[runtime.level-1])} · ${{summer:'Лето',autumn:'Осень',winter:'Зима',spring:'Весна'}[runtime.currentSeason]}\nСложность: ${runtime.DIFF_NAMES[runtime.selectedDiff]} · Семья: ${runtime.familyFound}/4 · Очки: ${runtime.score}\nПрипасы: обычные ${runtime.food}, рыба ${runtime.fishStock}, жёлтые яблоки ${runtime.yellowAppleStock}, мухоморы ${runtime.yellowMushroomStock}${runtime.friend?'\nДруг: '+runtime.friendHP+'/'+runtime.diffCfg().friendHP+' здоровья':''}${runtime.hasFlashlight?' · Фонарик есть':''}`;
 const prologue=freePlay(runtime)?.prologue;
 runtime.$('quest').textContent=prologue?(freePlay(runtime).packed?'Пикник · вернись к корзине, чтобы выехать':'Пикник · собери корзину на столе у дорожки'):inFreeVillage(runtime)?'Жилая деревня · мебель, погода и времена года':bonusArena(runtime)?(runtime.win?'Кот-монстр побеждён!':'Победи кота-монстра до удара метеорита.'):runtime.win?'Семья снова вместе!':runtime.questState();runtime.$('journalQuest').textContent=runtime.$('quest').textContent;
}

function setPause(on){if(!on)runtime.closeSecretMenu(false);if(!runtime.started)return;const wasPaused=runtime.paused;runtime.paused=on;if(on&&!wasPaused)runtime.pauseNavigation.reset();if(on)runtime.$('pauseMenu').firstElementChild.scrollTop=0;if(on){runtime.$('homeAction').hidden=true;runtime.$('craftResult').textContent='';}runtime.syncCraftUI();if(on)runtime.stopMusic();else runtime.startMusic();runtime.$('pauseMenu').style.display=on?'grid':'none';if(on&&!wasPaused)runtime.$('resume').focus({preventScroll:true});runtime.$('pauseBtn').textContent=on?'▶':'☰';if(on&&!runtime.mobile){try{(document.exitPointerLock||document.webkitExitPointerLock)?.call(document)}catch{}}}

function togglePause(){if(runtime.cinematicRunning)return;if(runtime.secretMenuOpen){runtime.closeSecretMenu();return}if(runtime.difficultyFromPause||runtime.$('difficultyScreen').style.display==='grid'){runtime.closeDifficultyChoice();return}if(runtime.paused&&runtime.pauseNavigation.back())return;setPause(!runtime.paused)}
 return {
  bindings:{
"notice":{get:()=>notice},
"lastHudUpdate":{get:()=>lastHudUpdate,set:value=>{lastHudUpdate=value}},
"hud":{get:()=>hud},
"setPause":{get:()=>setPause},
"togglePause":{get:()=>togglePause}
  },
  initialize(){

/* init:let */ lastHudUpdate = -Infinity;

runtime.$('startFree').onclick=()=>startFreePlay(runtime);
runtime.$('endFree').onclick=()=>startFreePlay(runtime);
runtime.$('freeTime').onchange=runtime.$('freeSeason').onchange=runtime.$('freeWeather').onchange=event=>changeFreeVillageClimate(runtime,event.currentTarget.id);
runtime.$('villageUse').onclick=()=>useVillageFurniture(runtime);
runtime.$('villageExtra').onclick=()=>useVillageFurniture(runtime,true);
runtime.$('leaveFree').onclick=()=>leaveFreePlay(runtime);
syncFreePlayMenu(runtime);
runtime.$('startVillageStory').onclick=()=>startFreePlay(runtime,false,true);
runtime.$('start').onclick=()=>{if(!runtime.campaignProgress.introSeen)runtime.showIntroStory(()=>runtime.openDifficultyChoice('start'));else runtime.openDifficultyChoice('start')};

runtime.$('difficultyBack').onclick=()=>{runtime.$('difficultyScreen').style.display='none';runtime.$('intro').style.display='grid'};

runtime.$('difficultyStart').onclick=(tutorial=false)=>{try{if(!runtime.mobile)runtime.requestDesktopMouseLock();runtime.selectedDiff=Number(document.querySelector('input[name="diff3d"]:checked')?.value??2);runtime.life=runtime.diffCfg().playerHP;runtime.food=runtime.foodCapacity();runtime.friendHP=runtime.diffCfg().friendHP;runtime.$('difficultyScreen').style.display='none';runtime.resetNewRun();runtime.food=runtime.foodCapacity();runtime.applySeason();runtime.started=true;runtime.paused=false;runtime.startCampaignLevel(tutorial===true)}catch(e){window.__showGameError('Ошибка запуска игры',e.stack||String(e))}};

const cameraWidget=runtime.$('liveCamera'),liveCameraNext=runtime.$('liveCameraNext');
const changeCamera=()=>{
 runtime.camMode=nextCameraView(runtime.camMode);
 runtime.first=runtime.camMode===9;
 if(runtime.first)runtime.pitch=0;
 const label=cameraViewLabel(runtime.camMode);
 runtime.$('camera').textContent=liveCameraNext.textContent=label;
 runtime.$('cross').style.display='none';
 cameraWidget.hidden=false;
 (document.exitPointerLock||document.webkitExitPointerLock)?.call(document);
 notice(cameraViewName(runtime.camMode));
};
runtime.$('camera').onclick=liveCameraNext.onclick=changeCamera;
runtime.$('liveCameraClose').onclick=()=>{cameraWidget.hidden=true;};

runtime.$('restart').onclick=()=>runtime.openDifficultyChoice('restart');

runtime.$('menuRestart').onclick=()=>runtime.openDifficultyChoice('restart');

runtime.$('jump').onpointerdown=e=>{e.preventDefault();runtime.queuePlayerJump()};

runtime.$('interact').onpointerdown=e=>{e.preventDefault();runtime.feed()};

runtime.$('pauseBtn').onclick=togglePause;

runtime.$('resume').onclick=()=>{setPause(false);runtime.requestDesktopMouseLock()};

runtime.$('cheatForm').addEventListener('submit',e=>{e.preventDefault();runtime.applyCheat(runtime.$('cheatCode').value);runtime.$('cheatCode').value=''});
for(const button of document.querySelectorAll('[data-cheat]'))button.onclick=()=>runtime.applyCheat(button.dataset.cheat);

  }
 };

}
