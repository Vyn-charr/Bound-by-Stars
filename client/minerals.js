'use strict';
const crystals=[['Ferium','#ff6259',5,0,20],['Ametium','#ffda59',10,2,20],['Opal','#54aaff',15,1,40],['Diamond','#d4f5ff',20,4,320],['Beryllium','#6de5b2',15,3,100],['Carbonium','#ce91ff',25,5,800]];
const formulae={2:[[0,2],[1,1]],4:[[1,2],[2,1]],3:[[2,2],[4,2]],5:[[3,2],[4,1]]};
const mineralAtlas=bitmap('assets/art-46.png');
const mineralTiles=[];
function tile(i){
 if(mineralTiles[i])return mineralTiles[i];
 if(!mineralAtlas.naturalWidth)return null;
 const k=crystals[i][3],w=mineralAtlas.naturalWidth/3,h=mineralAtlas.naturalHeight/2;
 const c=document.createElement('canvas');c.width=160;c.height=160;
 const q=c.getContext('2d');q.imageSmoothingQuality='high';
 q.drawImage(mineralAtlas,k%3*w,Math.floor(k/3)*h,w,h,0,0,160,160);
 return mineralTiles[i]=c
}
function gemIcon(i){return '<canvas width="160" height="160" class="oreIcon" data-icon="'+i+'" aria-hidden="true"></canvas>'}
function paintGems(){
 for(const el of dlg.querySelectorAll('[data-icon]')){
  const img=tile(+el.dataset.icon);if(img)el.getContext('2d').drawImage(img,0,0)
 }
}
mineralAtlas.addEventListener('load',paintGems);
function hold(){
 if(!Array.isArray(data.minerals))data.minerals=[data.ore||0,0,0,0,0,0];
 return data.minerals
}
function updateHold(){
 data.ore=hold().reduce((a,b)=>a+b,0);
 if(dlg.open&&mode==='enrich')refreshStocks()
}
function cargoPrice(){return hold().reduce((s,n,i)=>s+n*crystals[i][4],0)}
function sellCargo(){data.cash+=cargoPrice();hold().fill(0);updateHold();save()}
function loseCargo(){
 const a=hold();let keep=Math.floor(data.ore/2);const odd=[];
 for(let i=0;i<a.length;i++){const old=a[i];if(old%2)odd.push(i);a[i]=Math.floor(old/2);keep-=a[i]}
 for(let i=0;i<keep;i++)a[odd[i]]++;
 updateHold()
}
function collectMineral(i,n){
 const count=Math.min(n,cruiser()?Math.max(0,1500-data.ore):n);
 if(!count)return 0;
 hold()[i]+=count;updateHold();
 msg(crystals[i][0]+' +'+count);progress('ore');return count
}
function availableBatches(i){return Math.min(...formulae[i].map(([k,n])=>Math.floor(hold()[k]/n)))}
function refineOre(i,n){
 if(!formulae[i]||!Number.isSafeInteger(n)||n<1||n>availableBatches(i))return false;
 for(const [k,units] of formulae[i])hold()[k]-=units*n;
 hold()[i]+=n;updateHold();save();return true
}
const orbitFields=new Map();
const fieldLayouts=[
 [Encounters.field,[W-7900,H-8150],[W/2,H/2-2400]],
 [],
 [[7800,4100],[12700,7200],[21800,3700],[24000,14200],[15100,15300],[4500,11700]],
 [[5500,14200],[9800,10200],[5600,4100],[21800,4500],[16900,7400],[22100,13700]],
 [[8800,5800],[16400,3800],[22300,6800],[19700,14800],[11200,14300],[5100,10600]],
 [[8100,14000],[3800,7800],[13800,4500],[17900,9600],[24700,5300],[22800,15400]]
];
function deposits(){
 const day=oreDay();
 if(day!==supplyDay){
  supplyDay=day;depleted.clear();
  for(const field of orbitFields.values())for(const node of field){node.ready=false;node.amt=1}
 }
 if(orbitFields.has(z))return orbitFields.get(z);
 const nodes=[];
 fieldLayouts[z].forEach(([cx,cy],field)=>{
  const angle=.28+noise(z,field,36)*2.5,ca=Math.cos(angle),sa=Math.sin(angle);
  const seed=field+z*6,points=[];
  // Neighbouring pockets share a curved stream, with occasional loose outliers.
  for(let j=0;j<24;j++){
   const group=j%10,base=[0,-1,1,-2,2,-3,3,-1.6,1.5,.15][group]*310;
   const band=group<7?0:group===8?-342:340;
   let u=0,v=0;
   for(let k=0;j>0;k++){
    const r=Math.sqrt(noise(j,k,seed+18))*(j%7===6?365:208+Math.min(k,200)*2);
    const phi=noise(j,k,seed+42)*Math.PI*2;
    u=base+r*Math.cos(phi);
    v=band+115*Math.sin(u/285)+75*(noise(seed,group,48)-.5)+r*.72*Math.sin(phi);
    if(points.every(q=>(q.u-u)**2+(q.v-v)**2>139**2))break
   }
   points.push({u,v});
   const ox=cx+ca*u-sa*v,oy=cy+sa*u+ca*v;
   const nodeId=z+'/'+field+'/'+j,empty=depleted.has(nodeId);
   nodes.push({nodeId,x:ox,y:oy,ox,oy,flow:seed+group*1.8,i:field%3,field,amt:empty?0:1,ready:empty,
    phase:noise(j,seed,42)*Math.PI*2,spin:(noise(j,seed,23)>.5?1:-1)*(.35+.5*noise(j,seed,61)),
    size:28+16*noise(j,seed,47),variant:(j+field)%3})
  }
 });
 orbitFields.set(z,nodes);return nodes
}
let extraction=null,oreFlight=null;
const extractTime=.95,oreFlightTime=.62;
function cancelExtraction(){
 if(bore)endBore();
 if(extraction&&dest===extraction.route)dest=null;
 extraction=null
}
function oreAt(point){
 let selected=null,range=Infinity;
 for(const v of deposits()){
  if(v.ready)continue;
  const d=dist(v,point);
  if(d<range&&d<=Math.max(14/flightZoom,v.size*.56)){range=d;selected=v}
 }
 return selected
}
function mine(v){
 if(!v||v.ready||extraction?.v===v)return;
 cancelExtraction();steering=null;dest=null;
 if(cruiser()&&data.ore>=1500){msg('Cargo hold full');return}
 const gap=Math.max(64,shipLengths[playerHull(data.ship)]*.64);
 const route={x:v.x,y:v.y-gap,gap};
 extraction={v,route,elapsed:0};dest=route
}
function driftOre(){
 for(const v of deposits()){
  if(extraction?.v===v&&extraction.elapsed>0)continue;
  const f=t*.083+v.flow,h=t*.17+v.phase;
  v.x=v.ox+6*Math.sin(f)+3*Math.cos(h);
  v.y=v.oy+5*Math.cos(f)+3*Math.sin(h);
  if(extraction?.v===v){extraction.route.x=v.x;extraction.route.y=v.y-extraction.route.gap}
 }
}
function gatherOrbit(dt){
 if(oreFlight&&t-oreFlight.start>=oreFlightTime)oreFlight=null;
 if(supplyDay!==oreDay())deposits();
 if(!extraction)return;
 const {v,route}=extraction;
 if(v.ready||transit||data.death||steering||dest&&dest!==route){cancelExtraction();return}
 if(dist(p,route)>(net.enabled?18:.01)){if(dest!==route)cancelExtraction();return}
 if(dest===route)dest=null;
 extraction.elapsed+=dt;
 if(extraction.elapsed+1e-8<extractTime)return;
 cancelExtraction();
 // collectMineral saves via progress(), including this node in the same write.
 depleted.add(v.nodeId);
 if(!collectMineral(v.i,1)){depleted.delete(v.nodeId);msg('Cargo hold full');return}
 v.amt=0;v.ready=true;oreFlight={start:t,endY:p.y,stone:{...v}}
}
// Faceted solid meshes. Cache their projected views so every stone can spin independently.
const oreFrames=new Map(),oreModels=new Map(),turnCount=120;
function oreModel(i,variant){
 const key=i*3+variant;if(oreModels.has(key))return oreModels.get(key);
 const faces=[];
 function solid(cx,cy,cz,r,h,tilt,N,seed){
  const shape=i===1?[[.8,-.76],[1,.43],[.04,1]]:i===2?[[.28,-.82],[.87,-.48],[1,.12],[.73,.62],[.22,.83]]:[[.41,-.81],[.92,-.39],[1,.24],[.62,.73],[.16,.92]];
  const rings=shape.map(([w,y],j)=>Array.from({length:N},(_,k)=>{
   const a=(k+(j%2)*(i===1?.025:.36))*Math.PI*2/N;
   const s=r*w*(1+(noise(seed+j,k,13)-.5)*(i===0?.55:.18));
   const x=s*Math.cos(a),b=h*(y+(noise(k,j,seed)-.5)*(i===0?.21:.05));
   return [cx+x*Math.cos(tilt)-b*Math.sin(tilt),cy+x*Math.sin(tilt)+b*Math.cos(tilt),cz+s*Math.sin(a)]
  }));
  for(let j=1;j<rings.length;j++)for(let k=0;k<N;k++){
   const n=(k+1)%N,a=rings[j-1][k],b=rings[j-1][n],c=rings[j][n],d=rings[j][k];
   faces.push([a,d,c],[a,c,b])
  }
  for(const row of [rings[0],rings[rings.length-1]])for(let k=2;k<N;k++)faces.push([row[0],row[k-1],row[k]])
 }
 if(i===1){
  solid(0,0,0,.34,.94,.08,6,key+1);solid(-.36,-.16,.13,.25,.66,.47,5,key+2);
  solid(.35,-.18,-.09,.24,.59,-.58,6,key+3);solid(.12,-.34,.32,.21,.47,-.29,5,key+4)
 }else{
  solid(0,0,0,.84,.9,.1*variant,8,key+15);
  if(i===0)solid(-.43,-.22,.17,.43,.47,.53,6,key+8)
 }
 oreModels.set(key,faces);return faces
}
function oreFrame(i,variant,step){
 const key=(i*3+variant)*turnCount+step;
 if(oreFrames.has(key))return oreFrames.get(key);
 const cv=document.createElement('canvas');cv.width=cv.height=80;
 const q=cv.getContext('2d'),a=step*Math.PI*2/turnCount,b=.37+.24*Math.sin(a+variant),roll=(variant-1)*.36+.19*Math.cos(a);
 const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cr=Math.cos(roll),sr=Math.sin(roll);
 function project([x,y,z]){
  const X=ca*x+sa*z,Z=ca*z-sa*x,Y=cb*y-sb*Z;
  return [X*cr-Y*sr,Y*cr+X*sr,Z*cb+y*sb]
 }
 const faces=oreModel(i,variant).map((f,index)=>{
  const [A,B,C]=f.map(project),[x,y,z]=B.map((n,k)=>n-A[k]),[u,v,w]=C.map((n,k)=>n-A[k]);
  let nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
  const length=Math.hypot(nx,ny,nz)||1,sign=nz<0?-1:1;
  nx*=sign/length;ny*=sign/length;nz*=sign/length;
  const light=Math.max(0,-.53*nx+.72*ny+.44*nz);
  const gleam=Math.max(0,-.32*nx+.45*ny+.834*nz)**26;
  const tone=noise(index,i,variant+24);
  const lum=clamp(7+light*21+9*tone+gleam*33-(tone<.29?5:0),4,70);
  return {A,B,C,tone,lum,hue:[355,46,215][i]+(tone-.5)*[21,18,48][i],depth:A[2]+B[2]+C[2]}
 }).sort((a,b)=>a.depth-b.depth);
 q.translate(40,40);q.scale(32,-32);q.lineJoin='round';q.lineWidth=.016;
 for(const {A,B,C,tone,lum,hue} of faces){
  q.beginPath();q.moveTo(A[0],A[1]);q.lineTo(B[0],B[1]);q.lineTo(C[0],C[1]);q.closePath();
  const sat=24+tone*43;
  q.fillStyle='hsl('+hue+','+sat+'%,'+lum+'%)';q.fill();
  q.strokeStyle='hsl('+hue+','+sat+'%,'+Math.min(84,lum+6)+'%)';q.stroke()
 }
 oreFrames.set(key,cv);return cv
}
// A distant dust ribbon follows the same local curve as each resource field.
const dustRibbons=new Map();
function veinTexture(type){
 if(dustRibbons.has(type))return dustRibbons.get(type);
 const tile=document.createElement('canvas');tile.width=640;tile.height=360;
 const ctx=tile.getContext('2d'),img=ctx.createImageData(640,360),px=img.data;
 const rgb=[[173,127,162],[184,166,123],[97,160,226]][type];
 const grain=Float32Array.from({length:65536},(_,i)=>noise(i,3,type+89));
 function fog(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  const k=(j&255)*256,l=((j+1)&255)*256,m=i&255,n=(i+1)&255;
  return (grain[k+m]*(1-a)+grain[k+n]*a)*(1-b)+(grain[l+m]*(1-a)+grain[l+n]*a)*b
 }
 for(let y=0;y<360;y++)for(let x=0;x<640;x++){
  const X=x-320,Y=y-180-24*Math.sin(X/57);
  const dy=Y+43*(fog(x/55,y/66)-.5)+15*(fog(x/23,y/28)-.5);
  const f=.47*fog(x/72,dy/32)+.26*fog(x/38,dy/18)+.16*fog(x/17,dy/8)+.08*fog(x/7,dy/4)+.03*fog(x/3,dy/2);
  const edge=Math.max(0,1-(X/318)**6)*Math.max(0,1-((y-180)/179)**6);
  const thick=32+38*fog(x/80,6);
  const a=edge*(Math.exp(-(dy*dy)/(thick*thick))+.42*Math.exp(-((dy+14)**2)/9500));
  const k=(y*640+x)*4;
  px[k]=rgb[0];px[k+1]=rgb[1];px[k+2]=rgb[2];px[k+3]=Math.min(48,69*a*Math.max(0,f-.19)**1.35)
 }
 ctx.putImageData(img,0,0);dustRibbons.set(type,tile);return tile
}
function paintVeins(){
 const mx=cam.x+cw*.5,my=cam.y+ch*.5;
 g.save();g.globalCompositeOperation='screen';
 fieldLayouts[z].forEach(([x,y],field)=>{
  const dx=mx+(x-mx)*.76,dy=my+(y-my)*.76;
  if(!visibleBase(dx,dy,1490))return;
  g.save();g.translate(dx,dy);g.rotate(.28+noise(z,field,36)*2.5);
  if(field>=3)g.scale(-1,-1);
  g.drawImage(veinTexture(z===0?2:field%3),-1280,-720,2560,1440);g.restore()
 });
 g.restore()
}
function oreLift(u){
 const f=clamp(u,0,1);
 return f*f*(3-2*f)
}
function drawMineral(v,y,lift){
  const angle=t*v.spin+v.phase+lift*.88,s=(angle/(2*Math.PI)%1+1)%1*turnCount,j=Math.floor(s);
  const color=crystals[v.i][1],scale=v.size*(1-.92*lift);
  g.save();g.globalAlpha*=1-lift*lift;
  glow(v.x,y,scale*.88,color+'59');
  g.drawImage(oreFrame(v.i,v.variant,j),v.x-scale/2,y-scale/2,scale,scale);
  g.save();g.globalCompositeOperation='lighter';
  glow(v.x,y,scale*.37,color+'44');g.restore();g.restore();
}
function paintOrbit(){
 const cursor=aim.cursor&&!dlg.open?flightPoint(aim.cursor):null;
 const hover=cursor&&oreAt(cursor);
 for(const v of deposits()){
  if(v.ready||!visibleBase(v.x,v.y,55))continue;
  const selected=extraction?.v===v;
  if(selected&&extraction.elapsed>0)continue;
  const y=v.y,color=crystals[v.i][1];
  drawMineral(v,y,0);
  if(selected||hover===v){
   for(let k=0;k<4;k++)ring(v.x,y,23,color,1.6,k*1.571-.32,k*1.571+.32);
   label(v.x,y-32,crystals[v.i][0],color)
  }
 }
}
function intakeFX(){
 if(oreFlight){
  const {stone,start,endY}=oreFlight;
  const lift=oreLift((t-start)/oreFlightTime);
  drawMineral(stone,stone.y+(endY-stone.y)*lift,lift)
 }
 if(!extraction||!extraction.elapsed)return;
 const {v,elapsed}=extraction,u=elapsed/extractTime,col=crystals[v.i][1];
 const h=v.y-p.y,alpha=oreLift(u/.32)*oreLift((1-u)/.34);
 g.save();g.translate(p.x,p.y);g.globalCompositeOperation='lighter';
 g.globalAlpha=alpha*.82;
 const width=21+1.4*Math.sin(elapsed*4);
 const beam=g.createLinearGradient(-width,0,width,0);
 for(const [k,c] of [[0,'#377dff00'],[.18,'#4085f914'],[.34,'#519cfa45'],[.44,'#78c9ff86'],[.5,'#bde9ffb8'],[.56,'#78c9ff86'],[.66,'#519cfa45'],[.82,'#4085f914'],[1,'#377dff00']])beam.addColorStop(k,c);
 g.fillStyle=beam;g.fillRect(-width,0,2*width,h);
 for(let j=0;j<2;j++){
  g.beginPath();g.moveTo(0,0);
  for(let y=2;y<h;y+=2){
   const w=Math.sin(Math.PI*y/h);
   g.lineTo(w*Math.sin(.066*y+elapsed*4.8+j*Math.PI)*3.3,y)
  }
  g.lineTo(0,h);g.lineWidth=1.8;g.strokeStyle='#b6e4ff47';g.stroke()
 }
 for(let j=0;j<19;j++){
  const f=(u*.95+noise(j,7,33))%1,y=h*(1-f),x=Math.cos(j*5+f*3)*(2+noise(j,8,12)*8);
  g.globalAlpha=alpha*.58*Math.sin(f*Math.PI);g.fillStyle=j%4?'#b8eaff':col;
  g.beginPath();g.ellipse(x,y,.85,1.7,0,0,Math.PI*2);g.fill()
 }
 g.globalAlpha=alpha;glow(0,h,25,col+'69');glow(0,h-6,20,'#8cceff65');g.restore()
 drawMineral(v,v.y,0)
}

