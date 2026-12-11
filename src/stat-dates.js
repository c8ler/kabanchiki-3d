const moscow = new Intl.DateTimeFormat('ru-RU', {
 timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
});

export function statDate(value,legacyDate) {
 if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value)){
  const timestamp=Date.parse(value);
  if(Number.isFinite(timestamp)){
   const [date,time]=moscow.format(timestamp).split(', ');
   return {date,time};
  }
 }
 if(typeof legacyDate==='string'&&/^(?:\d{1,2}[./-]\d{1,2}[./-]\d{4}|\d{4}[./-]\d{1,2}[./-]\d{1,2})$/.test(legacyDate))return {date:legacyDate,time:'время неизвестно'};
 return {date:'—',time:''};
}
