import {statDate} from '../stat-dates.js?v=237';
import {leaderboardRequest,leaderboardError} from '../leaderboard-client.js?v=222';
import { AdventureHud } from "../adventure-hud.js?v=222";

// Owns 7 bindings. See docs/architecture.md for startup order.
export function createModule(runtime){
 let flashlightDropUntil,noticeTimer,adventureHud;

function escStat(v){return String(v??'').replace(/[<>&"']/g,'')}

function statsTable(headers,rows){
 return '<div class="statsScroll" tabindex="0" aria-label="Таблица результатов"><table class="statsGrid"><thead><tr>'+headers.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((value,column)=>column===1?'<td class="statsPlayer" title="'+value+'"><bdi>'+value+'</bdi></td>':'<td>'+value+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}

function dateCell(value,legacy){
 return '<span class="statsDate">'+statDate(value,legacy)+'</span>';
}

function localStatsHtml(){
 let results=[];
 try{const saved=JSON.parse(localStorage.getItem('kabanchiki3d_results')||'[]');if(Array.isArray(saved))results=saved.filter(row=>row&&typeof row==='object')}catch{}
 if(!results.length)return '<p>Пока нет сохранённых результатов. После игры введи имя и нажми «💾 Сохранить результат».</p>';
 const rows=results.sort((a,b)=>(b.score||0)-(a.score||0)||(a.time??999999)-(b.time??999999)).slice(0,20);
 return statsTable(['№','Игрок','Очки','Время','Итог','Дата'],rows.map((r,i)=>[
  i+1,escStat(r.name||'Аноним'),Number(r.score)||0,runtime.formatTime(Number(r.time)||0),r.win?'<span class="statsResult" aria-label="Победа" title="Победа">✅<span aria-hidden="true"> Победа</span></span>':'<span class="statsResult" aria-label="Проигрыш" title="Проигрыш">💀<span aria-hidden="true"> Проигрыш</span></span>',dateCell(r.completedAt,r.date)
 ]));
}

async function globalStatsHtml(){
 try{
  const path=runtime.SUPABASE_URL+'/rest/v1/leaderboard';
  const query='order=score.desc,play_time.asc&limit=20';
  const columns='player_name,score,play_time,difficulty,family,game_version';
  const rows=await leaderboardRequest(path+'?select='+columns+',created_at&'+query,runtime.SUPABASE_KEY);
  if(!rows.length)return '<p>🌍 Мировой рейтинг пока пуст. Стань первым победителем!</p>';
  return statsTable(['№','Игрок','Очки','Время','Сл.','Дата'],rows.map((x,i)=>[
   i+1,escStat(x.player_name||'Аноним'),Number(x.score)||0,runtime.formatTime(Number(x.play_time)||0),Number(x.difficulty)+1,dateCell(x.created_at)
  ]));
 }catch(e){console.warn('Global leaderboard load failed',e);return '<p>⚠️ '+leaderboardError(e)+' Локальная статистика продолжает работать.</p>'}
}

async function showPlayerStats(mode='global'){const box=runtime.$('statsTable');runtime.$('statsScreen').style.display='grid';box.innerHTML='<div style="display:flex;gap:8px;justify-content:center;margin-bottom:12px"><button id="globalStatsTab">🌍 Мир</button><button id="localStatsTab">📱 Мои</button></div><div id="statsRows">Загрузка…</div>';const rows=runtime.$('statsRows'),g=runtime.$('globalStatsTab'),l=runtime.$('localStatsTab');let request=0;const showLocal=()=>{request++;rows.innerHTML=localStatsHtml();g.disabled=false;l.disabled=true};const showGlobal=async()=>{const ticket=++request;g.disabled=true;l.disabled=false;g.textContent='🌍 Обновляю…';rows.textContent='🌍 Загружаю мировой ТОП-20…';const html=await globalStatsHtml();if(ticket!==request||!rows.isConnected)return;rows.innerHTML=html;g.disabled=false;g.textContent='🌍 Обновить'};g.onclick=showGlobal;l.onclick=showLocal;if(mode==='local')showLocal();else await showGlobal()}
 return {
  bindings:{
"escStat":{get:()=>escStat},
"localStatsHtml":{get:()=>localStatsHtml},
"globalStatsHtml":{get:()=>globalStatsHtml},
"showPlayerStats":{get:()=>showPlayerStats},
"flashlightDropUntil":{get:()=>flashlightDropUntil,set:value=>{flashlightDropUntil=value}},
"noticeTimer":{get:()=>noticeTimer,set:value=>{noticeTimer=value}},
"adventureHud":{get:()=>adventureHud}
  },
  initialize(){

runtime.$('showStatsIntro').onclick=()=>showPlayerStats('global');

runtime.$('showStatsEnd').onclick=()=>showPlayerStats('global');

runtime.$('closeStats').onclick=()=>runtime.$('statsScreen').style.display='none';

/* init:let */ flashlightDropUntil = 0;

/* init:let */ noticeTimer = null;

/* init:const */ adventureHud = new AdventureHud(document);
  }
 };

}
