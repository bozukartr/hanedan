// Furnished private chambers, the sultan's daily postures and the small life of the palace grounds.
import {figure,royal} from './illustration.js?v=11';
import {seed,stone} from './art.js?v=11';

function box(c,x,y,w,h,fill,line){c.fillStyle=fill;c.fillRect(x,y,w,h);if(line){c.strokeStyle=line;c.lineWidth=.5;c.strokeRect(x+.25,y+.25,w-.5,h-.5)}}
function disc(c,x,y,rx,ry,fill,line,width=.5){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}}
function shape(c,points,fill,line){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(line){c.strokeStyle=line;c.lineWidth=.5;c.stroke()}}
// İznik tiles along the back wall: white ground, cobalt and turquoise flowers, a red bole dot.
function tiles(c,x,y,w,h){
 box(c,x,y,w,h,'#eef1ee','#9fb3b8');
 for(let i=x+3;i<x+w-2;i+=7){
  disc(c,i,y+h/2,2.2,2.2,'#2f5f8f');disc(c,i,y+h/2,1,1,'#eef1ee');disc(c,i+3.5,y+2,1,1,'#3f9a92');disc(c,i+3.5,y+h-2,.8,.8,'#b8433a');
 }
 box(c,x,y+h-1,w,1,'#2f5f8f');
}
function rug(c,x,y,w,h,ground='#8d2a33',border='#d8b46a'){
 box(c,x,y,w,h,border);box(c,x+1.5,y+1.5,w-3,h-3,ground);
 c.strokeStyle='#f0d9a066';c.lineWidth=.5;c.strokeRect(x+3,y+3,w-6,h-6);
 shape(c,[[x+w/2,y+h*.2],[x+w*.72,y+h/2],[x+w/2,y+h*.8],[x+w*.28,y+h/2]],'#d8b46a');disc(c,x+w/2,y+h/2,w*.07,h*.1,ground);
}
function cushion(c,x,y,w,h,col='#7c2a2e'){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,2);else c.rect(x,y,w,h);c.fillStyle=col;c.fill();c.strokeStyle='#d8b46a';c.lineWidth=.5;c.stroke()}
export const furnished=new Set(['has','arz','hamam','icHazine']);
// Interior furniture is drawn once into the cached chamber sprite.
export function furnish(c,b){
 const {x,y,w,h}=b,r=seed(Math.floor(b.cx));
 if(b.id==='hamam'){
  box(c,x+3,y+3,w-6,h-6,'#e7e3da');
  c.strokeStyle='#cfc8ba';c.lineWidth=.5;for(let i=x+3;i<x+w-3;i+=9){c.beginPath();c.moveTo(i,y+3);c.lineTo(i,y+h-3);c.stroke()}
  for(let j=y+3;j<y+h-3;j+=9){c.beginPath();c.moveTo(x+3,j);c.lineTo(x+w-3,j);c.stroke()}
  box(c,x+3,y+2,w-6,10,'#d5cdbd','#b9ae98');
  for(let i=x+8;i<x+w-6;i+=16){c.beginPath();c.arc(i+4,y+12,4,Math.PI,0);c.fillStyle='#bfb4a0';c.fill()}
  const [gx,gy]=[x+49.5,y+40];
  shape(c,Array.from({length:8},(_,i)=>[gx+Math.cos(i*Math.PI/4+Math.PI/8)*15,gy+Math.sin(i*Math.PI/4+Math.PI/8)*7]),'#f4f2ec','#b9b2a4');
  shape(c,Array.from({length:8},(_,i)=>[gx+Math.cos(i*Math.PI/4+Math.PI/8)*10,gy+Math.sin(i*Math.PI/4+Math.PI/8)*4.5]),null,'#cfc8ba');
  // Light falling through the glass "elephant eyes" of the dome.
  for(let i=0;i<14;i++){const a=i*2.4,d=6+i*1.7;disc(c,gx+Math.cos(a)*d*1.7,gy+Math.sin(a)*d*.55,1.2,.6,'#fffbe8')}
  const [kx,ky]=[x+102,y+18];
  c.beginPath();c.arc(kx,ky,6,0,Math.PI);c.fillStyle='#f3f0ea';c.fill();c.strokeStyle='#a79f8f';c.lineWidth=.6;c.stroke();
  disc(c,kx,ky+1.2,4.4,1.6,'#9cc9d0');box(c,kx-.8,y+9,1.6,4,'#c9a15e');disc(c,kx,y+9,1.6,.9,'#c9a15e');
  for(const sx of [x+18,x+80])cushion(c,sx,y+h-16,14,6,'#d6cfc0');
  return;
 }
 tiles(c,x+3,y+2,w-6,10);
 if(b.id==='has'){
  rug(c,x+38,y+28,54,24);
  // Gilded hearth hood between the prayer niche and the bed.
  shape(c,[[x+82,y+12],[x+93,y+12],[x+90,y+2],[x+85,y+2]],'#c9a15e','#8a6a2f');box(c,x+84,y+9,7,3,'#3a2a22');disc(c,x+87.5,y+10.5,2.2,.9,'#e98a3a');
  c.beginPath();c.moveTo(x+60,y+12);c.lineTo(x+60,y+6);c.quadraticCurveTo(x+65,y+1,x+70,y+6);c.lineTo(x+70,y+12);c.fillStyle='#2f5f8f';c.fill();
  rug(c,x+59.5,y+12,11,10,'#2f6f64','#d8b46a');
  // A low bed with a crimson quilt and a gold bolster.
  box(c,x+96,y+12,28,14,'#6b4a30');box(c,x+97,y+12.5,26,12.5,'#efe5cf');box(c,x+103,y+13,20,11.5,'#8d2a33');
  c.strokeStyle='#d8b46a';c.lineWidth=.6;c.strokeRect(x+103.5,y+13.5,19,10.5);disc(c,x+99.5,y+18.5,2.2,5,'#c9a15e','#8a6a2f');
  cushion(c,x+14,y+16,12,6);
  c.strokeStyle='#5b3c25';c.lineWidth=1;c.beginPath();c.moveTo(x+26,y+14);c.lineTo(x+31,y+19);c.moveTo(x+31,y+14);c.lineTo(x+26,y+19);c.stroke();
  shape(c,[[x+25,y+13],[x+28.5,y+14.5],[x+32,y+13],[x+32,y+15],[x+28.5,y+16.5],[x+25,y+15]],'#f5ead0','#8f7b5f');
  box(c,x+4,y+36,8,34,'#8d2a33','#d8b46a');for(let j=y+38;j<y+68;j+=7)cushion(c,x+5,j,6,5,'#b9873f');
  box(c,x+12,y+64,30,6,'#8d2a33','#d8b46a');
  disc(c,x+44,y+61,8,3.4,'#c9a15e','#8a6a2f',.6);disc(c,x+44,y+60.6,6.4,2.4,'#e8cd8a');
  for(const [dx,col] of [[-3,'#a3483a'],[1,'#eae2cf'],[4,'#6f8f4f']])disc(c,x+44+dx,y+60.3,1.4,.7,col);
  box(c,x+w-7,y+44,4,22,'#5b3c25');for(let j=y+47;j<y+64;j+=4)disc(c,x+w-5,j,.6,.6,'#d8b46a');
  c.fillStyle='#8d2a33aa';c.fillRect(x+w-11,y+44,4,22);
  for(const lx of [x+44,x+76])disc(c,lx,y+5,1.4,1.4,'#ffe9a8');
 }else if(b.id==='arz'){
  rug(c,x+34,y+30,62,34);
  // The canopied throne: four gilded posts, a dome-like canopy and crimson cushions.
  box(c,x+53,y+13,24,13,'#a07a3a','#6b4f24');box(c,x+55,y+14,20,10,'#8d2a33');
  for(const px of [x+53,x+75])box(c,px,y+3,2,22,'#c9a15e');
  c.beginPath();c.moveTo(x+52,y+5);c.quadraticCurveTo(x+65,y-6,x+78,y+5);c.closePath();c.fillStyle='#c9a15e';c.fill();c.strokeStyle='#8a6a2f';c.lineWidth=.5;c.stroke();
  for(let i=0;i<5;i++)disc(c,x+56+i*4.5,y+5,.9,.9,['#b8433a','#3f9a92'][i%2]);
  cushion(c,x+58,y+16,14,6,'#b8433a');
  for(const px of [x+12,x+106])box(c,px,y+14,12,8,'#5b3c25');
 }else if(b.id==='icHazine'){
  rug(c,x+38,y+30,54,26,'#5b2a46');
  for(let i=0;i<5;i++){const cx=x+14+i*22+(r()*4|0),cy=y+16+(i%2)*6;box(c,cx,cy,14,8,'#6b4a30','#3a2a1c');box(c,cx,cy+3,14,1,'#c9a15e');for(let k=0;k<4;k++)disc(c,cx+3+k*2.6,cy-1,1.4,.8,'#e6c068')}
 }
}
// A small domed bathhouse for the outside view of the Hünkâr Hamamı.
export function bathhouse(c,b){
 const {x,w,front,cx}=b,r=seed(77);
 stone(c,x,front-44,w,44,r,['#d7cdb7','#e0d7c2','#d2c7b0','#dbd2bd']);
 box(c,x-2,front-46,w+4,4,'#b9ae98');
 for(let i=x+10;i<x+w-12;i+=20){c.beginPath();c.moveTo(i,front);c.lineTo(i,front-14);c.quadraticCurveTo(i+6,front-22,i+12,front-14);c.lineTo(i+12,front);c.fillStyle='#8d8370';c.fill()}
 for(const [dx,rad,hgt] of [[0,26,26],[-38,14,15],[38,14,15]]){
  const bx=cx+dx;c.beginPath();c.moveTo(bx-rad,front-46);c.quadraticCurveTo(bx-rad,front-46-hgt,bx,front-46-hgt);c.quadraticCurveTo(bx+rad,front-46-hgt,bx+rad,front-46);c.fillStyle='#b9bcb3';c.fill();c.strokeStyle='#8b8f86';c.lineWidth=.6;c.stroke();
  for(let i=0;i<(dx?4:9);i++){const a=Math.PI*(.18+i/(dx?4:9)*.64);disc(c,bx-Math.cos(a)*rad*.62,front-46-Math.sin(a)*hgt*.55,1.2,1,'#eaf4f0')}
  box(c,bx-.6,front-50-hgt,1.2,5,'#c9a15e');
 }
 box(c,x+w-16,front-70,6,26,'#c3b79f');
}
// The garden kiosk where the sultan sits among the tulips.
export function kiosk(c,x,y){
 box(c,x-20,y-10,40,8,'#e8dcc0','#b9a47c');
 for(const px of [x-18,x-6,x+6,x+17])box(c,px,y-34,2,25,'#d8c49d');
 c.beginPath();c.moveTo(x-26,y-33);c.quadraticCurveTo(x,y-47,x+26,y-33);c.lineTo(x+22,y-30);c.lineTo(x-22,y-30);c.closePath();c.fillStyle='#3f6f66';c.fill();c.strokeStyle='#29504a';c.lineWidth=.6;c.stroke();
 c.beginPath();c.moveTo(x-8,y-42);c.quadraticCurveTo(x,y-53,x+8,y-42);c.fillStyle='#4d7f75';c.fill();box(c,x-.6,y-58,1.2,7,'#c9a15e');disc(c,x,y-58,1.5,1.5,'#c9a15e');
 for(let i=-20;i<=20;i+=5){disc(c,x+i,y-2,1.3,1.6,i%10?'#c8494a':'#e6b84a');box(c,x+i-.3,y-1,.6,3,'#5c7d4a')}
}
// The archery ground: the shooting stone, a target at the end of the range and record stones.
export function range(c,x,y,stones){
 box(c,x-7,y-3,14,6,'#d9d2c0','#a39a85');
 c.strokeStyle='#c2b48c88';c.lineWidth=1;c.setLineDash([3,4]);c.beginPath();c.moveTo(x-10,y);c.lineTo(x-170,y-6);c.stroke();c.setLineDash([]);
 box(c,x-176,y-26,3,24,'#7a5a3a');disc(c,x-174.5,y-24,6,6,'#efe5cf','#7a5a3a');disc(c,x-174.5,y-24,3.6,3.6,'#b8433a');disc(c,x-174.5,y-24,1.4,1.4,'#efe5cf');
 for(let i=0;i<stones;i++){const sx=x-40-i*26,sy=y-4-(i%2)*7;box(c,sx-2,sy-16,4,16,'#f1ede3','#a39a85');shape(c,[[sx-2.5,sy-16],[sx,sy-21],[sx+2.5,sy-16]],'#f1ede3','#a39a85')}
}
function sleeper(c,x,y,t){
 c.save();c.translate(x,y);
 c.beginPath();c.moveTo(-8,-1.5);c.quadraticCurveTo(-6,-10.5,2,-9.5);c.quadraticCurveTo(12.5,-9.5,13.5,-3);c.quadraticCurveTo(4,.5,-8,-1.5);
 c.fillStyle='#9a2f38';c.fill();c.strokeStyle='#e6c068';c.lineWidth=.7;c.stroke();
 for(const [dx,dy] of [[0,-6],[6,-5.2],[-3,-4],[9,-4]]){c.fillStyle='#efcd7d';c.beginPath();c.arc(dx,dy,.6,0,Math.PI*2);c.fill()}
 c.beginPath();c.ellipse(-9.6,-6.8,3.6,3.2,0,0,Math.PI*2);c.fillStyle=royal.skin;c.fill();
 c.beginPath();c.ellipse(-12.2,-8.8,4.1,3.5,-.3,0,Math.PI*2);c.fillStyle='#fbf3e1';c.fill();c.strokeStyle='#bcae92';c.lineWidth=.4;c.stroke();
 c.strokeStyle='#2d2b28';c.lineWidth=.5;c.beginPath();c.arc(-8.2,-7,.8,0,Math.PI);c.stroke();
 c.restore();
 c.save();c.font='italic 700 8px Georgia,serif';c.lineWidth=2;c.strokeStyle='#3a1215';c.fillStyle='#f3d48a';
 for(let i=0;i<3;i++){const p=(t*.45+i/3)%1;c.globalAlpha=1-p;const zx=x-4+p*8+i*2,zy=y-14-p*16;c.strokeText('z',zx,zy);c.fillText('z',zx,zy)}
 c.restore();
}
export function seated(c,x,y,face,t,role,act,who){
 c.save();c.beginPath();c.rect(x-40,y-90,80,88);c.clip();
 figure(c,x,y+9,face,false,t,role,act,0,who);c.restore();
 c.beginPath();c.ellipse(x+face*1.5,y-2.6,9.5,3.4,0,0,Math.PI*2);c.fillStyle=who?.coat??royal.coat;c.fill();c.strokeStyle='#3d1a1c';c.lineWidth=.5;c.stroke();
}
// The sultan's posture for the activity he is doing now.
export function sultanPose(c,x,y,pose,t,face){
 if(pose==='sleep'){sleeper(c,x,y,t);return}
 if(pose==='sit'||pose==='write'){cushion(c,x-9,y-5,18,6,'#7c2a2e');seated(c,x,y,face,t,'sultan',pose==='write'?'write':'');return}
 if(pose==='bathe'){
  seated(c,x,y,face,t,'sultan','',{...royal,coat:'#b8433a'});
  c.strokeStyle='#efe5cf';c.lineWidth=1.1;for(const dy of [-12,-8,-4.5]){c.beginPath();c.moveTo(x-7,y+dy);c.lineTo(x+7,y+dy-1);c.stroke()}
  c.fillStyle='#c9a15e';c.beginPath();c.ellipse(x+9*face,y-3,3.2,1.4,0,0,Math.PI*2);c.fill();
  c.save();for(let i=0;i<6;i++){const p=(t*.28+i/6)%1;c.globalAlpha=(1-p)*.6;c.beginPath();c.arc(x-12+i*5+Math.sin(t+i)*3,y-14-p*38,5+p*7,0,Math.PI*2);c.fillStyle='#ffffff';c.fill()}c.restore();return;
 }
 if(pose==='pray'){
  const phase=Math.floor(t/2.2)%4;
  if(phase===2){
   c.beginPath();c.ellipse(x-face*2,y-6,9,6,0,0,Math.PI*2);c.fillStyle=royal.coat;c.fill();c.strokeStyle='#3d1a1c';c.lineWidth=.6;c.stroke();
   c.beginPath();c.ellipse(x+face*8,y-3.5,4.6,3.4,0,0,Math.PI*2);c.fillStyle='#fbf3e1';c.fill();c.strokeStyle='#bcae92';c.lineWidth=.4;c.stroke();return;
  }
  if(phase===3){seated(c,x,y,face,t,'sultan','');return}
  figure(c,x,y,face,false,t,'sultan',phase===1?'bow':'',Math.PI);return;
 }
 figure(c,x,y,face,false,t,'sultan',pose==='archer'?'archer':'',Math.PI);
}
// Companions drawn beside the sultan: the musahip, palace musicians and petitioners.
const companion={coat:'#2f5f6f',skin:'#d9a982',height:1,hat:0,beard:2,phase:1};
export function company(c,act,x,y,t){
 if(act==='musahip'||act==='feast'){seated(c,x+24,y,-1,t,'page','talk',companion);return}
 if(act==='music'){
  seated(c,x-22,y+6,1,t+1,'page','',{...companion,coat:'#6e577d'});c.strokeStyle='#d8c49d';c.lineWidth=1;c.beginPath();c.moveTo(x-17,y-14);c.lineTo(x-9,y-6);c.stroke();
  seated(c,x+22,y+6,-1,t+2,'page','',{...companion,coat:'#8b6b47'});disc(c,x+16,y-6,3.4,2.4,'#a0784a','#5b3c25');c.strokeStyle='#5b3c25';c.beginPath();c.moveTo(x+16,y-6);c.lineTo(x+8,y-16);c.stroke();
  return;
 }
 if(act==='audience'){
  figure(c,x,y+30,1,false,t,'page','bow',Math.PI,{coat:'#7a6a4a',skin:'#c99a72',height:.96,hat:1,beard:2,phase:2});
  figure(c,x-26,y+20,1,false,t,'guard','stand',Math.PI,{coat:'#8d3433',skin:'#cf9f7a',height:1.02,hat:0,beard:1,phase:3});
 }
}
export function arrow(c,from,to,p){
 const x=from[0]+(to[0]-from[0])*p,y=from[1]+(to[1]-from[1])*p-Math.sin(p*Math.PI)*40,dx=to[0]-from[0],dy=to[1]-from[1]-Math.cos(p*Math.PI)*40*Math.PI;
 const a=Math.atan2(dy,dx);c.save();c.translate(x,y);c.rotate(a);c.strokeStyle='#5b3c25';c.lineWidth=.8;c.beginPath();c.moveTo(-7,0);c.lineTo(4,0);c.stroke();
 shape(c,[[4,0],[1.5,-1.2],[1.5,1.2]],'#6b6b6b');c.restore();
}
// Pigeons settle on the paving and lift off when the sultan walks through them.
export class Flock{
 constructor(spots){
  const r=seed(1453);this.birds=[];
  for(const [hx,hy,n] of spots)for(let i=0;i<n;i++)this.birds.push({hx,hy,x:hx+(r()-.5)*70,y:hy+(r()-.5)*30,vx:0,vy:0,alt:0,air:0,ph:r()*6});
 }
 update(dt,px,py){
  for(const b of this.birds){
   if(b.air>0){b.air-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.alt=Math.min(26,b.alt+dt*30);
    if(b.air<=0){b.x=b.hx+(Math.random()-.5)*80;b.y=b.hy+(Math.random()-.5)*34;b.alt=0}}
   else if(Math.hypot(b.x-px,b.y-py)<34){const a=Math.atan2(b.y-py,b.x-px)+(Math.random()-.5);b.vx=Math.cos(a)*90;b.vy=Math.sin(a)*60;b.air=2.6+Math.random()*2}
  }
 }
 drawBird(c,b,t){
   if(b.air>0){
    const flap=Math.sin(t*22+b.ph)*3;disc(c,b.x,b.y,3,1,'#2f362f22');
    c.strokeStyle='#6f7478';c.lineWidth=1;c.beginPath();c.moveTo(b.x-4,b.y-b.alt-flap);c.lineTo(b.x,b.y-b.alt);c.lineTo(b.x+4,b.y-b.alt-flap);c.stroke();
   }else{
    const peck=Math.sin(t*3+b.ph)>.6?1:0;
    disc(c,b.x,b.y-1.6,2.4,1.5,'#8a8f93');disc(c,b.x+1.8,b.y-2.8+peck,1,1,'#6f7478');disc(c,b.x-1,b.y-2,1.1,.8,'#a6abad');
   }
 }
}
// Slow cloud shadows drift over the city on sunny hours.
export function clouds(c,t,l,u,vw,vh,alpha){
 if(alpha<=0)return;
 c.save();
 for(let i=0;i<4;i++){
  const span=1800,x=((i*620+t*9)%span+span)%span+Math.floor(l/span)*span-300,y=u+((i*331)%Math.max(1,vh))-40;
  for(const ox of [0,span]){const cx=x+ox;if(cx<l-260||cx>l+vw+260)continue;
   const g=c.createRadialGradient(cx,y,10,cx,y,190);g.addColorStop(0,'rgba(24,34,28,'+alpha+')');g.addColorStop(1,'rgba(24,34,28,0)');
   c.fillStyle=g;c.save();c.translate(cx,y);c.scale(1.6,.7);c.translate(-cx,-y);c.fillRect(cx-190,y-190,380,380);c.restore()}
 }
 c.restore();
}
// Lit windows and gate lanterns after dark.
export function nightLights(c,list,strength){
 if(strength<=0)return;
 c.save();c.globalCompositeOperation='lighter';
 for(const [x,y,r] of list){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,190,100,'+(.42*strength)+')');g.addColorStop(1,'rgba(255,170,80,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
 c.restore();
}
// Ladies of the harem: a long ferace, a tall hotoz cap and a veil falling behind it.
export function lady(c,x,y,coat,cap='#8d2a33',veil='#f3ead6'){
 c.save();c.translate(x,y);c.lineJoin='round';
 c.beginPath();c.moveTo(-4,-24);c.quadraticCurveTo(-9,-20,-9,-12);c.lineTo(-11,0);c.quadraticCurveTo(0,2,10,0);c.lineTo(8,-12);c.quadraticCurveTo(8,-21,3,-24);c.closePath();
 c.fillStyle=coat;c.fill();c.strokeStyle='#3d2a24';c.lineWidth=.6;c.stroke();
 c.strokeStyle='#d8b46a';c.lineWidth=.7;c.beginPath();c.moveTo(.5,-23);c.lineTo(2.5,-1);c.moveTo(-6,-14);c.quadraticCurveTo(0,-12,6,-15);c.stroke();
 c.beginPath();c.moveTo(-4.6,-38);c.quadraticCurveTo(-11,-30,-9,-17);c.lineTo(-3,-21);c.closePath();c.fillStyle=veil;c.fill();
 c.beginPath();c.ellipse(.4,-28.6,3.8,4.4,0,0,Math.PI*2);c.fillStyle='#e3b893';c.fill();
 c.fillStyle='#2d2b28';c.beginPath();c.ellipse(2.4,-29.2,.5,.4,0,0,Math.PI*2);c.fill();
 c.beginPath();c.moveTo(-4,-31.5);c.quadraticCurveTo(-5,-43,0,-44);c.quadraticCurveTo(5,-43,4.4,-31.5);c.closePath();c.fillStyle=cap;c.fill();c.strokeStyle='#3d2a24';c.lineWidth=.5;c.stroke();
 c.fillStyle='#e6c068';c.beginPath();c.ellipse(.2,-35,1.3,1.6,0,0,Math.PI*2);c.fill();
 c.strokeStyle=veil;c.lineWidth=1.4;c.beginPath();c.moveTo(-4.2,-41);c.quadraticCurveTo(-9,-36,-8.6,-27);c.stroke();
 c.restore();
}
export function cradle(c,x,y){
 c.save();c.translate(x,y);
 c.fillStyle='#7a5434';c.fillRect(-14,-6,28,6);c.beginPath();c.arc(-13,-6,4,Math.PI,0);c.arc(13,-6,4,Math.PI,0);c.fill();
 c.beginPath();c.ellipse(0,-9,10,4,0,0,Math.PI*2);c.fillStyle='#efe5cf';c.fill();c.strokeStyle='#d8b46a';c.lineWidth=.6;c.stroke();
 c.beginPath();c.ellipse(-7,-10,3,2.6,0,0,Math.PI*2);c.fillStyle='#e8bd98';c.fill();
 c.beginPath();c.ellipse(-8.4,-11.4,2.6,1.6,0,0,Math.PI*2);c.fillStyle='#8d2a33';c.fill();
 c.restore();
}
