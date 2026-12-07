'use strict';
// Original synthesized instrumental arrangement of the public-domain U.S. anthem.
let anthemStart=0,anthemBus=null,anthemPlayed=false,anthemToken=0;
function bigGameAnthem(){return (isPlayoffMatch()||rivalryGame()||eventBigGame())||outdoorExhibition||careerInGame&&career.phase==='playoffs'||olympicInGame&&(olympic.country==='US'||olympicPair()?.includes('US'))||!exhibitionMode&&leagueGame?.opponent===1}
function stopAnthem(){anthemToken++;if(anthemBus){let g=anthemBus;anthemBus=null;try{g.gain.setTargetAtTime(.001,audioCtx.currentTime,.03);setTimeout(()=>g.disconnect(),180)}catch{}}}
function anthemMusic(){
 if(muted)return;let token=++anthemToken,run=()=>{if(token!==anthemToken||cinematicMode!=='anthem'||!arenaAudioReady())return;let g=audioCtx.createGain();g.gain.value=.35;g.connect(gameAudioOutput());anthemBus=g;let t=audioCtx.currentTime+.06,beat=.48;
 // Opening phrase in C major; instrumental fanfare, no recording or lyrics.
 for(let [note,length]of [[67,.75],[64,.25],[60,1],[64,1],[67,1],[72,2],[76,.75],[74,.25],[72,1],[64,1],[66,1],[67,2],[67,.5],[67,.5],[76,1],[74,.5],[72,.5],[71,1],[69,1],[71,1],[72,1],[72,2]]){let hz=440*2**((note-69)/12),d=length*beat;audioTone(g,t,d*.94,hz,.16,'triangle');audioTone(g,t,d*.92,hz/2,.055,'sine');t+=d}
 };if(audioCtx?.state==='running')run();else audioCtx?.resume().then(run).catch(()=>{})
}
function startAnthem(){
 anthemPlayed=true;anthemStart=performance.now();homeEntrance=false;clearTimeout(cinematicTimer);cinematicMode='anthem';cinematicUntil=performance.now()+12000;startPregameUI();
 $('hrPresentation').classList.add('show');$('hrPresentation').dataset.mode='anthem';$('hrPresTitle').textContent='NATIONAL ANTHEM';$('hrPresMeta').textContent='THE STAR-SPANGLED BANNER';$('hrPresScore').textContent='PRE-GAME CEREMONY';$('hrSkip').textContent='SKIP ANTHEM';$('presnap').style.display='none';anthemMusic();cinematicTimer=setTimeout(()=>finishPresentation(),12000)
}
const anthemFinish=finishPresentation;finishPresentation=function(){
 let old=cinematicMode,show=old==='pregame'&&!anthemPlayed&&state==='ready'&&bigGameAnthem()&&performance.now()>=cinematicUntil-200;
 if(old==='anthem'){stopAnthem();anthemFinish();if(state==='ready')$('presnap').style.display='flex';return}
 anthemFinish();if(show)startAnthem()
};
$('hrSkip').onclick=finishPresentation;
const anthemSnap=snap;snap=function(){if(cinematicMode==='anthem'){finishPresentation();return}anthemSnap()};
const anthemNew=newMatch;newMatch=function(){stopAnthem();anthemPlayed=false;anthemNew()};
const anthemMenu=mainMenu;mainMenu=function(){anthemPlayed=true;stopAnthem();anthemMenu()};
const anthemMute=$('soundToggle').onclick;$('soundToggle').onclick=()=>{anthemMute();if(muted)stopAnthem()};

function anthemElapsed(){return (performance.now()-anthemStart)/1000}
const anthemCamera=hrCamera;hrCamera=function(aspect){
 if(cinematicMode!=='anthem')return anthemCamera(aspect);let t=anthemElapsed(),mobile=aspect<1;
 if(t<4)return{eye:[18-Math.sin(t*.4)*12,mobile?82:69,101],at:[0,3,-13],fov:mobile?65:55};
 if(t<8)return{eye:[35,12,29-(t-4)*5],at:[0,4,0],fov:mobile?70:58};
 return{eye:[15-Math.sin((t-8)*.4)*10,17,-3],at:[0,12,-57],fov:mobile?66:52};
};
