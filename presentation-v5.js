'use strict';
let pregameUiTimer=0;
function startPregameUI(){clearTimeout(pregameUiTimer);document.body.classList.add('pregame-cinema');document.body.classList.remove('pregame-ui-hidden');pregameUiTimer=setTimeout(()=>{if(cinematicMode==='pregame'||cinematicMode==='anthem')document.body.classList.add('pregame-ui-hidden')},3000)}
function stopPregameUI(){clearTimeout(pregameUiTimer);document.body.classList.remove('pregame-cinema','pregame-ui-hidden')}
let homeEntrance=false,entranceStart=0,entranceCrowdPlayed=false;let cinematicMode='',cinematicTimer=0,cinematicUntil=0,camMode='Broadcast',camEye=null,camAt=null;
function displayPresentation(mode,seconds){clearTimeout(cinematicTimer);cinematicMode=mode;cinematicUntil=performance.now()+seconds*1000;let el=$('hrPresentation');el.classList.add('show');el.dataset.mode=mode;if(mode==='pregame')startPregameUI();else stopPregameUI();let home=broadcastTeam(0),away=broadcastTeam(1);$('hrPresTitle').textContent=mode==='pregame'?'TONIGHT ON THE ICE':mode==='postgame'?'FINAL SCORE':'GOAL CELEBRATION';$('hrPresMeta').textContent=mode==='pregame'?(venueBrand()?.stadium?.name||'Hockey Rush Arena'):mode==='postgame'?(youScore>cpuScore?home.name+' WINS':away.name+' WINS'):$('goalTeam').textContent;$('hrPresScore').textContent=mode==='pregame'?home.abbr+'  VS  '+away.abbr:home.abbr+' '+youScore+' – '+cpuScore+' '+away.abbr;if(mode==='pregame'){let matchup=$('hrIntroMatchup');matchup.replaceChildren(clubLogo(home.id,'hr-intro-logo'),ltext(home.name,'hr-intro-name'),ltext('VS','hr-intro-vs'),clubLogo(away.id,'hr-intro-logo'),ltext(away.name,'hr-intro-name'))}$('hrSkip').textContent=mode==='pregame'?'SKIP INTRO':mode==='postgame'?'CONTINUE':'SKIP CELEBRATION';cinematicTimer=setTimeout(()=>finishPresentation(),seconds*1000)}
function finishPresentation(){let mode=cinematicMode;stopPregameUI();homeEntrance=false;clearTimeout(cinematicTimer);cinematicMode='';$('hrPresentation').classList.remove('show');if(mode==='pregame'&&state==='ready'){$('presnap').style.display='flex';}if(mode==='goal'&&state==='play'&&faceoffTimer>3){faceoffTimer=3;$('goalBroadcast').classList.remove('show')} }
$('hrSkip').onclick=finishPresentation;
const hrNewMatch=newMatch;newMatch=function(){hrNewMatch();if(state==='ready'){$('presnap').style.display='none';const pair=typeof userPair==='function'?userPair():null;homeEntrance=exhibitionMode||(leagueGame?.homeTeam??pair?.[0]??0)===0;entranceStart=performance.now();entranceCrowdPlayed=false;displayPresentation('pregame',homeEntrance?15:5);$('hrPresentation').classList.toggle('home-entrance',homeEntrance)}};
const hrSnap=snap;snap=function(){if(cinematicMode==='pregame'){finishPresentation();return}hrSnap()};
const hrGoalPresentation=scoreGoal;scoreGoal=function(side){hrGoalPresentation(side);if(state==='final'&&!championshipActive&&cinematicMode!=='postgame')displayPresentation('postgame',6);else if(state==='play'&&faceoffTimer>0)displayPresentation('goal',2.6)};
const hrMenuPresentation=mainMenu;mainMenu=function(){finishPresentation();hrMenuPresentation()};
function entranceTime(){return (performance.now()-entranceStart)/1000}
function hrCamera(aspect){let mobile=aspect<1,goal=cinematicMode==='goal'||faceoffTimer>0&&celebratingSide>=0,at=[0,0,0],eye=mobile?[0,115,150]:[0,105,123],fov=mobile?58:53;
 if(cinematicMode==='pregame'&&homeEntrance){let t=entranceTime();if(t<3){eye=[6-t*.9,5.8,15-t*1.3];at=[0,3,1];fov=mobile?67:54}else if(t<8){let q=t-3;eye=[-5+q*.9,5.8+q*.65,16+q*4];at=[0,3,1+Math.max(0,t-4)*4];fov=mobile?68:56}else if(t<12){let q=t-8;eye=[20-q*4,8+q*.8,80-q*5];at=[0,3,60-q*9];fov=mobile?68:54}else{let q=(t-12)/3;eye=[Math.cos(q*1.5)*42,30+q*72,78+q*45];at=[0,2,0];fov=mobile?65:55}camEye=eye;camAt=at;return{eye,at,fov}}else if(cinematicMode==='pregame'){let t=1-(cinematicUntil-performance.now())/5000;eye=[Math.sin(t*2.1)*27,58+t*44,150];at=[0,2,-8];fov=mobile?62:55}
 else if(cinematicMode==='postgame'){eye=[35,70,125];at=[0,2,0]}
 else if(goal){let z=celebratingSide===0?-50:50;at=[0,2,z*.65];eye=[mobile?14:30,62,z+100];fov=mobile?63:50}
 else if(camMode==='Overhead'){eye=[0,190,35];fov=mobile?52:48}
 else if(camMode==='High Broadcast'){eye=[14,160,120];fov=mobile?52:47}
 else if(camMode==='Wide Arena'){eye=[0,145,205];fov=mobile?64:58}
 else if(camMode==='Ice Level'){let z=(control?.y||740)-740;at=[0,3,z*.008];eye=[0,42,155+z*.008];fov=mobile?67:57}
 else if(camMode==='Corner'){eye=[mobile?38:78,80,140];at=[0,0,0];fov=mobile?64:53}
 else if(camMode==='Bench Side'){eye=[mobile?44:108,95,110];at=[0,0,0];fov=mobile?65:54}
 else if(camMode==='Follow'&&control){let x=(control.x-280)/10,z=(control.y-740)/10;at=[x*.55,0,z*.6];eye=[x*.45,mobile?88:78,z*.6+(mobile?123:105)];fov=mobile?62:55}
 else{let z=(puck.y-740)/10,x=(puck.x-280)/10;at=[x*.12,0,z*.18];eye=[x*.10,mobile?115:105,(mobile?150:123)+z*.18]}
 if(!camEye){camEye=eye;camAt=at}else{camEye=camEye.map((v,i)=>v+(eye[i]-v)*.075);camAt=camAt.map((v,i)=>v+(at[i]-v)*.075)}return{eye:camEye,at:camAt,fov}}
