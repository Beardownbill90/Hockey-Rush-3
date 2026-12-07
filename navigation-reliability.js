'use strict';
// Clear transient match overlays and input without touching franchise or career saves.
function clearMatchInterface(){
 clearTimeout(cinematicTimer);clearTimeout(pregameUiTimer);clearTimeout(goalBannerTimer);clearTimeout(scoreAnimTimer);
 cinematicMode='';homeEntrance=false;championshipActive=false;faceoffTimer=0;celebratingSide=-1;
 document.body.classList.remove('pregame-cinema','pregame-ui-hidden','championship-show','home-goal-blackout','matchup-ui');
 for(let id of ['hrPresentation','goalBroadcast','puckCountdown','fightPanel'])$(id)?.classList.remove('show');
 $('arenaLED')?.classList.remove('on');$('broadcast')?.classList.remove('goal-flash','goal-takeover');
 $('bcScore0').classList.remove('score-pop');$('bcScore1').classList.remove('score-pop');$('bcGoal').textContent='2 MIN · OT';$('toast').textContent='';toastTime=0;
 keys={};sprintHeld=false;releaseStick();stopIntroCrowd();stopAnthem();stopArenaMusic();
}
const reliableCapture=captureGame;captureGame=function(){if(state==='game-settings-page'&&iceActive){const original=state;state='paused';try{return reliableCapture()}finally{state=original}}return reliableCapture()};
const reliableMenu=mainMenu;mainMenu=function(){
 // Existing menu handlers restore exhibition snapshots and return career/olympic modes to their hubs.
 if(iceActive&&!exhibitionMode&&['play','ready','paused','game-settings-page'].includes(state))persistAll();
 clearMatchInterface();
 reliableMenu();
 $('overlay').style.display='flex';$('overlay').scrollTop=0;let panel=document.querySelector('#overlay .card');if(panel)panel.scrollTop=0;
};
function exitToMainMenu(){
 mainMenu();
 // An explicit Main Menu action from a career/olympic game should leave the mode hub too.
 if(state==='career-hub'||state==='career-draft'||state==='olympic-hub'||state==='golden-hub')mainMenu();
}
function finishShootoutReliably(){
 state='final';matchOver=true;clearMatchInterface();
 const rounds=shootout?.attempts?.[0]||5;
 card('SHOOTOUT FINAL',youScore>cpuScore?'YOU WIN!':'CPU WINS',youScore+' – '+cpuScore+' · '+rounds+' rounds','BACK TO MAIN MENU');
 $('play').disabled=false;$('play').classList.remove('hidden');
}
const reliableCard=card;card=function(...args){
 reliableCard(...args);
 const primary=$('play');primary.disabled=false;
 if(state==='paused'||state==='final'){
   // Keep the result/pause card above gameplay controls, while preserving skippable presentations.
   $('overlay').scrollTop=0;
   $('home').classList.remove('hidden');$('home').disabled=false;
 }
};
function wireReliableNavigation(){
 const originalPrimary=$('play').onclick;
 $('play').onclick=function(e){
  if(state==='final'&&rushMode==='shootout'){exitToMainMenu();return}
  originalPrimary?.call(this,e);
 };
 $('home').onclick=()=>exitToMainMenu();
 // All dynamically generated buttons remain standard click targets on touch and keyboard.
 $('hrSkip').onclick=()=>finishPresentation();
}
