export const garageSite={x:33,z:23,turn:0,width:9.6,depth:5.8,style:'stone',garage:true};

export const villageHouses = [
 {x:-19,z:-16,turn:1,style:'stone',upper:true,heat:true},
 {x:-7,z:-19,turn:0,style:'cream'},
 {x:8,z:-16,turn:0,style:'blue',upper:true},
 {x:21,z:-20,turn:-1,style:'wood',heat:true},
 {x:-19,z:0,turn:1,style:'blue'},
 {x:-7,z:-2,turn:1,style:'cream',upper:true,heat:true},
 {x:8,z:0,turn:-1,style:'stone'},
 {x:21,z:3,turn:-1,style:'wood',upper:true,heat:true},
 {x:-18,z:16,turn:2,style:'wood'},
 {x:18,z:18,turn:2,style:'cream',heat:true},
 {x:-34,z:17,turn:0,style:'cream',width:10.8,depth:11,corridor:true},
 {x:0,z:-19,turn:0,style:'stone',upper:true,floors:3,width:7.8,depth:6.4,heat:true}
];

const villageBuildings=[...villageHouses,garageSite];

function villageHouseHalfExtents(house){
 const width=house.width??4.8,depth=house.depth??4.8;
 return Math.abs(house.turn)%2===1?[depth/2,width/2]:[width/2,depth/2];
}

export function villageHouseContains(x,z,margin=0){
 return villageBuildings.some(house=>{
  const [halfX,halfZ]=villageHouseHalfExtents(house);
  return Math.abs(x-house.x)<=halfX+margin&&Math.abs(z-house.z)<=halfZ+margin;
 });
}

export const villageTreeSites = [
 [-29,-17],[-28,-7],[-28,9],[-20,28],[-15,25],[-12,-32],[-8,-41],[4,-42],
 [12,-34],[24,-31],[32,-13],[31,0],[31,16],[29,34],[8,27],[-7,26]
];

export const villageTimes = {
 dawn:{sky:0xf2bd9a,sun:1.55,ambient:1.23,tint:0xffba87},
 day:{sky:0x9ec9e9,sun:2.4,ambient:1.65,tint:0xfff0d7},
 evening:{sky:0xe98e83,sun:1.15,ambient:1.05,tint:0xff9967},
 night:{sky:0x212e53,sun:.08,ambient:.68,tint:0x9da9e8}
};

export const villageMeals = [
 {id:'apple',name:'Яблоко',food:1,life:0},
 {id:'soup',name:'Овощной суп',food:2,life:1},
 {id:'fish',name:'Запечённая рыба',food:3,life:1},
 {id:'pie',name:'Ягодный пирог',food:2,life:2}
];

export const villageOutfits = [
 ['blue','Синяя куртка','shirt','pants'],
 ['green','Зелёный свитер','leaf','wood'],
 ['red','Красная рубашка','red','pants'],
 ['yellow','Жёлтая куртка','gold','stone']
];

export const villageResidents = [
 {role:0,name:'Мама',x:-3,z:4,topics:[
  ['Семейный рецепт','В пирог я кладу кислые ягоды и чуть-чуть мёда. Главное — дай ему остыть, а то начинка убежит раньше, чем мы сядем за стол.'],
  ['Сад после дождя','После дождя я первым делом смотрю под листья капусты. Там сухо, и туда прячутся улитки. Сегодня я насчитала семь.'],
  ['Прогулка по деревне','На закате пройдись между домами. По свету в окнах можно угадать, кто ещё ужинает, а кто уже читает перед сном.']
 ]},
 {role:1,name:'Папа',x:3,z:-6,topics:[
  ['Как растопить печь','Сначала сухая щепа, потом поленья. У высокой трубы тяга сильнее. Если вдруг услышишь гул, проверь, плотно ли закрылась дверца.'],
  ['Зачем дому второй этаж','Сверху видно, кто возвращается с озера. А ещё туда удобно унести сушиться мокрые сапоги, пока внизу топится печь.'],
  ['Рыбалка','Когда ветер гонит рябь к берегу, попробуй закинуть удочку за границу ряби. Вчера там рыба клевала одна за другой.']
 ]},
 {role:2,name:'Братик',x:1,z:13,topics:[
  ['Кот и собака','С утра пёс гнался за котом. Через минуту вижу, кот уже несётся за псом. Назовём это ничьей?'],
  ['Секретные находки','За крайними домами кто-то оставил ящик. Я видел его, когда прятался в траве. Сходи посмотри, только не говори, что я опять лазил за забор.'],
  ['Необычный сон','Мне снилось, что я перепрыгнул через целый дом. Наяву допрыгнул только до табуретки. Зато ни разу не уронил кружку.']
 ]},
 {role:3,name:'Бабушка',x:-12,z:10,topics:[
  ['Приметы погоды','Если под вечер туман стелется низко, утром ищи росу на скамейке. Я всегда кладу туда полотенце, чтобы не намочить платье.'],
  ['Зимние вечера','«Дрова потрескивают, а снег за окном совсем тихий». Бабушка улыбается. «Для такого вечера и придумали длинные сказки».'],
  ['Старая тропинка','Между домами раньше текла канава. Мы бросали через неё доску и спорили, кто пройдёт, ни разу не взглянув вниз.']
 ]}
];

