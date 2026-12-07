'use strict';
let fightUsed=false,fight=null;
const fightButton=document.createElement('button');fightButton.id='fightAction';fightButton.className='action';fightButton.textContent='FIGHT';$('rushPoke').after(fightButton);
const fightPanel=document.createElement('section');fightPanel.id='fightPanel';fightPanel.setAttribute('aria-label','Hockey fight');fightPanel.innerHTML='<div class="fight-kicker">ON-ICE ALTERCATION · ONE PER GAME</div><h2>DROP THE GLOVES</h2><div id="fightNames"></div><div class="fight-bars"><div><span>YOU</span><progress id="fightOwn" max="100" value="100"></progress></div><div><span>OPPONENT</span><progress id="fightOpp" max="100" value="100"></progress></div></div><strong id="fightPrompt" aria-live="polite"></strong><div class="fight-actions"><button id="fightStrike">PUNCH</button><button id="fightGuard">BLOCK</button></div><button id="fightEnd">END FIGHT</button>';document.body.append(fightPanel);
function canFight(){return !fightUsed&&state==='play'&&faceoffTimer<=0&&control&&!control.dead&&icePlayers.some(p=>p.side!==control.side&&p.role!=='goalie'&&!p.dead&&distance(p,control)<100)}
function beginFight(){
 if(!canFight()){toast(fightUsed?'ONE FIGHT PER GAME':'GET CLOSE TO AN OPPONENT');return}
 let opponent=nearest(icePlayers.filter(p=>p.side!==control.side&&p.role!=='goalie'&&!p.dead),control);fightUsed=true;persistAll();fight={own:control,opp:opponent,hp:100,enemy:100,elapsed:0,next:1.2,guardUntil:0,hitUntil:0,cooldown:0,result:''};state='fight';fightPanel.classList.add('show');$('fightNames').textContent=(control.stats?.name||'Your player')+' VS '+(opponent.stats?.name||'Opponent');$('fightPrompt').textContent='TIME YOUR PUNCHES AND BLOCKS';playIceSfx('whistle');crowdPop('hit',0);refreshFight()
}
function refreshFight(){if(!fight)return;$('fightOwn').value=fight.hp;$('fightOpp').value=fight.enemy}
function hitFight(){if(state!=='fight'||!fight||fight.elapsed<fight.cooldown)return;let f=fight;f.cooldown=f.elapsed+.48;f.hitUntil=f.elapsed+.22;let hit=f.elapsed<f.next-.18||f.elapsed>f.next+.06;f.enemy=Math.max(0,f.enemy-(hit?15:6));$('fightPrompt').textContent=hit?'CLEAN HIT':'GLANCING HIT';playIceSfx('hit',.65);refreshFight();if(f.enemy===0)finishFight('FIGHT WON')}
function guardFight(){if(state!=='fight'||!fight)return;fight.guardUntil=fight.elapsed+.65;$('fightPrompt').textContent='GUARD UP'}
function finishFight(result='FIGHT OVER'){
 if(!fight)return;let f=fight;fight=null;fightPanel.classList.remove('show');state='play';
 for(let p of [f.own,f.opp]){p.dead=true;p.recover=12;p.vx=p.vy=0}
 if(holder===f.own||holder===f.opp)holder=null;puck.x=280;puck.y=740;puck.vx=puck.vy=0;holder=null;releaseOwner=null;passTarget=null;shotLock=.35;toast(result+' · BOTH OFF 12 SEC');playIceSfx('whistle');crowdPop('hit',0);persistAll()
}
$('fightStrike').onclick=hitFight;$('fightGuard').onclick=guardFight;$('fightEnd').onclick=()=>finishFight();fightButton.onclick=beginFight;
document.addEventListener('keydown',e=>{if(e.repeat)return;if(e.key.toLowerCase()==='f'&&state==='play')beginFight();else if(state==='fight'&&e.key.toLowerCase()==='x')hitFight();else if(state==='fight'&&e.key.toLowerCase()==='c')guardFight()});
const fightUpdate=update;update=function(dt){if(state!=='fight'||!fight){fightUpdate(dt);return}let f=fight;f.elapsed+=dt;if(f.elapsed>=f.next){let blocked=f.elapsed<=f.guardUntil;f.hp=Math.max(0,f.hp-(blocked?3:16));$('fightPrompt').textContent=blocked?'BLOCKED':'OPPONENT HIT';f.next+=1.15;playIceSfx('hit',.55);refreshFight()}else if(f.next-f.elapsed<.45)$('fightPrompt').textContent='BLOCK NOW';if(f.hp===0||f.elapsed>=10)finishFight(f.hp>f.enemy?'FIGHT WON':f.hp<f.enemy?'FIGHT LOST':'FIGHT DRAW')};
function fightScenePlayers(){if(!fight)return null;let f=fight,t=f.elapsed,hit=t<f.hitUntil,guard=t<f.guardUntil;return[{...f.own,x:268+(hit?4:0),y:755,angle:0,phase:t*5,vx:0,vy:0,hitAnim:hit?.28:0,shotAnim:guard?.15:0,dead:false},{...f.opp,x:292,y:725,angle:Math.PI,phase:t*5,vx:0,vy:0,hitAnim:Math.abs(f.next-t)<.18?.28:0,dead:false}]}
const fightCamera=hrCamera;hrCamera=function(aspect){if(state==='fight'&&fight)return{eye:[24,15,29],at:[0,3,0],fov:aspect<1?66:52};return fightCamera(aspect)};
const fightHud=iceHud;iceHud=function(){fightHud();fightButton.disabled=fightUsed||state!=='play';fightButton.textContent=fightUsed?'FIGHT USED':'FIGHT'};hud=iceHud;
const fightNew=newMatch;newMatch=function(){fightUsed=false;fight=null;fightPanel.classList.remove('show');fightNew()};
const fightCapture=captureGame;captureGame=function(){let m=fightCapture();if(m?.hockey)m.hockey.fightUsed=fightUsed;return m};
const fightResume=resumeSavedGame;resumeSavedGame=function(){let used=!!pendingMatch?.hockey?.fightUsed,ok=fightResume();if(ok)fightUsed=used;return ok};
const fightMenu=mainMenu;mainMenu=function(){fight=null;fightPanel.classList.remove('show');fightMenu()};
