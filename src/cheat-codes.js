export function parseCheatCode(value){
 const code=String(value??'').trim().toLowerCase().replace(/\s+/g,'');
 if(['rainbow','радуга'].includes(code))return {type:'rainbow'};
 if(['village','town','деревня','городок'].includes(code))return {type:'village'};
 if(['meteor','catboss','метеорит','котбосс'].includes(code))return {type:'meteorArena'};
 if(['sandbox','secret','level7','остров','песочница','секрет'].includes(code))return {type:'sandbox'};
 const action={caravan:'caravan',caravans:'caravan',караван:'caravan',караваны:'caravan',bees:'spawnBee',пчёлы:'spawnBee',пчелы:'spawnBee',mosquitoes:'spawnMosquito',комары:'spawnMosquito',butterflies:'spawnButterfly',бабочки:'spawnButterfly',zombie:'spawnZombie',зомби:'spawnZombie',screamer:'spawnScreamer',скример:'spawnScreamer',brute:'spawnBrute',монстр:'spawnBrute',tornado:'tornado',торнадо:'tornado',craft:'craft',крафт:'craft',home:'home',дом:'home',supplies:'supplies',припасы:'supplies',spawncat:'spawnCat',spider:'spawnSpider',spiders:'spawnSpider',паук:'spawnSpider',пауки:'spawnSpider',котики:'spawnCat',dog:'spawnDog',собака:'spawnDog',friend:'friend',друг:'friend',clear:'clear',очистить:'clear',heal:'heal',здоровье:'heal'}[code];if(action)return {type:action};
 const match=/^(?:level|уровень)([1-6])$/.exec(code);
 if(match)return {type:'level',level:Number(match[1])};
 if(['bomb','бомба','бомбочка'].includes(code))return {type:'bomb'};
 if(['light','фонарь','flashlight'].includes(code))return {type:'light'};
 if(['boar','кабан','кабанчик'].includes(code))return {type:'form',form:'boar'};
 if(['cat','кот','котик'].includes(code))return {type:'form',form:'cat'};
 if(['timur','тимур'].includes(code))return {type:'form',form:'human'};
 return null;
}
