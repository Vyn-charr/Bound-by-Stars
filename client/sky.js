'use strict';
const sectorSkies=["assets/art-37.png", "assets/centauri-22.png", "assets/art-39.webp", "assets/art-40.webp"].map(bitmap).concat(skies[1],skies[0]);
const orbits=[
 [],
 [],[[2,6900,3100,450,.14]],[],[],[[0,8800,4700,395,.13]]
];
for(const layer of orbits)for(const body of layer){body[1]*=2;body[2]*=2}
function skyFrame(){
 const depth=[.024,.035,.039,.032,.046,.031][z];
 const im=sectorSkies[z],aspect=im.naturalWidth/(im.naturalHeight||1)||1;
 const width=Math.max(cw+(W+8400)*depth,(ch+(H+8400)*depth)*aspect);
 if(z===4){
  const scaled=Math.max(width*.92,cw,ch*aspect);
  const travel=Math.min(depth,(scaled-cw)/(W+8400),(scaled/aspect-ch)/(H+8400));
  return {im,depth:Math.max(0,travel),width:scaled,height:scaled/aspect};
 }
 return {im,depth,width,height:width/aspect};
}
// The distant sky is framed in screen pixels, independent of flight zoom.

const ashharrWorld=bitmap('assets/art-42.png');
function homeView(cx,cy,w,h){
 const sw=Math.max(w*1.042,h*1.044*1672/941),sh=sw*941/1672;
 // One scalar per depth layer keeps the displacement parallel to camera motion.
 const skyRate=Math.min(.027*w/oldW,.037*h/oldH,(sw-w)*.36/(oldW/2+4200),(sh-h)*.5/(oldH/2+4200));

 const radius=Math.min(1.21*h,.78*w),R=.978*radius;
 const ox=Math.min(.12*w,.665*w-R),oy=R+.045*h;
 const sx=start.x,sy=start.y-ch*.03;
 // Calibrate a constant parallax rate on the station-to-gate route.
 const tx=(oldW-sx)*.875,ty=(oldH-start.y)*.875;
 const ax=(w-sw)*.36+(oldW/2-sx)*skyRate+sw*302/1672-ox;
 const ay=(h-sh)*.5+(oldH/2+oldH-sy)*skyRate+sh*598/941-oy;
 const dot=ax*tx+ay*ty,len=Math.max(1,tx*tx+ty*ty);
 const rate=skyRate+1.055*(Math.sqrt(Math.max(0,dot*dot+len*(R*R-ax*ax-ay*ay)))-dot)/len;
 // Preserve the sun's position at the original emergence point.
 const drift=skyRate*1.42;
 const sunX=ox+ax-tx*skyRate+(sx+tx-cx)*drift;
 const sunY=oy+ay-ty*skyRate+(sy+ty-cy)*drift;
 const u=302/1672,v=598/941,pad=4750;
 const bw=Math.max(sw,(sunX+(cx+pad)*drift)/u,(w-sunX+(W+pad-cx)*drift)/(1-u),
   (sunY+(cy+pad)*drift)/v*1672/941,(h-sunY+(H+pad-cy)*drift)/(1-v)*1672/941);
 const bh=bw*941/1672;
 return {sw:bw,sh:bh,x:sunX-bw*u,y:sunY-bh*v,sunX,sunY,rate,px:ox-(cx-sx)*rate,py:oy-(cy-sy)*rate,radius};
}
function stellarSurface(time){
 const N=128,period=512;
 let state=stellarSurface.cache;
 if(!state){
  const disc=document.createElement('canvas');disc.width=disc.height=N;
  const ctx=disc.getContext('2d'),img=ctx.createImageData(N,N);
  const texture=new Float32Array(period*N),longitudes=new Float32Array(N*N),angles=new Float32Array(N*N);
  function grain(x,y,p){
   const X=x/p,Y=y/p,i=Math.floor(X),j=Math.floor(Y),k=(i+1)%(period/p);
   let a=X-i,b=Y-j;a*=a*(3-2*a);b*=b*(3-2*b);
   return (1-b)*((1-a)*noise(i,j,p)+a*noise(k,j,p))+b*((1-a)*noise(i,j+1,p)+a*noise(k,j+1,p))
  }
  for(let y=0;y<N;y++){
   for(let x=0;x<period;x++)texture[y*period+x]=.32*grain(x,y,16)+.27*grain(x,y,6.4)+.24*grain(x,y,2)+.17*grain(x,y,1);
   for(let x=0;x<N;x++){
    const a=(x+.5)/64-1,b=(y+.5)/64-1,i=y*N+x;
    const mu=Math.sqrt(Math.max(0,1-a*a-b*b));
    angles[i]=mu;longitudes[i]=period*(.5+Math.atan2(a,mu)/(2*Math.PI))
   }
  }
  state=stellarSurface.cache={disc,ctx,img,texture,longitudes,angles,last:-1}
 }
 if(time-state.last<.05&&time>=state.last)return state.disc;
 const {disc,ctx,img,texture,longitudes,angles}=state;state.last=time;
 for(let y=0;y<N;y++){
  const drift=time*(6.6-1.6*((y-64)/64)**2);
  for(let x=0;x<N;x++){
   const i=y*N+x,mu=angles[i];if(!mu)continue;
   const lon=longitudes[i]+drift,a=Math.floor(lon),b=lon-a;
   const cell=texture[y*period+(a&511)]*(1-b)+texture[y*period+((a+1)&511)]*b;
   const heat=(cell-.50)*1.7+.46*mu;
   img.data[4*i]=248+heat*62;img.data[4*i+1]=111+heat*158;img.data[4*i+2]=27+heat*112;img.data[4*i+3]=255
  }
 }
 ctx.putImageData(img,0,0);return disc
}
function drawSun(x,y,sw,clearance){
 const pulse=1+.031*Math.sin(t*2.7)+.018*Math.sin(t*5.13+.4)+.012*Math.sin(t*1.14);
 const r=clamp(sw*.00163,1.8,4.2);
 g.save();g.translate(x,y);
 const cover=sw*.081;
 const sky=g.createRadialGradient(0,0,0,0,0,cover);
 for(const [f,col] of [[0,'#5b3b2b'],[.18,'#483128'],[.36,'#302527f4'],[.65,'#201e237e'],[1,'#141a2300']])sky.addColorStop(f,col);
 g.fillStyle=sky;g.fillRect(-cover,-cover,2*cover,2*cover);
 // First light at the rim, then a short bloom as the tiny disc clears it.
 const phase=clamp((clearance+r)/(2.6*r),0,1),reveal=phase*phase*(3-2*phase);
 const outer=r*56;
 const halo=g.createRadialGradient(0,0,0,0,0,outer);
 for(const [f,col] of [[0,'#ffffed'],[.027,'#fff5cd'],[.061,'#ffb354f8'],[.13,'#ff842fe2'],[.27,'#ff722695'],[.55,'#ff631536'],[.8,'#ff530c0f'],[1,'#ff460000']])halo.addColorStop(f,col);
 g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,pulse*(.04+.95*reveal));g.fillStyle=halo;
 g.fillRect(-outer,-outer,2*outer,2*outer);
 g.save();g.rotate(t*.058);
 for(let i=0;i<16;i++){
  const len=r*(i%4===0?43:i%2===0?21:10)*(1+.025*Math.sin(t*1.52+i));
  const beam=g.createLinearGradient(0,0,len,0);
  beam.addColorStop(0,'#fffada');beam.addColorStop(.14,'#ffd397ae');beam.addColorStop(.48,'#ffb25e4b');beam.addColorStop(1,'#ff863000');
  g.globalAlpha=pulse*reveal*(i%4===0?.91:.58);g.fillStyle=beam;
  g.beginPath();g.moveTo(0,-r*.52);g.lineTo(len,0);g.lineTo(0,r*.52);g.fill();g.rotate(Math.PI/8);
 }
 g.restore();
 g.globalAlpha=1;g.globalCompositeOperation='source-over';g.drawImage(stellarSurface(t),-r,-r,r*2,r*2);
 g.globalCompositeOperation='lighter';g.globalAlpha=.78+2*(pulse-1);g.fillStyle='#ffedc5';
 g.beginPath();g.arc(0,0,r*.91,0,Math.PI*2);g.fill();g.restore()
}
// Shade the visible hemisphere with a grazing key light and a cool sky fill.
function lightShell(){
 if(lightShell.map)return lightShell.map;
 const c=document.createElement('canvas'),N=768;c.width=c.height=N;
 const ctx=c.getContext('2d'),buf=ctx.createImageData(N,N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=(2*x+1)/N-1,v=(2*y+1)/N-1,depth=Math.sqrt(Math.max(0,1-u*u-v*v));
  const cosine=.68*u-.733*depth,day=Math.sqrt(clamp((cosine+.05)/.73,0,1))*clamp((u-.38)/.46,0,1);
  const i=(y*N+x)*4;
  buf.data[i]=3;buf.data[i+1]=10;buf.data[i+2]=21;buf.data[i+3]=217-176*day;
 }
 ctx.putImageData(buf,0,0);return lightShell.map=c
}
// Cache only the sunlit atmospheric arc. Both altitude and angle fade continuously.
function litArc(){
 if(litArc.image)return litArc.image;
 const c=document.createElement('canvas'),R=1024;
 c.width=512;c.height=2048;
 const a=c.getContext('2d');a.translate(-576,R);
 const ring=a.createRadialGradient(0,0,R*.86,0,0,R*1.06);
 for(const [f,col] of [[0,'#5a91e500'],[.4,'#699fe419'],[.6,'#75b6ff59'],[.68,'#bde5ffc4'],[.7,'#fff6deff'],[.715,'#afdfffba'],[.76,'#639ffa67'],[.86,'#427be822'],[1,'#396be000']])ring.addColorStop(f,col);
 a.fillStyle=ring;a.fillRect(576,-R,512,2*R);
 a.globalCompositeOperation='destination-in';
 const arc=a.createLinearGradient(576,0,R,0);
 for(const [f,col] of [[0,'#0000'],[.26,'#0000000c'],[.6,'#00000048'],[.87,'#000000ba'],[1,'#000']])arc.addColorStop(f,col);
 a.fillStyle=arc;a.fillRect(576,-R,512,2*R);
 return litArc.image=c
}
let flareStart=-Infinity,previousGap=null;
function sunriseGlow(x,y,sw,gap){
 const r=clamp(sw*.00163,1.8,4.2);
 if(previousGap!==null&&previousGap<0&&gap>=0&&t-flareStart>1.5)flareStart=t;
 previousGap=gap;
 const f=clamp((gap+r)/(2*r),0,1),visible=f*f*(3-2*f);
 if(!visible)return;
 const age=t-flareStart;
 const burst=age>=0?Math.exp(-age*3.7)*Math.min(1,age*18):0;
 g.save();g.translate(x,y);g.globalCompositeOperation='lighter';
 function bloom(size,strength){
  const b=g.createRadialGradient(0,0,0,0,0,size);
  for(const [u,col] of [[0,'#fffff8'],[.055,'#fff6d5f5'],[.14,'#ffd891ad'],[.32,'#ff934855'],[.62,'#ff72221b'],[1,'#ff762000']])b.addColorStop(u,col);
  g.globalAlpha=visible*strength;g.fillStyle=b;g.fillRect(-size,-size,2*size,2*size)
 }
 bloom(r*31,.84);
 if(burst>.002){bloom(r*90,burst);g.scale(1,.12);bloom(r*115,burst*.85)}
 g.restore()
}
// Far inside totality only the light angle changes. Reuse the dark hemisphere
// across small movements, while positioning its centre with subpixel precision.
let nightDisc=null;
function drawLimb(px,py,r,sx,sy){
 if(Math.hypot(sx-px,sy-py)>r*.92)return orbitLimb(px,py,r,sx,sy,g);
 const angle=Math.atan2(sy-py,sx-px);
 const size=Math.min(1792,Math.ceil(r*2.1*(c.width/innerWidth)));
 if(!nightDisc||size!==nightDisc.canvas.width||Math.abs(nightDisc.angle-angle)>.022){
  const canvas=nightDisc?.canvas||document.createElement('canvas');
  if(canvas.width!==size)canvas.width=canvas.height=size;
  const q=canvas.getContext('2d');q.clearRect(0,0,size,size);
  orbitLimb(size/2,size/2,size/2.1,size/2+100*Math.cos(angle),size/2+100*Math.sin(angle),q);
  nightDisc={canvas,angle}
 }
 g.drawImage(nightDisc.canvas,px-r*1.05,py-r*1.05,r*2.1,r*2.1)
}
function orbitLimb(px,py,r,sx,sy,g){
 g.save();g.translate(px,py);
 const R=r*.978;
 // The projected star clears the limb at zero. Spread the dawn across
 // a short stretch of flight, independent of frame rate and flight zoom.
 const d=Math.hypot(sx-px,sy-py),gap=d-R;
 const phase=clamp((gap+R*.003)/(.067*R),0,1);
 const dawn=phase*phase*(3-2*phase);

 g.save();g.beginPath();g.arc(0,0,R,0,Math.PI*2);g.clip();
 g.drawImage(ashharrWorld,-r,-r,2*r,2*r);
 g.save();g.rotate(Math.atan2(sy-py,sx-px));g.drawImage(lightShell(),-R,-R,2*R,2*R);g.restore();
 // Preserve a faint cool silhouette and cloud structure in eclipse.
 g.save();g.fillStyle='#020813';g.globalAlpha=.74*(1-dawn);
 g.fillRect(-r,-r,2*r,2*r);g.restore();
 g.globalAlpha=.23;
 const haze=g.createRadialGradient(0,0,R*.46,0,0,R);
 for(const [f,col] of [[0,'#729ccb00'],[.68,'#719cc31a'],[.91,'#709fd54a'],[.98,'#78ade488'],[1,'#b5dafeef']])haze.addColorStop(f,col);
 g.fillStyle=haze;g.fillRect(-r,-r,2*r,2*r);g.restore();
 const air=g.createRadialGradient(0,0,R*.96,0,0,R*1.05);
 for(const [f,col] of [[0,'#5097ff00'],[.31,'#70bcff29'],[.44,'#a6daff95'],[.51,'#74c5ff62'],[.68,'#377fe528'],[1,'#245ed100']])air.addColorStop(f,col);
 g.globalCompositeOperation='screen';g.globalAlpha=.38;g.fillStyle=air;g.fillRect(-1.06*R,-1.06*R,2.12*R,2.12*R);
 const u=clamp((gap/R+.029)/.047,0,1);
 g.rotate(Math.atan2(sy-py,sx-px));
 g.globalAlpha=.08+.92*u*u*(3-2*u);
 g.drawImage(litArc(),R*.5625,-R,R*.5,2*R);
 g.restore()
}
// A single field of interstellar dust spans the home sector.
const nebulaMist=bitmap('assets/art-43.webp'),ashMoon=bitmap('assets/art-44.webp');
function paintMist(ctx,x,y,w,h){
 if(!nebulaMist.naturalWidth)return;
 ctx.save();
 ctx.globalAlpha*=.64;
 ctx.drawImage(nebulaMist,x,y,w,h);
 ctx.restore();
}
function drawVeil(cx,cy,w,h,rate){
 const depth=rate*.32,pad=4800;
 const width=w+(W+2*pad)*depth,height=h+(H+2*pad)*depth;
 paintMist(g,-(cx+pad)*depth,-(cy+pad)*depth,width,height);
}
function drawAshMoon(cx,cy,w,h,rate,sunX,sunY){
 if(!ashMoon.naturalWidth)return;
 const depth=rate*.46,r=Math.min(w*.072,h*.108);
 const x=w*.79+(W-950-cx)*depth,y=h*.215+(800-cy)*depth;
 if(x-r>w||y+r<0||x+r<0||y-r>h)return;
 g.save();
 g.translate(x,y);
 g.rotate(Math.atan2(y-sunY,x-sunX));
 g.drawImage(ashMoon,-r,-r,r*2,r*2);
 g.restore();
}
// Reuse the opaque background while parked in full eclipse. Dust and
// moving foreground objects are still painted at the current frame time.
let parkedSky=null;
function homeSky(cx,cy){
 const im=sectorSkies[0],w=innerWidth,h=innerHeight;
 if(!im.naturalWidth)return;
 const {sw,sh,x,y,px,py,radius,sunX,sunY,rate}=homeView(cx,cy,w,h);
 g.save();g.scale(1/flightZoom,1/flightZoom);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='low';
 const gap=Math.hypot(sunX-px,sunY-py)-.978*radius;
 const cacheable=gap < -Math.max(245,sw*.085) && !p.moving && c.width*c.height<=8500000;
 const key=[cx,cy,w,h,c.width,c.height].join('/');
 if(cacheable&&parkedSky?.key===key){
  g.drawImage(parkedSky.canvas,0,0,w,h);
 }else{
 g.drawImage(im,x,y,sw,sh);
 homeDust(cx,cy,rate*.28,99,.31,.74,0);
 drawVeil(cx,cy,w,h,rate);

 if(gap>-Math.max(245,sw*.085))drawSun(sunX,sunY,sw,gap);
 drawAshMoon(cx,cy,w,h,rate,sunX,sunY);
 if(ashharrWorld.naturalWidth&&px+radius*1.07>0&&py-radius*1.07<h){
  drawLimb(px,py,radius,sunX,sunY);
 }
 sunriseGlow(sunX,sunY,sw,gap);
  if(cacheable){
   const buffer=parkedSky?.canvas||document.createElement('canvas');
   if(buffer.width!==c.width||buffer.height!==c.height){buffer.width=c.width;buffer.height=c.height}
   buffer.getContext('2d').drawImage(c,0,0);
   parkedSky={canvas:buffer,key}
  }else if(parkedSky)parkedSky.key=null
 }
 homeDust(cx,cy,.36,129,.42,.71,1);
 homeDust(cx,cy,.84,177,.55,.88,2);
 homeDust(cx,cy,1.41,233,.73,1.07,3);
 g.restore()
}
function homeDust(cx,cy,d,spacing,minR,maxR,i){
 const scale=i?Math.pow(Math.max(.35,flightZoom),.48):1;
 const w=innerWidth/scale,h=innerHeight/scale;
 const ox=cx*d-w/2,oy=cy*d-h/2,seed=820+i*19;
 g.save();g.scale(scale,scale);g.fillStyle='white';
 for(let a=Math.floor(ox/spacing)-1;a<=Math.ceil((ox+w)/spacing);a++)
 for(let b=Math.floor(oy/spacing)-1;b<=Math.ceil((oy+h)/spacing);b++){
  const phase=6.283*noise(a,b,seed+2);
  const x=(a+noise(a,b,seed))*spacing-ox;
  const y=(b+noise(a,b,seed+1))*spacing-oy;
  if(x<-3||x>w+3||y<-3||y>h+3)continue;
  const size=minR+(maxR-minR)*noise(a,b,seed+3);
  g.globalAlpha=(i?.46:.23)+.41*noise(a,b,seed+4)+.065*Math.sin(t*.84+phase);
  g.beginPath();g.arc(x,y,size,0,Math.PI*2);g.fill()
 }
 g.restore()
}
// Extend the original nebula with a native-resolution procedural star field.
const centauriArt={scale:.81,top:.066};
function centauriSky(){
 if(centauriSky.cache)return centauriSky.cache;
 const c=document.createElement('canvas'),w=c.width=3840,h=c.height=2160;
 const a=c.getContext('2d',{alpha:false}),{scale,top}=centauriArt;
 a.fillStyle='#010409';a.fillRect(0,0,w,h);
 a.imageSmoothingQuality='high';
 a.drawImage(sectorSkies[1],0,h*top,w*scale,h*scale);
 function feather(x,y,u,v){
  const fade=a.createLinearGradient(x,y,u,v);
  fade.addColorStop(0,'#01040900');fade.addColorStop(1,'#010409');
  a.fillStyle=fade;a.fillRect(0,0,w,h)
 }
 feather(.65*w,0,.809*w,0);
 feather(0,.16*h,0,.067*h);
 feather(0,.75*h,0,.875*h);
 for(let i=0;i<16600;i++){
  const x=w*noise(i,8,12),y=h*noise(i,9,12),power=noise(i,10,12)**6;
  const size=.65+power*1.78;
  a.fillStyle=['#b6d7ff','#fff7e6','#dfeaff'][i%3];
  a.globalAlpha=.18+.58*power;
  a.fillRect(x,y,size,size);
  if(power>.95){a.globalAlpha=.09;a.fillRect(x-2,y-2,size+4,size+4)}
 }
 return centauriSky.cache=c
}
function centauriFrame(sw,sh,cx,cy,aspect){
 const depth=Math.min(sw/205000,sh/113000)/3;
 const padX=(W+8400)*depth,padY=(H+8400)*depth;
 const w=Math.max(sw+padX,(sh+padY)*aspect),h=w/aspect;
 const x=(sw+padX-w)*.155-(clamp(cx,-4200,W+4200)+4200)*depth;
 const y=(sh+padY-h)*.424-(clamp(cy,-4200,H+4200)+4200)*depth;
 return [x,y,w,h]
}
function centauriBodies(cx,cy,w,h,[left,top,width,height]){
 const sunX=left+width*centauriArt.scale*322.5/1672;
 const sunY=top+height*(centauriArt.top+centauriArt.scale*415.5/941);
 const r=Math.min(w*.078,h*.121);
 const x=clamp(cx/W,0,1),y=clamp(1-cy/H,0,1);
 const u=x*(1.65-.65*x),v=y*(1.48-.48*y);
 const px=sunX+r*(.09+2.35*v-.82*u),py=sunY+r*(.07+2.55*v+1.65*u);
 return {sunX,sunY,r,px,py,mx:px+1.59*r,my:py-.8*r,gap:Math.hypot(sunX-px,sunY-py)-r}
}
// The terminator follows the projected stellar direction on a sphere.
function centauriShadow(phase){
 const key=Math.round(phase*128);
 if(centauriShadow.key===key)return centauriShadow.canvas;
 const c=centauriShadow.canvas||document.createElement('canvas'),n=320;
 c.width=c.height=n;
 const a=c.getContext('2d'),buf=a.createImageData(n,n),angle=key/128*1.52;
 const lx=Math.sin(angle),lz=-Math.cos(angle);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(2*i+1)/n-1,y=(2*j+1)/n-1,z=Math.sqrt(Math.max(0,1-x*x-y*y));
  const light=Math.sqrt(clamp((x*lx+z*lz+.03)/.9,0,1)),k=(j*n+i)*4;
  buf.data[k]=2;buf.data[k+1]=8;buf.data[k+2]=19;buf.data[k+3]=236-205*light
 }
 a.putImageData(buf,0,0);centauriShadow.key=key;return centauriShadow.canvas=c
}
function distantHome(cx,cy,w,h,frame){
 const {sunX,sunY,r,px,py,mx,my,gap}=centauriBodies(cx,cy,w,h,frame);
 const phase=clamp((gap/r+.52)/3.05,0,1),mr=r*.224;
 drawSun(sunX,sunY,Math.min(w,h*1.78),gap);
 g.save();g.translate(px,py);
 g.save();g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.clip();
 g.fillStyle='#030914';g.fillRect(-r,-r,2*r,2*r);
 g.drawImage(ashharrWorld,-1.024*r,-1.024*r,2.048*r,2.048*r);
 const angle=Math.atan2(sunY-py,sunX-px);
 g.rotate(angle);g.drawImage(centauriShadow(phase),-r,-r,2*r,2*r);g.restore();
 const air=g.createRadialGradient(0,0,.85*r,0,0,1.15*r);
 for(const [s,col] of [[0,'#499aff00'],[.38,'#499aff18'],[.49,'#91d4ff86'],[.51,'#6bbaff62'],[.61,'#509aff21'],[1,'#396eee00']])air.addColorStop(s,col);
 g.globalCompositeOperation='screen';g.fillStyle=air;g.fillRect(-1.16*r,-1.16*r,2.32*r,2.32*r);
 g.rotate(angle);g.globalAlpha=Math.min(1,phase*2);
 g.drawImage(litArc(),r*.5625,-r,r*.5,2*r);g.restore();
 g.save();g.translate(mx,my);g.rotate(Math.atan2(my-sunY,mx-sunX));
 g.drawImage(ashMoon,-mr,-mr,mr*2,mr*2);g.restore()
}
function skyLayers(){
 if(z===0){homeSky(cam.x+cw/2,cam.y+ch/2);return}
 if(z===1){
  // Centauri's distant sky stays fixed under zoom. Keep the binary in frame.
  const cx=p.x,cy=p.y,sw=innerWidth,sh=innerHeight;
  const sky=centauriSky(),aspect=sky.width/sky.height;
  g.save();g.scale(1/flightZoom,1/flightZoom);
  g.imageSmoothingQuality='low';
  const frame=centauriFrame(sw,sh,cx,cy,aspect);
  g.drawImage(sky,...frame);
  distantHome(cx,cy,sw,sh,frame);
  homeDust(cx,cy,.12,129,.42,.71,1);
  homeDust(cx,cy,.28,177,.55,.88,2);
  g.restore()
 }else{
 const {im,depth,width,height}=skyFrame(),cx=cam.x+cw/2,cy=cam.y+ch/2;
 sprite(im,cw/2+(W/2-cx)*depth,ch/2+(H/2-cy)*depth,width,height);
 }
 const cx=cam.x+cw/2,cy=cam.y+ch/2;
 for(const [index,x,y,size,d] of orbits[z])
  sprite(bodies[index],cw/2+(x-cx)*d,ch/2+(y-cy)*d,size,size);
 if(z!==1)driftRocks(.48,8,14,.60);
}
function noise(x,y,salt){
 const value=Math.sin(x*127.1+y*311.7+salt*74.7)*43758.5453;
 return value-Math.floor(value);
}
function driftRocks(depth,density,size,opacity){
 if(flightZoom<.16)return;
 const spacing=depth>1?450:245,ox=(cam.x+cw/2)*depth-cw/2,oy=(cam.y+ch/2)*depth-ch/2;
 g.save();g.globalAlpha=opacity;
 for(let ix=Math.floor((ox-size*2)/spacing);ix<=Math.floor((ox+cw+size*2)/spacing);ix++){
  for(let iy=Math.floor((oy-size*2)/spacing);iy<=Math.floor((oy+ch+size*2)/spacing);iy++){
   const seed=z*10+depth;
   if(noise(ix,iy,seed)>density/42)continue;
   const x=(ix+noise(ix,iy,seed+1))*spacing-ox,y=(iy+noise(ix,iy,seed+2))*spacing-oy;
   const radius=size*(.48+noise(ix,iy,seed+3));
   sprite(bodies[3],x,y,radius*1.5,radius,noise(ix,iy,seed+4)*6.28+t*.009)
  }
 }
 g.restore()
}
