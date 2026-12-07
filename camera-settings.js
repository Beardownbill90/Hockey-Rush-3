'use strict';
const addedCameras=['Goal Line','Center Ice Side','Low Corner','Bench Rail','Puck Chase','Tactical'];
const existingCameras=['Arcade','Broadcast','Follow','Overhead','High Broadcast','Wide Arena','Ice Level','Corner','Bench Side'];
const cameraDescriptions={'Goal Line':'Watch the attack from behind the defending goal.','Center Ice Side':'A TV-style side-on view from center ice.','Low Corner':'A close cinematic view from the rink corner.','Bench Rail':'Follow the play from beside the benches.','Puck Chase':'A close camera that tracks the puck.','Tactical':'A high, nearly vertical view for positioning.'};
let showPlayerNames=true,preferredCamera='Arcade',newCameraEye=null,newCameraAt=null,newCameraLast='';
try{let c=localStorage.getItem('hr3-preferred-camera');if([...existingCameras,...addedCameras].includes(c))preferredCamera=c;showPlayerNames=localStorage.getItem('hr3-nameplates')!=='off'}catch{}
function cameraOptions(){return [...existingCameras,...addedCameras,...(careerInGame?['First Person']:[])]}
function selectGameCamera(value){if(!cameraOptions().includes(value))return;camMode=value;newCameraEye=newCameraAt=null;newCameraLast='';$('hrCameraBtn').textContent='CAM: '+value.toUpperCase();if(value!=='First Person'){preferredCamera=value;try{localStorage.setItem('hr3-preferred-camera',value)}catch{}}}
selectGameCamera(preferredCamera);
$('hrCameraBtn').onclick=()=>{let modes=cameraOptions();selectGameCamera(modes[(modes.indexOf(camMode)+1)%modes.length])};
const cameraSettingsCamera=hrCamera;hrCamera=function(aspect){
 if(!addedCameras.includes(camMode)||cinematicMode||state==='fight'||championshipActive||faceoffTimer>0||!control){newCameraEye=newCameraAt=null;newCameraLast='';return cameraSettingsCamera(aspect)}
 let x=(puck.x-280)/10,z=(puck.y-740)/10,cx=(control.x-280)/10,cz=(control.y-740)/10,mobile=aspect<1,focusZ=clamp(z,-48,48),eye,at,fov;
 switch(camMode){
 case 'Goal Line':eye=[x*.14,mobile?52:37,-90];at=[x*.35,2,focusZ*.45];fov=mobile?73:59;break;
 case 'Center Ice Side':eye=[mobile?110:125,77,focusZ*.3];at=[0,1,focusZ*.65];fov=mobile?78:62;break;
 case 'Low Corner':eye=[42,31,focusZ+30];at=[x*.6,2,focusZ];fov=mobile?80:68;break;
 case 'Bench Rail':eye=[mobile?66:78,37,focusZ+13];at=[0,2,focusZ-5];fov=mobile?81:68;break;
 case 'Puck Chase':eye=[x*.7,45,focusZ+50];at=[x*.85,1,focusZ-8];fov=mobile?78:66;break;
 default:eye=[0,mobile?200:175,focusZ*.12+2];at=[0,0,focusZ*.12];fov=mobile?58:57;break;
 }
 if(newCameraLast!==camMode||!newCameraEye){newCameraEye=eye;newCameraAt=at;newCameraLast=camMode}else{newCameraEye=newCameraEye.map((v,i)=>v+(eye[i]-v)*.13);newCameraAt=newCameraAt.map((v,i)=>v+(at[i]-v)*.13)}
 return {eye:newCameraEye,at:newCameraAt,fov}
};
function gameSettingsPage(fromPause=false){
 state='game-settings-page';let b=menuPage('SETTINGS','GAME SETTINGS','Adjust your experience. Changes save automatically.');
 b.classList.add('game-settings-page');
 function section(name){let x=document.createElement('section');x.className='settings-section';x.append(ltext(name,'sectionlabel'));b.append(x);return x}
 function selectRow(parent,title,values,current,onChange){let label=document.createElement('label');label.className='settings-row';label.append(ltext(title,'settings-label'));let sel=document.createElement('select');sel.className='matchup-select';sel.setAttribute('aria-label',title);for(let [value,name]of values){let o=document.createElement('option');o.value=value;o.textContent=name;sel.append(o)}sel.value=current;sel.onchange=()=>onChange(sel.value);label.append(sel);parent.append(label);return sel}
 let cam=section('CAMERA');let detail=ltext(cameraDescriptions[camMode]||'Choose your preferred in-game view.','office-caption');
 selectRow(cam,'Camera angle',cameraOptions().map(x=>[x,x]),camMode,v=>{selectGameCamera(v);detail.textContent=cameraDescriptions[v]||'Choose your preferred in-game view.'});cam.append(detail);
 let visuals=section('DISPLAY');
 selectRow(visuals,'Graphics quality',[['auto','Auto · Adaptive FPS'],['ultra','Ultra · Max detail'],['performance','Performance · High FPS']],rushGraphics,v=>{rushGraphics=v;try{localStorage.setItem('hr3-graphics',v)}catch{}});
 selectRow(visuals,'Player nameplates',[['on','On'],['off','Off']],showPlayerNames?'on':'off',v=>{showPlayerNames=v==='on';try{localStorage.setItem('hr3-nameplates',v)}catch{}});
 let audio=section('AUDIO'),row=document.createElement('label');row.className='settings-row';let val=ltext('Volume · '+Math.round((muted?0:gameVolume)*100)+'%','settings-label'),range=document.createElement('input');range.type='range';range.min=0;range.max=100;range.step=5;range.value=Math.round((muted?0:gameVolume)*100);range.setAttribute('aria-label','Master volume');range.oninput=()=>{volumeControl.value=range.value;volumeControl.dispatchEvent(new Event('input'));val.textContent='Volume · '+range.value+'%'};row.append(val,range);audio.append(row);
 let gameplay=section('GAMEPLAY');selectRow(gameplay,'Difficulty',Object.entries(levels).map(([id,v])=>[id,v.label]),save.difficulty,v=>{save.difficulty=v;persist();persistAll()});
 b.append(lbutton(fromPause?'BACK TO PAUSE':'BACK TO MAIN MENU',()=>{if(fromPause){state='paused';card('TIMEOUT','PAUSED','Get back on the ice.','RESUME')}else mainMenu()},'play'));
}
const settingsPageMenu=mainMenu;mainMenu=function(){let wasFirst=camMode==='First Person';settingsPageMenu();if(state==='menu'){if(wasFirst)selectGameCamera(preferredCamera);let b=$('extra').querySelector('.menu-content');if(b)b.append(menuChoice('SETTINGS','Cameras, graphics, sound and difficulty',()=>gameSettingsPage(false)))}};
const settingsPageCard=card;card=function(...args){settingsPageCard(...args);if(state==='paused'&&iceActive)$('extra').append(lbutton('ALL SETTINGS',()=>gameSettingsPage(true),'secondary'))};
