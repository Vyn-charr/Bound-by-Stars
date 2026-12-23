'use strict';
function msg(s){
 const host=$('msg');
 for(const prev of host.children)if(prev.textContent===s){
  const active=prev.getAnimations()[0];
  if(active&&active.playState==='running'){
   if(active.currentTime>2650)active.currentTime=530*Math.max(0,(3750-active.currentTime)/1100);
   else if(active.currentTime>530)active.currentTime=530;
   return
  }
  prev.remove();break
 }
 const line=document.createElement('div');line.textContent=s;
 if(s===denied)line.className='denied';
 host.appendChild(line);
 while(host.childElementCount>3)host.firstElementChild.remove();
 const ease='cubic-bezier(.37,0,.63,1)';
 const anim=line.animate([{opacity:0,easing:ease},{opacity:1,offset:530/3750},{opacity:1,offset:2650/3750,easing:ease},{opacity:0}],{duration:3750,fill:'forwards'});
 anim.onfinish=()=>line.remove()
}
const missions=[['First Intercept','Destroy 3 hostile ships.',3,160],['Precious Cargo','Collect 4 minerals.',4,210],['Beyond the Perimeter','Destroy 4 hostile ships in sectors 2-2 or 2-3.',4,300],['Guardian of the Rift','Destroy the flagship in sector 2-4.',1,550]];
function mission(){return missions[data.stage]||['Open Season','Destroy 5 hostile ships in any sector.',5,200]}
function progress(type,boss=false){let s=data.stage;if((s===1&&type==='ore')||(type==='kill'&&(s===0||s===2&&(z===1||z===2)||s===3&&boss&&z===3||s>=4))){data.count++;let m=mission();if(data.count>=m[2]){data.cash+=m[3];data.stage++;data.count=0;msg('Contract complete · +'+m[3]+' cr')}}save()}
