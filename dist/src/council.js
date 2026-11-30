import {queueReport} from './protocol.js?v=10';
import {worldPoint} from './geography.js?v=10';
import {people,personnel} from './roster.js?v=10';
// District accounts and officers persist independently of the sultan's location.
export const districts = {
  palace: {name:'Divan Meydanı', room:'court', x:500, y:350},
  market: {name:'Esnaf Çarşısı', room:'court', x:995, y:428},
  pier: {name:'Sarayburnu İskelesi', room:'court', x:1430, y:750},
  kitchen: {name:'Matbah-ı Âmire', room:'kitchen', x:305, y:247},
  garden: {name:'Hasbahçe', room:'garden', x:315, y:251}
};
export const mandates = {
  provision: {name:'Zahire sevk et', cost:60, unit:'çuval', help:'İskele ambarından alınan zahire hedef bölgenin stokuna girer.'},
  relief: {name:'Halka sofra açtır', cost:25, unit:'çuval', help:'Bölgedeki her çuval 20 kişiye aş olur. Halkın huzuru yükselir.'},
  guard: {name:'Muhafız konuşlandır', cost:90, unit:'bölük', help:'Her bölük dört muhafızdır. Bölgeyi korur ve tahsilatın yarattığı huzursuzluğu azaltır.'},
  levy: {name:'Vergi tahsil ettir', cost:10, unit:'pay', help:'Her pay hazinenize 120 akçe getirir. Bölgenin vergi kapasitesi ve huzuru azalır.'}
};
export const officers=['vizier','lala','scribe','guard','groom','cook','porter','gardener',...people.filter(d=>d.slot===8).map(d=>d.id)];
const palaceAuthority={vizier:Object.keys(mandates),lala:['guard','relief'],scribe:['levy'],guard:['guard'],groom:['provision'],cook:['relief'],porter:['provision'],gardener:['relief']};
export function eligible(id,type){
 const d=personnel.get(id);
 return d?.slot===8?d.authority===type:!!palaceAuthority[id]?.includes(type);
}
export function treasuryOffice(){
 const accounts={};
 for(const id of Object.keys(districts))accounts[id]={grain:id==='kitchen'?4:2,guards:0,levies:id==='market'?10:5,served:0,peace:75};
 return {serial:0,jobs:[],accounts};
}
export function summary(s,type,zone,amount,officer){
 const rules=mandates[type],a=s.office.accounts[zone];
 if(!rules||!a||!Number.isInteger(amount)||amount<1||amount>8||!eligible(officer,type))return 'Emrin kapsamını ve vekilini belirleyin.';
 if(['mandate','supervise','construction','courier','vakif','vakifGuest'].includes(s.npcs.find(n=>n.id===officer)?.duty)||s.office.jobs.some(j=>j.officer===officer))return 'Bu vekil başka bir emri yürütüyor.';
 if(personnel.get(officer).slot===8&&!aide(s,officer))return 'Bu birimin müsait icra görevlisi yok.';
 if(s.gold<rules.cost*amount)return 'Hazinedeki akçe bu tahsisat için yetersiz.';
 if(type==='provision'&&s.stores.grain<amount)return 'İskele ambarında yeterli zahire yok.';
 if(type==='relief'&&a.grain<amount)return 'Bölgeye önce zahire sevk edilmesi gerekiyor.';
 if(type==='levy'&&a.levies<amount)return 'Bölgenin bugün tahsil edilebilir payı yetersiz.';
 return '';
}
function aide(s,officer){
 const unit=personnel.get(officer).unit;
 return s.npcs.find(n=>{const d=personnel.get(n.id);return d.unit===unit&&d.slot<6&&n.duty==='routine'});
}
function dispatch(game,j,site){
 const officer=game.s.npcs.find(n=>n.id===(j.executor??j.officer));
 game.assign(officer,'mandate',site.room,[site.x,site.y],Number.MAX_SAFE_INTEGER);
}
export function issue(game,type,zone,amount,officer){
 const s=game.s,error=summary(s,type,zone,amount,officer);
 if(error)return error;
 const account=s.office.accounts[zone],cost=mandates[type].cost*amount;
 s.gold-=cost;
 if(type==='provision')s.stores.grain-=amount;
 if(type==='relief')account.grain-=amount;
 if(type==='levy')account.levies-=amount;
 const job={id:++s.office.serial,type,zone,amount,officer,cost,phase:type==='provision'?'pickup':'travel',due:0};
 if(personnel.get(officer).slot===8){
  job.executor=aide(s,officer).id;
  const chief=s.npcs.find(n=>n.id===officer);
  game.assign(chief,'supervise',chief.room,[400,330],Number.MAX_SAFE_INTEGER);chief.goal=[chief.x,chief.y];
 }
 s.office.jobs.push(job);
 dispatch(game,job,job.phase==='pickup'?districts.pier:districts[zone]);
 game.log('Hüküm '+job.id+' mühürlendi. '+game.note(s.npcs.find(n=>n.id===officer)).name+' görevlendirildi: '+mandates[type].name+' · '+districts[zone].name+'.');
 return '';
}
export function revoke(game,id){
 const s=game.s,j=s.office.jobs.find(j=>j.id===id);if(!j)return;
 const a=s.office.accounts[j.zone];
 if(j.type==='provision')s.stores.grain+=j.amount;
 if(j.type==='relief')a.grain+=j.amount;
 if(j.type==='levy')a.levies+=j.amount;
 s.gold+=j.cost;s.office.jobs=s.office.jobs.filter(x=>x!==j);
 if(j.executor)game.routine(s.npcs.find(n=>n.id===j.executor));
 game.routine(s.npcs.find(n=>n.id===j.officer));game.log('Hüküm '+id+' geri alındı. Tahsisat hazineye döndü.');
}
export function tickOrders(game){
 const s=game.s;
 for(const j of [...s.office.jobs]){
  const n=s.npcs.find(n=>n.id===(j.executor??j.officer)),site=districts[j.zone];
  const target=j.phase==='pickup'?districts.pier:site;
  const [x,y]=worldPoint(target.room,target.x,target.y);
  if(Math.hypot(n.x-x,n.y-y)>6)continue;
  if(j.phase==='pickup'){j.phase='travel';dispatch(game,j,site);continue}
  if(j.phase==='travel'){j.phase='work';j.due=s.minutes+6+3*j.amount;continue}
  if(s.minutes<j.due)continue;
  const a=s.office.accounts[j.zone],k=j.amount;
  let report;
  switch(j.type){
   case 'provision':a.grain+=k;report=k+' çuval zahire ambara girdi.';break;
   case 'relief':a.served+=20*k;a.peace=Math.min(100,a.peace+4*k);s.peace=Math.min(100,s.peace+k);report=20*k+' kişiye sıcak aş dağıtıldı.';break;
   case 'guard':a.guards+=4*k;report=4*k+' muhafız nöbete yerleşti.';break;
   case 'levy':{const loss=Math.max(1,3*k-Math.floor(a.guards/4));s.gold+=120*k;a.peace=Math.max(0,a.peace-loss);report=120*k+' akçe tahsil edildi. Bölgenin huzuru '+loss+' puan düştü.';break}
  }
  if(j.executor)game.routine(s.npcs.find(n=>n.id===j.officer));
  game.routine(n);s.office.jobs=s.office.jobs.filter(x=>x!==j);
  queueReport(game,j,site,report,n);game.emit('dispatch',j.id)
 }
}

// A suggestion is recalculated from actual district accounts and available officers.
export function petition(s){
 const kitchen=s.office.accounts.kitchen,market=s.office.accounts.market;
 const requests=[
  [kitchen.grain<=2,'provision','kitchen',2,'Mutfak kilerinde '+kitchen.grain+' çuval kaldı.','porter'],
  [kitchen.grain>0&&kitchen.served<60,'relief','kitchen',1,'Aşçıbaşı, kilerden bir çuvalla 20 kişilik aş çıkarabilir.','cook'],
  [market.peace<80&&market.guards<4,'guard','market',1,'Çarşıda huzur '+market.peace+'/100. Çarşı emini nöbetçi istiyor.','guard']
 ];
 for(const [needed,type,zone,amount,reason,first] of requests){
  if(!needed||s.office.jobs.some(j=>j.type===type&&j.zone===zone))continue;
  const officer=[first,...officers].find(id=>!summary(s,type,zone,amount,id));
  if(officer)return {type,zone,amount,reason,officer};
 }
}
