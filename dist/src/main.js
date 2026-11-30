import {figure} from './illustration.js?v=10';
import {endow,kitchens,foundationStatus} from './foundations.js?v=10';
import {Steering} from './motion.js?v=10';
import {portrait} from './art.js?v=10';
import {attendants,callGuard,dismissGuard} from './protocol.js?v=10';
import {worldPoint,landmark,buildingAt,isOpen,locationAt} from './geography.js?v=10';
import {commission} from './estate.js?v=10';
import {parcels} from './city.js?v=10';
import {movementStick} from './touch.js?v=10';
import {departments,personnel} from './roster.js?v=10';
import {goods,trades,workStatus} from './work.js?v=10';
import {districts,mandates,officers,eligible,issue,revoke,summary,petition} from './council.js?v=10';
import {rooms,clockText,dateText,hijriText,vakitText} from './data.js?v=10';
import {Palace} from './simulation.js?v=10';
import {Renderer} from './render.js?v=10';
import {targets,usePlace,dismount,consume} from './life.js?v=10';
import {districtName} from './district.js?v=10';
import {chart,overview} from './cartography.js?v=10';
import {icons} from './icons.js?v=10';
const $=id=>document.getElementById(id),world=$('world'),dialog=$('dialog'),body=$('modalbody');
let storage;try{storage=window.localStorage}catch{}
const game=Palace.load(storage),s=game.s,renderer=new Renderer(world),keys=new Set();
const steering=new Steering(),step=1/30,previous=new Float64Array(2+s.npcs.length*2);
let remainder=0;
function capture(){
 previous[0]=s.player.x;previous[1]=s.player.y;
 for(let i=0;i<s.npcs.length;i++){previous[2+i*2]=s.npcs[i].x;previous[3+i*2]=s.npcs[i].y}
}
capture();
const stick=movementStick($('stick'));
let ceremony=true,view='',t=0,last=performance.now(),uiTime=0,saveTime=0,msgUntil=0,storageOK=true,soundContext;
const el=(tag,txt)=>{const a=document.createElement(tag);a.textContent=txt;return a};
function save(){try{game.save(storage);storageOK=true}catch{storageOK=false}}
function toast(text){$('message').textContent=text;$('message').style.display='block';msgUntil=performance.now()+3600}
// A small brass bell: the fundamental and an inharmonic overtone decay at different rates.
function beep(hz=370){if(!s.sound)return;try{soundContext??=new AudioContext();soundContext.resume().catch(()=>{});const now=soundContext.currentTime;
 for(const [ratio,level,decay] of [[1,.05,.5],[2.76,.018,.22],[5.4,.006,.1]]){const o=soundContext.createOscillator(),g=soundContext.createGain();o.type='sine';o.frequency.value=hz*ratio;g.gain.setValueAtTime(level,now);g.gain.exponentialRampToValueAtTime(.0005,now+decay);o.connect(g).connect(soundContext.destination);o.start(now);o.stop(now+decay+.02)}
}catch{}}
// Two kettledrum strokes from the palace band greet the sultan's first step out.
function drum(){if(!s.sound)return;try{soundContext??=new AudioContext();soundContext.resume().catch(()=>{});const now=soundContext.currentTime;
 for(const [at,hz] of [[0,92],[.34,74]]){const o=soundContext.createOscillator(),g=soundContext.createGain();o.type='triangle';o.frequency.setValueAtTime(hz*1.6,now+at);o.frequency.exponentialRampToValueAtTime(hz,now+at+.12);g.gain.setValueAtTime(.0001,now+at);g.gain.exponentialRampToValueAtTime(.16,now+at+.01);g.gain.exponentialRampToValueAtTime(.0005,now+at+.7);o.connect(g).connect(soundContext.destination);o.start(now+at);o.stop(now+at+.75)}
}catch{}}
function toggleSound(){s.sound=!s.sound;beep();save();menu()}
function button(title,detail,action,disabled=false){const b=el('button','');b.append(el('strong',title));if(detail)b.append(el('small',detail));b.disabled=disabled;b.onclick=()=>{beep();action()};body.append(b);return b}
function modal(id,cap,title){
 const switching=!dialog.open||view!==id;
 keys.clear();stick.reset();steering.reset();view=id;dialog.dataset.view=id;$('modalcap').textContent=cap;$('modaltitle').textContent=title;
 body.replaceChildren();if(!dialog.open)dialog.showModal();
 for(const tab of $('panelnav').children){
  if(tab.dataset.view===id)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');
 }
 if(switching){body.scrollTop=0;$('close').focus({preventScroll:true})}
}
function close(){if(dialog.open)dialog.close();capture();remainder=0;view='';world.focus({preventScroll:true})}
dialog.addEventListener('cancel',e=>{e.preventDefault();close()});$('close').onclick=close;
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
game.register('chronicle',{event(type,text){if(type==='record'){toast(text);beep(310);refresh();save()}}});
function census(selected='divan'){
 modal('census','RÛZNÂME · '+s.npcs.length+' KİŞİ','Teşkilat ve mesai');
 const picker=el('select','');picker.setAttribute('aria-label','Birim');
 for(const [id,unit] of departments){const option=el('option',unit[1]);option.value=id;picker.append(option)}
 picker.value=selected;picker.onchange=()=>census(picker.value);body.append(picker);
 const unit=departments.get(selected),staff=s.npcs.filter(n=>game.note(n).unit===selected);
 body.append(el('p',staff.length+' kişi · '+s.stores[selected+'/4']+' '+unit[4]+' hazır.'));
 const active=(s.priority[selected]??0)>s.minutes;
 button(active?'Öncelikli mesai yürürlükte':'Birime öncelik ver',active?'Kalan süre '+Math.ceil(s.priority[selected]-s.minutes)+' dakika':'180 akçe · Altı saat boyunca işler %50 daha hızlı ilerler.',()=>{
  s.gold-=180;s.priority[selected]=s.minutes+360;game.log(unit[1]+' için öncelikli mesai buyuruldu.');census(selected)
 },active||s.gold<180);
 button('Bir saat geçir','Tüm birimlerin mesaisi sürer.',()=>advanceClock(60,()=>census(selected)));
 const search=el('input','');search.type='search';search.placeholder='281 kişi içinde ad veya görev ara';search.setAttribute('aria-label','Tüm teşkilatta ara');search.className='directory-search';body.append(search);
 const list=el('div','');body.append(list);
 function showPeople(){
  const q=search.value.trim().toLocaleLowerCase('tr');list.replaceChildren();
  const matches=q?s.npcs.filter(n=>{const d=game.note(n);return [d.name,d.role,departments.get(d.unit)[1]].some(v=>v.toLocaleLowerCase('tr').includes(q))}):staff;
  if(!matches.length){list.append(el('p','Eşleşen kişi bulunamadı.'));return}
  for(const n of matches.slice().sort((a,b)=>(game.note(b).slot??10)-(game.note(a).slot??10))){
   const d=game.note(n),boss=personnel.get(d.boss),row=el('article','');row.className='person-row';
   row.append(el('strong',d.name+' · '+d.role),el('span',departments.get(d.unit)[1]+' · '+d.rank),
    el('span','Amiri: '+(boss?boss.name+' ('+boss.role+')':'Padişah')),
    el('span',rooms[n.room].name+' · '+workStatus(n,s)+' · '+n.work.cycles+' iş tamamlandı'));list.append(row);
  }
 }
 search.oninput=showPeople;showPeople();

}
function newReport(){
 const received=new Set(s.household.reports.filter(r=>r.stage==='delivered').map(r=>r.number));
 return ()=>s.household.reports.some(r=>r.stage==='delivered'&&!received.has(r.number));
}
function advanceClock(minutes,done,stop=()=>false){
 const start=s.minutes,end=start+minutes;
 game.motion=[];game.target=null;
 modal('waiting','RÛZNÂME','Vakit geçiyor');
 const progress=el('progress','');progress.max=minutes;progress.value=0;progress.setAttribute('aria-label','Geçen oyun dakikası');body.append(progress);
 function finish(){save();refresh();done()}
 button('Beklemeyi bitir','Şimdiye kadar yapılan işler kaydedilir.',finish);
 function stepClock(){
  if(!progress.isConnected||!dialog.open||view!=='waiting')return;
  const slice=performance.now()+7;
  while(s.minutes<end&&!stop()&&performance.now()<slice)game.tick(.25);
  progress.value=s.minutes-start;
  if(s.minutes>=end||stop())finish();else requestAnimationFrame(stepClock);
 }
 requestAnimationFrame(stepClock);
}
function decrees(type='provision',zone='kitchen',officer='porter',amount=1){
 modal('orders','DİVAN-I HÜMAYUN','Hüküm ver');
 button('Mahalle sofraları','Vakıf kur veya devam eden dağıtımı izle.',foundations);
 const appeal=petition(s);
 if(appeal)button('Divana gelen arz',appeal.reason,()=>{decrees(appeal.type,appeal.zone,appeal.officer,appeal.amount);body.querySelector('.primary').focus()}).classList.add('appeal');
 const fields=el('div','');fields.className='fields';body.append(fields);
 function field(label,options,value){
  const wrap=el('label',label),select=el('select','');
  for(const [id,name] of options){const opt=el('option',name);opt.value=id;select.append(opt)}
  select.setAttribute('aria-label',label);select.value=value;wrap.append(select);fields.append(wrap);return select;
 }
 const action=field('Hüküm',Object.entries(mandates).map(([id,v])=>[id,v.name]),type);
 const region=field('Bölge',Object.entries(districts).map(([id,v])=>[id,v.name]),zone);
 const available=officers.filter(id=>eligible(id,type));
 if(!available.includes(officer))officer=available[0];
 const agent=field('Vekil',available.map(id=>[id,personnel.get(id).role+' · '+personnel.get(id).name]),officer);
 const qty=field('Miktar',Array.from({length:8},(_,i)=>[i+1,String(i+1)]),amount);
 const a=s.office.accounts[zone],rule=mandates[type],error=summary(s,type,zone,amount,officer);
 body.append(el('p',rule.help),el('p','Bölgede '+a.grain+' çuval zahire, '+a.guards+' muhafız, '+a.levies+' vergi payı · Huzur '+a.peace+'/100 · '+a.served+' kişiye aş dağıtıldı.'));
 for(const [index,sel] of [action,region,agent,qty].entries())sel.onchange=()=>{
  decrees(action.value,region.value,agent.value,Number(qty.value));
  body.querySelectorAll('.fields select')[index].focus({preventScroll:true});
 };
 button('Mühürle · '+(rule.cost*amount)+' akçe',error||amount+' '+rule.unit,()=>{if(!issue(game,type,zone,amount,officer)){s.player.signalUntil=s.minutes+2;save();close()}else decrees(type,zone,officer,amount)},!!error).classList.add('primary');
 for(const j of s.office.jobs){
  const name=game.note(s.npcs.find(n=>n.id===j.officer)).name;
  const row=el('article','');row.className='entry';
  row.append(el('strong',mandates[j.type].name+' · '+districts[j.zone].name),
   el('span',name+' · '+({pickup:'Ambara gidiyor',travel:'Yolda',work:'İcra ediliyor'}[j.phase])+(j.executor?' · '+personnel.get(j.executor).name:'')));
  body.append(row);
  row.append(button('Hükmü geri al','№ '+j.id,()=>{revoke(game,j.id);decrees()}));

 }
 if(s.office.jobs.length||s.household.reports.some(r=>r.stage!=='delivered'))button('Sonraki arza kadar bekle','En çok dört oyun saati geçir.',()=>advanceClock(240,()=>decrees(type,zone,officer,amount),newReport()));
 if(s.events.length>1)body.append(el('p',s.events.at(-1).text));
 button('Mesai defteri','Saray, iskele ve çarşıdaki herkesin işi',census);
 button('Divanı topla','Sadrazam, kapıcıbaşı ve kâtip Kubbealtı’na gelir.',()=>{game.order('council');close()},game.active('council')||s.office.jobs.some(j=>['vizier','lala','scribe'].includes(j.officer)));
}
function retinue(){
 const staff=attendants(s);modal('retinue','SARAY HİZMETİ','Maiyet');
 button('Muhafız çağır',staff.length+' kişi maiyette · En yakın müsait muhafızlar gelir.',()=>{const n=callGuard(game);close();if(!n)toast('Çağrılabilecek müsait muhafız yok.')},staff.length>=3).classList.add('primary');
 for(const [key,name,detail] of [['close','Yakın nizam','Muhafızlar iki yanında yürür.'],['procession','Alay nizamı','Maiyet daha geniş aralıkla saf tutar.']]){
  const selected=s.household.formation===key;
  button(name+(selected?' · Seçili':''),detail,()=>{s.household.formation=key;s.player.signalUntil=s.minutes+2;save();close()});
 }
 for(const n of staff){const row=el('article','');row.className='entry';row.append(el('strong',game.note(n).name),el('span',game.note(n).role+' · '+rooms[n.room].name));body.append(row)}
 if(staff.length)button('Maiyeti görevlerine gönder','',()=>{dismissGuard(game);close()});
}
function reports(){
 modal('reports','DİVAN-I HÜMAYUN','Hükümlerin seyri');
 for(const job of s.office.jobs){const row=el('article','');row.className='entry';row.append(el('strong','Hüküm '+job.id+' · '+mandates[job.type].name),el('span',game.note(s.npcs.find(n=>n.id===(job.executor??job.officer))).name+' · '+districts[job.zone].name));body.append(row)}
 for(const r of [...s.household.reports].reverse()){
  const row=el('article','');row.className='entry';
  const carrier=personnel.get(r.courier)?.name??'Posta görevlisi';
  row.append(el('strong','Hüküm '+r.number+' · '+r.zone),el('span',r.stage==='delivered'?r.result:r.stage==='collect'?carrier+' sonucu almaya gidiyor.':carrier+' huzura geliyor.'));body.append(row);
  if(r.stage==='delivered')r.read=true;
 }
 if(s.office.jobs.length||s.household.reports.some(r=>r.stage!=='delivered'))button('Sonraki arza kadar bekle','En çok dört oyun saati.',()=>advanceClock(240,()=>reports(),newReport()));
 save();refresh();
}
function codex(){modal('log','SARAY DEFTERİ','Vekayinâme');for(const a of s.events.slice().reverse()){const row=el('div','');row.className='entry';row.append(el('time',dateText(a.time)+' · '+clockText(a.time)),el('span',a.text));body.append(row)}}
function navigateTo(x,y,target){steering.reset();if(!game.moveTo(x,y,target)){toast('Bu nokta kapalı. Yakınında açık bir yer seç.');return false}return true}
function guide(id,parcel){
 const p=parcels[parcel],where=p?worldPoint(p.room,p.x+24,p.y+12):landmark(id);
 if(navigateTo(...where,p?{kind:'estate',id:parcel}:null)){game.pin={x:where[0],y:where[1]};close()}
}
function estates(){
 modal('estate','MÜLK DEFTERİ','Emlak ve imar');
 for(const [id,p] of Object.entries(parcels))button(p.name,rooms[p.room].name+' · '+(s.estate[id]?.status==='owned'?'Mülkün':s.estate[id]?'İnşa ediliyor':p.price+' akçe'),()=>estate(id));
}
function estate(id){
 const p=parcels[id],job=s.estate[id];modal('estate',rooms[p.room].name,p.name);
 if(job?.status==='owned'&&p.build)body.append(el('p',rooms[id].name));
 if(!job)button(p.build?(p.kind==='mosque'?'Mahalle camii yaptır':'Sahil yalısı yaptır'):'Mülkü satın al',p.price+' akçe'+(p.build?' · Yapı kalfası ve duvar ustası sahaya gider.':''),()=>{
  const error=commission(game,id);estate(id);if(error)body.append(el('p',error))
 },s.gold<p.price);
 else if(job.status==='building'){
  body.append(el('p',job.progress?'İnşaat ilerliyor · %'+Math.floor(job.progress/1.2):'Yapı kalfası ve usta arsaya gidiyor.'));
  button('İnşaatı bekle','En çok altı oyun saati geçir.',()=>advanceClock(360,()=>estate(id),()=>job.status!=='building'));
 }else body.append(el('p','Mülk kaydı tamamlandı. Yapıyı ziyaret edebilirsin.'));
 button('Yerinde gör',rooms[p.room].name,()=>guide(job?.status==='owned'?id:p.room,job?.status==='owned'?undefined:id));
 button('Mülk defterine dön','',estates);
}
function atlas(){
 modal('map','İSTANBUL','Şehir haritası');
 const map=el('canvas','');map.className='atlas';map.setAttribute('aria-label','İstanbul haritası üzerinde hedef seç');body.append(map);
 const {draw,change,focus}=overview(map,game,(x,y)=>{select.value='';mark(x,y,rooms[locationAt(x,y,s)].name)});
 const bar=el('div','');bar.className='maptools';body.append(bar);
 for(const [label,action] of [['−',()=>change(.5)],['+',()=>change(2)],['Konumum',()=>focus(s.player.x,s.player.y)]]){
  const key=el('button',label);key.setAttribute('aria-label',label==='+'?'Yakınlaştır':label==='−'?'Uzaklaştır':label);key.onclick=action;bar.append(key);
 }
 const note=el('p','Haritada bir yere dokun veya listeden bir hedef seç.');body.append(note);
 const select=el('select','');select.setAttribute('aria-label','Harita hedefi');
 const empty=el('option','Hedef seç…');empty.value='';select.append(empty);
 for(const [id,r] of Object.entries(rooms)){
  const option=el('option',r.name);option.value=id;option.disabled=!isOpen(id,s);select.append(option);
 }
 body.append(select);
 const go=button('Buraya git','Yön vererek rotadan ayrılabilirsin.',()=>{
  if(game.pin&&navigateTo(game.pin.x,game.pin.y))close();
 },!game.pin);
 function mark(x,y,name){game.pin={x,y};draw();go.disabled=false;note.textContent='Hedef · '+name}
 select.onchange=()=>{if(select.value){const pt=landmark(select.value);focus(...pt);mark(...pt,rooms[select.value].name)}};
 if(game.pin)note.textContent='Hedef · '+rooms[locationAt(game.pin.x,game.pin.y,s)].name;
 button('Emlak ve imar','Evler, yalılar ve arsalar',estates);
}
function bag(){
 modal('bag','SULTAN SÜLEYMAN','Heybe');
 const l=s.life;body.append(el('p','Dayanıklılık '+Math.round(l.stamina)+'/100 · Su '+Math.round(l.thirst)+'/100'));
 button('Ekmek · '+l.bread,'Ye · Dayanıklılık kazan',()=>{consume(game,'bread');bag()},!l.bread||l.stamina>=100);
 button('Matara · '+l.water+'/3','Su iç',()=>{consume(game,'water');bag()},!l.water||l.thirst>=100);

}
function foundations(selected='eyup'){
 modal('foundations','VAKFİYE','Mahalle sofraları');
 const picker=el('select','');picker.setAttribute('aria-label','Vakıf mahallesi');
 for(const key of Object.keys(kitchens)){const option=el('option',rooms[key].name);option.value=key;picker.append(option)}
 picker.value=selected;picker.onchange=()=>foundations(picker.value);body.append(picker);
 const f=s.foundations[selected],round=f?.round;
 body.append(el('p',foundationStatus(f)),el('p',(f?.served??0)+' haneye pay ulaştı · Vakıf kasası '+(f?.fund??0)+' akçe'));
 if(round)body.append(el('p',personnel.get(round.carrier).name+' dağıtımdan sorumlu.'));
 button(f?'Tahsisatı yenile':'Sofra kurdur','360 akçe · Üç dağıtım. Vekil her dağıtım için iskeleden bir çuval zahire alır, mahallede dört haneye pay verir.',()=>{
  if(endow(game,selected))foundations(selected)
 },s.gold<360||f?.fund>0).classList.add('primary');
 if(f){button(f.paused?'Dağıtımı sürdür':'Sonraki dağıtımı durdur',round?'Başlayan dağıtım tamamlanır.':'',()=>{f.paused=!f.paused;save();foundations(selected)});
 button('Bir saat geçir','Vekiller ve mahalleli işlerine devam eder.',()=>advanceClock(60,()=>foundations(selected)))}
 button('Sofranın yerini göster',rooms[selected].name,()=>{atlas();const picker=body.querySelector('select');picker.value=selected;picker.onchange()});
}
function wheel(){
 modal('wheel','SULTAN SÜLEYMAN','Buyruk');
 const commands=[['Hüküm','F','scroll',decrees],['Vakıflar','V','leaf',foundations],['Maiyet','G','people',retinue],['Teşkilat','T','crown',census],['Harita','M','map',atlas],['Defter','J','book',codex]];
 for(const [i,[name,key,icon,fn]] of commands.entries()){
  const b=button(name,'',fn),symbol=el('i','');symbol.dataset.icon=icon;b.prepend(symbol);b.append(el('kbd',key));
  const angle=i*Math.PI/3-Math.PI/2;b.style.left=(50+34*Math.cos(angle))+'%';b.style.top=(50+34*Math.sin(angle))+'%';
 }
 const face=el('canvas','');face.width=100;face.height=110;face.className='seal-portrait';body.append(face);
 portrait(face.getContext('2d'),'#822f39',true);icons(body);
}
function menu(){
 modal('menu','HANEDAN','Oyun duraklatıldı');
 const stats=el('div','');stats.className='stats';
 for(const [label,value] of [['Hazine',s.gold.toLocaleString('tr-TR')],['İtibar',s.esteem],['Huzur',s.peace]]){const tile=el('div','');tile.append(el('b',String(value)),el('span',label));stats.append(tile)}
 body.append(stats,el('p',hijriText(s.minutes)+' · '+dateText(s.minutes)+' · '+vakitText(s.minutes)+' · '+(storageOK?'Otomatik kayıt açık':'Kayıt kapalı')));
 button('Oyuna dön','Esc',close);button('Teşkilat','T',census);button('Hükümlerin seyri','Padişaha sunulan arzlar',reports);button('Vekayinâme','J',codex);button('Heybe','I',bag);button('Saray erkânı','Bu bölgedeki görevliler',()=>{
 modal('people','SARAY','Bölgedeki görevliler');
 const present=s.npcs.filter(n=>n.room===s.player.room);if(!present.length)body.append(el('p','Burada görevli yok.'));
 for(const n of present)button(game.note(n).name,game.note(n).role,()=>{close();walkToNPC(n)})
 });
 button('Ses · '+(s.sound?'Açık':'Kapalı'),'',toggleSound);button('Kontroller','',help)
}
function help(){modal('help','OYUN KONTROLLERİ','Sarayda dolaş');
 for(const a of ['WASD veya yön tuşlarıyla yürü. Shift ile koş. Dokunmatik ekranda çubuğu sürükleyerek yürü, kenarına çekerek koş. Zemine dokunarak da yürüyebilirsin.','Açık kapılardan yürüyerek gir. E ile yakındaki kişi, at veya tezgâhla etkileş. R ile attan in.','F hüküm, G maiyet, T teşkilat, I heybe, M harita, J vekayinâme. Oyun alanında Tab hızlı menüyü açar.','Doğuda çarşı, güneydoğuda iskele var. Haritada bu yerleri işaretleyebilirsin.','Boşluk veya Esc oyunu duraklatır.'])body.append(el('p',a))}
