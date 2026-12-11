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
 {x:0,z:-19,turn:0,style:'stone',upper:true,floors:3,width:7.8,depth:6.4,heat:true}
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

export function villageFloorHeight(floor){return floor===0?.16:2.98+(floor-1)*2.82}

export function villageElevation(x,z){
 const land=(x,z)=>2.25+1.55*Math.sin(x*.071+z*.035)+1.2*Math.sin(z*.09-x*.05)+.75*Math.cos(x*.12+z*.074);
 const base=land(x,z);
 let nearest=Infinity,pad=base;
 for(const house of villageHouses){
  const sideways=Math.abs(house.turn)%2===1;
  const halfX=(sideways?(house.depth??4.8):(house.width??4.8))*.5;
  const halfZ=(sideways?(house.width??4.8):(house.depth??4.8))*.5;
  const distance=Math.hypot(Math.max(0,Math.abs(x-house.x)-halfX-.55),Math.max(0,Math.abs(z-house.z)-halfZ-.55));
  if(distance>=nearest)continue;
  nearest=distance;pad=land(house.x,house.z);
 }
 const blend=Math.min(1,nearest/4.5);
 return pad+(base-pad)*blend*blend*(3-2*blend);
}

export const villageTrails = [[0,0,2.8,49],[0,9,47,2],[0,-9,45,2],[-24,0,2,47],[25,0,2,46]];
export function villageTrailContains(x,z,margin=0){
 return villageTrails.some(([cx,cz,width,length])=>Math.abs(x-cx)<width/2+margin&&Math.abs(z-cz)<length/2+margin);
}
