'use strict';
let practiceDrill=null;
const practiceLabels={free:'FREE SKATE',shoot:'SHOOTING PRACTICE',goalie:'GOALIE PRACTICE'};
function practiceMenu(){
 state='practice-menu';let b=menuPage('TRAINING CENTER','PRACTICE MODE','Unlimited time. No franchise or career progress is affected.');
 b.append(menuChoice('FREE SKATE','Empty rink · skate with the puck and shoot on an open net',()=>startPractice('free')),menuChoice('SHOOTING PRACTICE','Repeated breakaways against a CPU goalie',()=>startPractice('shoot')),menuChoice('GOALIE PRACTICE','Face continuous shots · butterfly, shuffle and cover',()=>startPractice('goalie')));menuBack(b)
}
function startPractice(drill){if(!practiceLabels[drill])return;practiceDrill=drill;rushMode='shootout';shootout=null;beginExhibition(exhibitionOpponent||1)}
function nextPracticeAttempt(){if(!practiceDrill||!shootout)return;setupShootoutTurn(practiceDrill==='goalie'?1:0)}
function resetPracticeAttempt(){if(!practiceDrill||!shootout||state!=='play')return;nextPracticeAttempt()}
const trainingTurn=setupShootoutTurn;setupShootoutTurn=function(turn){trainingTurn(turn);if(!practiceDrill)return;if(practiceDrill==='free')icePlayers=[shootout.shooter];toast(practiceDrill==='goalie'?'MOVE · SAVE · COVER':'SKATE · SHOOT · RESET PUCK')};
const trainingControls=arcadeControls;arcadeControls=function(){if(practiceDrill&&shootout&&practiceDrill!=='goalie'){arcadeButton('shot','shoot','SHOOT');arcadeButton('pass','switch','RESET');arcadeButton('sprint','sprint','SPRINT');return}trainingControls()};
const trainingInput=installIceInput;installIceInput=function(){trainingInput();bindIceButton('shot',()=>{if(practiceDrill&&shootout){if(practiceDrill==='goalie')goalieButterfly();else launchShootout();return}if(goalieControlled())goalieButterfly();else if(arcadeHasPuck())shoot();else action()});bindIceButton('pass',()=>{if(practiceDrill&&shootout){if(practiceDrill==='goalie')goalieCover();else resetPracticeAttempt();return}if(goalieControlled())goalieCover();else if(arcadeHasPuck())pass();else switchSkater()})};
const trainingPass=pass;pass=function(){if(practiceDrill&&shootout&&practiceDrill!=='goalie'){resetPracticeAttempt();return}trainingPass()};
const trainingHud=iceHud;iceHud=function(){trainingHud();if(practiceDrill&&shootout){let n=shootout.attempts[practiceDrill==='goalie'?1:0],result=shootout.result?' · '+shootout.result:'';$('bcClock').textContent='∞';$('bcGoal').textContent='PRACTICE';$('bcPossession').textContent=practiceLabels[practiceDrill]+' · '+(practiceDrill==='goalie'?'SAVES '+(n-cpuScore)+'/'+n:'GOALS '+youScore+'/'+n)+result}};hud=iceHud;
const trainingMenu=mainMenu;mainMenu=function(){practiceDrill=null;trainingMenu();if(state==='menu'){let b=$('extra').querySelector('.menu-content');if(b)b.append(menuChoice('PRACTICE MODE','Free skate, shooting and goalie drills',practiceMenu,true))}};
const trainingCard=card;card=function(...args){trainingCard(...args);if(state==='paused'&&practiceDrill&&shootout){$('extra').append(lbutton('RESET DRILL',()=>{$('play').click();if(state==='play'){shootout.attempts=[0,0];youScore=cpuScore=0;matchShots=[0,0];nextPracticeAttempt()}},'secondary'),lbutton('CHANGE DRILL',()=>{exitToMainMenu();practiceMenu()},'secondary'))}};
const trainingPresentation=displayPresentation;displayPresentation=function(mode,seconds){trainingPresentation(mode,seconds);if(practiceDrill&&mode==='pregame')$('hrPresTitle').textContent=practiceLabels[practiceDrill]};
