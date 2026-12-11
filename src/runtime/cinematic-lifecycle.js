import {freePlay, syncFreePlayMenu} from './free-play.js?v=247';
import {bonusArena} from './boss-encounter.js?v=245';
import {IntroSequence,INTRO_STORY,fillControls} from '../intro-sequence.js?v=224';
import {familyDialogue,DialogueCursor} from '../family-dialogue.js?v=226';
import {leaderboardRequest,leaderboardError} from '../leaderboard-client.js?v=222';
import { cinematicLines } from "../campaign-progress.js?v=234";
import { reunionProfile } from "../family-reunion.js?v=222";

// Owns 4 bindings. See docs/architecture.md for startup order.
export function createModule(runtime){
 let familyCursor=null,renderFamilyStep=null,dialogueVariant=0;
 function advanceFamilyDialogue(){if(!runtime.cinematicRunning||runtime.movie?.kind!=='family'||!familyCursor)return false;if(familyCursor.next())renderFamilyStep?.();else runtime.cinematicFinish?.();return true}


function playCinematic(kind,onDone,detail={}){
 runtime.stopFishing();runtime.spiderLife.root.visible=false;
 if(kind==='family'){runtime.shakeOffSpiders();runtime.spiderLife.cure()}
 runtime.cineClear();
 if(kind==='family'){const form=runtime.catFormTime>0?'cat':runtime.boarFormTime>0?'boar':'human';if(form!=='human'){const profile=reunionProfile(form,detail.role);detail={...detail,form,line:profile.line,after:profile.after}}}
 runtime.cinematicRunning=true;runtime.paused=true;
 if(runtime.boarFormVisual)runtime.boarFormVisual.visible=false;
 const overlay=runtime.$('cinematic'),text=runtime.$('cinematicText'),next=runtime.$('cinematicNext'),skip=runtime.$('cinematicSkip'),lesson=runtime.$('cinematicLesson'),progress=runtime.$('cinematicProgress');
 overlay.append(next);overlay.style.display='block';lesson.hidden=true;progress.hidden=true;skip.hidden=false;skip.textContent='⏭ Пропустить заставку';
 runtime.cineSetup(kind,detail);runtime.startCinematicMusic(kind);
 let storyTimer;
 const armStoryTimer=()=>{
  clearTimeout(storyTimer);
  const countdownMs=10000,currentMovie=runtime.movie;
  const countdown=document.createElement('span');
  countdown.id='cinematicTimer';
  countdown.style.setProperty('--intro-countdown',countdownMs+'ms');
  countdown.setAttribute('aria-hidden','true');
  progress.append(countdown);
  storyTimer=setTimeout(()=>{if(runtime.movie===currentMovie&&runtime.cinematicRunning)next.click()},countdownMs);
 };
 const finish=(tutorial=false)=>{clearTimeout(storyTimer);renderFamilyStep=null;if(!runtime.cinematicRunning)return;runtime.cinematicRunning=false;runtime.cinematicFinish=null;runtime.cineClear();runtime.stopCinematicMusic();overlay.style.display='none';lesson.hidden=true;progress.hidden=true;next.hidden=true;skip.hidden=false;onDone?.(tutorial===true);if(!runtime.cinematicRunning)runtime.startMusic()};
 runtime.cinematicFinish=finish;
 if(kind==='intro'){
  const sequence=new IntroSequence(performance.now());runtime.movie.introSequence=sequence;fillControls(runtime.$('cinematicControls'),runtime.mobile);
  const tutorial=runtime.$('cinematicTutorial'),actions=runtime.$('cinematicLessonActions');
  tutorial.onclick=()=>{if(sequence.phase==='controls'&&detail.canStartTutorial)finish(true)};
  const render=()=>{clearTimeout(storyTimer);const story=sequence.phase==='story';tutorial.hidden=story||!detail.canStartTutorial;text.hidden=!story;text.textContent=sequence.current.text;lesson.hidden=story;(story?overlay:actions).append(next);progress.hidden=false;progress.textContent=story?'История · '+(sequence.index+1)+' / '+INTRO_STORY.length:'Теперь — управление';next.hidden=false;next.textContent=story?(sequence.index===INTRO_STORY.length-1?'Продолжить → Управление':'Дальше →'):'Продолжить →';skip.hidden=!story;skip.textContent='К управлению →';
   if(story)armStoryTimer();
  };
  next.onclick=()=>{if(sequence.advance(performance.now()))finish();else {if(sequence.phase==='story'&&sequence.index===2)runtime.softBoarAttackSound();render()}};
  skip.onclick=()=>{sequence.skipStory();render()};render();return;
 }
 text.hidden=false;
 const steps=kind==='outro'?[['Босс сбежал. Семья снова вместе.',0],['Верный кабанчик помог найти дорогу домой.',3200],['Пора возвращаться к машине.',6300],['Спасибо, кабанчик! Пора домой.',10000]]:cinematicLines(kind,detail);
 if(kind==='family'){
  familyCursor=new DialogueCursor(familyDialogue(detail.role,detail,dialogueVariant++));
  renderFamilyStep=()=>{
   text.textContent=familyCursor.text;
   next.textContent=familyCursor.last?'Продолжить приключение ✓':'Дальше →';
   progress.hidden=false;
   progress.textContent='Разговор · '+(familyCursor.index+1)+' / '+familyCursor.lines.length;
   armStoryTimer();
  };
  steps.length=0;
 }
 next.hidden=kind!=='family';next.textContent='Дальше →';next.onclick=advanceFamilyDialogue;
 for(const [line,at]of steps)if(at===0)text.textContent=line;else runtime.cineLater(()=>text.textContent=line,at);
 if(kind==='family'){renderFamilyStep();runtime.bonusSound();}
 skip.onclick=finish;
 if(kind!=='family')runtime.cineLater(finish,kind==='wake'?3000:kind==='sleep'?4200:kind==='dream'?7500:kind==='outro'?15500:kind==='storm'?6500:kind==='death'?4500:8500);
}


function showEnd(won){if(runtime.sandboxMode&&runtime.lastDeathCause!=='bomb-creature'){runtime.life=runtime.diffCfg().playerHP;return}if(runtime.endShown)return;if(runtime.deathSceneActive&&!runtime.deathSceneFinished)return;if(!won&&!runtime.deathSceneActive&&runtime.lastDeathCause!=='wind'){runtime.deathSceneActive=true;runtime.life=0;playCinematic('death',()=>{runtime.deathSceneFinished=true;showEnd(false)},{cause:runtime.lastDeathCause,line:{meteor:'Метеорит упал. Пыль и огонь накрыли арену.',boar:'Кабанчик сбил Тимура с ног. Приключение можно начать снова.',fire:'Тимур оказался слишком близко к огню.',water:'Тимур слишком долго пробыл под водой.',ice:'Тимур замёрз. Нужно успеть найти семью.',monster:'Тимур встретил монстра. Кабанчики помогут защититься.',bee:'Пчела ужалила Тимура. Не тревожь её.',mosquito:'Тимура покусали комарики. Продолжай двигаться.',spider:'Прыжком можно стряхнуть паука до укуса.'}[runtime.lastDeathCause]});return}runtime.$('endRestart').textContent=won&&!bonusArena(runtime)?'🔄 Новая игра':'🔄 Повторить уровень';if(!won){if(!bonusArena(runtime)&&!freePlay(runtime))runtime.attemptProgress.lose();runtime.syncSeasonChoices();runtime.clearWorldFires();runtime.hasFlashlight=false;runtime.torch.intensity=0;runtime.playDeathMusic()}runtime.$('endScreen').dataset.completedAt=new Date().toISOString();runtime.endShown=true;runtime.paused=true;runtime.resultSaving=false;runtime.resultLocalSaved=false;runtime.resultGlobalSaved=false;if(!runtime.mobile){try{(document.exitPointerLock||document.webkitExitPointerLock)?.call(document)}catch{}}const best=(()=>{try{return JSON.parse(localStorage.getItem('kabanchiki3d_results')||'[]')}catch{return[]}})();runtime.$('endTitle').textContent=!won&&runtime.lastDeathCause==='bomb-creature'?'Ай-яй-яй! Нельзя бомбить живых существ.':bonusArena(runtime)?(won?'🐈 Кот-монстр побеждён!':runtime.lastDeathCause==='meteor'?'☄️ Метеорит уничтожил арену':'💀 Арена кота-монстра'):(won?'🎉 Победа!':'💀 Игра окончена');runtime.$('endStats').innerHTML=`⏱ Время: <b>${runtime.formatTime(runtime.totalTime)}</b><br>🏆 Очки: <b>${runtime.score}</b><br>🍎 Кормлений: <b>${runtime.statsData.fed}</b><br>🌿 Собрано еды: <b>${runtime.statsData.forage}</b><br>🫐 Лечебных ягод: <b>${runtime.statsData.berries}</b><br>❤️ Получено урона: <b>${runtime.statsData.damage}</b><br>👨‍👩‍👦 Найдено семьи: <b>${runtime.familyFound}/4</b><br>🐗 Побеждено миньонов: <b>${runtime.statsData.minions}</b><br>👑 Ударов друга по боссу: <b>${runtime.statsData.bossHits}</b>`;runtime.$('playerName').value=localStorage.getItem('kabanchiki3d_player_name')||'';runtime.$('endScreen').style.display='grid';syncFreePlayMenu(runtime);setTimeout(()=>{runtime.$('playerName').focus();runtime.$('playerName').select()},40)}

async function submitGlobalResult(name){if(runtime.cheatSession.active)return{ok:false,error:'В режиме читов рекорды не отправляются.'};
 // v121: completed and failed runs use the same existing leaderboard row schema.
 const payload={player_name:name,score:Math.max(0,Math.round(runtime.score)),play_time:Math.max(0,Math.round(runtime.totalTime)),difficulty:runtime.selectedDiff,family:Math.max(0,Math.min(4,runtime.familyFound)),game_version:runtime.GAME_VERSION};
 try{await leaderboardRequest(`${runtime.SUPABASE_URL}/rest/v1/leaderboard`,runtime.SUPABASE_KEY,{method:'POST',payload});return {ok:true}}catch(e){console.warn('Global leaderboard submit failed',e);return {ok:false,error:leaderboardError(e)}}
}
 return {
  bindings:{
"playCinematic":{get:()=>playCinematic},
"showEnd":{get:()=>showEnd},
"advanceFamilyDialogue":{get:()=>advanceFamilyDialogue},
"submitGlobalResult":{get:()=>submitGlobalResult}
  },
  initialize(){

  }
 };

}
