'use strict';
// Puck-locked helmet camera: full 360-degree tracking, with a carrying view.
// The player never obstructs their own camera; a stick remains in view.
function firstPersonActive(){return careerInGame&&camMode==='First Person'&&iceActive&&(state==='play'||state==='ready')&&!cinematicMode&&faceoffTimer<=0&&control&&!control.dead}
let fpCarryOwner=null,fpCarryYaw=0;
function careerViewYaw(){
 if(!control)return 0;
 if(holder===control){if(fpCarryOwner!==control){fpCarryOwner=control;fpCarryYaw=control.angle||0}return fpCarryYaw}
 fpCarryOwner=null;let dx=puck.x-control.x,dy=puck.y-control.y;if(Math.hypot(dx,dy)<8)return control.angle||0;return Math.atan2(dx,-dy)
}
function cameraRelativeInput(x,y,yaw){let c=Math.cos(yaw),s=Math.sin(yaw);return{x:x*c-y*s,y:x*s+y*c}}

function firstPersonPuckPoint(){if(firstPersonActive()&&holder===control){let a=careerViewYaw();return{x:control.x+Math.sin(a)*42,y:control.y-Math.cos(a)*42}}return{x:puck.x,y:puck.y}}
const fpCamera=hrCamera;
hrCamera=function(aspect){
 if(!firstPersonActive())return fpCamera(aspect);
 let p=control,a=careerViewYaw(),x=(p.x-280)/10,z=(p.y-740)/10,y=5.8+Math.sin(p.phase||0)*Math.min(.12,Math.hypot(p.vx,p.vy)*.0005),q=firstPersonPuckPoint(),tx=(q.x-280)/10,tz=(q.y-740)/10;
 // Exact puck lock even when play moves behind the skater. Avoid a singular vertical view.
 if(Math.hypot(tx-x,tz-z)<.8){tx=x+Math.sin(a)*.8;tz=z-Math.cos(a)*.8}
 if(holder===control){tx=x+Math.sin(a)*7;tz=z-Math.cos(a)*7}
 return{eye:[x,y,z],at:[tx,.28,tz],fov:aspect<1?88:78}
};
$('hrCameraBtn').onclick=()=>{let modes=['Broadcast',...(careerInGame?['First Person']:[]),'Follow','Overhead','High Broadcast','Wide Arena','Ice Level','Corner','Bench Side'];camMode=modes[(modes.indexOf(camMode)+1)%modes.length];$('hrCameraBtn').textContent='CAM: '+camMode.toUpperCase()};
const fpMenu=mainMenu;mainMenu=function(){if(camMode==='First Person'){camMode='Broadcast';$('hrCameraBtn').textContent='CAM: BROADCAST'}fpMenu()};
