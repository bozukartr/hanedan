// Ink outlines, flat mineral colours and gold accents, drawn directly onto the game canvas.
import {paintGesture} from './gestures.js?v=9';
import {seed} from './art.js?v=9';
const outlines=new Map();
function ink(c,d,fill,stroke='#433c32',width=.65){
 let p=outlines.get(d);if(!p){p=new Path2D(d);outlines.set(d,p)}
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
function ellipse(c,x,y,a,b,fill){c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=fill;c.fill()}
const royal={coat:'#983e37',skin:'#d5a47d',height:1.07,hat:0,beard:1,phase:0};
export function figure(c,x,y,face,walk,t,role,act,heading,who=royal){
 const king=role==='sultan',stride=walk?Math.sin(t*8.5+who.phase):0,back=!act&&Math.cos(heading??Math.PI)>.62;
 c.save();c.translate(x,y);ellipse(c,2,0,8.4,2.4,'#26372a45');c.scale((face||1)*who.height,who.height);
 c.lineJoin='round';c.lineCap='round';
 for(const side of [-1,1]){
  c.save();c.translate(stride*side*3,Math.min(0,side*stride*1.8));ink(c,'M-3 -9L1 -9 2 -3Q3 -2 5 -2Q6 1 0 0L-3 -1Z',side<0?'#574335':'#343633');c.restore();
 }
 c.translate(0,walk?-Math.abs(stride)*1.4:Math.sin(t*2+who.phase)*.3);
 if(act==='rest'||act==='eat')c.scale(1,.82);
 const bend=act==='bow'?.46:act==='tend'||act==='hammer'?.09+.09*Math.sin(t*3.4):0;
 c.rotate(bend);
 ink(c,king?'M-4 -24Q-10 -22 -9 -14L-13 -3Q-8 0 0 -3Q7 -2 10 -5L6 -15Q8 -23 2 -24Z':'M-4 -24Q-8 -22 -7 -15L-9 -4Q-3 -1 1 -3Q5 -1 8 -4L5 -14Q7 -22 2 -24Z',who.coat);
 ink(c,'M-4 -21Q-4 -12 -7 -4L-4 -3 -1 -17Z','#171e2c33',null);
 ink(c,'M0 -23L4 -21 2 -13 5 -4','#ffffff18',king?'#edca77':'#d7bb83',king?1.2:.65);
 ink(c,'M-5 -14Q0 -12 5 -15L5 -12Q0 -10 -5 -12Z',king?'#caa660':'#895a46');
 if(king){ink(c,'M-8 -22Q-6 -26 0 -25L5 -23 1 -20 -4 -18Z','#ebd3a4');for(const a of [-1,1])for(let i=0;i<3;i++)ellipse(c,a*(4+i*.55),-11+i*2.6,.75,.8,'#f3cf80')}
 c.save();c.translate(0,act==='bow'?1:0);
 ink(c,back?'M-4 -31Q0 -36 4 -30L3 -24Q0 -21 -4 -25Z':'M-4 -31Q1 -36 4 -30L6 -28 4 -27Q5 -22 0 -23L-4 -25Z',who.skin);
 if(!back){
  ellipse(c,2.7,-29.6,.55,.42,'#2d2b28');
  if(who.beard===1||king)ink(c,'M0 -26Q2 -27 4 -26L5 -25 1 -25Z','#5b4436',null);
  if(who.beard===2)ink(c,'M-3 -27Q1 -23 4 -26Q3 -21 0 -21Q-4 -23 -3 -27Z','#604d40',null);
 }
 if(role==='guard')ink(c,'M-5 -30L-5 -39Q-3 -44 0 -39L4 -34 5 -30Q1 -28 -5 -30Z','#e9dfbd');
 else if(who.hat===1&&!king&&role!=='cook')ink(c,'M-5 -31Q-6 -39 0 -39Q4 -38 5 -32L4 -30Z','#a05b40');
 else{
  c.save();if(king)c.scale(1.19,1.02);
  ink(c,'M-6 -31Q-8 -34 -5 -37Q-4 -41 0 -40Q4 -41 6 -36Q8 -34 5 -31Q0 -29 -6 -31Z',role==='gardener'?'#c3aa70':'#f5e9cd');
  ink(c,'M-6 -34Q-1 -31 5 -36M-5 -32Q0 -30 6 -34M-3 -38Q1 -37 3 -39',null,'#b6a487',.65);c.restore();
 }
 if(king){ink(c,'M3 -33Q5 -38 6 -44Q9 -40 5 -34Z','#e4bf66');ellipse(c,4.3,-33,1.4,1.8,'#a24338')}
 c.restore();
 if(act)paintGesture(c,act,t,who.coat);
 else{
  c.save();c.translate(3,-21);c.rotate(stride*.52);ink(c,'M-2 0Q1 -2 3 1L4 8 1 9 -2 4Z',who.coat);ellipse(c,2.6,9,1.5,1.8,who.skin);c.restore();
 }
 c.restore();
}
export function groveTree(c,x,y,h,kind,n){
 const r=seed(n),pointed=kind==='cypress';c.save();c.translate(x,y);c.scale(h/66,h/66);
 ellipse(c,5,0,pointed?10:18,3,'#313c2d33');
 ink(c,'M-3 0Q0 -12 -4 -33L1 -37Q0 -22 3 -1Z','#83613f');
 if(pointed){
  ink(c,'M0 -67C-1 -59 -6 -55 -6 -46C-11 -34 -12 -18 -3 -13Q4 -9 8 -18C13 -29 6 -49 3 -57Z','#27574c','#324f3c',1);
  ink(c,'M0 -60Q-1 -45 -5 -37Q-9 -20 -3 -16Q0 -30 1 -38Z','#507957',null);
  ink(c,'M0 -13Q3 -35 1 -54M0 -23L5 -30M1 -34L-4 -41',null,'#a0a575',.75);
 }else{
  for(let i=0;i<19;i++){
   const a=i*2.4,span=Math.sqrt(i/19),px=Math.cos(a)*17*span,py=-41+Math.sin(a)*12*span;
   ellipse(c,px,py,9+r()*4,8+r()*4,i%3===0?'#416a52':i%3===1?'#74966a':'#5b835e');
  }
  ink(c,'M-1 -1Q1 -17 -3 -35M-1 -21Q-7 -28 -13 -34M-2 -24Q6 -27 13 -37',null,'#674e36',1.65);
  for(let i=0;i<30;i++){const px=r()*34-17,py=-54+r()*22;ellipse(c,px,py,1.6,.65,'#b4b687')}
 }c.restore();
}
export function poolArt(c,[x,y,w,h],t){
 c.save();c.translate(x,y);c.scale(w/45,h/22);
 for(const [cy,rx,ry,col] of [[3,49,24,'#897b68'],[0,48,23,'#e7d6ad'],[-2,44,20,'#365f66'],[-3,41,18,'#57a6a1'],[-4,33,14,'#78bcb0']])ellipse(c,0,cy,rx,ry,col);
 for(let i=0;i<4;i++){c.beginPath();c.ellipse(0,-4,9+(i+t*.36)%4*8,3+(i+t*.36)%4*3.4,0,.18,4.8);c.lineWidth=.65;c.strokeStyle='#e1eed1aa';c.stroke()}
 ink(c,'M-6 -4Q-2 -7 -3 -14L-9 -18Q-8 -21 0 -20Q8 -21 9 -18L3 -14Q2 -7 6 -4Z','#f0dfb9','#856e53');
 ellipse(c,0,-19,8.5,2.6,'#6a9d99');
 for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(0,-20);c.quadraticCurveTo(i*8,-36+Math.sin(t*3+i),i*13,-7);c.strokeStyle='#d8eee0c0';c.lineWidth=.9;c.stroke()}
 c.restore();
}
