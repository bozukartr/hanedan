// The standing army, its pay and drill, and the imperial campaigns that leave from Istanbul.
import {level,addMoodlet} from './sultan.js?v=11';

const clamp=v=>Math.max(0,Math.min(100,v));
export const units={
 yeniceri:{name:'Yeniçeri ortaları',short:'Yeniçeri',wage:20},
 sipahi:{name:'Kapıkulu sipahileri',short:'Sipahi',wage:24},
 topcu:{name:'Topçu ocağı',short:'Topçu',wage:18},
 timarli:{name:'Tımarlı sipahiler',short:'Tımarlı',wage:0,levy:true},
 akinci:{name:'Akıncılar',short:'Akıncı',wage:0,levy:true}
};
export function initialArmy(){
 return {troops:{yeniceri:30,sipahi:16,topcu:5,timarli:0,akinci:0},guns:24,morale:70,drill:45,supplies:12,
  arrears:0,lastDrill:-1,bonus:false,conquests:[],campaign:null,seed:1521};
}
export function mergeArmy(initial,saved){
 if(!saved||typeof saved!=='object')return initial;
 return {...initial,...saved,troops:{...initial.troops,...saved.troops},conquests:Array.isArray(saved.conquests)?saved.conquests:[]};
}
function rnd(a){a.seed=(Math.imul(a.seed,1103515245)+12345)>>>0;return a.seed/4294967296}
export const wages=a=>Math.round(Object.entries(a.troops).reduce((t,[k,n])=>t+units[k].wage*n,0));
export const size=a=>Object.values(a.troops).reduce((t,n)=>t+n,0);
export const supplyCost=a=>Math.round(size(a)*3);
export const income=s=>s.army.conquests.reduce((t,id)=>t+(campaigns[id]?.reward.income??0),0);
export const command=s=>level(s.sultan?.xp.komuta);
// Recruitment and upkeep orders. Levies serve one campaign and go home afterwards.
export const musters={
 yeniceri:{name:'Acemi Ocağı’ndan yeniçeri al',detail:'+2 orta',cost:()=>520,apply:a=>a.troops.yeniceri+=2},
 sipahi:{name:'Kapıkulu sipahisi yaz',detail:'+2 bölük',cost:()=>600,apply:a=>a.troops.sipahi+=2},
 topcu:{name:'Topçu neferi yetiştir',detail:'+1 bölük',cost:()=>300,apply:a=>a.troops.topcu+=1},
 top:{name:'Tophane’de top döktür',detail:'+6 top',cost:()=>450,apply:a=>a.guns+=6},
 drill:{name:'Talim emret',detail:'Talim +10 · Günde bir kez',cost:()=>120,ok:(a,s)=>a.lastDrill!==Math.floor(s.minutes/1440)&&a.drill<100,
  apply:(a,s)=>{a.drill=Math.min(100,a.drill+10);a.lastDrill=Math.floor(s.minutes/1440);s.sultan.xp.komuta+=8}},
 erzak:{name:'Erzak satın al',detail:'+10 günlük ordu erzakı',cost:a=>supplyCost(a),apply:a=>a.supplies+=10},
 zahire:{name:'İskele ambarından zahire ayır',detail:'2 çuval zahire · +8 günlük erzak',cost:()=>0,ok:(a,s)=>s.stores.grain>=2,apply:(a,s)=>{s.stores.grain-=2;a.supplies+=8}},
 timarli:{name:'Tımarlı sipahileri sefere çağır',detail:'+20 bölük · Sefer bitince dağılır',cost:()=>0,ok:a=>a.troops.timarli<20,apply:a=>a.troops.timarli=20},
 akinci:{name:'Akıncı beylerine haber sal',detail:'+12 bölük · Sefer bitince dağılır',cost:()=>300,ok:a=>a.troops.akinci<12,apply:a=>a.troops.akinci=12},
 bonus:{name:'Cülûs bahşişi dağıt',detail:'Bir kez · Moral +15 · İtibar +2',cost:()=>1500,ok:a=>!a.bonus,apply:(a,s)=>{a.bonus=true;a.morale=clamp(a.morale+15);s.esteem=clamp(s.esteem+2)}},
 arrears:{name:'Birikmiş ulûfeyi öde',detail:'Moral +10',cost:a=>a.arrears,ok:a=>a.arrears>0,apply:a=>{a.arrears=0;a.morale=clamp(a.morale+10)}}
};
export function muster(game,id){
 const s=game.s,a=s.army,m=musters[id];if(!m||a.campaign)return 'Bu emir şimdi verilemez.';
 if(m.ok&&!m.ok(a,s))return 'Bu emir şimdi verilemez.';
 const cost=m.cost(a);if(s.gold<cost)return cost+' akçe gerekiyor.';
 s.gold-=cost;m.apply(a,s);game.log('Ordu: '+m.name+'.');return '';
}
// Weekly pay: unpaid wages accumulate and an angry corps can overturn its cauldrons.
export function dailyArmy(game){
 const s=game.s,a=s.army,day=Math.floor(s.minutes/1440);
 if(a.campaign)return;
 if(day%7===0){
  const w=wages(a);
  if(s.gold>=w){s.gold-=w;a.morale=clamp(a.morale+3);game.log('Ulûfe divanı kuruldu: '+w.toLocaleString('tr-TR')+' akçe dağıtıldı.')}
  else{a.arrears+=w;a.morale=clamp(a.morale-12);game.log('Hazine ulûfeye yetmedi. Ocakta homurtu var.')}
 }
 if(a.arrears>0&&a.morale<20){
  a.morale=clamp(a.morale+12);s.peace=clamp(s.peace-12);s.esteem=clamp(s.esteem-4);
  game.log('Yeniçeriler kazan kaldırdı! Şehirde huzursuzluk büyüyor.');
 }
}
export function counsel(s){
 const a=s.army;
 if(a.arrears>0)return 'Ocağın ulûfesi birikti, hünkârım. Ödenmezse kazan kalkar.';
 if(a.morale<45)return 'Askerin morali düşük. Talim ve bahşiş iyi gelir.';
 if(s.peace<60)return 'Halk arasında huzursuzluk var. Arz Odası’nda şikâyetleri dinlemek iyi gelir.';
 if(s.gold<1500)return 'Hazine daralıyor. Seferden önce erzak ve ulûfe hesabını görelim.';
 const next=Object.entries(campaigns).find(([id,c])=>!a.conquests.includes(id)&&(!c.requires||a.conquests.includes(c.requires)));
 if(next)return next[1].advice;
 return 'Devlet işleri yolunda, hünkârım.';
}
// Three historical campaigns, opened one after another.
export const campaigns={
 belgrad:{name:'Belgrad Seferi',year:1521,enemy:'Macar Krallığı',fort:'Belgrad Kalesi',stages:['İstanbul','Edirne','Filibe','Sofya','Niş','Belgrad'],days:48,
  foe:{foot:24,horse:10,guns:14},walls:100,river:true,reward:{gold:4000,esteem:10,income:120},gain:'Belgrad ve Sirem',
  advice:'Belgrad, Macar’ın Tuna kapısıdır. Ordu hazır olunca sefer tuğları dikilebilir.'},
 rodos:{name:'Rodos Seferi',year:1522,requires:'belgrad',enemy:'Rodos Şövalyeleri',fort:'Rodos Kalesi',stages:['Üsküdar','Kütahya','Muğla','Marmaris','Rodos'],days:36,
  foe:{foot:30,horse:4,guns:24},walls:150,reward:{gold:5200,esteem:14,income:150},gain:'Rodos adası',
  advice:'Rodos şövalyeleri Akdeniz yolunu kesiyor. Surları sağlam; top ve lağım gerekir.'},
 mohac:{name:'Mohaç Seferi',year:1526,requires:'rodos',enemy:'Macar Krallığı',fort:null,stages:['İstanbul','Edirne','Sofya','Belgrad','Petervaradin','Mohaç'],days:60,
  foe:{foot:26,horse:28,guns:20},walls:0,field:true,reward:{gold:6000,esteem:18,income:200},gain:'Macar ovası',
  advice:'Macar kralı ordusunu Mohaç ovasında topluyor. Bu sefer kale değil, meydan savaşı olur.'}
};
export function readiness(s,id){
 const a=s.army,c=campaigns[id],issues=[];
 if(a.conquests.includes(id))issues.push('Bu sefer zaferle tamamlandı.');
 if(c.requires&&!a.conquests.includes(c.requires))issues.push(campaigns[c.requires].name+' önce tamamlanmalı.');
 if(a.supplies<c.days)issues.push('Erzak '+a.supplies+'/'+c.days+' gün.');
 if(a.morale<30)issues.push('Moral çok düşük.');
 if(a.troops.yeniceri<10)issues.push('Yeniçeri ortaları yetersiz.');
 if(s.gold<500)issues.push('Sefer masrafı için 500 akçe gerekiyor.');
 return issues;
}
export function startCampaign(game,id){
 const s=game.s,a=s.army,issues=readiness(s,id);if(issues.length)return issues[0];
 s.gold-=500;a.campaign={id,stage:0,day:0,phase:'march',event:null,used:[],result:null,battle:null,lost:0};
 game.log(campaigns[id].name+' için tuğlar dikildi. Ordu-yı Hümâyun yola çıkıyor.');return '';
}
// Marching events offer a choice. Each choice changes days, supplies, troops or morale.
export const happenings=[
 {id:'rain',text:'Yağmur yolları çamura çevirdi. Toplar ilerlemekte zorlanıyor.',choices:[['Konakta bekle',{days:2,morale:3}],['Yürüyüşe devam',{morale:-6}]]},
 {id:'bey',text:'Bir sancakbeyi tımarlı sipahileriyle orduya katılmak istiyor.',choices:[['Kabul et',{timarli:6,supplies:-2}],['Teşekkür et, geri gönder',{}]]},
 {id:'akinci',text:'Akıncı beyi öncü olmak için izin istiyor.',choices:[['İzin ver',{akinci:6,foeMorale:-5}],['Orduyla birlikte yürüsün',{morale:2}]]},
 {id:'bahsis',text:'Yeniçeriler yürüyüş bahşişi istiyor.',choices:[['Bahşiş dağıt · 300 akçe',{gold:-300,morale:8}],['Reddet',{morale:-8}]]},
 {id:'ekin',text:'Köylüler ordunun ekinlerini çiğnediğinden şikâyet ediyor.',choices:[['Zararı tazmin et · 150 akçe',{gold:-150,esteem:2}],['Yürüyüşe devam',{esteem:-2}]]},
 {id:'casus',text:'Casuslar düşman kalesinde erzakın azaldığını haber veriyor.',choices:[['Öncüleri hızlandır',{days:-2,morale:-2,foeMorale:-10}],['Planı koru',{foeMorale:-4}]]},
 {id:'salgin',text:'Konakta salgın baş gösterdi.',choices:[['Hekimbaşını gönder · 200 akçe',{gold:-200}],['Ordu dinlensin',{days:2,yeniceri:-1}]]},
 {id:'kopru',river:true,text:'Tuna’yı ve Sava’yı geçmek için köprü gerekiyor.',choices:[['Köprü kurdur · 200 akçe',{gold:-200,days:3}],['Gemilerle geçir',{sipahi:-1,morale:-3}]]}
];
export function marchStep(game){
 const s=game.s,a=s.army,k=a.campaign,c=campaigns[k.id];
 if(!k||k.phase!=='march'||k.event)return;
 const leg=Math.round(c.days/(c.stages.length-1));
 k.stage++;k.day+=leg;a.supplies-=leg;
 if(a.supplies<0){a.morale=clamp(a.morale-8);a.troops.yeniceri=Math.max(0,a.troops.yeniceri-1);a.supplies=0;k.hungry=true}
 if(k.stage>=c.stages.length-1){k.phase='battle';k.battle=newBattle(c,s);return}
 const pool=happenings.filter(h=>!k.used.includes(h.id)&&(!h.river||c.river));
 const h=pool[Math.floor(rnd(a)*pool.length)];if(h){k.used.push(h.id);k.event=h.id}
}
export function choose(game,index){
 const s=game.s,a=s.army,k=a.campaign,h=happenings.find(h=>h.id===k?.event);if(!h)return '';
 const [label,fx]=h.choices[index]??h.choices[0];
 if(fx.gold&&s.gold<-fx.gold)return 'Hazinede yeterli akçe yok.';
 s.gold+=fx.gold??0;s.esteem=clamp(s.esteem+(fx.esteem??0));a.morale=clamp(a.morale+(fx.morale??0));
 k.day+=fx.days??0;a.supplies=Math.max(0,a.supplies+(fx.supplies??0));k.foeMorale=(k.foeMorale??0)+(fx.foeMorale??0);
 for(const t of ['timarli','akinci','yeniceri','sipahi'])if(fx[t])a.troops[t]=Math.max(0,a.troops[t]+fx[t]);
 k.event=null;k.last=label;return '';
}
function newBattle(c,s){
 const k=s.army.campaign;
 return {round:0,walls:c.walls,mine:0,foe:{...c.foe,morale:clamp(72+(k.foeMorale??0))},last:null,log:[],field:!!c.field};
}
export function orders(b,a){
 const horse=a.troops.sipahi+a.troops.timarli+a.troops.akinci;
 return [
  ['bombard','Top ateşi',b.field?'Toplar düşman saflarını döver.':'Toplar surları döver.',a.guns>0],
  b.field?['charge','Süvari hücumu','Sipahiler ve tımarlılar kanatlardan saldırır.',a.troops.sipahi+a.troops.timarli>0]
   :['mine','Lağım kaz','Üç gecede surun altına barut döşenir.',a.troops.yeniceri>0],
  ['raid','Akıncı baskını','Akıncılar düşmanın erzakını ve öncülerini vurur.',a.troops.akinci+horse>0],
  ['assault','Yeniçeri hücumu',b.field?'Yeniçeriler merkezden yürür.':'Surlardaki gediklere hücum.',a.troops.yeniceri>0],
  ...(b.field?[]:[['parley','Aman teklif et','Kale teslim olursa can ve mal güvencesi verilir.',true]]),
  ['retreat','Geri çekil','Ordu kayıpsız döner ama itibar zedelenir.',true]
 ];
}
// One round of battle: the sultan's order, then the defenders' answer.
export function battleOrder(game,cmd){
 const s=game.s,a=s.army,k=a.campaign,b=k?.battle;if(!b||b.result)return null;
 const t=a.troops,f=b.foe,boost=1+(command(s)-1)*.06,r=()=>.75+rnd(a)*.5,before=size(a);
 const drill=.6+a.drill/125;let text='';b.round++;
 switch(cmd){
  case 'bombard':{
   if(b.field){const hit=a.guns*.12*boost*r();f.foot-=hit*.6;f.horse-=hit*.4;f.morale-=5;text='Toplar düşman saflarında gedikler açtı.'}
   else{const hit=a.guns*.9*boost*r();b.walls=Math.max(0,b.walls-hit);f.foot-=a.guns*.03*r();f.morale-=2+hit*.05;text='Toplar surları dövdü. Sur dayanıklılığı %'+Math.round(b.walls/campaigns[k.id].walls*100)+'.'}
   break}
  case 'mine':{
   b.mine++;t.yeniceri-=.3*r();
   if(b.mine>=3){const blast=40+rnd(a)*25;b.walls=Math.max(0,b.walls-blast);b.mine=0;f.foot-=2*r();f.morale-=8;text='Lağım ateşlendi! Surda büyük bir gedik açıldı.'}
   else text='Lağımcılar surun altına ilerliyor ('+b.mine+'/3).';
   break}
  case 'charge':{
   const hit=(t.sipahi*1.3+t.timarli)*.16*boost*drill*r();f.horse-=hit*.7;f.foot-=hit*.3;
   t.sipahi-=f.horse*.05*r();t.timarli-=f.horse*.06*r();f.morale-=hit>f.horse*.4?10:4;text='Sipahiler kanatlardan düşman süvarisine daldı.';
   break}
  case 'raid':{
   const riders=t.akinci+t.sipahi*.3+t.timarli*.3,hit=riders*.12*boost*r();
   if(b.field){f.horse-=hit*.6;f.foot-=hit*.4}else f.foot-=hit*.3;
   f.morale-=4;t.akinci=Math.max(0,t.akinci-(b.field?f.horse*.04:.5)*r());text='Akıncılar düşmanın erzak kollarını ve öncülerini vurdu.';
   break}
  case 'assault':{
   const breach=b.field?1:b.walls<30?1.5:b.walls<70?.8:.35,hit=t.yeniceri*1.5*boost*drill*breach*r();
   f.foot-=hit*.32;
   const wall=b.field?.6:b.walls/campaigns[k.id].walls+.35;
   t.yeniceri-=(f.foot*.18+f.guns*.05)*wall*r();
   if(hit*.32>2.5){f.morale-=12;a.morale=clamp(a.morale+4);text=b.field?'Yeniçeriler düşman merkezini yardı.':'Yeniçeriler gediklerden surlara tırmandı.'}
   else{a.morale=clamp(a.morale-6);text='Hücum surların önünde kırıldı. Kayıplar ağır.'}
   break}
  case 'parley':{
   const chance=(100-f.morale)/100*(b.walls<40?1.25:1)*(f.foot<12?1.3:1)*.7;
   if(rnd(a)<chance){b.result='aman';text=campaigns[k.id].fort+' aman diledi. Anahtarlar huzura getirildi.'}
   else{f.morale=Math.min(100,f.morale+3);text='Teklif reddedildi. Burçlardan meydan okuyorlar.'}
   break}
  case 'retreat':b.result='retreat';text='Ordu kuşatmayı kaldırdı ve geri dönüyor.';break;
  default:return null;
 }
 if(!b.result){
  const fire=f.guns*.04*r()+(b.field?f.horse*.05*r():0);
  t.yeniceri-=fire*.6;t.sipahi-=fire*.25;t.topcu-=fire*.05;t.akinci-=fire*.1;
  f.morale=Math.min(100,f.morale+1);
  for(const key of Object.keys(t))t[key]=Math.max(0,Math.round(t[key]*10)/10);
  for(const key of ['foot','horse','guns'])f[key]=Math.max(0,Math.round(f[key]*10)/10);
  const lost=before-size(a);k.lost+=lost;a.morale=clamp(a.morale-lost*1.4);
  if(f.morale<=0||f.foot<=1&&(b.field?f.horse<=2:true))b.result='zafer';
  else if(a.morale<=0||t.yeniceri<=0)b.result='hezimet';
  else if(b.round>=12)b.result='kis';
 }
 b.last=cmd;b.log.push(text);if(b.log.length>6)b.log.shift();
 if(b.result)k.phase='done';
 return text;
}
// The campaign returns: days pass in Istanbul, the treasury and the realm settle their accounts.
export function concludeCampaign(game){
 const s=game.s,a=s.army,k=a.campaign,c=campaigns[k?.id];if(!k||k.phase!=='done')return null;
 const S=s.sultan,result=k.battle.result,won=result==='zafer'||result==='aman',days=k.day+Math.round(c.days/2);
 s.minutes+=days*1440;s.gold+=days*(360+income(s));
 const weeks=Math.floor(days/7),w=wages(a)*weeks;
 if(s.gold>=w)s.gold-=w;else{a.arrears+=w-s.gold;s.gold=0}
 for(const kname of ['timarli','akinci'])a.troops[kname]=0;
 let summary;
 if(won){
  a.conquests.push(k.id);const plunder=result==='zafer'?c.reward.gold:Math.round(c.reward.gold*.7);
  s.gold+=plunder;s.esteem=clamp(s.esteem+c.reward.esteem);s.peace=clamp(s.peace+4);a.morale=clamp(a.morale+15);
  addMoodlet(S,'zafer','Zafer sevinci',25,7200,s.minutes);S.xp.komuta+=60;
  summary=c.fort?c.fort+' fethedildi.':c.name+' zaferle sonuçlandı.';
  summary+=' '+c.gain+' memâlike katıldı. Ganimet '+plunder.toLocaleString('tr-TR')+' akçe. Günlük gelire +'+c.reward.income+' akçe eklendi.';
 }else{
  s.esteem=clamp(s.esteem-(result==='retreat'?4:7));s.peace=clamp(s.peace-4);addMoodlet(S,'hezimet','Sefer hüznü',-18,4320,s.minutes);S.xp.komuta+=20;
  summary=result==='kis'?'Kış bastırdı. Kuşatma kaldırıldı ve ordu geri döndü.':result==='retreat'?'Ordu sefer yarıda kalarak döndü.':'Ordu bozguna uğradı ve İstanbul’a çekildi.';
 }
 Object.assign(S.needs,{tokluk:62,dinclik:48,temizlik:32,keyif:won?82:28,muhabbet:30,maneviyat:52});S.queue=[];S.idle=s.minutes;
 Object.assign(s.player,{room:'court',x:391,y:220,moving:false});s.life.mounted=false;
 a.campaign=null;game.motion=[];game.target=null;
 game.log(c.name+' '+days+' gün sürdü. '+summary);
 return {won,days,summary};
}