function talk(n){
 const d=game.note(n);modal('talk',d.role.toLocaleUpperCase('tr'),d.name);
 const badge=el('canvas','');badge.width=102;badge.height=112;badge.className='character-study';badge.setAttribute('aria-label',d.name);body.append(badge);
 const ink=badge.getContext('2d');ink.fillStyle='#d6c6a1';ink.fillRect(0,0,102,112);ink.scale(2.25,2.25);
 figure(ink,22,45,1,false,0,['kapi','ocak'].includes(d.unit)?'guard':d.role,'',Math.PI,d.character);
 const tasks={escort:'Emriniz üzere yanınızdayım, hünkârım.',meal:'İmaret sofrasını meydana kuruyorum, hünkârım.',watch:'Kapılarda devriyedeyim, hünkârım.',plant:'Gül tarhlarının bakımındayım, hünkârım.',council:'Divan için Kubbealtı’nda toplanıyoruz, hünkârım.'};
 body.append(el('p','“'+(tasks[n.duty]||n.memory||d.line)+'”'),el('small',d.rank+' · '+d.character.name));
 body.append(el('p',workStatus(n,s)+' · '+n.work.cycles+' iş tamamlandı.'));
 if(officers.includes(n.id))button('Vazife tevdi et','Bu görevliye hüküm yaz.',()=>decrees(Object.keys(mandates).find(type=>eligible(n.id,type)),'kitchen',n.id));
 button('Ahvali sor','Kendi ağzından dinle.',()=>{body.querySelector('p').textContent='“'+(n.memory||d.character.line)+'”'});

 button(n.duty==='escort'?'Görevine gönder':'Maiyete al',n.duty==='escort'?'Günlük işine döner.':'Sarayda sana refakat eder.',()=>{game.escort(n);close()},['mandate','supervise','construction','courier','vakif','vakifGuest'].includes(n.duty));
 button('İhsanda bulun','40 akçe · İtibar +1 · Günde bir kez',()=>{s.gold-=40;n.memory='Bana verdiğiniz kırk akçelik ihsanı unutmadım, hünkârım.';s.esteem=Math.min(100,s.esteem+1);s.lastGrant=Math.floor(s.minutes/1440);game.log(d.name+' için 40 akçe ihsan buyuruldu.');close()},s.gold<40||s.lastGrant===Math.floor(s.minutes/1440))
}
function perform(obj){if(obj?.kind==='npc')talk(obj.item);else if(obj?.kind==='estate')estate(obj.id);
 else if(obj?.kind==='place'){if(obj.item.id==='gather'){gather();return}if(obj.item.id.startsWith('estate-')){estate(obj.item.id.slice(7));return}if(['sack','oven'].includes(obj.item.id)){decrees(obj.item.id==='sack'?'provision':'relief','kitchen',obj.item.id==='sack'?'porter':'cook');return}const result=usePlace(game,obj.item.id);if(result)toast(result)}
 else toast('Yakındaki bir görevliye veya tezgâha yaklaş.')}
