import test from 'node:test';
import assert from 'node:assert/strict';
import {Palace,restore} from '../dist/src/simulation.js?v=10';
import {kitchens,endow} from '../dist/src/foundations.js?v=10';
import {Steering} from '../dist/src/motion.js?v=10';

test('Vakıf tahsisatı, taşıma, kayıt ve aynı gün ikinci hizmet sınırı',()=>{
 let game=new Palace();
 const old=JSON.parse(JSON.stringify(game.s));delete old.foundations;
 assert.deepEqual(restore(JSON.stringify(old)).foundations,{});
 for(const hall of Object.values(kitchens))assert.ok(game.s.npcs.some(n=>game.note(n).home===hall));
 const purse=game.s.gold;
 assert.ok(endow(game,'eyup'));assert.equal(endow(game,'eyup'),false);
 assert.equal(game.s.gold,purse-360);
 function until(condition){for(let i=0;i<3000&&!condition();i++)game.tick(.25);assert.ok(condition())}
 until(()=>game.s.foundations.eyup.round?.stage==='deliver');
 const carrier=game.s.foundations.eyup.round.carrier;
 game=new Palace(restore(JSON.stringify(game.s)));
 assert.equal(game.s.foundations.eyup.round.carrier,carrier);
 until(()=>game.s.foundations.eyup.round===null);
 const f=game.s.foundations.eyup;
 assert.equal(f.served,4);assert.equal(f.fund,240);
 assert.equal(game.s.npcs.filter(n=>n.memory?.includes('sofrasından')).length,4);
 for(let i=0;i<20;i++)game.tick(.25);
 assert.equal(f.round,null);
 f.paused=true;game.s.minutes+=1440;game.tick(.25);assert.equal(f.round,null);
 f.paused=false;game.tick(.25);assert.ok(f.round);
});
test('Kısa ve uzun kareler aynı hızlanmayı verir, çapraz giriş sınırlandırılır',()=>{
 const a=new Steering(),b=new Steering();
 a.step(1,1,.1);for(let i=0;i<10;i++)b.step(1,1,.01);
 assert.ok(Math.abs(a.x-b.x)<1e-10);assert.ok(Math.hypot(a.x,a.y)<1);
 assert.ok(a.x>0&&a.x===a.y);
 for(let i=0;i<30;i++)a.step(0,0,.02);assert.equal(a.x,0);
});
