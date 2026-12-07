'use strict';
// The sequel retains existing game modes, with a new presentation and skill layer.
let rushHistory=[],rushReplay=null,rushLastSample=-1,rushPokeUntil=0;
function rushSnapshot(){return{t:iceClock,puck:{x:puck.x,y:puck.y},players:icePlayers.map(p=>({...p,stats:p.stats}))}}
function rushReplayFrame(){if(!rushReplay||cinematicMode!=='goal'||faceoffTimer<=3)return null;let t=(performance.now()-rushReplay.start)/1000;if(t>2.45)return null;let a=rushReplay.frames,idx=Math.min(a.length-1,Math.floor(t/2.45*(a.length-1)));return a[idx]}
// Goal cameras show the live scorer and teammates, never a replay.
const rushGoal=scoreGoal;scoreGoal=function(side){rushReplay=null;rushGoal(side)};
const rushCamera=hrCamera;hrCamera=function(aspect){let f=rushReplayFrame();if(f){let x=(f.puck.x-280)/10,z=(f.puck.y-740)/10;return{eye:[x+24,31,z+44],at:[x,1,z],fov:aspect<1?70:59}}return rushCamera(aspect)};
const rushNew=newMatch;newMatch=function(){rushHistory=[];rushReplay=null;rushLastSample=-1;rushPokeUntil=0;rushNew()};
function rushPoke(){if(state!=='play'||faceoffTimer>0||!control||control.dead||iceClock<rushPokeUntil)return;rushPokeUntil=iceClock+.75;let p=control,q=holder;if(!q||q.side===p.side){toast('POKE CHECK');playIceSfx('swish');return}let dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||1,angle=p.angle||0,dot=(Math.sin(angle)*dx-Math.cos(angle)*dy)/d;
 if(d<58&&dot>-.15){hockeyTrack(p,'takeaways');release(dx/d*190,dy/d*190);p.hitAnim=.16;playIceSfx('stick');toast('POKE CHECK · LOOSE PUCK')}else{playIceSfx('swish');toast('POKE MISSED')}
}
const poke=document.createElement('button');poke.id='rushPoke';poke.className='action';poke.textContent='POKE';poke.setAttribute('aria-label','Poke check');$('juke').after(poke);poke.addEventListener('click',rushPoke);document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='p'&&!e.repeat)rushPoke()});
const rushHud=iceHud;iceHud=function(){rushHud();poke.disabled=state!=='play'||faceoffTimer>0||iceClock<rushPokeUntil};hud=iceHud;
const rushMenu=mainMenu;mainMenu=function(){rushMenu();if(state!=='menu')return;$('tag').textContent='HOCKEY RUSH 3 · EARLY ACCESS';$('headline').innerHTML='HOCKEY RUSH <span class="hr2-number">3</span>';$('desc').textContent='Faster hockey. Bigger moments. New generation.';let cover=$('hockeyCover');if(cover){cover.src='assets/hr3-cover-fazy.png';cover.alt='Hockey Rushers 3 cover featuring FAZY number 12'}};

const rushPerformanceCard=card;card=function(...args){rushPerformanceCard(...args);if(state==='paused'&&iceActive){let fps=Math.round(1000/Math.max(1,rushFrameAvg)),mode=hrGLCanvas.style.display==='block'?'3D':'COMPATIBILITY';$('extra').append(ltext('PERFORMANCE · '+fps+' FPS · '+mode+' MODE','office-caption'))}};
