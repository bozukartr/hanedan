// A painted campaign map of the Balkans and the Aegean, and the siege or field battle at its end.
const cities={'İstanbul':[28.97,41.01],'Üsküdar':[29.1,40.95],'Edirne':[26.56,41.68],'Filibe':[24.75,42.15],'Sofya':[23.32,42.7],'Niş':[21.9,43.32],
 'Belgrad':[20.46,44.82],'Petervaradin':[19.86,45.25],'Mohaç':[18.68,45.99],'Kütahya':[29.98,39.42],'Muğla':[28.36,37.21],'Marmaris':[28.27,36.85],'Rodos':[28.05,36.3]};
const seas=[
 [[17,43.1],[18.5,42.4],[19.4,41.8],[19.4,40.5],[20,39.5],[21,37.7],[21.7,36.8],[22.5,36.4],[23.1,37.6],[24,38.2],[23,39],[22.6,40],[22.9,40.6],[24,40.9],[26,40.8],[26.3,40.1],[26.2,39.4],[26.9,38.4],[27.2,37.7],[27.6,37],[28.2,36.7],[29.6,36.2],[30.8,36.2],[30.8,35.4],[17,35.4]],
 [[29.1,41.2],[28,41.6],[27.9,42.6],[27.9,43.2],[28.6,43.9],[28.7,44.5],[29.7,45.3],[30.8,45.4],[30.8,41.1]],
 [[26.7,40.4],[27.6,40.3],[29,40.4],[29.9,40.75],[29,40.98],[28,40.97],[27,40.8]]
];
const rivers=[
 [[17.2,47.9],[18.9,47.8],[19,46.5],[18.9,45.9],[19.5,45.3],[20.4,44.85],[21.4,44.7],[22.6,44.6],[22.7,44],[24,43.7],[25.5,43.6],[27,44.1],[28,44.1],[28.6,45.2],[29.6,45.3]],
 [[20.46,44.82],[19.6,44.95],[18.4,45.1],[17.2,45.15]],
 [[26,40.85],[26.3,41.6],[25.5,42.1],[24.7,42.15],[23.6,42.35]]
];
const ranges=[[23,42.8,27,42.8],[23.8,41.6,25.4,41.6],[17.6,43.6,19.4,43.2],[28.6,37.6,30.4,37.9],[21,42.6,22.4,42.2]];
function frame(W,H){
 const lon0=17.2,lon1=30.6,lat0=35.6,lat1=46.8,k=Math.min(W/((lon1-lon0)*.76),H/(lat1-lat0)),ox=(W-(lon1-lon0)*.76*k)/2,oy=(H-(lat1-lat0)*k)/2;
 return ([lon,lat])=>[ox+(lon-lon0)*.76*k,oy+(lat1-lat)*k];
}
function path(c,pts,P){pts.forEach((p,i)=>{const [x,y]=P(p);i?c.lineTo(x,y):c.moveTo(x,y)})}
export function drawMap(c,W,H,campaign,leg,t){
 const P=frame(W-24,H-24),stages=campaign.stages,[x0,y0]=P([17.2,46.8]),[x1,y1]=P([30.6,35.6]);
 c.fillStyle='#3a1215';c.fillRect(0,0,W,H);c.save();c.translate(12,12);
 c.fillStyle='#4b171c';c.fillRect(x0-10,y0-10,x1-x0+20,y1-y0+20);c.strokeStyle='#c9a15e';c.lineWidth=1;c.strokeRect(x0-6,y0-6,x1-x0+12,y1-y0+12);
 c.beginPath();c.rect(x0,y0,x1-x0,y1-y0);c.clip();
 const g=c.createRadialGradient((x0+x1)/2,(y0+y1)/2,(y1-y0)*.2,(x0+x1)/2,(y0+y1)/2,(y1-y0)*.9);g.addColorStop(0,'#f3e7cb');g.addColorStop(1,'#d8c59d');c.fillStyle=g;c.fillRect(x0,y0,x1-x0,y1-y0);
 for(const sea of seas){c.beginPath();path(c,sea,P);c.closePath();c.fillStyle='#b8cdc6';c.fill();c.strokeStyle='#7f9c96';c.lineWidth=1.2;c.stroke()}
 c.strokeStyle='#9fb9b2';c.lineWidth=.7;for(let i=0;i<40;i++){const [x,y]=P([17.6+(i*.37)%5,36+((i*.61)%3.4)]);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+4,y-3,x+8,y);c.stroke()}
 for(const r of rivers){c.beginPath();path(c,r,P);c.strokeStyle='#7ea3a8';c.lineWidth=1.6;c.stroke()}
 c.fillStyle='#a48a60';
 for(const [a,b,e,f] of ranges)for(let i=0;i<=8;i++){const [x,y]=P([a+(e-a)*i/8,b+(f-b)*i/8]);c.beginPath();c.moveTo(x-5,y+3);c.lineTo(x,y-5);c.lineTo(x+5,y+3);c.closePath();c.fill()}
 const pts=stages.map(n=>P(cities[n]));
 c.setLineDash([5,4]);c.strokeStyle='#8d2a33aa';c.lineWidth=2;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([]);
 const at=Math.min(stages.length-1,leg),whole=Math.floor(at),frac=at-whole;
 c.strokeStyle='#8d2a33';c.lineWidth=3;c.beginPath();
 for(let i=0;i<=whole;i++){const [x,y]=pts[i];i?c.lineTo(x,y):c.moveTo(x,y)}
 let here=pts[whole];if(frac>0&&pts[whole+1]){here=[pts[whole][0]+(pts[whole+1][0]-pts[whole][0])*frac,pts[whole][1]+(pts[whole+1][1]-pts[whole][1])*frac];c.lineTo(...here)}
 c.stroke();
 c.font='600 12px Palatino,"Book Antiqua",Georgia,serif';c.textAlign='left';
 for(const [name,ll] of Object.entries(cities)){
  const [x,y]=P(ll),on=stages.includes(name),last=name===stages.at(-1);
  if(!on&&!['İstanbul','Edirne','Belgrad'].includes(name))continue;
  c.beginPath();c.arc(x,y,last?5:3.5,0,Math.PI*2);c.fillStyle=last?'#8d2a33':'#3a2a1c';c.fill();
  c.fillStyle='#3a2a1c';c.fillText(name,x+7,y+4);
 }
 const [fx,fy]=pts.at(-1);
 c.fillStyle='#6b6052';c.fillRect(fx-9,fy-20,18,10);for(const dx of [-10,-1,8])c.fillRect(fx+dx,fy-24,4,5);
 c.strokeStyle='#3a2a1c';c.lineWidth=1;c.beginPath();c.moveTo(fx,fy-24);c.lineTo(fx,fy-34);c.stroke();c.fillStyle='#c8494a';c.fillRect(fx,fy-34,8,5);
 // The horse-tail standard marks the imperial army.
 const [ax,ay]=here,sway=Math.sin(t*3)*1.5;
 c.strokeStyle='#3a2a1c';c.lineWidth=1.6;c.beginPath();c.moveTo(ax,ay);c.lineTo(ax,ay-26);c.stroke();
 c.fillStyle='#c9a15e';c.beginPath();c.arc(ax,ay-28,3,0,Math.PI*2);c.fill();
 c.fillStyle='#5b3c25';c.beginPath();c.moveTo(ax-2,ay-24);c.quadraticCurveTo(ax-6+sway,ay-14,ax-3+sway,ay-6);c.lineTo(ax+2,ay-8);c.quadraticCurveTo(ax+1,ay-16,ax+2,ay-24);c.fill();
 c.fillStyle='#8d2a33';c.beginPath();c.moveTo(ax-9,ay+4);c.lineTo(ax,ay-6);c.lineTo(ax+9,ay+4);c.closePath();c.fill();c.strokeStyle='#e6c068';c.stroke();
 c.restore();c.strokeStyle='#e6c584';c.lineWidth=2;c.strokeRect(x0+12,y0+12,x1-x0,y1-y0);
 c.save();c.translate(x1-24,y0+50);c.strokeStyle='#5b4a33';c.fillStyle='#8d2a33';c.lineWidth=1;
 for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.beginPath();c.moveTo(0,0);c.lineTo(i%2?14:24,0);c.stroke()}
 c.font='bold 11px Georgia,serif';c.textAlign='center';c.fillStyle='#5b4a33';c.fillText('K',0,-28);c.restore();
}
// Small soldiers for the battle canvas.
function janissary(c,x,y,flip=1){
 c.fillStyle='#2f4f7a';c.fillRect(x-1.6,y-6,3.2,6);c.fillStyle='#8d2a33';c.fillRect(x-1.6,y-2,3.2,1);
 c.fillStyle='#d6a57d';c.beginPath();c.arc(x,y-7.4,1.3,0,Math.PI*2);c.fill();
 c.fillStyle='#f4eee0';c.beginPath();c.moveTo(x-1.4,y-8.4);c.lineTo(x+1.4,y-8.4);c.lineTo(x-flip*3.4,y-12.6);c.closePath();c.fill();
 c.strokeStyle='#5b3c25';c.lineWidth=.6;c.beginPath();c.moveTo(x+1.8,y-1);c.lineTo(x+1.8,y-11);c.stroke();
}
function rider(c,x,y,coat,flip=1){
 c.fillStyle='#6b4a30';c.beginPath();c.ellipse(x,y-4,5,2.4,0,0,Math.PI*2);c.fill();c.fillRect(x+flip*3.5,y-7,2,3);
 c.fillRect(x-4,y-3,1,4);c.fillRect(x+3,y-3,1,4);
 c.fillStyle=coat;c.fillRect(x-1.4,y-10,2.8,5);c.fillStyle='#d6a57d';c.beginPath();c.arc(x,y-11.2,1.2,0,Math.PI*2);c.fill();
 c.fillStyle='#f4eee0';c.beginPath();c.arc(x,y-12.4,1.4,Math.PI,0);c.fill();
 c.strokeStyle='#5b3c25';c.lineWidth=.6;c.beginPath();c.moveTo(x+flip*2,y-12);c.lineTo(x+flip*7,y-17);c.stroke();
}
function knight(c,x,y){
 c.fillStyle='#4a4a52';c.beginPath();c.ellipse(x,y-4,5,2.4,0,0,Math.PI*2);c.fill();c.fillRect(x-5.5,y-7,2,3);
 c.fillStyle='#9aa0a6';c.fillRect(x-1.4,y-10,2.8,5);c.beginPath();c.arc(x,y-11.4,1.5,0,Math.PI*2);c.fill();
 c.strokeStyle='#3a3a40';c.lineWidth=.7;c.beginPath();c.moveTo(x-2,y-10);c.lineTo(x-9,y-14);c.stroke();
}
function pikeman(c,x,y){
 c.fillStyle='#7a2a2a';c.fillRect(x-1.5,y-6,3,6);c.fillStyle='#9aa0a6';c.beginPath();c.arc(x,y-7.4,1.5,0,Math.PI*2);c.fill();
 c.strokeStyle='#5b4a33';c.lineWidth=.6;c.beginPath();c.moveTo(x-1.8,y);c.lineTo(x-1.8,y-15);c.stroke();
}
function cannon(c,x,y,flash){
 c.fillStyle='#3d3a36';c.save();c.translate(x,y-4);c.rotate(-.18);c.fillRect(-2,-1.8,13,3.6);c.restore();
 c.fillStyle='#6b4a30';c.beginPath();c.arc(x+1,y-1,2.6,0,Math.PI*2);c.fill();
 if(flash){c.fillStyle='rgba(255,210,120,'+flash+')';c.beginPath();c.arc(x+14,y-7,4+flash*3,0,Math.PI*2);c.fill()}
}
function puff(c,x,y,r,a){c.fillStyle='rgba(230,226,214,'+a+')';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
// The battlefield: the sultan's tent, his ranks, and the fortress or the enemy host.
function at(c,x,y,k,draw){c.save();c.translate(x,y);c.scale(k,k);draw();c.restore()}
export function drawBattle(c,W,H,campaign,battle,army,t,anim){
 const k=Math.min(2.6,Math.max(1.25,Math.min(W/400,H/250))),horizon=H*.34;
 const sky=c.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#bccfd0');sky.addColorStop(1,'#f3ddb2');c.fillStyle=sky;c.fillRect(0,0,W,horizon+40);
 c.fillStyle='#a3a586';c.beginPath();c.moveTo(0,horizon);for(let x=0;x<=W;x+=30)c.lineTo(x,horizon-Math.sin(x*.011)*16-Math.sin(x*.029)*7);c.lineTo(W,horizon+30);c.lineTo(0,horizon+30);c.fill();
 const ground=c.createLinearGradient(0,horizon,0,H);ground.addColorStop(0,'#bdb37f');ground.addColorStop(1,'#8b8657');c.fillStyle=ground;c.fillRect(0,horizon+12,W,H);
 c.fillStyle='#a89f6c55';for(let i=0;i<60;i++){const x=(i*137)%W,y=horizon+20+((i*61)%(H-horizon-20));c.fillRect(x,y,6*k,1)}
 const cmd=battle.last,p=anim??1,swing=Math.sin(p*Math.PI),max=campaign.walls||1;
 if(campaign.river){c.fillStyle='#8fb3b0';c.beginPath();c.moveTo(W*.55,H);c.quadraticCurveTo(W*.63,H*.66,W*.6,horizon+14);c.lineTo(W*.645,horizon+14);c.quadraticCurveTo(W*.69,H*.68,W*.64,H);c.fill()}
 // Imperial tent with its gold finial and red and white stripes, and the horse-tail standard.
 at(c,W*.08,H*.5,k,()=>{
  c.fillStyle='#8d2a33';c.beginPath();c.moveTo(-26,0);c.lineTo(0,-34);c.lineTo(26,0);c.closePath();c.fill();
  c.fillStyle='#efe5cf';for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(i*9-2,0);c.lineTo(i*1.5,-30);c.lineTo(i*9+2,0);c.fill()}
  c.fillStyle='#e6c068';c.beginPath();c.arc(0,-36,3,0,Math.PI*2);c.fill();
  c.strokeStyle='#3a2a1c';c.lineWidth=1.4;c.beginPath();c.moveTo(34,6);c.lineTo(34,-46);c.stroke();c.fillStyle='#e6c068';c.beginPath();c.arc(34,-48,2.4,0,Math.PI*2);c.fill();
  c.fillStyle='#5b3c25';c.beginPath();c.moveTo(33,-42);c.quadraticCurveTo(28+Math.sin(t*3)*2,-30,31,-18);c.lineTo(35,-20);c.fill();
 });
 if(!campaign.field){
  const wx=W*.7,wy=H*.56,ww=W*.27,wh=26*k,breaks=Math.round((1-battle.walls/max)*6);
  c.fillStyle='#b4a98f';c.fillRect(wx,wy-wh,ww,wh+4);c.fillStyle='#9d927a';for(let j=wy-wh+4;j<wy+2;j+=4*k)c.fillRect(wx,j,ww,1);
  for(let i=0;i<=4;i++){const x=wx+i*ww/4-6*k;c.fillStyle='#a79c83';c.fillRect(x,wy-wh-12*k,12*k,wh+12*k+4);c.fillStyle='#7d7360';for(let j=0;j<3;j++)c.fillRect(x+j*4.5*k,wy-wh-15*k,3*k,3.5*k)}
  for(let i=0;i<breaks;i++){const x=wx+ww*(.08+i*.15),gh=wh*(.55+((i*7)%4)*.1);c.fillStyle='#5f564a';c.beginPath();c.moveTo(x,wy-wh);c.lineTo(x+3*k,wy-wh+gh);c.lineTo(x+9*k,wy-wh+gh*.8);c.lineTo(x+12*k,wy-wh);c.fill();
   c.fillStyle='#8b8170';for(let j=0;j<5;j++)c.fillRect(x-2*k+j*3*k,wy+2-(j%2)*2*k,3*k,2.4*k)}
  const men=Math.min(24,Math.ceil(battle.foe.foot));
  for(let i=0;i<men;i++)at(c,wx+6*k+i*(ww-12*k)/24,wy-wh,k,()=>{c.fillStyle='#7a2a2a';c.fillRect(-1.3,-4,2.6,4);c.fillStyle='#9aa0a6';c.beginPath();c.arc(0,-5,1.5,0,Math.PI*2);c.fill()});
  c.strokeStyle='#3a2a1c';c.lineWidth=1.2;c.beginPath();c.moveTo(wx+ww/2,wy-wh-12*k);c.lineTo(wx+ww/2,wy-wh-34*k);c.stroke();
  const knights=campaign.enemy.includes('Şövalye'),fw=14*k,fh=9*k,fy=wy-wh-34*k;c.fillStyle=knights?'#b8433a':'#c8494a';c.fillRect(wx+ww/2,fy,fw,fh);c.fillStyle='#f4eee0';
  if(knights){c.fillRect(wx+ww/2+fw*.42,fy,fw*.18,fh);c.fillRect(wx+ww/2,fy+fh*.4,fw,fh*.2)}else for(const r of [.25,.6])c.fillRect(wx+ww/2,fy+fh*r,fw,fh*.15);
  if(cmd&&cmd!=='retreat'&&p<1)for(let i=0;i<5;i++){const x=wx+8*k+i*ww/5,f=Math.max(0,Math.sin((p*3+i*.3)*Math.PI));c.fillStyle='rgba(255,200,110,'+f*.85+')';c.beginPath();c.arc(x,wy-wh-2,(2+f*3)*k*.6,0,Math.PI*2);c.fill()}
 }else{
  const rows=Math.min(24,Math.ceil(battle.foe.foot)),cols=Math.min(18,Math.ceil(battle.foe.horse));
  for(let i=0;i<rows;i++)at(c,W*.68+(i%8)*8*k,H*.62+Math.floor(i/8)*12*k,k,()=>pikeman(c,0,0));
  for(let i=0;i<cols;i++)at(c,W*.8+(i%6)*9*k-(cmd==='charge'?swing*10*k:0),H*.46+Math.floor(i/6)*11*k,k,()=>knight(c,0,0));
 }
 // The sultan's ranks: guns in front, janissaries in the centre, horsemen on the wings.
 const guns=Math.min(8,Math.ceil(army.guns/4)),target=campaign.field?[W*.74,H*.64]:[W*.78,H*.56-22*k];
 for(let i=0;i<guns;i++){
  const x=W*.27+i*15*k,y=H*.6+(i%2)*7*k,flash=cmd==='bombard'&&p<1?Math.max(0,Math.sin((p*4-i*.15)*Math.PI)):0;
  at(c,x,y,k,()=>cannon(c,0,0,flash));
  if(cmd==='bombard'&&p<1){puff(c,x+16*k+p*20*k,y-10*k-p*14*k,(4+p*8)*k*.7,.6*(1-p));
   const q=Math.min(1,p*1.6),tx=target[0]+i*6*k,ty=target[1];
   if(q<1){c.fillStyle='#2b2926';c.beginPath();c.arc(x+14*k+(tx-x-14*k)*q,y-8*k+(ty-y+8*k)*q-Math.sin(q*Math.PI)*60*k,1.8*k,0,Math.PI*2);c.fill()}
   else puff(c,tx,ty,(6+(p-.6)*20)*k*.7,.55*(1-p))}
 }
 const advance=cmd==='assault'?swing*W*.32:cmd==='retreat'?-p*W*.08:0,ranks=Math.min(48,Math.ceil(army.troops.yeniceri*1.3));
 for(let i=0;i<ranks;i++)at(c,W*.17+(i%12)*8*k+advance+(i%2)*2,H*.74+Math.floor(i/12)*9*k,k,()=>janissary(c,0,0));
 if(cmd==='assault'&&!campaign.field&&p<1){c.strokeStyle='#6b4a30';c.lineWidth=1.4*k;for(let i=0;i<3;i++){const x=W*.62+i*16*k;c.beginPath();c.moveTo(x,H*.62);c.lineTo(x+20*k*swing,H*.56-24*k);c.stroke()}}
 const horse=Math.min(20,Math.ceil((army.troops.sipahi+army.troops.timarli)/2)),dash=cmd==='charge'?swing*W*.4:0;
 for(let i=0;i<horse;i++)at(c,W*.16+(i%10)*10*k+dash,H*.5-Math.floor(i/10)*9*k,k,()=>rider(c,0,0,'#8d2a33'));
 const raiders=Math.min(14,Math.ceil(army.troops.akinci)),sweep=cmd==='raid'?swing*W*.55:0;
 for(let i=0;i<raiders;i++)at(c,W*.1+(i%7)*10*k+sweep,H*.93+Math.floor(i/7)*-8*k,k,()=>rider(c,0,0,'#5b6b3a'));
 if(cmd==='mine'&&p<1){c.setLineDash([4,4]);c.strokeStyle='rgba(60,40,20,.75)';c.lineWidth=2.4;c.beginPath();c.moveTo(W*.42,H*.86);c.lineTo(W*.42+(W*.36)*p,H*.86-p*H*.24);c.stroke();c.setLineDash([])}
 if(battle.log.at(-1)?.startsWith('Lağım ateşlendi')&&p<1)for(let i=0;i<7;i++)puff(c,W*.8+Math.cos(i)*p*30*k,H*.5-p*40*k+Math.sin(i*2)*12,(8+p*22)*k*.7,.7*(1-p));
 if(cmd==='parley'&&p<1){const x=W*.3+p*W*.36,y=H*.66;at(c,x,y,k,()=>{janissary(c,0,0);c.strokeStyle='#3a2a1c';c.lineWidth=.8;c.beginPath();c.moveTo(3,0);c.lineTo(3,-18);c.stroke();c.fillStyle='#fff';c.fillRect(3,-18,8,5)})}
 for(let i=0;i<5;i++){const sx=(t*6+i*190)%(W+100)-50;puff(c,sx,horizon+20+((i*37)%40),18*k*.6,.1)}
}