export const villagePond = {x:0,z:-32,rx:9.2,rz:6.7,y:.11};
export function villagePondRadius(x,z) {
 return Math.hypot((x-villagePond.x)/villagePond.rx,(z-villagePond.z)/villagePond.rz);
}
export function villagePondDepth(x,z) {
 const radius=villagePondRadius(x,z);
 return radius<1?.85*(1-radius**3):0;
}

export const villageStoveZ=-1.47;
export function villageStoveX(house){return house.width?-.77:house.upper?0:1.33}

export function villageFloorHeight(floor){return floor===0?.16:2.98+(floor-1)*2.82}

export function villageElevation(x,z){
 const land=(x,z)=>2.25+1.55*Math.sin(x*.071+z*.035)+1.2*Math.sin(z*.09-x*.05)+.75*Math.cos(x*.12+z*.074);
 const base=land(x,z);
 let nearest=Infinity,pad=base;
 for(const house of villageBuildings){
  const [halfX,halfZ]=villageHouseHalfExtents(house);
  const distance=Math.hypot(Math.max(0,Math.abs(x-house.x)-halfX-.55),Math.max(0,Math.abs(z-house.z)-halfZ-.55));
  if(distance>=nearest)continue;
  nearest=distance;pad=land(house.x,house.z);
 }
 const blend=Math.min(1,nearest/4.5);
 return pad+(base-pad)*blend*blend*(3-2*blend);
}

const trailRoutes = [
 [1.12,[[-24,23],[-28,24.5],[-32,24.4],[-34,23.5]]],
 [1.35,[[25,23],[29,27],[33,29],[37,30],[41,30]]],
 [1.35,[[0,25],[1,19],[-.65,14],[0,9],[1.3,4],[-1,-1],[.8,-5],[0,-9],[-.4,-13]]],
 [1.1,[[-24,9],[-17,10],[-10,7.7],[0,9],[8,9.3],[15,11],[25,9]]],
 [1.1,[[-24,-9],[-17,-10],[-9,-8],[0,-9],[11,-8.5],[18,-10],[25,-9]]],
 [1.05,[[-24,23],[-25,15],[-24,9],[-25,0],[-24,-9],[-25,-18],[-20,-24],[-15,-26],[-8,-26],[-5,-26.4]]],
 [1.05,[[25,23],[26,15],[25,9],[27,1],[25,-9],[27,-19],[16,-26],[8,-25.5],[4.5,-25.8]]]
];

function curveCoordinate(a,b,c,d,t){
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
}

const trailSegments=trailRoutes.flatMap(([width,points])=>{
 const segments=[];
 for(let i=0;i<points.length-1;i++){
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
  const count=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1]));
  let [x,z]=b;
  for(let n=1;n<=count;n++){
   const t=n/count,px=curveCoordinate(a[0],b[0],c[0],d[0],t),pz=curveCoordinate(a[1],b[1],c[1],d[1],t);
   const dx=px-x,dz=pz-z;
   segments.push({x,z,dx,dz,length2:dx*dx+dz*dz,width});
   x=px;z=pz;
  }
 }
 return segments;
});

export function villageTrailDistance(x,z){
 let distance=3;
 for(const segment of trailSegments){
  const px=x-segment.x,pz=z-segment.z;
  if(Math.abs(px)>6||Math.abs(pz)>6)continue;
  const t=Math.max(0,Math.min(1,(px*segment.dx+pz*segment.dz)/segment.length2));
  distance=Math.min(distance,Math.hypot(px-t*segment.dx,pz-t*segment.dz)-segment.width);
 }
 return distance;
}

export function villageTrailContains(x,z,margin=0){
 return villageTrailDistance(x,z)<margin;
}
