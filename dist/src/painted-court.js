import {seed} from './art.js?v=10';
function shape(c,d,fill,stroke,width=1){
 const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
}
function dome(c,x,y,w,h){
 c.save();c.translate(x,y);c.scale(w/30,h/27);
 shape(c,'M-30 0Q-28 -14 -10 -22Q-2 -25 0 -29Q2 -25 10 -22Q28 -14 30 0Z','#66898a','#435957');
 shape(c,'M-27 -1Q-23 -16 -3 -24Q-11 -17 -14 -1Z','#8da8a0');
 for(let j=-2;j<=2;j++)shape(c,'M0 -25Q'+(j*7)+' -16 '+(j*10)+' 0',null,'#cad1b5',.65);
 shape(c,'M0 -27L0 -36',null,'#a37c3d',1.8);shape(c,'M-2 -35Q0 -32 2 -35Q0 -30 -2 -35Z','#dfbd67');c.restore();
}
function tiles(c,x,y,w){
 c.fillStyle='#285b68';c.fillRect(x,y,w,6);
 for(let i=0;i<w-4;i+=7){c.save();c.translate(x+3+i,y+3);shape(c,'M-2 0L0 -2 2 0 0 2Z','#ddc18a');c.restore()}
}
function arcade(c,x,y,w,h){
 c.save();c.translate(x,y);c.scale(w/24,h/35);
 shape(c,'M1 35V16Q2 7 12 1Q22 7 23 16V35Z','#365453','#c69d71',1.8);
 shape(c,'M5 35V17Q5 11 12 7Q19 11 19 17V35Z','#594c3c','#9a8569');
 for(let i=6;i<19;i+=3){c.fillStyle='#8d7860';c.fillRect(i,18,1,16)}
 c.restore();
}
export function pavilion(c,b){
 const {x,w,front,cx}=b;const council=b.id==='council',kitchen=b.id==='kitchen',isHall=council||kitchen;
 const y=front-(isHall?62:47),count=kitchen?5:council?3:1;
 c.fillStyle='#ae896d';c.fillRect(x+4,y+4,w,front-y-2);c.fillStyle='#edd7ad';c.fillRect(x,y,w,front-y);
 for(let j=0;j<count;j++){
  const px=x+(j+.5)*w/count;
  if(kitchen){
   shape(c,'M'+(px-20)+' '+y+'q9 -10 15 -22h10q5 13 15 22Z','#737d71','#575d50');
   c.fillStyle='#bda68e';c.fillRect(px-4,y-43,8,22);c.fillStyle='#e0cdb0';c.fillRect(px-4,y-41,3,18);c.fillStyle='#635e4f';c.fillRect(px-6,y-45,12,4);
  }else dome(c,px,y,w/count*.49,isHall?31:29);
 }
 tiles(c,x,y+4,w);
 const arches=isHall?7:5;
 for(let i=0;i<arches;i++)arcade(c,x+(i+.5)*w/arches-8,y+16,16,front-y-16);
 c.fillStyle='#8b735a';c.fillRect(x-3,front-2,w+6,3);
 if(council){
  const tx=x+4;c.fillStyle='#ad9475';c.fillRect(tx,y-49,24,54);c.fillStyle='#e3cca6';c.fillRect(tx,y-49,17,54);
  for(let i=0;i<3;i++)arcade(c,tx+1+i*7,y-48,7,16);
  shape(c,'M'+(tx-4)+' '+(y-49)+'l16 -26 17 26Z','#466a69','#384f4c');
 }
 arcade(c,cx-11,front-30,22,30);
}
export function carpet(c,x,y,w,h){
 c.save();c.translate(x,y);c.fillStyle='#ae654b';c.fillRect(0,0,w,h);c.strokeStyle='#e5c081';c.lineWidth=1.2;c.strokeRect(2,2,w-4,h-4);
 for(let yy=7;yy<h-3;yy+=11){const cx=w/2;shape(c,'M'+(cx-5)+' '+yy+'l5 -4 5 4 -5 4Z','#e5bf80');c.fillStyle='#6b5147';c.fillRect(cx-1,yy-1,2,2)}
 c.restore();
}
export function flowerGarden(c,[x,y,w,h],rand=seed(1)){
 c.fillStyle='#b99c79';c.fillRect(x,y,w,h);c.fillStyle='#dbc99e';c.fillRect(x+1,y+1,w-2,h-3);
 c.fillStyle='#657d54';c.fillRect(x+5,y+4,w-10,h-9);
 for(let i=9;i<w-8;i+=5){for(const yy of [y+8,y+h-11]){
  const xx=x+i,stem=3+rand()*3;c.strokeStyle='#355c45';c.beginPath();c.moveTo(xx,yy+3);c.lineTo(xx+1,yy-stem);c.stroke();
  c.fillStyle=i%3?'#ba674e':'#e6c88b';c.beginPath();c.ellipse(xx+1,yy-stem,1.7,2.4,.3,0,Math.PI*2);c.fill();
 }}
}
export function boatShed(c,b){
 const {x,y,w,front}=b;
 c.fillStyle='#917254';c.fillRect(x,y+12,w,front-y-12);
 for(let i=4;i<w;i+=10){c.fillStyle=i%3?'#ba946a':'#c8aa7c';c.fillRect(x+i,y+16,8,front-y-18)}
 shape(c,'M'+(x-5)+' '+(y+15)+'l18 -25h'+(w-27)+'l17 25Z',b.id==='kalafat'?'#8e5848':'#527b77','#695547');
 c.save();c.translate(x+w*.27,front-13);c.scale(w/155,1);
 shape(c,'M-27 -5Q-5 7 26 -6Q15 9 -16 6Z','#75503c','#463d31');
 for(let i=-18;i<=16;i+=6)shape(c,'M'+i+' 2q-2 -4 -2 -9',null,'#d2af7f',1.7);
 c.restore();arcade(c,b.cx-10,front-29,20,29);
}
