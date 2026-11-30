// Ink outlines, flat mineral colours and gold accents, drawn directly onto the game canvas.
import {paintGesture} from './gestures.js?v=11';
import {seed} from './art.js?v=11';
const outlines=new Map();
function ink(c,d,fill,stroke='#433c32',width=.65){
 let p=outlines.get(d);if(!p){p=new Path2D(d);outlines.set(d,p)}
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
function ellipse(c,x,y,a,b,fill){c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=fill;c.fill()}
export const royal={coat:'#8d2a33',skin:'#d5a47d',height:1.17,hat:0,beard:1,phase:0};
// Three-dot çintemani motifs woven into the sultan's velvet kaftan.
const cintemani=[[-6.5,-17],[-9,-6.5],[7,-8],[-3.5,-5],[2,-17.5]];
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
 if(king){
  // A long velvet kaftan with an ermine-trimmed opening and hem.
  ink(c,'M-4 -24Q-11 -22 -10 -14L-15 -1Q-8 2 0 -1Q8 1 12 -3L7 -15Q9 -23 2 -24Z',who.coat,'#3d1a1c',.75);
  ink(c,'M-4 -21Q-5 -11 -11 -2L-6 -1 -1 -17Z','#1a0a1038',null);
  for(const [px,py] of cintemani)for(const [dx,dy] of [[0,-.75],[-.75,.5],[.75,.5]])ellipse(c,px+dx,py+dy,.52,.52,'#efcd7d');
  ink(c,'M-15 -1Q-8 2 0 -1Q8 1 12 -3L11.2 -5.2Q8 -1.6 0 -3.2Q-8 -.2 -14.1 -3.3Z','#f3ead6','#8f7b5f',.35);
  ink(c,'M0 -24L3.6 -22 2.6 -13 6.4 -2.4L4.2 -1.8 .8 -13 1.6 -21Z','#f3ead6','#8f7b5f',.35);
  for(const [px,py] of [[-12,-2],[-7,-.8],[-2,-1.5],[5,-1.6],[9,-3.2],[3,-8],[1.6,-18]])ellipse(c,px,py,.4,.6,'#3a3230');
  ink(c,'M-5 -14Q0 -12 5 -15L5 -12Q0 -10 -5 -12Z','#d8ae55','#7d5d28',.4);ellipse(c,.4,-12.7,1,1,'#2b8072');
  ink(c,'M-8 -22Q-6 -26 0 -25L5 -23 1 -20 -4 -18Z','#f3ead6','#8f7b5f',.35);
 }else{
  ink(c,'M-4 -24Q-8 -22 -7 -15L-9 -4Q-3 -1 1 -3Q5 -1 8 -4L5 -14Q7 -22 2 -24Z',who.coat);
  ink(c,'M-4 -21Q-4 -12 -7 -4L-4 -3 -1 -17Z','#171e2c33',null);
  ink(c,'M0 -23L4 -21 2 -13 5 -4','#ffffff18','#d7bb83',.65);
  ink(c,'M-5 -14Q0 -12 5 -15L5 -12Q0 -10 -5 -12Z','#895a46');
 }
 c.save();c.translate(0,act==='bow'?1:0);
 ink(c,back?'M-4 -31Q0 -36 4 -30L3 -24Q0 -21 -4 -25Z':'M-4 -31Q1 -36 4 -30L6 -28 4 -27Q5 -22 0 -23L-4 -25Z',who.skin);
 if(!back){
  ellipse(c,2.7,-29.6,.55,.42,'#2d2b28');
  if(who.beard===1||king)ink(c,'M0 -26Q2 -27 4 -26L5 -25 1 -25Z','#5b4436',null);
  if(who.beard===2)ink(c,'M-3 -27Q1 -23 4 -26Q3 -21 0 -21Q-4 -23 -3 -27Z','#604d40',null);
 }
 if(role==='guard')ink(c,'M-5 -30L-5 -39Q-3 -44 0 -39L4 -34 5 -30Q1 -28 -5 -30Z','#e9dfbd');
 else if(who.hat===1&&!king&&role!=='cook')ink(c,'M-5 -31Q-6 -39 0 -39Q4 -38 5 -32L4 -30Z','#a05b40');
 else if(king){
  // The broad imperial turban, a red cap at its crown and a jewelled aigrette with a heron plume.
  ink(c,'M-8 -31.2Q-11 -36 -8 -41Q-5 -46.5 0 -46Q5 -46.5 8 -41Q11 -36 7.5 -31.2Q0 -30 -8 -31.2Z','#fbf3e1');
  ink(c,'M-8.6 -34Q-1 -30.5 8.2 -35M-9.6 -37.8Q0 -34 9.6 -38.6M-6.6 -42.4Q0 -39.6 6.6 -42.8',null,'#bcae92',.6);
  ink(c,'M-2.4 -45.6Q0 -49.4 2.4 -45.6Z','#a3343a');
  ink(c,'M4.6 -39.5Q6.6 -46.5 5.6 -54Q10.2 -47.5 7.1 -39.5Z','#2f2a30','#2f2a30',.4);
  ink(c,'M4.2 -39.5Q4 -45.5 2.6 -50.5Q7.2 -46.5 6.1 -39.5Z','#f6eedb','#bfa577',.4);
  ellipse(c,5.5,-38.8,1.8,2.3,'#e6c068');ellipse(c,5.5,-38.8,1,1.3,'#b02a30');
 }else{
  ink(c,'M-6 -31Q-8 -34 -5 -37Q-4 -41 0 -40Q4 -41 6 -36Q8 -34 5 -31Q0 -29 -6 -31Z',role==='gardener'?'#c3aa70':'#f5e9cd');
  ink(c,'M-6 -34Q-1 -31 5 -36M-5 -32Q0 -30 6 -34M-3 -38Q1 -37 3 -39',null,'#b6a487',.65);
 }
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
