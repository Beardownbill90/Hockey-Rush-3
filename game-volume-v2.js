'use strict';
let gameVolume=1,gameAudioMaster=null,gameAudioContext=null,lastGameVolume=1;
try{let v=localStorage.getItem('hr2-master-volume');if(v!==null&&Number.isFinite(Number(v)))gameVolume=Math.max(0,Math.min(1,Number(v)))}catch{}
if(gameVolume>0)lastGameVolume=gameVolume;
function gameAudioOutput(){
 if(!audioCtx)return null;if(gameAudioContext!==audioCtx||!gameAudioMaster){gameAudioContext=audioCtx;gameAudioMaster=audioCtx.createGain();gameAudioMaster.gain.value=muted?0:gameVolume;gameAudioMaster.connect(audioCtx.destination)}return gameAudioMaster
}
function syncGameVolume(){
 if(gameAudioMaster&&audioCtx)try{gameAudioMaster.gain.setTargetAtTime(muted?0:gameVolume,audioCtx.currentTime,.025)}catch{gameAudioMaster.gain.value=muted?0:gameVolume}
 if(volumeControl){volumeControl.value=String(Math.round((muted?0:gameVolume)*100));volumeControl.setAttribute('aria-valuetext',volumeControl.value+' percent')}
 $('soundToggle').setAttribute('aria-label',muted?'Unmute game audio':'Mute game audio');let slider=$('pauseVolume'),label=$('pauseVolumeValue'),button=$('pauseMute');if(slider)slider.value=volumeControl.value;if(label)label.textContent=volumeControl.value+'%';if(button)button.textContent=muted?'UNMUTE':'MUTE'
}
let volumeControl=document.createElement('input');volumeControl.id='gameVolume';volumeControl.type='range';volumeControl.min='0';volumeControl.max='100';volumeControl.step='5';volumeControl.setAttribute('aria-label','Game volume');volumeControl.title='Game volume';$('soundToggle').after(volumeControl);
function resumePresentationAudio(){if(muted||!iceActive)return;if(cinematicMode==='pregame'){playTeamSong(venueTeam()===0?0:1,'intro');startIntroCrowd(Math.max(1,(cinematicUntil-performance.now())/1000))}else if(cinematicMode==='anthem')anthemMusic();else if(cinematicMode==='goal'&&lastGoalSide>=0)playTeamSong(lastGoalSide,'goal')}
const volumeMute=$('soundToggle').onclick;$('soundToggle').onclick=()=>{if(muted&&gameVolume===0)gameVolume=lastGameVolume||1;volumeMute();syncGameVolume();if(!muted)resumePresentationAudio();try{localStorage.setItem('hr2-master-volume',String(gameVolume))}catch{}};
volumeControl.addEventListener('input',()=>{let n=Number(volumeControl.value)/100;if(n>0)lastGameVolume=n;gameVolume=n;if((n===0&&!muted)||(n>0&&muted)){volumeMute();if(!muted)resumePresentationAudio()}syncGameVolume();try{localStorage.setItem('hr2-master-volume',String(gameVolume))}catch{}});
syncGameVolume();

const pauseAudioCard=card;card=function(...args){pauseAudioCard(...args);if(state!=='paused')return;
 let box=document.createElement('section');box.className='pause-audio';let heading=document.createElement('div');heading.className='pause-audio-heading';heading.append(ltext('GAME VOLUME','sectionlabel'));let value=ltext('','volume-value');value.id='pauseVolumeValue';heading.append(value);box.append(heading);
 let row=document.createElement('div');row.className='pause-volume-row';let range=document.createElement('input');range.id='pauseVolume';range.type='range';range.min='0';range.max='100';range.step='5';range.setAttribute('aria-label','Game volume');range.addEventListener('input',()=>{volumeControl.value=range.value;volumeControl.dispatchEvent(new Event('input'))});let mute=lbutton('MUTE',()=>$('soundToggle').click());mute.id='pauseMute';row.append(range,mute);box.append(row);$('extra').prepend(box);syncGameVolume()
};
