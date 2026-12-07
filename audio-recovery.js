'use strict';
// iOS permits audio startup on trusted touchend/click, not reliably on pointerdown.
let audioResumePending=null,audioObservedContext=null,audioFallbackReady=false,lastAudioGesture=0;
const fallbackPlayers=new Map(),fallbackTimes=new Map();
function fallbackPlayer(key){if(!fallbackPlayers.has(key)){let el=new Audio('assets/audio/'+key+'.wav');el.preload='auto';fallbackPlayers.set(key,el)}return fallbackPlayers.get(key)}
function fallbackSound(key,level=1,loop=false){if(muted||gameVolume<=0)return;let now=performance.now();if(now-(fallbackTimes.get(key)||-1000)<(loop?1800:95))return;fallbackTimes.set(key,now);try{let el=fallbackPlayer(key);el.loop=loop;el.volume=Math.min(1,Math.max(0,gameVolume*level));if(!loop)el.currentTime=0;let p=el.play();if(p)p.catch(()=>{})}catch{}}
function stopFallback(){for(let el of fallbackPlayers.values())try{el.pause();el.currentTime=0}catch{}}
function trackAudioState(){if(!audioCtx||audioObservedContext===audioCtx)return;audioObservedContext=audioCtx;audioCtx.addEventListener('statechange',()=>{if(audioCtx?.state==='running'){stopFallback();try{arenaAudioReady();syncGameVolume()}catch{}updateAudioStatus()}})}
function reliableUnlockAudio(force=false){
 if(muted||gameVolume<=0)return Promise.resolve(false);
 try{
  try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}catch{}
  if(!audioCtx||audioCtx.state==='closed'){let AC=window.AudioContext||window.webkitAudioContext;if(!AC)return Promise.resolve(false);audioCtx=new AC();audioResumePending=null}
  trackAudioState();
  if(audioCtx.state==='running'){arenaAudioReady();syncGameVolume();return Promise.resolve(true)}
  // Start a silent buffer during the user gesture as well as explicitly resuming.
  try{let src=audioCtx.createBufferSource();src.buffer=audioCtx.createBuffer(1,1,audioCtx.sampleRate);src.connect(audioCtx.destination);src.start(0);src.onended=()=>src.disconnect()}catch{}
  if(audioResumePending&&!force)return audioResumePending;
  let ctx=audioCtx;audioResumePending=Promise.resolve(ctx.resume()).then(()=>{let ok=ctx.state==='running';if(ok){arenaAudioReady();syncGameVolume();stopFallback()}updateAudioStatus();return ok}).catch(()=>false).finally(()=>{audioResumePending=null});
  return audioResumePending;
 }catch{return Promise.resolve(false)}
}
unlockAudio=reliableUnlockAudio;
function updateAudioStatus(){let el=$('audioStatus');if(el)el.textContent=muted||gameVolume===0?'Sound muted':audioCtx?.state==='running'?'Audio ready · tap Test Sound to hear it':'Tap Test Sound to enable audio';let b=$('audioEnable');if(b)b.hidden=(!muted&&gameVolume>0&&audioCtx?.state==='running')}
function audioGesture(e){if(!e.isTrusted||muted||gameVolume<=0)return;let now=performance.now();if(now-lastAudioGesture<50&&audioCtx?.state==='running')return;lastAudioGesture=now;let was=audioCtx?.state;reliableUnlockAudio(true).then(ok=>{if(ok&&was!=='running'&&iceActive&&cinematicMode)resumePresentationAudio()});if(!audioFallbackReady){audioFallbackReady=true;for(let key of ['shot','pass','hit','save','whistle','skate','horn','crowd','intro'])fallbackPlayer(key)}}
for(let ev of ['pointerup','touchend','click','keydown'])document.addEventListener(ev,audioGesture,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopFallback();return}if(!muted&&audioFallbackReady)reliableUnlockAudio()});
window.addEventListener('pageshow',()=>{if(!muted&&audioFallbackReady)reliableUnlockAudio()});
const stableAudioReady=arenaAudioReady;arenaAudioReady=function(){let ok=stableAudioReady();if(ok&&arenaSfxBus&&arenaSfxBus.gain.value===0&&!muted)arenaSfxBus.gain.value=.8;return ok};
const stableIceSfx=playIceSfx;playIceSfx=function(kind,intensity=1){if(muted)return;if(audioCtx?.state==='running')stableIceSfx(kind,intensity);else{let key={stick:'pass',board:'hit',swish:'skate',faceoff:'pass',line:'pass'}[kind]||kind;if(['shot','pass','hit','save','whistle','skate'].includes(key))fallbackSound(key,Math.min(1,intensity))}};
const stableHorn=horn;horn=function(side){if(!muted&&audioCtx?.state!=='running')fallbackSound('horn');else stableHorn(side)};
const stableSong=playTeamSong;playTeamSong=function(side,mode){stableSong(side,mode);if(!muted&&audioCtx?.state!=='running')fallbackSound(mode==='goal'?'horn':'intro',.8)};
const stableStopMusic=stopArenaMusic;stopArenaMusic=function(){stableStopMusic();let el=fallbackPlayers.get('intro');if(el)el.pause()};
const stableVolume=syncGameVolume;syncGameVolume=function(){stableVolume();for(let el of fallbackPlayers.values())el.volume=muted?0:gameVolume;if(muted||gameVolume===0)stopFallback();updateAudioStatus()};
function testGameSound(){if(muted||gameVolume===0){volumeControl.value=String(Math.max(70,Math.round(lastGameVolume*100)));volumeControl.dispatchEvent(new Event('input'))}let p=reliableUnlockAudio(true);if(audioCtx?.state==='running')playIceSfx('shot',1);else{fallbackSound('shot');p.then(ok=>{if(ok)playIceSfx('shot',1)})}updateAudioStatus()}
const audioEnable=document.createElement('button');audioEnable.id='audioEnable';audioEnable.textContent='🔊 ENABLE SOUND';audioEnable.onclick=testGameSound;document.body.append(audioEnable);
const recoveryCard=card;card=function(...args){recoveryCard(...args);if(state==='paused'){let row=document.createElement('section');row.className='pause-audio';let status=ltext('','office-caption');status.id='audioStatus';row.append(status,lbutton('TEST SOUND / ENABLE AUDIO',testGameSound,'secondary'));$('extra').append(row);updateAudioStatus()}};
const recoveryMenu=mainMenu;mainMenu=function(){stopFallback();recoveryMenu()};
const recoveryUpdate=update;update=function(dt){recoveryUpdate(dt);if(iceActive&&state==='play'&&!muted&&audioCtx?.state!=='running'){let el=fallbackPlayers.get('crowd');if(!el||el.paused)fallbackSound('crowd',.4,true)}else{let el=fallbackPlayers.get('crowd');if(el&&!el.paused)el.pause()}};
