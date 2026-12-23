'use strict';
for(const b of document.querySelectorAll('#quick button'))for(const node of [...b.childNodes])if(node.nodeType===3)node.remove();
const bar=document.querySelector('nav'),head=document.querySelector('header');
const panels={radio:document.querySelector('.radio'),q:document.querySelector('.quest'),m:document.querySelector('.map'),p:document.querySelector('.pilot'),s:document.querySelector('.sector')};
const allBoxes={...panels,bar,head,dlg};
let prefs={},layer=20;
try{prefs=JSON.parse(localStorage.getItem('ash.layout2'))||{}}catch{}
const storeLayout=()=>{try{localStorage.setItem('ash.layout2',JSON.stringify(prefs))}catch{}};
const baseScale=()=>Math.min(1.85,Math.max(.78,Math.min(innerWidth/994,innerHeight/564)));
const keyOf=el=>el===dlg?'popup'+mode:el.dataset.box;
function place(el){
 if(el.hidden||el===dlg&&!dlg.open)return;
 const W=innerWidth,H=innerHeight,key=keyOf(el),b=prefs[key]||{},d=el===dlg;
 const S=baseScale()*(prefs.factor||1);
 const maxW=el===bar?W-38:W-6;
 const width=el.offsetWidth,height=el.offsetHeight;
 const chart=d&&mode==='map';
 const fit=Math.min((W-14)/width,(H-14)/height);
 const scale=chart?Math.min(fit,Math.min(fit*.95,1.18)*(prefs.factor||1)*(b.scale||1)):Math.min(maxW/width,(H-6)/height,(d?Math.min(1.18,S):S)*(b.scale||1));
 const w=width*scale,h=height*scale,pad=el===bar?16*scale:3;
 let x=(W-w)*.5,y=(H-h)*.5;
 if(el===bar)y=H-h-31*S;
 if(el===head){x=3;y=5}
 if(el===panels.m||el===panels.q){
  x=W-w-10*S;
  y=H-h-9*S;
  if(el===panels.q)y-=147*S*(prefs.m?.y!=null?1:prefs.m?.scale||1)+21*S;
  const br=bar.getBoundingClientRect();
  if(br.right+16*scale>x)y=br.top-7-h-(el===panels.q?147*S*(prefs.m?.scale||1)+21*S:0)
 }
 if(el===panels.p){x=10*S;y=H-h-10*S;if(x+w>bar.getBoundingClientRect().left-16*S)y=bar.getBoundingClientRect().top-h-7}
 if(el===panels.radio){x=W-w-10*S;y=10*S}
 if(el===panels.s){x=10*S;y=42*S}
 if(b.x!=null){x=b.x*(W-w);y=b.y*(H-h)}
 el.style.left=clamp(x,pad,Math.max(pad,W-w-pad))+'px';
 el.style.top=clamp(y,3,Math.max(3,H-h-3))+'px';
 el.style.transform='scale('+scale+')';el.dataset.scale=scale;
 if(el===bar){
  const above=x<W/2+95&&x+w>W/2-95&&y>H*.6;
  $('dmz').style.setProperty('--zoneBottom',(above?H-y+12:Math.min(60,H*.09))+'px')
 }
}
function layout(){[bar,head,panels.m,panels.q,panels.p,panels.s,panels.radio,dlg].forEach(place)}
function animateBox(el,btn,open){
 el.getAnimations().forEach(a=>a.cancel());
 const a=el.getBoundingClientRect(),b=btn.getBoundingClientRect();
 const small={transform:'translate('+(b.left+b.width/2-a.left)+'px,'+(b.top+b.height/2-a.top)+'px) scale(.05)',opacity:0};
 const full={transform:el.style.transform,opacity:1};
 return el.animate(open?[small,full]:[full,small],{duration:225,easing:'cubic-bezier(.2,.72,.26,1)'})
}
function toggleBox(id,on){
 const el=panels[id],btn=$('t'+id),b=prefs[id]??={};
 if(id==='radio'&&!on)for(const line of $('msg').querySelectorAll('[data-radio]'))line.remove();
 b.open=on;storeLayout();btn.classList.toggle('on',on);btn.setAttribute('aria-expanded',on);
 if(on){el.hidden=false;el.style.zIndex=++layer;place(el);animateBox(el,btn,true)}
 else animateBox(el,btn,false).onfinish=()=>{el.hidden=true}
}
for(const [id,el] of Object.entries(panels)){
 const btn=$('t'+id),open=prefs[id]?.open??(id==='q'||id==='m'||id==='radio');
 el.hidden=!open;btn.classList.toggle('on',open);btn.setAttribute('aria-expanded',open);
 btn.onclick=()=>toggleBox(id,!btn.classList.contains('on'));$('x'+id).onclick=()=>toggleBox(id,false)
}
for(const [id,el] of Object.entries(allBoxes)){
 el.dataset.box=id;
 const grip=document.createElement('span');grip.className='grip';grip.title='Resize';el.append(grip);
 let moved=false;
 el.addEventListener('pointerdown',e=>{
  moved=false;
  if(e.button!==0)return;
  if(el===bar&&e.target.closest("button[data-action]"))return;
  const resize=e.target===grip;
  if(!resize&&el===dlg&&!e.target.closest('h2,#content>small:first-child'))return;
  if(!resize&&el!==head&&el!==bar&&e.target.closest('button,input,canvas,select'))return;
  const key=keyOf(el),state=prefs[key]??={},orig=state.scale||1,rect=el.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;
  if(el!==dlg)el.style.zIndex=++layer;
  function move(ev){
   const dx=ev.clientX-sx,dy=ev.clientY-sy;
   if(!moved&&Math.hypot(dx,dy)<4)return;
   if(!moved){moved=true;el.getAnimations().forEach(a=>a.cancel());if(el.hasPointerCapture(ev.pointerId)||ev.isTrusted)el.setPointerCapture(ev.pointerId)}
   if(resize)state.scale=clamp(orig*(1+(dx*rect.width+dy*rect.height)/(rect.width**2+rect.height**2)),.5,2);
   const factor=resize?state.scale/orig:1;
   state.x=clamp((rect.left+(resize?0:dx))/Math.max(1,innerWidth-rect.width*factor),0,1);
   state.y=clamp((rect.top+(resize?0:dy))/Math.max(1,innerHeight-rect.height*factor),0,1);
   place(el);if(el===panels.m&&!prefs.q?.y)place(panels.q)
  }
  function stop(){window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',stop);window.removeEventListener('pointercancel',stop);if(moved){storeLayout();setTimeout(()=>moved=false,100)}}
  window.addEventListener('pointermove',move);window.addEventListener('pointerup',stop);window.addEventListener('pointercancel',stop)
 });
 el.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopImmediatePropagation()}},true);
 el.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey||el===dlg&&mode!=='map'&&!e.target.closest('h2,.grip,#content>small:first-child'))return;
  e.preventDefault();e.stopPropagation();
  const b=prefs[keyOf(el)]??={};const current=el===dlg&&mode==='map'?Number(el.dataset.scale)/(Math.min(.95*Math.min((innerWidth-14)/el.offsetWidth,(innerHeight-14)/el.offsetHeight),1.18)*(prefs.factor||1)):b.scale||1;b.scale=clamp(current*Math.exp(-Math.sign(e.deltaY)*.08),.5,2);layout();storeLayout()
 },{passive:false})
}
window.addEventListener('resize',layout);
function popupButton(){return $(({developer:'devButton',enrich:'enrich',settings:'settings',map:'atlas',hang:'hang',roster:'pilots',help:'help'})[mode]||'tp')}
function openPopup(){place(dlg);animateBox(dlg,popupButton(),true)}
function hidePopup(){if(!dlg.open||mode==='create'||mode==='dead')return;animateBox(dlg,popupButton(),false).onfinish=()=>dlg.close()}
$('close').onclick=hidePopup;
dlg.addEventListener('cancel',e=>{e.preventDefault();hidePopup()});
new ResizeObserver(()=>{if(dlg.open)place(dlg)}).observe(dlg);
$('enrich').onclick=enrichment;$('settings').onclick=()=>interfaceSettings(true);
function layoutControls(){
 const slider=$('uiscale');slider.value=Math.round((prefs.factor||1)*100);$('uiscaleOut').textContent=slider.value+'%';
 slider.oninput=()=>{prefs.factor=slider.value/100;$('uiscaleOut').textContent=slider.value+'%';storeLayout();layout()};
 $('layoutReset').onclick=()=>{prefs={};storeLayout();for(const id in panels)toggleBox(id,id==='q'||id==='m'||id==='radio');bar.classList.remove('compact');tray('lasers');layoutControls();layout()}
}
function blank(){const node=document.createElement('span');node.className='blank';return node}
for(let n=0;n<5;n++)$('sections').append(blank());
for(const [id,name] of Object.entries({fire:'Laser fire · 1',battery:'Switch laser · 4',rocket:'Rocket · 2',boost:'Boost · 3 · Double speed · Cruisers 5 s / others 3 s · 7 s recharge',use:'Interact · E',hang:'Hangar · H'})){
 const b=$(id);b.title=name;b.setAttribute('aria-label',name)
}
$('fold').onclick=()=>{
 const compact=bar.classList.contains('compact');
 if(compact)bar.classList.remove('compact');
 for(const el of [$('sections'),$('tray')]){
  el.getAnimations().forEach(a=>a.cancel());
  const anim=el.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translate(-120px,28px) scale(.05)'}],{direction:compact?'reverse':'normal',duration:205,easing:'ease-in-out'});
  if(el===$('sections'))anim.onfinish=()=>bar.classList.toggle('compact',!compact)
 }
 $('fold').textContent=compact?'⌄':'⌃'
};
layout();
