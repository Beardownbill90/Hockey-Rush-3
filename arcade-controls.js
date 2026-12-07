'use strict';
// Three context-sensitive on-ice controls. Existing keyboard actions remain available.
const arcadeIcons={
 shoot:'<path d="M5 17h6l7-12m-8 12 7 2 4-3M3 20h5"/><ellipse cx="5" cy="20" rx="2.6" ry="1.1"/>',
 pass:'<path d="M3 12h16m-6-5 6 5-6 5"/><ellipse cx="5" cy="19" rx="3" ry="1.2"/>',
 sprint:'<path d="M13 4 6 13h6l-1 7 8-10h-6zM2 7h5M1 11h3M3 16h3"/>',
 hit:'<path d="m12 2 2 6 6-3-3 6 5 3-6 2 1 6-5-4-5 4 1-6-6-2 5-3-3-6 6 3z"/>',
 switch:'<path d="M4 8h15m-5-5 5 5-5 5M20 16H5m5-5-5 5 5 5"/>'
};
function arcadeHasPuck(){return holder?.side===0&&(!careerInGame||holder===control)}
function arcadeButton(id,action,label){let el=$(id);if(el.dataset.action===action&&el.dataset.caption===label)return;el.dataset.action=action;el.dataset.caption=label;el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+arcadeIcons[action]+'</svg><strong>'+label+'</strong>';el.setAttribute('aria-label',label)}
function arcadeControls(){let attack=arcadeHasPuck();arcadeButton('shot',attack?'shoot':'hit',attack?'SHOOT':'HIT');arcadeButton('pass',attack?'pass':'switch',attack?'PASS':'SWITCH');arcadeButton('sprint','sprint','SPRINT');$('pass').setAttribute('aria-label',attack?'Pass':'Switch player')}
const originalInstallIceInput=installIceInput;installIceInput=function(){originalInstallIceInput();bindIceButton('shot',()=>{if(arcadeHasPuck())shoot();else action()});bindIceButton('pass',()=>{if(arcadeHasPuck())pass();else switchSkater()})};
const arcadeHud=iceHud;iceHud=function(){arcadeHud();arcadeControls()};hud=iceHud;
const arcadeDraw=draw;draw=function(){if(iceActive)arcadeControls();arcadeDraw()};
camMode='Arcade';
$('hrCameraBtn').textContent='CAM: ARCADE';
$('hrCameraBtn').onclick=()=>{let modes=['Arcade','Broadcast',...(careerInGame?['First Person']:[]),'Follow','Overhead','High Broadcast','Wide Arena','Ice Level','Corner','Bench Side'];camMode=modes[(modes.indexOf(camMode)+1)%modes.length];$('hrCameraBtn').textContent='CAM: '+camMode.toUpperCase()};
const arcadeCamera=hrCamera;
let arcadeEye=null,arcadeAt=null;
hrCamera=function(aspect){if(camMode!=='Arcade'||cinematicMode||state==='fight'||championshipActive||faceoffTimer>0||!control){arcadeEye=arcadeAt=null;return arcadeCamera(aspect)}let x=(control.x-280)/10,z=(control.y-740)/10,px=(puck.x-280)/10,pz=(puck.y-740)/10,mobile=aspect<1;let spread=Math.min(35,Math.hypot(x-px,z-pz)*.42),focusX=clamp(x*.55+px*.45,-14,14),focusZ=clamp(z*.55+pz*.45,-43,43);let eye=[focusX*.40,(mobile?87:72)+spread,focusZ+(mobile?98:80)+spread*.5],at=[focusX,1,focusZ-10];if(!arcadeEye){arcadeEye=eye;arcadeAt=at}else{arcadeEye=arcadeEye.map((v,i)=>v+(eye[i]-v)*.16);arcadeAt=arcadeAt.map((v,i)=>v+(at[i]-v)*.16)}return{eye:arcadeEye,at:arcadeAt,fov:mobile?70:62}};
const arcadeCard=card;card=function(...args){arcadeCard(...args);if(state==='paused'&&iceActive&&previous==='play'&&!fightUsed&&faceoffTimer<=0&&control&&!control.dead&&icePlayers.some(p=>p.side!==control.side&&p.role!=='goalie'&&!p.dead&&distance(p,control)<100))$('extra').append(lbutton('START FIGHT',()=>{$('play').click();if(state==='play')beginFight()},'secondary'))};
