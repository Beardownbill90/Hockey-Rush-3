'use strict';
let championshipActive=false,championshipStart=0,playoffCheerAt=0;
function isPlayoffMatch(){return !exhibitionMode&&leagueGame?.phase==='playoffs'}
const playoffName=()=>['Opening round','Conference semifinals','Conference finals','Championship final'][league.playoffs?.round]||'Playoffs';
const playoffHome=renderHome;
renderHome=function(box){
 if(league.phase==='playoffs'){
  const pair=userPair(),tile=document.createElement('section');tile.className='playoff-feature';
  tile.append(ltext('POSTSEASON · '+playoffName().toUpperCase(),'sectionlabel'));
  if(pair){tile.append(ltext(league.teams[0].name+' vs '+league.teams[pair.find(i=>i!==0)].name,'matchtile'),lbutton(hasResume()?'RESUME PLAYOFF GAME':'PLAY '+playoffName().toUpperCase(),startSeasonGame,'play'))}
  else tile.append(ltext('No matchup this round · advance to the next round','newsline'));
  box.append(tile);
 }
 playoffHome(box);
};
const playoffResume=hasResume;
hasResume=function(){return playoffResume()&&(league.phase!=='playoffs'||(pendingMatch.leagueGame.opponent===userPair()?.find(i=>i!==0)&&(pendingMatch.leagueGame.round==null||pendingMatch.leagueGame.round===league.playoffs.round)))};
const playoffLaunch=startSeasonGame;
startSeasonGame=function(){playoffLaunch();if(isPlayoffMatch()&&!leagueGame.done){leagueGame.round=league.playoffs.round;playoffCheerAt=0;persistAll();if(state==='ready'){$('hrPresMeta').textContent=playoffName().toUpperCase();$('snapStatus').textContent=playoffName().toUpperCase()+' · DROP THE PUCK'}}};
const playoffFinishPresentation=finishPresentation;
finishPresentation=function(){championshipActive=false;document.body.classList.remove('championship-show');playoffFinishPresentation()};
$('hrSkip').onclick=finishPresentation;
const playoffTimedFinish=finishTimedMatch;
finishTimedMatch=function(){
 const final=isPlayoffMatch()&&!leagueGame.done&&league.playoffs?.round===3,won=youScore>cpuScore;
 playoffTimedFinish();
 if(state!=='final')return;
 displayPresentation('postgame',6);
 if(final&&won&&league.phase==='offseason'&&league.champion===0){
  championshipActive=true;championshipStart=performance.now();document.body.classList.add('championship-show');
  displayPresentation('postgame',12);$('hrPresTitle').textContent='CHAMPIONS OF THE LEAGUE';$('hrPresMeta').textContent=league.teams[0].name+' · SEASON '+league.year;$('hrSkip').textContent='SKIP TROPHY CEREMONY';
  try{crowdSound('goal',0)}catch{}
 }
};
const playoffCamera=hrCamera;
hrCamera=function(aspect){if(!championshipActive)return playoffCamera(aspect);let t=(performance.now()-championshipStart)/1000,a=t*.22;return{eye:[Math.sin(a)*32,18+Math.min(8,t),Math.cos(a)*45],at:[0,5,0],fov:aspect<1?65:50}};
const playoffBlackout=homeGoalBlackout;homeGoalBlackout=function(){return !championshipActive&&playoffBlackout()};
const playoffDraw=draw;draw=function(){if(isPlayoffMatch()&&iceActive&&(state==='play'||championshipActive)&&performance.now()>playoffCheerAt){playoffCheerAt=performance.now()+9000;try{crowdSound('hit',0)}catch{}}playoffDraw()};