$('hrCameraBtn').onclick=()=>{let modes=['Broadcast','Follow','Overhead','High Broadcast','Wide Arena','Ice Level','Corner','Bench Side'];camMode=modes[(modes.indexOf(camMode)+1)%modes.length];$('hrCameraBtn').textContent='CAM: '+camMode.toUpperCase()};

function entranceStage(){if(!homeEntrance||cinematicMode!=='pregame')return;let t=entranceTime(),team=broadcastTeam(0);let label=t<3&&eventIntroTitle()?eventIntroTitle():t<3&&rushMode!=='normal'?(rushMode==='shootout'?'SHOOTOUT BATTLE':'3V3 RUSH'):t<3&&rivalryGame()?'RIVALRY NIGHT':t<4?'LOCKER ROOM · TEAM HUDDLE':t<8?'PLAYER TUNNEL · THE WALKOUT':t<12?'HOME ICE · MAKE SOME NOISE':'TONIGHT’S MATCHUP';if($('hrPresTitle').textContent!==label)$('hrPresTitle').textContent=label;$('hrPresMeta').textContent=t<12?team.name.toUpperCase():(venueBrand()?.stadium?.name||'Hockey Rush Arena');if(t>=8&&!entranceCrowdPlayed){entranceCrowdPlayed=true;try{crowdSound('goal',0)}catch{}}}

let lastGoalSide=-1;
const blackoutGoal=scoreGoal;scoreGoal=function(side){lastGoalSide=side;blackoutGoal(side)};
function homeGoalBlackout(){return signatureGoalActive()}
const blackoutDraw=draw;draw=function(){document.body.classList.toggle('home-goal-blackout',iceActive&&homeGoalBlackout());blackoutDraw()};