function gather(){
 const p=s.player;modal('gather','ŞEHİR HAYATI',p.room==='tahtakale'?'Şerbetçi tezgâhı':rooms[p.room].name);
 const near=s.npcs.filter(n=>n.room===p.room&&Math.hypot(n.x-p.x,n.y-p.y)<250).slice(0,8);
 if(!near.length)body.append(el('p','Şu an çevrede sohbet eden kimse yok.'));
 for(const n of near)button(game.note(n).name,workStatus(n,s),()=>talk(n));
 button('Burada yarım saat geçir','Mahallelinin mesaisi ve ziyaretleri sürer.',()=>advanceClock(30,()=>gather()));
}
function act(){perform(game.nearby())}
function walkToNPC(n){
 if(Math.hypot(n.x-s.player.x,n.y-s.player.y)<=34){talk(n);return}
 navigateTo(n.x,n.y,{kind:'npc',item:n})
}
// The dial shows the sun or the crescent over a palace skyline.
let skyDrawn=-1;
function drawSky(){
 const slot=Math.floor(s.minutes/5);if(slot===skyDrawn)return;skyDrawn=slot;
 const c=$('sky').getContext('2d'),h=s.minutes/60%24,day=h>=6.5&&h<19,dusk=!day&&(h>=5&&h<6.5||h>=19&&h<20.5);
 c.clearRect(0,0,72,72);c.save();c.beginPath();c.arc(36,36,36,0,Math.PI*2);c.clip();
 const g=c.createLinearGradient(0,0,0,72);
 for(const [at,col] of day?[[0,'#78adc0'],[1,'#f4e0b2']]:dusk?[[0,'#373a6c'],[1,'#ea9a5f']]:[[0,'#0e1a31'],[1,'#27345a']])g.addColorStop(at,col);
 c.fillStyle=g;c.fillRect(0,0,72,72);
 if(h>=5.5&&h<20){
  const a=Math.PI*(1-(h-5.5)/14.5),x=36+Math.cos(a)*25,y=54-Math.sin(a)*34,sun=c.createRadialGradient(x,y,1,x,y,12);
  sun.addColorStop(0,'#fff6d0');sun.addColorStop(.45,'#f6cf6c');sun.addColorStop(1,'#f6cf6c00');c.fillStyle=sun;c.fillRect(x-12,y-12,24,24);
 }else{
  const a=Math.PI*(1-((h+4)%24)/9.5),x=36+Math.cos(a)*24,y=50-Math.sin(a)*26;
  c.fillStyle='#f6e7bd';c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.fill();c.fillStyle='#16233f';c.beginPath();c.arc(x+3.6,y-2,7,0,Math.PI*2);c.fill();
  c.fillStyle='#f6e7bd';for(const [sx,sy] of [[18,20],[52,16],[44,30]])c.fillRect(sx,sy,1.6,1.6);
 }
 c.fillStyle='#3a1215';c.beginPath();c.moveTo(0,72);c.lineTo(0,58);c.lineTo(24,58);c.arc(36,58,12,Math.PI,0);c.lineTo(72,58);c.lineTo(72,72);c.fill();
 for(const x of [16,55]){c.fillRect(x,38,3.4,22);c.beginPath();c.moveTo(x-.6,38);c.lineTo(x+1.7,29);c.lineTo(x+4,38);c.fill()}
 c.fillRect(35.2,42,1.6,5);c.restore();
}
// A large inscription announces each district the first time the sultan settles in it.
let shownArea='',pendingArea='',pendingSince=0;
function herald(cap,name){const h=$('herald');h.firstChild.textContent=cap;h.lastChild.textContent=name;h.classList.remove('show');void h.offsetWidth;h.classList.add('show');shownArea=name}
function refresh(){
 const p=s.player,l=s.life;
 const territory=(['court','kitchen','council','arz','has','enderun','garden','icHazine'].includes(p.room)&&p.x<815?'Topkapı Sarayı':p.room==='strait'?'Boğaziçi':'İstanbul').toLocaleUpperCase('tr');
 const area=p.room==='court'?districtName(p.x,p.y):rooms[p.room].name;
 $('territory').textContent=territory;$('area').textContent=area;
 if(!ceremony&&area!==shownArea){if(area!==pendingArea){pendingArea=area;pendingSince=performance.now()}else if(performance.now()-pendingSince>900)herald(territory,area)}
 $('vakit').textContent=vakitText(s.minutes);$('hijri').textContent=hijriText(s.minutes);$('miladi').textContent=' · '+dateText(s.minutes);$('time').textContent=clockText(s.minutes);drawSky();
 $('gold').textContent=s.gold.toLocaleString('tr-TR')+' akçe';
 $('esteem').textContent=s.esteem;$('esteemBar').style.width=s.esteem+'%';$('peace').textContent=s.peace;$('peaceBar').style.width=s.peace+'%';
 $('stamina').value=l.stamina;$('thirst').value=l.thirst;$('ride').hidden=!l.mounted;
 const unread=s.household.reports.filter(r=>r.stage==='delivered'&&!r.read).length;
 const courier=s.household.reports.find(r=>r.stage!=='delivered'),job=s.office.jobs[0];
 $('dispatch').hidden=!unread&&!courier&&!job;
 $('dispatchText').textContent=unread?unread+' yeni arz':courier?'Hüküm '+courier.number+' · Ulak yolda':job?'Hüküm '+job.id+' · '+({pickup:'Tedarikte',travel:'Görevli yolda',work:'İcra ediliyor'}[job.phase]):'';
 $('count').hidden=!s.office.jobs.length;$('count').textContent=s.office.jobs.length;
 const a=game.nearby();$('prompt').textContent=a?(a.kind==='npc'?'Konuş · '+game.note(a.item).name:a.item.label):'Etkileş';
 $('interact').hidden=!a;
 chart($('radar').getContext('2d'),game,p.x,p.y,.28)
}
$('seal').onclick=wheel;$('menu').onclick=menu;$('interact').onclick=act;$('mapkey').onclick=atlas;$('dispatch').onclick=reports;$('ride').onclick=()=>dismount(game);
const pages={foundations,orders:decrees,census,map:atlas,log:codex,bag};
for(const tab of $('panelnav').children)tab.onclick=()=>pages[tab.dataset.view]();
world.addEventListener('pointerdown',e=>{world.focus({preventScroll:true});
 const [x,y]=renderer.project(e.clientX,e.clientY);
 const obj=targets(s).find(a=>Math.abs(a.x-x)<14&&y>=a.y-(a.id==='horse'?38:13)&&y<a.y+8);
 if(obj){const item={kind:'place',item:obj};if(Math.hypot(obj.x-s.player.x,obj.y-s.player.y)<34)perform(item);else navigateTo(obj.x,obj.y,item);return}
 const n=s.npcs.find(n=>(!buildingAt(n.x,n.y,s)||n.room===s.player.room)&&Math.abs(n.x-x)<11&&y>=n.y-36&&y<n.y+5);if(n){walkToNPC(n);return}
 navigateTo(x,y)
});
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||ceremony)return;const k=e.key.toLowerCase();
 if(dialog.open){if(view==='wheel'){const fn={m:atlas,f:decrees,v:foundations,g:retinue,t:census,i:bag,j:codex,tab:close}[k];if(fn){e.preventDefault();fn()}}return}
 if(k==='tab'&&document.activeElement!==world)return;
 if((k===' '||k==='enter')&&e.target.closest?.('button'))return;
 if(k==='tab')e.preventDefault();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
 keys.add(k);if(e.repeat)return;const fn={e:act,f:decrees,v:foundations,g:retinue,t:census,m:atlas,j:codex,'?':help,' ':menu,escape:menu,tab:wheel,i:bag,r:()=>dismount(game)}[k];if(fn)fn()});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();stick.reset()});window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{keys.clear();stick.reset();steering.reset();last=performance.now();if(document.hidden)save()});
