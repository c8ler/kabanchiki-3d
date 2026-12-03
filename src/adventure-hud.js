export function resourceLevel(value,max){return {ratio:Math.max(0,Math.min(1,value/Math.max(1,max))),low:value<=Math.max(1,Math.floor(max*.25))}}
export function briefNotice(text){if(text.length<=96)return text;const first=text.split(/[.!?](?:\s|$)/)[0];return first.length<=96?first:text.slice(0,90).replace(/\s+\S*$/,'')+'…'}
export class AdventureHud{
 constructor(doc){this.doc=doc;this.root=doc.getElementById('hud');this.hints=doc.getElementById('worldHints');this.last={};this.attention={};this.journal=[];this.gain=null;
  this.slots={};for(const key of ['goal','exit','friend','reward'])this.slots[key]=doc.querySelector('[data-hint="'+key+'"]');
 }
 update(state,now=performance.now()){
  for(const [key,value,max] of [['health',state.life,state.maxLife],['food',state.food,state.maxFood]]){
   const el=this.doc.getElementById(key+'Meter'),s=resourceLevel(value,max),old=this.last[key];
   if(old!==undefined&&old!==value){this.attention[key]=now+1600;if(value>old)this.gain={text:'+'+(value-old)+(key==='food'?' еда':' здоровье'),until:now+1600};}
   this.last[key]=value;el.querySelector('.meter-value').textContent=String(value);el.querySelector('.meter-capacity').textContent=key==='health'?'/ '+max:'';
   el.querySelector('.meter-label').textContent=key==='health'?(s.low?'Здоровье · мало':'Здоровье'):(s.low?'Еда · пополни':'Еда');
   el.style.setProperty('--fill',Math.round(s.ratio*100)+'%');el.classList.toggle('low',s.low);el.classList.toggle('attention',now<(this.attention[key]||0));
   el.setAttribute('aria-valuenow',String(value));el.setAttribute('aria-valuemax',String(Math.max(value,max)));
  }
  const meter=this.doc.getElementById('stormMeter'),clock=state.storm;this.clock=!!clock?.visible&&!!clock.shown;if(meter&&clock){meter.hidden=!this.clock||this.root.hidden;meter.querySelector('span').textContent=clock.active?'Торнадо рядом · обходи':clock.warning?'Торнадо скоро!':'До торнадо';const s=Math.ceil(clock.remaining);meter.querySelector('strong').textContent=clock.active?'🌪':Math.floor(s/60)+':'+String(s%60).padStart(2,'0');meter.style.setProperty('--fill',Math.round(clock.remaining/300*100)+'%');meter.classList.toggle('warning',clock.warning);meter.setAttribute('aria-valuenow',String(s));}
  const form=this.doc.getElementById('formMeter');form.hidden=!state.form;
  if(state.form){form.setAttribute('aria-valuenow',String(Math.ceil(state.seconds)));form.querySelector('.meter-label').textContent=state.form==='cat'?'Котик':'Кабанчик';form.querySelector('.meter-value').textContent=state.formPinned?'∞':Math.ceil(state.seconds)+' с';form.style.setProperty('--fill',Math.round(state.seconds/30*100)+'%');form.classList.toggle('low',state.seconds<=5);}
 }
 active(on){this.root.hidden=!on;this.hints.hidden=!on;const clock=this.doc.getElementById('stormMeter');if(clock)clock.hidden=!on||!this.clock}
 log(text){if(this.journal[0]!==text)this.journal.unshift(text);this.journal.length=Math.min(this.journal.length,5);const list=this.doc.getElementById('pauseJournal');if(list)list.textContent=this.journal.join('\n')}
 hint(key,data){const el=this.slots[key];el.hidden=!data;if(!data)return;if(data.x!==undefined&&data.y!==undefined){el.style.left=data.x+'px';el.style.top=data.y+'px';}else{el.style.removeProperty('left');el.style.removeProperty('top');}const label=el.querySelector('span');if(label.textContent!==data.text)label.textContent=data.text;el.dataset.kind=data.kind||key;
  if(data.opacity===undefined)el.style.removeProperty('--hint-opacity');
  else el.style.setProperty('--hint-opacity',data.opacity.toFixed(2));const bar=el.querySelector('i');bar.hidden=data.ratio===undefined;if(data.ratio!==undefined)el.style.setProperty('--fill',Math.round(Math.max(0,Math.min(1,data.ratio))*100)+'%')}
}
