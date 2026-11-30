import test from 'node:test';
import assert from 'node:assert/strict';
import {Palace,fresh,restore} from '../dist/src/simulation.js?v=11';
import {enqueue,spot,mood,decide,socialize,dailySultan,petitions,level} from '../dist/src/sultan.js?v=11';
import {muster,dailyArmy,readiness,startCampaign,marchStep,choose,battleOrder,concludeCampaign,wages,income} from '../dist/src/army.js?v=11';

function advance(game,seconds,dx=0,dy=0){for(let i=0;i<seconds*20;i++)game.tick(.05,dx,dy)}
test('İhtiyaçlar zamanla azalır ve ruh hâlini belirler',()=>{
 const g=new Palace(),S=g.s.sultan,before={...S.needs};g.s.sultan.autonomy=false;advance(g,60);
 for(const k of Object.keys(before))assert.ok(S.needs[k]<before[k],k);
 assert.equal(mood(S,g.s.minutes).name,'Huzurlu');
 for(const k of Object.keys(S.needs))S.needs[k]=5;assert.equal(mood(S,g.s.minutes).name,'Perişan');
});
test('Padişah sıradaki işe yürür, yapar ve ihtiyacı dolar',()=>{
 const g=new Palace(),S=g.s.sultan;S.needs.maneviyat=20;
 assert.equal(enqueue(g,'pray','seccade'),'');advance(g,40);
 const [x,y]=spot('seccade');
 assert.equal(S.queue.length,0);assert.equal(g.s.player.room,'has');assert.ok(Math.hypot(g.s.player.x-x,g.s.player.y-y)<1);
 assert.ok(S.needs.maneviyat>55);
});
test('Elle yürümek iş sırasını iptal eder',()=>{
 const g=new Palace();enqueue(g,'dine','sofra');enqueue(g,'pray','seccade');advance(g,1);
 assert.equal(g.s.sultan.queue.length,2);advance(g,.2,1,0);assert.equal(g.s.sultan.queue.length,0);
});
test('Serbest irade acıkan padişahı sofraya götürür, yorgunluk uyuklatır',()=>{
 const g=new Palace(),S=g.s.sultan;S.needs.tokluk=20;S.idle=g.s.minutes-60;advance(g,.1);
 assert.equal(S.queue[0]?.act,'dine');assert.ok(S.queue[0].auto);
 const h=new Palace();h.s.sultan.autonomy=false;h.s.sultan.needs.dinclik=.01;advance(h,.2);
 assert.equal(h.s.sultan.queue[0].act,'doze');assert.equal(h.s.esteem,71);
});
test('Arz kararları hazineyi, huzuru ve orduyu etkiler',()=>{
 const g=new Palace(),s=g.s;s.sultan.petition=petitions.findIndex(p=>p.text.includes('Yeniçeri ağası'));
 assert.match(decide(g,0),/Onarım/);assert.equal(s.gold,12200);assert.equal(s.army.morale,76);assert.equal(s.sultan.petition,null);
});
test('Hanedanla vakit geçirmek yakınlığı artırır, ihmal azaltır ve şehzade doğabilir',()=>{
 const g=new Palace(),S=g.s.sultan;
 assert.equal(socialize(g,'hurrem','hediye'),'');assert.equal(S.kin.hurrem,48);assert.equal(g.s.gold,12320);
 assert.match(socialize(g,'hurrem','siir'),/şiir/);
 assert.match(socialize(g,'valide','oyun'),/yapılamaz/);
 S.kin.hurrem=80;g.s.minutes=480+14*1440;dailySultan(g);
 assert.ok(S.heirs.includes('mehmed'));assert.ok(S.kin.valide<72);assert.equal(socialize(g,'mehmed','oyun'),'');
});
test('Haftalık ulûfe ödenir, ödenmezse birikir ve kazan kalkar',()=>{
 const g=new Palace(),s=g.s,w=wages(s.army);
 s.minutes=7*1440;dailyArmy(g);assert.equal(s.gold,12400-w);
 s.gold=0;s.army.morale=25;s.minutes=14*1440;dailyArmy(g);
 assert.equal(s.army.arrears,w);assert.ok(s.peace<81);assert.ok(s.events.some(e=>e.text.includes('kazan kaldırdı')));
 s.gold=5000;assert.equal(muster(g,'arrears'),'');assert.equal(s.army.arrears,0);
});
test('Belgrad seferi menzil menzil yürür, kuşatma kazanılır ve fetih geliri başlar',()=>{
 const g=new Palace(),s=g.s;
 assert.ok(readiness(s,'belgrad').some(x=>x.startsWith('Erzak')));assert.ok(readiness(s,'rodos').length);
 s.army.supplies=60;assert.equal(muster(g,'timarli'),'');assert.equal(muster(g,'akinci'),'');
 assert.equal(startCampaign(g,'belgrad'),'');const k=s.army.campaign;
 for(let i=0;i<20&&k.phase==='march';i++){marchStep(g);if(k.event)assert.equal(choose(g,1),'')}
 assert.equal(k.phase,'battle');
 for(const cmd of ['bombard','bombard','bombard','bombard','bombard','assault','assault','assault','assault','assault','assault','assault'])if(!k.battle.result)battleOrder(g,cmd);
 assert.ok(['zafer','aman'].includes(k.battle.result),k.battle.result);
 const day=Math.floor(s.minutes/1440),r=concludeCampaign(g);
 assert.ok(r.won);assert.ok(Math.floor(s.minutes/1440)-day>=48);assert.deepEqual(s.army.conquests,['belgrad']);
 assert.equal(income(s),120);assert.equal(s.army.troops.akinci,0);assert.equal(s.army.campaign,null);
 assert.deepEqual(readiness(s,'rodos').filter(x=>x.includes('önce')),[]);
});
test('Eski kayıtlar yeni hayat ve ordu durumunu alır',()=>{
 const old=fresh();delete old.sultan;delete old.army;const copy=restore(JSON.stringify(old));
 assert.equal(copy.sultan.needs.tokluk,78);assert.equal(copy.army.troops.yeniceri,30);
 const g=new Palace();g.s.sultan.xp.siir=200;g.s.army.conquests=['belgrad'];const again=restore(JSON.stringify(g.s));
 assert.equal(level(again.sultan.xp.siir),5);assert.deepEqual(again.army.conquests,['belgrad']);assert.equal(again.sultan.kin.ibrahim,70);
});