function frame(now){
 const dt=Math.min(.25,Math.max(0,(now-last)/1000));last=now;
 if(!dialog.open&&!ceremony&&!document.hidden){t+=dt;remainder+=dt;
 const on=(...input)=>input.some(k=>keys.has(k))?1:0;
 while(remainder>=step){
  capture();
  const speed=steering.step(on('d','arrowright')-on('a','arrowleft')+stick.x,on('s','arrowdown')-on('w','arrowup')+stick.y,step);
  game.tick(step,steering.x,steering.y,keys.has('shift')||stick.run,speed);remainder-=step;
 }
 if(game.target&&!game.motion.length){const target=game.target;game.target=null;
 if(target.kind==='npc'){if(Math.hypot(target.item.x-s.player.x,target.item.y-s.player.y)<=34)talk(target.item);else walkToNPC(target.item)}
 else perform(target)}
 }
 if(!dialog.open||!renderer.viewWidth)renderer.render(game,t,dt,remainder/step,previous);if(now>uiTime){refresh();uiTime=now+230}if(now>msgUntil)$('message').style.display='none';if(now>saveTime){save();saveTime=now+5000}requestAnimationFrame(frame);
}
function accession(){
 const returning=s.minutes>490;
 $('accdate').textContent=(hijriText(s.minutes)+' · '+dateText(s.minutes)).toLocaleUpperCase('tr');
 $('acctitle').textContent=returning?'Hoş geldiniz, hünkârım':'Cülûs-ı Hümâyun';
 $('acctext').textContent=returning?'Saltanatın sürüyor. Hazinede '+s.gold.toLocaleString('tr-TR')+' akçe var. İtibarın '+s.esteem+', şehrin huzuru '+s.peace+'. Saray halkı buyruğunu bekliyor.'
  :'Yavuz Sultan Selim Han’ın vefatının ardından Sultan Süleyman bu sabah Topkapı Sarayı’nda tahta çıktı. Vezirler, ağalar ve saray halkı biat etti. Devletin dizgini artık senin elinde.';
 $('begin').textContent=returning?'Saltanata devam et':'Saltanata başla';
 $('begin').onclick=()=>{ceremony=false;$('accession').classList.add('gone');last=performance.now();drum();world.focus({preventScroll:true});
  herald($('territory').textContent,$('area').textContent)};
 $('begin').focus({preventScroll:true});
}
icons();refresh();accession();requestAnimationFrame(frame);
