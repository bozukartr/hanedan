export function approach(start,end,response,dt){return end+(start-end)*Math.exp(-response*dt)}
export class Steering{
 constructor(){this.reset()}
 reset(){this.x=0;this.y=0}
 step(x,y,dt){
  const length=Math.max(1,Math.hypot(x,y));
  this.x=approach(this.x,x/length,x||y?16:24,dt);this.y=approach(this.y,y/length,x||y?16:24,dt);
  if(!x&&!y&&Math.hypot(this.x,this.y)<.025)this.reset();
  return Math.min(1,Math.hypot(this.x,this.y));
 }
}
export class FollowCamera{
 update(p,w,h,b,dt){
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const lead=p.moving?Math.min(32,w*.08):0;
  const x=clamp(p.x-w*.5+Math.sin(p.heading||0)*lead,b[0],b[2]-w);
  const y=clamp(p.y-h*.55-Math.cos(p.heading||0)*lead,b[1],b[3]-h);
  if(this.x===undefined||Math.abs(x-this.x)>w*.85||Math.abs(y-this.y)>h*.85){this.x=x;this.y=y}
  else{this.x=approach(this.x,x,9,dt);this.y=approach(this.y,y,9,dt)}
 }
}