function mineralMenu(active){
 return '<div class="oreNav"><button id="refTab" '+(net.enabled?'hidden':'')+'  aria-pressed="'+(active===0)+'">Refining</button><button id="upTab" aria-pressed="'+(active===1)+'">Upgrade</button><button id="coresTab" aria-pressed="'+(active===2)+'">Cores</button><span id="oreCount"></span></div>'
}
function bindMineralMenu(){
 $('refTab').onclick=()=>enrichment();$('upTab').onclick=upgradeLab;$('coresTab').onclick=coreLab;
 paintGems();refreshStocks()
}
function refreshStocks(){
 if(!$('oreCount'))return;
 $('oreCount').textContent='Cargo  '+num(data.ore)+(cruiser()?' / 1,500':'');
 for(const el of dlg.querySelectorAll('[data-stock]'))el.textContent=num(hold()[+el.dataset.stock]);
 for(const b of dlg.querySelectorAll('[data-make]')){
  const batches=availableBatches(+b.dataset.make);
  b.disabled=batches<1;b.title=b.hasAttribute('data-all')?'Refine all · '+batches:'Refine one'
 }
}
function enrichment(){if(net.enabled&&Flight.unlimitedOre)return upgradeLab();if(net.enabled)return msg('Mineral upgrades are offline only');
 if(data.death)return;
 const card=(i,make=false)=>{
  const [name,color]=crystals[i];
  const needs=make?'<div class="cost">'+formulae[i].map(([k,n])=>'<span style="color:'+crystals[k][1]+'">'+n+' '+crystals[k][0]+'</span>').join(' + ')+'</div><div class="produce"><button data-make="'+i+'">Refine</button><button data-make="'+i+'" data-all>Max</button></div>':'';
  return '<div class="minCard" style="--tint:'+color+'"><div class="minFace">'+gemIcon(i)+'<div><b>'+name+'</b><strong data-stock="'+i+'"></strong></div></div>'+needs+'</div>'
 };
 show('Mineral Lab',mineralMenu(0)+'<section id="recipeTree"><div class="materials">'+card(0)+card(1)+card(2)+'</div><svg class="branches" viewBox="0 0 600 22" preserveAspectRatio="none"><path d="M98 0V10H149V22M300 0V10H149M300 10H451V22M502 0V10H451"/></svg><div class="products">'+card(2,true)+card(4,true)+'</div><svg class="branches" viewBox="0 0 600 22" preserveAspectRatio="none"><path d="M149 0V11H451V0M300 11V22"/></svg><div class="rare">'+card(3,true)+'</div><div class="linkOre"></div><div class="rare">'+card(5,true)+'</div></section><div class="labHint">Click a mineral to collect one unit. Both Opal cards share the same stock.</div>','enrich');
 $('recipeTree').onclick=e=>{
  const b=e.target.closest('button[data-make]');if(!b)return;
  const i=+b.dataset.make;
  refineOre(i,b.hasAttribute('data-all')?availableBatches(i):1)
 };
 bindMineralMenu()
}

function coreHold(){return data.cores??(data.cores=[0,0,0])}
function coreLab(){
 const cards=coreHold().map((n,i)=>{
  const [name,tint]=crystals[i];
  return `<article style="--tone:${tint}"><img src="${bitmap('assets/core-'+i+'.webp').src}" alt=""><b>${name} Core</b><strong>${num(n)}</strong></article>`
 }).join('');
 show('Mineral Lab',mineralMenu(2)+'<div class="coreRack">'+cards+'</div><div class="labHint">Complete all 7 layers of a Class A asteroid to recover its core and ore.<br>Collect early for ore only. Drill failure forfeits the entire haul.</div>','enrich');
 bindMineralMenu()
}
