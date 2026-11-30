import {worldPoint} from './geography.js?v=11';
import {rooms} from './data.js?v=11';

export const kitchens={eyup:'eyupImaret',kasimpasa:'kalafat',besiktas:'kayikhane'};
const installment=120, grant=360;
const reached=n=>n.goal&&Math.hypot(n.x-n.goal[0],n.y-n.goal[1])<4;
const day=s=>Math.floor(s.minutes/1440);
export function endow(game,zone){
 const s=game.s;
 if(!kitchens[zone]||s.gold<grant)return false;
 const f=s.foundations[zone]??={fund:0,served:0,round:null,lastDay:-1,paused:false};
 if(f.fund>0)return false;
 s.gold-=grant;f.fund+=grant;f.paused=false;
 game.log(rooms[zone].name+' sofrasına üç dağıtım için 360 akçe vakfedildi.');return true;
}
export function advanceFoundations(game){
 const s=game.s;
 for(const [zone,f] of Object.entries(s.foundations)){
  const hall=kitchens[zone];
  if(!f.round){
   if(f.paused||f.fund<installment||f.lastDay===day(s)||s.minutes%1440<360||s.minutes%1440>1140)continue;
   const n=s.npcs.find(n=>game.note(n).home===hall&&n.duty==='routine'&&game.note(n).slot<8);
   if(!n)continue;
   f.round={carrier:n.id,stage:'pickup',guests:[],portions:4};
   game.assign(n,'vakif','court',[1430,750],Number.MAX_SAFE_INTEGER);
  }
  const r=f.round,n=s.npcs.find(n=>n.id===r.carrier);
  if(!reached(n))continue;
  if(r.stage==='pickup'){
   if(s.stores.grain<1)continue;
   s.stores.grain--;f.fund-=installment;r.stage='deliver';
   game.assign(n,'vakif',zone,[665,422],Number.MAX_SAFE_INTEGER);continue;
  }
  if(r.stage==='deliver'){r.stage='serve';r.until=s.minutes+180}
  if(r.stage==='serve'){
   const point=worldPoint(zone,665,422);
   const nearby=s.npcs.filter(a=>a.duty==='routine'&&a.lastMealGrant!==day(s)&&(game.note(a).home===hall||Math.hypot(a.x-point[0],a.y-point[1])<300));
   nearby.sort((a,b)=>Math.hypot(a.x-point[0],a.y-point[1])-Math.hypot(b.x-point[0],b.y-point[1]));
   for(const guest of nearby.slice(0,Math.max(0,r.portions-r.guests.length))){
    const place=r.guests.length;r.guests.push(guest.id);
    game.assign(guest,'vakifGuest',zone,[650+place*9,431+(place%2)*6],Number.MAX_SAFE_INTEGER);
   }
   for(const id of [...r.guests]){
    const guest=s.npcs.find(a=>a.id===id);if(!reached(guest))continue;
    guest.lastMealGrant=day(s);guest.memory='Ailem için '+rooms[zone].name+' sofrasından pay aldım, hünkârım.';
    f.served++;r.portions--;r.guests=r.guests.filter(g=>g!==id);game.routine(guest);
   }
   if(!r.portions||s.minutes>=r.until){
    for(const id of r.guests)game.routine(s.npcs.find(a=>a.id===id));
    const served=4-r.portions;game.routine(n);f.lastDay=day(s);f.round=null;
    game.log(rooms[zone].name+' sofrası kapandı. Bugün '+served+' haneye aş ulaştı.');
   }
  }
 }
}
export function foundationStatus(f){
 if(!f)return 'Vakıf kurulmadı';
 if(f.round)return ({pickup:'Vekil zahireyi almaya gidiyor',deliver:'Zahire mahalleye taşınıyor',serve:'Sofrada paylar dağıtılıyor'})[f.round.stage];
 return f.paused?'Dağıtım duraklatıldı':f.fund?'Bir sonraki dağıtım bekleniyor':'Tahsisat tükendi';
}
