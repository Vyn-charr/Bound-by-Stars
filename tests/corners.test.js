'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const F=require('../client/rules');
test('Autopilot exits every foundry joint toward eight distant goals',()=>{
let total=0,fail=0;const drive={on:false,energy:1}
for(const e of F.walls.flat())for(let n=0;n<8;n++){
 let p={x:e.x+Math.cos(n*.785)*22,y:e.y+Math.sin(n*.785)*22};F.constrain(0,p);
 for(let j=0;j<8;j++){
  let {x,y}=p; const goal=[14400+3000*Math.cos(j*Math.PI/4),9600+3000*Math.sin(j*Math.PI/4)]
  let i=0;
  for(;i<760;i++){
   const [dx,dy,d]=F.course(0,x,y,goal)
   if(d<.001)break;
   const [a,b]=F.move(0,x,y,dx,dy,drive,3,.025,480,d,true);
   if(Math.hypot(a,b)<1e-7)break;
   x+=a;y+=b;
  }
  total++;if(Math.hypot(x-goal[0],y-goal[1])>.05){if(fail++<3)console.log({p,x,y,goal,i})}
 }
}
assert.equal(fail,0);assert.ok(total>3000)
});
test('Manual thrust and immediate reverse at every vertex never pin or penetrate the hull',()=>{
let bad=0,total=0,inside=0
for(const e of F.walls.flat())for(let n=0;n<32;n++){
 const dx=Math.cos(n*Math.PI/16),dy=Math.sin(n*Math.PI/16),drive={on:true,energy:1}
 const p={x:e.x-170*dx,y:e.y-170*dy};F.constrain(0,p)
 let x,y;
 for(let i=0;i<110;i++){
  if(i===90){x=p.x;y=p.y}
  const k=i<90?1:-1;
  const [a,b]=F.move(0,p.x,p.y,k*dx,k*dy,drive,3,.025,480,1e4)
  p.x+=a;p.y+=b
  if(F.walls.some(w=>w.every(q=>(p.x-q.x)*q.u+(p.y-q.y)*q.v<-.0001)))inside++
 }
 if(Math.hypot(x-p.x,y-p.y)<10){if(bad++<2)console.log({x,y,p,dx,dy})}
 total++
}
assert.equal(bad,0);assert.equal(inside,0);assert.ok(total>1800)
});
