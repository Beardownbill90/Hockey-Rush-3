'use strict';
// Fixed-size wear history; the marks survive faceoffs, celebrations and saved games.
let skateCuts=[],skateCutRevision=0,cutAnchors=new Map(),cutSampleAt=0;
function resetIceWear(){skateCuts=[];cutAnchors.clear();cutSampleAt=0;skateCutRevision++}
function addSkateCut(x,z,x2,z2,width,hard){
 if(Math.abs(x)>26||Math.abs(x2)>26||Math.abs(z)>65||Math.abs(z2)>65)return;
 if(skateCuts.length>=4800)skateCuts.splice(0,120);
 skateCuts.push([x,z,x2,z2,width,hard?1:0]);skateCutRevision++;
}
function sampleIceWear(){
 if(!iceActive||state!=='play'||faceoffTimer>0||cinematicMode){cutAnchors.clear();return}
 if(iceClock<cutSampleAt)return;cutSampleAt=iceClock+.16;
 for(let p of icePlayers){
  if(p.dead){cutAnchors.delete(p);continue}
  const x=(p.x-280)/10,z=(p.y-740)/10,a=p.angle||0,speed=Math.hypot(p.vx||0,p.vy||0),old=cutAnchors.get(p);
  cutAnchors.set(p,{x,z,a,speed});if(!old||speed<25)continue;
  let dx=x-old.x,dz=z-old.z,d=Math.hypot(dx,dz);if(d<.22||d>7)continue;
  let turn=Math.abs(Math.atan2(Math.sin(a-old.a),Math.cos(a-old.a))),hard=turn>.25||old.speed-speed>45;
  for(let side of [-1,1]){
   // Each blade leaves a separate thin groove with a slightly different stride.
   let off=side*(.48+.12*Math.sin(p.phase||0)),ox=Math.cos(old.a)*off,oz=Math.sin(old.a)*off,nx=Math.cos(a)*off,nz=Math.sin(a)*off;
   addSkateCut(old.x+ox,old.z+oz,x+nx,z+nz,hard?.11:.045,hard);
  }
  if(hard){let px=-dz/d,pz=dx/d;addSkateCut(x-px*.8,z-pz*.8,x+px*.8-dx*.18,z+pz*.8-dz*.18,.13,true)}
 }
}
const wearNew=newMatch;newMatch=function(){resetIceWear();wearNew()};
const wearCapture=captureGame;captureGame=function(){let m=wearCapture();if(m?.hockey)m.hockey.skateCuts=skateCuts;return m};
const wearResume=resumeSavedGame;resumeSavedGame=function(){let old=pendingMatch?.hockey?.skateCuts,ok=wearResume();resetIceWear();if(ok&&Array.isArray(old)){skateCuts=old.slice(-4800).filter(v=>Array.isArray(v)&&v.length===6&&v.every(Number.isFinite));skateCutRevision++}return ok};
const wearUpdate=update;update=function(dt){wearUpdate(dt);sampleIceWear()};
