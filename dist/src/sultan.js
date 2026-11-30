// The sultan's private life: needs, moods, skills, household ties and a queue of things to do.
import {worldPoint,locationAt,isOpen} from './geography.js?v=11';
import {dismount} from './life.js?v=11';

const clamp=v=>Math.max(0,Math.min(100,v));
export const needs={
 tokluk:{name:'Tokluk',icon:'bowl',rate:.062,low:'Hünkârım acıktı. Has Oda’da sofra kurulabilir.'},
 dinclik:{name:'Dinçlik',icon:'moon',rate:.05,low:'Hünkârım yorgun düştü. Has Oda’da dinlenmeli.'},
 temizlik:{name:'Temizlik',icon:'drop',rate:.034,low:'Hamam vakti geldi, hünkârım.'},
 keyif:{name:'Keyif',icon:'tulip',rate:.052,low:'Hünkârımın canı sıkıldı. Bahçe, şiir veya ok talimi iyi gelir.'},
 muhabbet:{name:'Muhabbet',icon:'people',rate:.042,low:'Hünkârım yalnız kaldı. Musahip ve hanedanla sohbet iyi gelir.'},
 maneviyat:{name:'Maneviyat',icon:'crescent',rate:.046,low:'Namaz vakti geçiyor, hünkârım.'}
};
export const skills={siir:'Şiir',okculuk:'Okçuluk',siyaset:'Siyaset',komuta:'Komuta'};
export const level=xp=>Math.min(10,1+Math.floor(Math.sqrt((xp||0)/12)));
// Places in the palace and the city where the sultan can do things. Coordinates are local to each room.
export const fixtures={
 rahle:{room:'has',at:[110,205],name:'Yazı rahlesi',acts:['poem','read','tilavet']},
 seccade:{room:'has',at:[400,205],name:'Seccade',acts:['pray']},
 yatak:{room:'has',at:[690,205],name:'Hünkâr yatağı',acts:['sleep','nap']},
 sofra:{room:'has',at:[190,390],name:'Has sofra ve sedir',acts:['dine','musahip','feast']},
 harem:{room:'has',at:[650,390],name:'Harem kapısı',acts:['harem']},
 gobek:{room:'hamam',at:[300,300],name:'Göbek taşı',acts:['sweat']},
 kurna:{room:'hamam',at:[640,230],name:'Mermer kurna',acts:['bathe']},
 taht:{room:'arz',at:[400,215],name:'Taht-ı Hümâyun',acts:['audience']},
 kosk:{room:'garden',at:[597,288],name:'Hasbahçe köşkü',acts:['stroll','music']},
 nisan:{room:'kasimpasa',at:[420,600],name:'Okmeydanı nişangâhı',acts:['archery']}
};
export const spot=id=>worldPoint(fixtures[id].room,...fixtures[id].at);
export const activities={
 sleep:{name:'Uyu',verb:'Uyuyor',icon:'moon',minutes:480,gain:{dinclik:.22},pose:'sleep',stop:S=>S.needs.dinclik>=100,moodlet:['rested','Deliksiz uyku',10,360]},
 nap:{name:'Kestir',verb:'Kestiriyor',icon:'moon',minutes:60,gain:{dinclik:.3},pose:'sleep'},
 doze:{name:'Uyukla',verb:'Uyukluyor',icon:'moon',minutes:90,gain:{dinclik:.25},pose:'sleep'},
 dine:{name:'Yemek ye',verb:'Has sofrada',icon:'bowl',minutes:40,gain:{tokluk:2.1,keyif:.1},pose:'sit',begin:'serve'},
 musahip:{name:'İbrahim’le sohbet',verb:'Musahiple sohbette',icon:'people',minutes:45,gain:{muhabbet:1.6,keyif:.3},pose:'sit',kin:['ibrahim',3]},
 feast:{name:'Ziyafet ver',verb:'Ziyafette',icon:'bowl',minutes:70,cost:180,gain:{tokluk:1.5,muhabbet:1.2,keyif:.6},pose:'sit',kin:['ibrahim',4],esteem:1,moodlet:['feast','Ziyafet neşesi',12,480]},
 poem:{name:'Şiir yaz',verb:'Şiir yazıyor',icon:'quill',minutes:60,gain:{keyif:.55},pose:'write',skill:'siir',end:'poem'},
 read:{name:'Kitap oku',verb:'Kitap okuyor',icon:'book',minutes:45,gain:{keyif:.35,maneviyat:.15},pose:'write',skill:'siyaset'},
 tilavet:{name:'Kur’an oku',verb:'Tilavette',icon:'crescent',minutes:30,gain:{maneviyat:1.5,keyif:.2},pose:'write'},
 pray:{name:'Namaz kıl',verb:'Namazda',icon:'crescent',minutes:15,gain:{maneviyat:2.6},pose:'pray'},
 sweat:{name:'Göbek taşında terle',verb:'Göbek taşında',icon:'drop',minutes:40,gain:{temizlik:1.2,keyif:.7,dinclik:.1},pose:'bathe'},
 bathe:{name:'Yıkan',verb:'Hamamda',icon:'drop',minutes:45,gain:{temizlik:2.4,keyif:.25},pose:'bathe',moodlet:['bath','Hamam sefası',8,300]},
 audience:{name:'Arz kabul et',verb:'Arz dinliyor',icon:'crown',minutes:50,drain:{dinclik:.04},pose:'sit',skill:'siyaset',end:'petition'},
 stroll:{name:'Bahçede gezin',verb:'Hasbahçe’de',icon:'tulip',minutes:40,gain:{keyif:.8},pose:'idle'},
 music:{name:'Fasıl dinle',verb:'Fasıl dinliyor',icon:'music',minutes:45,cost:40,gain:{keyif:1.1,muhabbet:.5},pose:'sit',moodlet:['music','Fasıl keyfi',10,240]},
 archery:{name:'Ok at',verb:'Okmeydanında',icon:'bow',minutes:35,gain:{keyif:.8},drain:{dinclik:.08},pose:'archer',skill:'okculuk',end:'archery'},
 harem:{name:'Harem’e geç',verb:'Harem’e geçiyor',icon:'people',minutes:0,end:'harem'}
};
// What the sultan reaches for by himself when a need runs low.
const remedies={tokluk:'dine',temizlik:'bathe',keyif:'stroll',muhabbet:'musahip',maneviyat:'pray'};
export const kin={
 valide:{name:'Hafsa Sultan',title:'Valide Sultan',start:72,harem:true},
 mahidevran:{name:'Mahidevran',title:'Şehzade Mustafa’nın annesi',start:55,harem:true},
 hurrem:{name:'Hürrem',title:'Harem-i Hümâyun',start:38,harem:true},
 mustafa:{name:'Şehzade Mustafa',title:'Şehzade · 5 yaşında',start:68,harem:true},
 ibrahim:{name:'İbrahim',title:'Has Odabaşı · Musahip',start:70},
 piri:{name:'Pîrî Mehmed Paşa',title:'Sadrazam',start:58}
};
export const tie=v=>v<-20?'Küskün':v<20?'Mesafeli':v<45?'Tanıdık':v<70?'Yakın':v<88?'Muhabbetli':'Can yoldaşı';
export const kinActs={
 sohbet:{name:'Sohbet et',minutes:30,bond:5,gain:{muhabbet:22}},
 hediye:{name:'Hediye ver',minutes:15,cost:80,bond:10,gain:{keyif:4}},
 siir:{name:'Şiir oku',minutes:20,bond:8,gain:{keyif:8,muhabbet:8},needs:S=>S.poems>0,why:'Önce bir şiir yaz.'},
 nasihat:{name:'Nasihat dinle',only:['valide'],minutes:30,bond:4,gain:{maneviyat:10,muhabbet:10},esteem:1},
 oyun:{name:'Birlikte oyna',only:['mustafa','mehmed'],minutes:40,bond:9,gain:{keyif:18,muhabbet:10}},
 ders:{name:'Derslerini dinle',only:['mustafa'],minutes:30,bond:5,gain:{keyif:6,maneviyat:4}}
};
export function initialSultan(){
 return {needs:{tokluk:78,dinclik:84,temizlik:70,keyif:66,muhabbet:60,maneviyat:72},queue:[],autonomy:true,idle:480,
  xp:{siir:0,okculuk:0,siyaset:0,komuta:0},moodlets:[],warned:{},poems:0,record:0,seed:926,
  kin:Object.fromEntries(Object.entries(kin).map(([k,v])=>[k,v.start])),seen:{},heirs:['mustafa'],petition:null};
}
export function mergeSultan(initial,saved){
 if(!saved||typeof saved!=='object')return initial;
 return {...initial,...saved,needs:{...initial.needs,...saved.needs},xp:{...initial.xp,...saved.xp},kin:{...initial.kin,...saved.kin},
  queue:Array.isArray(saved.queue)?saved.queue.filter(j=>activities[j.act]):[],moodlets:Array.isArray(saved.moodlets)?saved.moodlets:[],
  heirs:Array.isArray(saved.heirs)?saved.heirs:initial.heirs};
}
export function roll(S){S.seed=(Math.imul(S.seed,1664525)+1013904223)>>>0;return S.seed/4294967296}
export function addMoodlet(S,id,name,value,minutes,now){
 S.moodlets=S.moodlets.filter(m=>m.id!==id&&m.until>now);S.moodlets.push({id,name,value,until:now+minutes});
}
export function mood(S,now){
 const values=Object.values(S.needs),avg=values.reduce((a,b)=>a+b,0)/values.length;
 const pain=values.reduce((a,v)=>a+Math.max(0,25-v),0)*.7;
 const bonus=S.moodlets.filter(m=>m.until>now).reduce((a,m)=>a+m.value,0);
 const score=Math.round(clamp(avg-pain+bonus));
 const [name,color]=score>=80?['Mesrur','#e8c35e']:score>=60?['Huzurlu','#8fd0c3']:score>=40?['Dalgın','#c9b48a']:score>=20?['Bunalmış','#d88a5a']:['Perişan','#d0574e'];
 return {score,name,color};
}
export const pace=S=>S.needs.dinclik<15?.75:1;
export function bond(S,who,amount,now){
 if(!(who in S.kin))return;
 S.kin[who]=Math.max(-100,Math.min(100,S.kin[who]+amount));S.seen[who]=Math.floor(now/1440);
}
export function check(s,actId,fixtureId){
 const a=activities[actId],f=fixtures[fixtureId];
 if(!a||(fixtureId&&!f))return 'Bu iş burada yapılamaz.';
 if(f&&!f.acts.includes(actId))return 'Bu iş burada yapılamaz.';
 if(f&&!isOpen(f.room,s))return 'Bu mekân henüz kapalı.';
 if(a.cost&&s.gold<a.cost)return a.cost+' akçe gerekiyor.';
 if(actId==='musahip'&&s.sultan.queue.some(j=>j.act==='musahip'))return 'İbrahim zaten bekleniyor.';
 if(actId==='audience'&&s.sultan.petition)return 'Önce bekleyen arzı karara bağla.';
 return '';
}
export function enqueue(game,actId,fixtureId,auto=false){
 const s=game.s,S=s.sultan,error=check(s,actId,fixtureId);if(error)return error;
 if(S.queue.length>=6)return 'Sırada en çok altı iş olabilir.';
 S.queue.push({act:actId,fixture:fixtureId??null,auto,stage:'wait'});return '';
}
export function cancel(game,index=0){
 const S=game.s.sultan,job=S.queue[index];if(!job)return;
 S.queue.splice(index,1);if(index===0&&job.stage==='walk')game.motion=[];S.idle=game.s.minutes;
}
export const current=s=>s.sultan.queue[0]?.stage==='do'?s.sultan.queue[0]:null;
export function progress(s){
 const job=s.sultan.queue[0],a=job&&activities[job.act];
 if(!job||job.stage!=='do'||!a.minutes)return 0;return Math.min(1,(s.minutes-job.started)/a.minutes);
}
export function tickSultan(game,dt,manual){
 const s=game.s,S=s.sultan,m=dt*1.3,now=s.minutes;
 if(manual){if(S.queue.length){S.queue=[];game.motion=[]}S.idle=now}
 if(game.motion.length&&!S.queue.length)S.idle=now;
 const job=S.queue[0],act=job?.stage==='do'?activities[job.act]:null;
 for(const [k,need] of Object.entries(needs)){
  const resting=k==='dinclik'&&act?.pose==='sleep';
  S.needs[k]=clamp(S.needs[k]-(resting?0:need.rate*m)+(act?.gain?.[k]??0)*m-(act?.drain?.[k]??0)*m);
  if(S.needs[k]<18&&!S.warned[k]){S.warned[k]=true;game.log(need.low)}
  else if(S.needs[k]>35)S.warned[k]=false;
 }
 if(act?.skill)S.xp[act.skill]=(S.xp[act.skill]||0)+m*.5;
 if(S.needs.dinclik<=0&&!(act?.pose==='sleep')){
  S.queue=[{act:'doze',fixture:null,stage:'do',started:now}];game.motion=[];s.esteem=Math.max(0,s.esteem-1);
  game.log('Hünkâr yorgunluktan olduğu yerde uyukladı. Saray halkı fısıldaşıyor.');return;
 }
 if(job)advance(game,job);else autonomy(game);
}
function advance(game,job){
 const s=game.s,S=s.sultan,p=s.player,a=activities[job.act];
 if(job.stage!=='do'){
  if(job.fixture){
   const [x,y]=spot(job.fixture);
   if(Math.hypot(p.x-x,p.y-y)>7){
    if(game.motion.length&&job.stage==='walk')return;
    job.tries=(job.tries||0)+1;
    if(job.tries>4||!game.moveTo(x,y)){S.queue.shift();game.log(a.name+' için yol bulunamadı.');return}
    job.stage='walk';return;
   }
   if(s.life.mounted)dismount(game,[x,y+14]);
   p.x=x;p.y=y;p.room=locationAt(x,y,s);game.motion=[];game.target=null;
  }
  const error=check(s,job.act,job.fixture);
  if(error){S.queue.shift();game.log(a.name+' yapılamadı: '+error);return}
  if(a.cost)s.gold-=a.cost;
  if(a.begin==='serve'){
   const food=s.stores.meals>0?'meals':s.stores.bread>0?'bread':null;
   if(food)s.stores[food]--;else if(s.gold>=20)s.gold-=20;
  }
  job.stage='do';job.started=s.minutes;p.moving=false;
  if(!a.minutes)finish(game,job);
  return;
 }
 if(s.minutes-job.started>=a.minutes||a.stop?.(S))finish(game,job);
}
const ends={
 poem(game){
  const S=game.s.sultan;S.poems++;addMoodlet(S,'ilham','Şiir ilhamı',8,240,game.s.minutes);
  if(level(S.xp.siir)>=3&&!S.beyit){S.beyit=true;game.log('Muhibbî mahlasıyla yazdığın beyit dilden dile dolaştı: “Halk içinde muteber bir nesne yok devlet gibi / Olmaya devlet cihanda bir nefes sıhhat gibi.”');return}
  game.log('Muhibbî mahlasıyla bir gazel daha yazdın. Divanında '+S.poems+' şiir var.');
 },
 archery(game){
  const s=game.s,S=s.sultan,range=Math.round(260+level(S.xp.okculuk)*42+roll(S)*90);
  if(range>S.record){
   const first=!S.record;S.record=range;
   if(!first){s.esteem=Math.min(100,s.esteem+1);addMoodlet(S,'menzil','Menzil rekoru',12,480,s.minutes)}
   game.log((first?'Okmeydanı’nda ilk atışın ':'Yeni menzil rekoru! Okun ')+range+' gez uzağa düştü.'+(first?'':' Yerine bir menzil taşı dikilecek.'));
  }else game.log('Okun '+range+' gez uzağa düştü. Rekorun '+S.record+' gez.');
 },
 petition(game){const S=game.s.sultan;S.petition=Math.floor(roll(S)*petitions.length);game.emit('sultan',{type:'petition'})},
 harem(game){game.emit('sultan',{type:'harem'})}
};
function finish(game,job){
 const s=game.s,S=s.sultan,a=activities[job.act];
 S.queue.shift();S.idle=s.minutes;
 if(a.moodlet)addMoodlet(S,...a.moodlet,s.minutes);
 if(a.kin)bond(S,...a.kin,s.minutes);
 if(a.esteem)s.esteem=Math.min(100,s.esteem+a.esteem);
 if(a.end)ends[a.end](game,job);
 game.emit('sultan',{type:'done',act:job.act});
}
function autonomy(game){
 const s=game.s,S=s.sultan;
 if(!S.autonomy||s.minutes-S.idle<40)return;
 const [need,value]=Object.entries(S.needs).sort((a,b)=>a[1]-b[1])[0];
 if(value>38)return;
 const hour=s.minutes/60%24,act=need==='dinclik'?(hour>=21||hour<6?'sleep':'nap'):remedies[need];
 const fixture=Object.keys(fixtures).find(f=>fixtures[f].acts.includes(act));
 if(enqueue(game,act,fixture,true))S.idle=s.minutes;
}
// Petitions heard in the Arz Odası. Effects touch the treasury, the realm, the army and the sultan.
export const petitions=[
 {text:'Semendire’den gelen bir köylü, sancakbeyinin fazla vergi aldığını arz ediyor.',choices:[['Sancakbeyini azlet',{peace:4,esteem:2}],['Kadıya tahkik ettir',{esteem:1,peace:1}],['Arzı reddet',{peace:-3,esteem:-1}]]},
 {text:'İstanbul esnafı, un narhının yükseldiğinden şikâyetçi.',choices:[['Narhı indir, farkı hazine ödesin',{peace:3,gold:-150}],['Muhtesibe denetlet',{peace:1}],['Narha dokunma',{peace:-2}]]},
 {text:'Bir dul kadın, vakfın kendisine ayrılan payı ödemediğini söylüyor.',choices:[['Payını hazineden öde',{gold:-60,esteem:2,peace:1}],['Mütevelliyi huzura çağır',{esteem:1}],['Reddet',{esteem:-2}]]},
 {text:'Rumeli’den bir tımarlı sipahi, tımarının haksız yere elinden alındığını arz ediyor.',choices:[['Tımarı iade et',{morale:3,esteem:1}],['Defterdara inceletsin',{esteem:1}],['Reddet',{morale:-3}]]},
 {text:'Galata’daki Cenevizli tüccarlar gümrükte indirim istiyor.',choices:[['İndirim ver',{gold:-100,peace:2}],['Ticaret ahitnamesini aynen tut',{esteem:1}],['Gümrüğü artır',{gold:200,peace:-3}]]},
 {text:'Yeniçeri ağası, kışlaların onarım beklediğini bildiriyor.',choices:[['Onarım için 200 akçe ayır',{gold:-200,morale:6}],['Bahara ertele',{morale:-3}]]},
 {text:'Bir şair, padişaha sunmak üzere bir kaside getirmiş.',choices:[['Dinle ve caize ver',{gold:-50,keyif:15,esteem:1}],['Başka bir güne bırak',{}]]},
 {text:'Üsküdar kadısı, bir mahallede su yolunun kesildiğini bildiriyor.',choices:[['Suyolcu gönder',{gold:-120,peace:4}],['Mahalleli kendi onarsın',{peace:-1}]]}
];
export function decide(game,index){
 const s=game.s,S=s.sultan,p=petitions[S.petition];if(!p)return '';
 const [label,fx]=p.choices[index]??p.choices[0],happy=mood(S,s.minutes).score>=70;
 s.gold=Math.max(0,s.gold+(fx.gold??0));s.peace=clamp(s.peace+(fx.peace??0));
 s.esteem=clamp(s.esteem+(fx.esteem??0)+(happy&&fx.esteem>0?1:0));
 if(fx.morale&&s.army)s.army.morale=clamp(s.army.morale+fx.morale);
 if(fx.keyif)S.needs.keyif=clamp(S.needs.keyif+fx.keyif);
 S.petition=null;addMoodlet(S,'adalet','Adalet dağıttı',6,360,s.minutes);
 game.log('Arz Odası’nda hüküm: '+label+'.');return label;
}
// A visit spends time in the harem or with a companion. The caller lets the clock run.
export function socialize(game,who,actId){
 const s=game.s,S=s.sultan,a=kinActs[actId],k=kin[who]??(who==='mehmed'&&S.heirs.includes('mehmed')?{name:'Şehzade Mehmed'}:null);
 if(!a||!k)return 'Bu ziyaret yapılamaz.';
 if(a.only&&!a.only.includes(who))return 'Bu ziyaret yapılamaz.';
 if(a.needs&&!a.needs(S))return a.why;
 if(a.cost&&s.gold<a.cost)return a.cost+' akçe gerekiyor.';
 if(a.cost)s.gold-=a.cost;
 for(const [need,v] of Object.entries(a.gain))S.needs[need]=clamp(S.needs[need]+v);
 bond(S,who,a.bond+(actId==='siir'&&who==='hurrem'?6:0),s.minutes);
 if(a.esteem)s.esteem=clamp(s.esteem+a.esteem);
 game.log(k.name+' ile: '+a.name+'.');return '';
}
// Once a day: neglected ties cool and the dynasty can grow.
export function dailySultan(game){
 const s=game.s,S=s.sultan,day=Math.floor(s.minutes/1440);
 for(const who of Object.keys(S.kin))if(day-(S.seen[who]??0)>=3&&S.kin[who]>20)S.kin[who]-=2;
 if(!S.heirs.includes('mehmed')&&day>=14&&S.kin.hurrem>=72){
  S.heirs.push('mehmed');S.kin.mehmed=60;s.esteem=clamp(s.esteem+4);addMoodlet(S,'sehzade','Şehzade müjdesi',20,4320,s.minutes);
  game.log('Müjde! Hürrem’den Şehzade Mehmed dünyaya geldi. Saray şenlik içinde.');
 }
}
