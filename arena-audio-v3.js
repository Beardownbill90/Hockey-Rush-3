'use strict';
// Original team-specific arena music and synthesized, event-driven hockey Foley.
let arenaCrowd=null,arenaCrowdGain=null,arenaMusic=null,arenaAudioCtx=null,arenaSfxBus=null,arenaNoise=null,arenaMusicToken=0,arenaSfxAt={},lastSkateAudio=0;
function arenaAudioReady(){
 if(muted||!audioCtx||audioCtx.state!=='running')return false;
 if(arenaAudioCtx!==audioCtx){arenaAudioCtx=audioCtx;arenaSfxBus=audioCtx.createGain();arenaSfxBus.gain.value=.8;arenaSfxBus.connect(gameAudioOutput());let rate=audioCtx.sampleRate;arenaNoise=audioCtx.createBuffer(1,Math.ceil(rate*.65),rate);let a=arenaNoise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 return true
}
function audioTone(bus,t,d,f,vol=.07,type='sine',end=f){
 let o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(Math.max(20,f),t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+d);
 g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.018,d*.2));g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(bus);o.start(t);o.stop(t+d+.02);o.onended=()=>{o.disconnect();g.disconnect()}
}
function audioNoise(bus,t,d,f,vol=.08,type='bandpass'){
 let src=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),g=audioCtx.createGain();src.buffer=arenaNoise;filter.type=type;filter.frequency.value=f;filter.Q.value=.72;
 g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.012,d*.18));g.gain.exponentialRampToValueAtTime(.001,t+d);src.connect(filter);filter.connect(g);g.connect(bus);src.start(t);src.stop(t+d+.01);src.onended=()=>{src.disconnect();filter.disconnect();g.disconnect()}
}
function teamThemeId(side){let id=side===0?0:leagueGame?.opponent||1,b=teamBrand(id);if(typeof olympicInGame!=='undefined'&&olympicInGame)return [...(b.abbr||'')].reduce((h,c)=>h*31+c.charCodeAt(0),0)%195;return b.stadium?.arenaId??id}
function themeSeed(id,mode){let n=(id+1)*104729+(mode==='goal'?50423:31337);return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
function teamSongPlan(id,mode){let random=themeSeed(id,mode),root=43+Math.floor(random()*12),tempo=(mode==='goal'?138:142)+Math.floor(random()*33),scale=mode==='goal'?[0,2,4,7,9,12]:[0,3,5,7,10,12],notes=Array.from({length:8},()=>scale[Math.floor(random()*scale.length)]),bass=Array.from({length:4},()=>[0,3,5,7][Math.floor(random()*4)]),lead=['square','triangle','sawtooth'][id%3];return{root,tempo,notes,bass,lead,variant:id%4}}
function stopArenaMusic(){
 arenaMusicToken++;if(arenaMusic){let old=arenaMusic;arenaMusic=null;try{let t=audioCtx.currentTime;old.gain.cancelScheduledValues(t);old.gain.setTargetAtTime(.0001,t,.025);setTimeout(()=>{try{old.disconnect()}catch{}},160)}catch{}}
}
function playTeamSong(side,mode){
 if(muted)return;stopArenaMusic();unlockAudio();let token=arenaMusicToken,begin=()=>{
  if(token!==arenaMusicToken||!arenaAudioReady())return;
  let id=teamThemeId(side),p=teamSongPlan(id,mode),t=audioCtx.currentTime+.025,beat=60/p.tempo,bars=mode==='goal'?3:9,count=bars*4,master=audioCtx.createGain(),f=m=>440*Math.pow(2,(m-69)/12);arenaMusic=master;master.gain.value=side===0?.52:.42;master.connect(gameAudioOutput());
  for(let i=0;i<count;i++){let at=t+i*beat,bar=Math.floor(i/4),root=p.root+p.bass[bar%4],note=p.root+12+p.notes[(i+bar)%8];audioTone(master,at,.18,105,.23,'sine',42);if(i%2===1)audioNoise(master,at,.12,1800,.16);audioNoise(master,at+beat*.5,.07,7500,.08,'highpass');audioTone(master,at,beat*.8,f(root),.16,'triangle');if((i+p.variant)%3!==0)audioTone(master,at+beat*.06,beat*.46,f(note),.08,p.lead);if(mode==='intro'&&i%2===1){audioTone(master,at+beat*.45,.12,95,.14,'sine',43);audioTone(master,at+beat*.5,beat*.37,f(note+12),.045,'sawtooth')}if(i%4===0){for(let j of [0,4,7])audioTone(master,at,beat*1.45,f(root+12+j),.035,'square')}}
  let done=t+count*beat;master.gain.setValueAtTime(master.gain.value,done-.22);master.gain.exponentialRampToValueAtTime(.001,done+.2);setTimeout(()=>{if(arenaMusic===master)arenaMusic=null;try{master.disconnect()}catch{}},(count*beat+.6)*1000)
 };if(audioCtx?.state==='running')begin();else audioCtx?.resume().then(begin).catch(()=>{})
}
function playIceSfx(kind,intensity=1){
 if(!arenaAudioReady())return;let now=audioCtx.currentTime,rate={skate:.14,board:.10,stick:.075,hit:.10,shot:.08,pass:.08,save:.08,whistle:.20,faceoff:.15,line:.18}[kind]||.08;if(now-(arenaSfxAt[kind]??-100)<rate)return;arenaSfxAt[kind]=now;let v=Math.max(.25,Math.min(1.2,intensity)),bus=arenaSfxBus;
 switch(kind){
 case 'shot':audioNoise(bus,now,.11,2900,.24*v);audioTone(bus,now,.075,310,.10*v,'triangle',130);break;
 case 'pass':case 'stick':audioNoise(bus,now,.055,3300,.13*v);audioTone(bus,now,.055,950,.07*v,'triangle',420);break;
 case 'hit':audioNoise(bus,now,.24,500,.30*v);audioTone(bus,now,.20,115,.24*v,'sine',42);audioNoise(bus,now+.025,.11,1900,.1*v);break;
 case 'board':audioNoise(bus,now,.13,700,.19*v);audioTone(bus,now,.11,165,.12*v,'triangle',80);break;
 case 'save':audioNoise(bus,now,.12,1100,.19*v);audioTone(bus,now,.085,220,.13*v,'triangle',90);break;
 case 'skate':audioNoise(bus,now,.13,3200,.045*v,'highpass');break;
 case 'swish':audioNoise(bus,now,.12,1900,.07*v);break;
 case 'faceoff':audioTone(bus,now,.06,480,.11,'triangle',180);audioNoise(bus,now,.08,1800,.10);break;
 case 'whistle':audioTone(bus,now,.32,2350,.115,'sine',2700);audioTone(bus,now+.04,.24,3100,.06,'sine',2800);break;
 case 'line':audioNoise(bus,now,.09,1400,.1);audioTone(bus,now,.12,520,.07,'triangle',380);break;
 }
}
const audioPresentation=displayPresentation;displayPresentation=function(mode,seconds){audioPresentation(mode,seconds);if(mode==='pregame')playTeamSong(venueTeam()===0?0:1,'intro')};
const audioFinishPresentation=finishPresentation;finishPresentation=function(){let was=cinematicMode;audioFinishPresentation();if(was==='pregame')stopArenaMusic()};
$('hrSkip').onclick=finishPresentation;
const audioGoal=announceGoal;announceGoal=function(side,...args){audioGoal(side,...args);playTeamSong(side,'goal')};
const audioShot=hockeyShot;hockeyShot=function(p){audioShot(p);playIceSfx('shot',p?.side===0?1:.75)};
const audioPass=hockeyAssistCandidate;hockeyAssistCandidate=function(...args){audioPass(...args);playIceSfx('pass')};
const audioClaim=claimPuck;claimPuck=function(p){let prior=holder;audioClaim(p);if(holder===p&&prior!==p)playIceSfx('stick',p?.side===0?1:.65)};
const audioRagdoll=ragdoll;ragdoll=function(p,...args){let dead=p?.dead;audioRagdoll(p,...args);if(iceActive&&state==='play'&&!dead&&p?.dead)playIceSfx('hit')};
const audioSave=hockeySave;hockeySave=function(...args){audioSave(...args);playIceSfx('save')};
const audioAction=action;action=function(){let old=energy;audioAction();if(iceActive&&state==='play'&&energy<old)playIceSfx('swish')};
const audioSnap=snap;snap=function(){let before=state;audioSnap();if(before==='ready'&&state==='play'){stopArenaMusic();playIceSfx('faceoff')}};
const audioMatchFinish=finishTimedMatch;finishTimedMatch=function(){let was=matchOver;audioMatchFinish();if(!was&&state==='final')playIceSfx('whistle')};
const audioLine=changeLine;changeLine=function(...args){let ok=audioLine(...args);if(ok)playIceSfx('line');return ok};
function stopArenaAmbience(){if(arenaCrowd){try{arenaCrowd.stop();arenaCrowd.disconnect();arenaCrowdGain.disconnect()}catch{}arenaCrowd=null;arenaCrowdGain=null}}
function ensureArenaAmbience(){if(!arenaAudioReady()||arenaCrowd)return;let s=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();s.buffer=arenaNoise;s.loop=true;f.type='lowpass';f.frequency.value=740;g.gain.value=(isPlayoffMatch()||rivalryGame()||eventBigGame())?.033:.016;s.connect(f);f.connect(g);g.connect(arenaSfxBus);s.start();arenaCrowd=s;arenaCrowdGain=g}
const audioUpdate=update;update=function(dt){audioUpdate(dt);if(!iceActive||state!=='play'||faceoffTimer>0||cinematicMode||!control||muted){stopArenaAmbience();return}ensureArenaAmbience();let now=performance.now(),speed=Math.hypot(control.vx||0,control.vy||0);if(speed>85&&now-lastSkateAudio>Math.max(150,380-speed*.65)){lastSkateAudio=now;playIceSfx('skate',speed/250)}};
const audioMain=mainMenu;mainMenu=function(){stopArenaMusic();stopArenaAmbience();audioMain()};
const audioMute=$('soundToggle').onclick;$('soundToggle').onclick=()=>{audioMute();if(muted){stopArenaMusic();stopArenaAmbience();if(arenaSfxBus)arenaSfxBus.gain.value=0}else if(arenaSfxBus)arenaSfxBus.gain.value=.8;updateMute()};
$('soundToggle').setAttribute('aria-label',muted?'Unmute game audio':'Mute game audio');
