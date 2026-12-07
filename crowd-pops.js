'use strict';
// Layered stadium audience: a steady bed, rising anticipation and short crowd pops.
let stadiumCrowdBuffer=null,stadiumCrowdContext=null,crowdPopAt={},crowdBedTick=0,crowdDanger=false;
function getStadiumCrowd(){
 if(stadiumCrowdContext===audioCtx&&stadiumCrowdBuffer)return stadiumCrowdBuffer;
 stadiumCrowdContext=audioCtx;let rate=audioCtx.sampleRate,n=rate*5,b=audioCtx.createBuffer(1,n,rate),data=b.getChannelData(0),low=0,mid=0;
 for(let i=0;i<n;i++){let t=i/rate,noise=Math.random()*2-1;low=low*.94+noise*.06;mid=mid*.63+noise*.37;let swell=.65+.16*Math.sin(t*2.7)+.1*Math.sin(t*6.2);data[i]=(low*.68+mid*.25+noise*.06)*swell}
 stadiumCrowdBuffer=b;return b
}
function crowdLayer(bus,t,d,filterFreq,volume,attack=.13){
 let src=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();src.buffer=getStadiumCrowd();src.loop=true;f.type='bandpass';f.frequency.value=filterFreq;f.Q.value=.65;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(volume,t+attack);g.gain.setValueAtTime(volume*.72,t+Math.max(attack+.02,d*.42));g.gain.exponentialRampToValueAtTime(.001,t+d);src.connect(f);f.connect(g);g.connect(bus);src.start(t,Math.random()*3);src.stop(t+d+.03);src.onended=()=>{src.disconnect();f.disconnect();g.disconnect()}
}
function crowdPop(kind,side=0){
 if(!arenaAudioReady())return;let t=audioCtx.currentTime,limit=kind==='goal'?.2:kind==='shot'?.75:.5;if(t-(crowdPopAt[kind]??-100)<limit)return;crowdPopAt[kind]=t;
 let home=venueTeam()===0?0:1,homeEvent=side===home,playoff=(isPlayoffMatch()||rivalryGame()||eventBigGame())||olympicInGame||careerInGame&&career.phase==='playoffs',factor=playoff?1.25:1,d=kind==='goal'?4.2:kind==='win'?3.2:kind==='save'?1.7:kind==='hit'?1.3:kind==='shot'?1.0:1.2,v=(kind==='goal'?(homeEvent?.58:.30):kind==='win'?(homeEvent?.48:.23):kind==='save'?.32:kind==='hit'?.34:kind==='shot'?.21:.17)*factor;
 let bus=arenaSfxBus;
 crowdLayer(bus,t,d,kind==='goal'&&!homeEvent?420:670,v,.09);crowdLayer(bus,t+.035,d*.89,1500,v*.52,.16);crowdLayer(bus,t+.10,d*.68,2600,v*.21,.19);
 if(kind==='goal'||kind==='save'||kind==='win'){for(let i=0;i<(kind==='goal'?12:5);i++)audioNoise(bus,t+.15+i*.13+.06*Math.random(),.05,2400,.075*factor)}
 crowdEvent=kind;crowdEventUntil=performance.now()+d*1000;crowdEnergy=Math.min(1,v*2+.25);
}
// Replace the old noise-only crowd effect instead of stacking duplicated reactions.
crowdSound=function(type,side=0){crowdPop(type==='goal'?'goal':type==='hit'?'hit':'faceoff',side)};
const popShot=hockeyShot;hockeyShot=function(p){popShot(p);if(p&&Math.abs(p.y-(p.side?R.bottom:R.top))<520)crowdPop('shot',p.side)};
const popSave=hockeySave;hockeySave=function(p){popSave(p);if(puck.shot||Math.hypot(puck.vx||0,puck.vy||0)>380)crowdPop('save',p?.side||0)};
const popHit=ragdoll;ragdoll=function(p,...args){let dead=p?.dead;popHit(p,...args);if(iceActive&&state==='play'&&!dead&&p?.dead)crowdPop('hit',1-p.side)};
const popFinal=finishTimedMatch;finishTimedMatch=function(){let before=matchOver;popFinal();if(!before&&state==='final')crowdPop('win',youScore>cpuScore?0:1)};
const popSnap=snap;snap=function(){let old=state;popSnap();if(old==='ready'&&state==='play')crowdPop('faceoff',0)};
ensureArenaAmbience=function(){
 if(!arenaAudioReady())return;let t=audioCtx.currentTime,close=Math.abs(youScore-cpuScore)<=1,late=iceClock>95,playoff=(isPlayoffMatch()||rivalryGame()||eventBigGame())||olympicInGame||careerInGame&&career.phase==='playoffs',danger=Math.min(Math.abs(puck.y-R.top),Math.abs(puck.y-R.bottom))<245;
 if(!arenaCrowd){let s=audioCtx.createBufferSource(),f=audioCtx.createBiquadFilter(),g=audioCtx.createGain();s.buffer=getStadiumCrowd();s.loop=true;f.type='bandpass';f.frequency.value=820;f.Q.value=.55;g.gain.value=.001;s.connect(f);f.connect(g);g.connect(arenaSfxBus);s.start();arenaCrowd=s;arenaCrowdGain=g}
 if(t-crowdBedTick>.18){crowdBedTick=t;let volume=.105+(playoff?.065:0)+(close&&late?.065:0)+(danger?.055:0);arenaCrowdGain.gain.setTargetAtTime(volume,t,.22);if(danger&&!crowdDanger&&late&&close)crowdPop('shot',holder?.side||0);crowdDanger=danger}
};
const popNew=newMatch;newMatch=function(){crowdDanger=false;crowdPopAt={};popNew()};
