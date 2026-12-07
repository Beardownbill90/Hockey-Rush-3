'use strict';
const UNIFORM_KEY='hr2-uniform-locker-v1',kitLabels={home:'Home',away:'Away',alternate:'Alternate'};
let uniformLocker={},matchupBypass=false;
try{let x=JSON.parse(localStorage.getItem(UNIFORM_KEY));if(x&&typeof x==='object')uniformLocker=x}catch{}
function clubKitKey(id){let b=teamBrand(id);return olympicInGame?'nation:'+b.abbr:'club:'+(b.stadium?.arenaId??id)}
function kitHex(v,fallback){return /^#[0-9a-f]{6}$/i.test(v||'')?v:fallback}
function kitLight(hex){let n=parseInt(hex.slice(1),16);return ((n>>16&255)*.299+(n>>8&255)*.587+(n&255)*.114)>145}
function defaultKit(id,variant){let b=teamBrand(id),custom=league?.teams?.[id]?.hockeyStyle,primary=kitHex(custom?.primary||b.primary,'#1765b8'),secondary=kitHex(custom?.secondary||b.secondary,'#e7f5ff');if(variant==='away')return{primary:'#f5f7fb',secondary:primary,helmet:primary,logo:custom?.logo||'★'};if(variant==='alternate'){let n=parseInt(secondary.slice(1),16),rgb=[n>>16&255,n>>8&255,n&255],base=secondary;if(Math.max(...rgb)-Math.min(...rgb)<45&&kitLight(secondary)){let q=parseInt(primary.slice(1),16);base='#'+[q>>16&255,q>>8&255,q&255].map(v=>Math.round(v*.55+12).toString(16).padStart(2,'0')).join('')}return{primary:base,secondary:kitLight(base)?primary:'#e9f4ff',helmet:primary,logo:custom?.logo||'★'}};return{primary,secondary,helmet:primary,logo:custom?.logo||'★'}}
function teamKit(id,variant){let d=defaultKit(id,variant),s=uniformLocker[clubKitKey(id)]?.[variant];if(s)return{...d,primary:kitHex(s.primary,d.primary),secondary:kitHex(s.secondary,d.secondary),helmet:kitHex(s.helmet,d.helmet)};return d}
function saveKit(id,variant,kit){let key=clubKitKey(id);uniformLocker[key]??={};uniformLocker[key][variant]={primary:kit.primary,secondary:kit.secondary,helmet:kit.helmet};try{localStorage.setItem(UNIFORM_KEY,JSON.stringify(uniformLocker))}catch{$('tips').textContent='Uniform changes could not be saved on this device.'}}
function resetKit(id,variant){let key=clubKitKey(id);if(uniformLocker[key])delete uniformLocker[key][variant];try{localStorage.setItem(UNIFORM_KEY,JSON.stringify(uniformLocker))}catch{}}
const previousGameUniform=gameUniform;gameUniform=function(side){let id=side===0?0:leagueGame?.opponent||1,variant=leagueGame?.uniforms?.[side]||(side===(venueTeam()===0?0:1)?'home':'away');return {...teamKit(id,kitLabels[variant]?variant:'home'),variant}};
function kitPreview(svg,kit,variant,id){
 const ns='http://www.w3.org/2000/svg';svg.replaceChildren();svg.setAttribute('viewBox','0 0 180 220');svg.setAttribute('aria-label',kitLabels[variant]+' uniform preview');svg.setAttribute('role','img');
 let ink=kitLight(kit.primary)?'#152334':'#f8fbfc',a=kit.secondary,p=kit.primary,h=kit.helmet,draw=(tag,attrs,txt)=>{let e=document.createElementNS(ns,tag);for(let [k,v]of Object.entries(attrs))e.setAttribute(k,v);if(txt)e.textContent=txt;svg.append(e);return e};
 draw('ellipse',{cx:90,cy:208,rx:56,ry:8,fill:'#111d2d',opacity:.7});draw('path',{d:'M48 120L132 120 128 157 102 157 90 138 78 157 51 157Z',fill:'#162437',stroke:a,'stroke-width':2});
 for(let x of [58,103]){draw('rect',{x,y:151,width:23,height:42,rx:5,fill:p});for(let y of [164,175])draw('rect',{x,y,width:23,height:4,fill:a});draw('path',{d:'M'+x+' 187h23v16h-29v-8z',fill:'#131c27'});draw('rect',{x:x-6,y:204,width:31,height:3,rx:1,fill:'#c9e3eb'})}
 draw('path',{d:'M65 59L42 65 22 111 43 123 57 93 56 126 124 126 123 93 137 123 158 111 138 65 115 59Z',fill:p,stroke:a,'stroke-width':2});
 draw('path',{d:'M41 74L48 82 33 112 25 108Z M139 74L132 82 147 112 155 108Z',fill:a});
 draw('rect',{x:57,y:113,width:66,height:6,fill:a});if(variant==='alternate')draw('rect',{x:57,y:101,width:66,height:4,fill:a});
 draw('path',{d:'M73 59L90 72 107 59',fill:'none',stroke:a,'stroke-width':5});
 draw('rect',{x:22,y:110,width:25,height:17,rx:6,fill:'#162437'});draw('rect',{x:133,y:110,width:25,height:17,rx:6,fill:'#162437'});
 draw('ellipse',{cx:90,cy:41,rx:22,ry:24,fill:'#c59778'});draw('path',{d:'M67 40Q65 12 90 11Q115 12 113 40L106 46H74Z',fill:h,stroke:a,'stroke-width':2});
 draw('path',{d:'M72 42H109V54H74Z M77 44V54M86 44V54M95 44V54M104 44V54',fill:'none',stroke:'#d8e3e8','stroke-width':1.6});
 draw('text',{x:90,y:91,fill:ink,'font-size':20,'font-weight':900,'text-anchor':'middle','font-family':'system-ui'},teamBrand(id).abbr||'HR');
 draw('text',{x:90,y:107,fill:ink,'font-size':11,'font-weight':800,'text-anchor':'middle'},'90');
 draw('path',{d:'M147 121L167 196 143 207 122 205',fill:'none',stroke:'#a7bac8','stroke-width':4,'stroke-linecap':'round','stroke-linejoin':'round'});
}
function showMatchup(){
 if(!leagueGame)return;iceActive=false;state='matchup';let box=menuPage('MATCH NIGHT','READY TO PLAY','Choose both uniforms before puck drop.');document.body.classList.add('matchup-ui');
 let home=venueTeam()===0?0:1,ids=[0,leagueGame.opponent||1],choices=[home===0?'home':'away',home===1?'home':'away'];
 let grid=document.createElement('div');grid.className='matchup-grid';
 for(let side=0;side<2;side++){
  let id=ids[side],t=league.teams[id],panel=document.createElement('section');panel.className='matchup-panel';let title=ltext(side===home?'HOME ICE':'ROAD TEAM','matchup-status');panel.append(title,teamBadge(id,'matchup-team'));
  let svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('kit-preview');panel.append(svg);
  let picker=document.createElement('select');picker.className='matchup-select';picker.setAttribute('aria-label','Uniform for '+t.name);for(let [value,label]of Object.entries(kitLabels)){let o=document.createElement('option');o.value=value;o.textContent=label.toUpperCase();picker.append(o)}picker.value=choices[side];panel.append(picker);
  let colors=document.createElement('div');colors.className='kit-colors';let fields={};for(let [k,label]of [['primary','Jersey'],['secondary','Trim'],['helmet','Helmet']]){let wrap=document.createElement('label');wrap.textContent=label;let input=document.createElement('input');input.type='color';input.setAttribute('aria-label',t.name+' '+label+' color');wrap.append(input);colors.append(wrap);fields[k]=input}panel.append(colors);
  function refresh(){let k=teamKit(id,choices[side]);for(let field in fields)fields[field].value=k[field];kitPreview(svg,k,choices[side],id);panel.style.setProperty('--kit-accent',k.secondary);panel.style.setProperty('--kit-main',k.primary)}
  picker.onchange=()=>{choices[side]=picker.value;refresh()};for(let field in fields)fields[field].oninput=()=>{let k=teamKit(id,choices[side]);k[field]=fields[field].value;saveKit(id,choices[side],k);kitPreview(svg,k,choices[side],id);panel.style.setProperty('--kit-accent',k.secondary);panel.style.setProperty('--kit-main',k.primary)};
  panel.append(lbutton('RESET KIT',()=>{resetKit(id,choices[side]);refresh()}));refresh();grid.append(panel);
 }
 let difficultyPick=document.createElement('select');difficultyPick.className='matchup-select';difficultyPick.setAttribute('aria-label','Game difficulty');for(let [id,v]of Object.entries(levels)){let o=document.createElement('option');o.value=id;o.textContent=v.label.toUpperCase();difficultyPick.append(o)}difficultyPick.value=save.difficulty;difficultyPick.onchange=()=>{save.difficulty=difficultyPick.value;persist()};
 box.append(grid,ltext('GAME DIFFICULTY','sectionlabel'),difficultyPick,ltext('Uniform edits are saved automatically for each team and kit.','office-caption'),lbutton('START GAME',()=>{if(state!=='matchup')return;leagueGame.uniforms=choices.slice();document.body.classList.remove('matchup-ui');matchupBypass=true;try{matchupNew()}finally{matchupBypass=false}if(careerInGame){$('snapStatus').textContent=career.name.toUpperCase()+' · YOUR PLAYER';if(career.phase==='draft')$('hrPresTitle').textContent='SCOUT GAME'}if(olympicInGame)$('hrPresTitle').textContent='OLYMPIC '+olympicRoundName()},'play'),lbutton('BACK',()=>{document.body.classList.remove('matchup-ui');if(exhibitionMode)mainMenu();else{leagueGame=null;openLeague('home')}},'menu-back'));
}
const matchupNew=newMatch;newMatch=function(){if(matchupBypass||tutorialMode||!leagueGame)return matchupNew();showMatchup()};
const matchupResume=resumeSavedGame;resumeSavedGame=function(){matchupBypass=true;try{return matchupResume()}finally{matchupBypass=false}};
const matchupMenu=mainMenu;mainMenu=function(){document.body.classList.remove('matchup-ui');matchupMenu()};
