'use strict';
let shiftLineIds=[[],[]],shiftFatigue=new Map(),shiftChanged=[-30,-30],shiftCount=[0,0];
const shiftSlots=['RB','WR','TE','LB','CB','QB'];
function shiftTeam(side){return league.teams[side===0?0:leagueGame?.opponent||1]}
function initShifts(){shiftLineIds=[0,1].map(side=>shiftSlots.map(k=>shiftTeam(side).starters[k]));shiftFatigue.clear();shiftChanged=[-30,-30];shiftCount=[0,0]}
const shiftNew=newMatch;newMatch=function(){initShifts();shiftNew()};
const shiftSkater=skater;skater=function(side,i){let p=shiftSkater(side,i),id=shiftLineIds[side]?.[i],q=league.players[id];if(q&&p.rosterId!==id){p.rosterId=id;p.stats={...q,id};p.number=String(7+shiftTeam(side).roster.indexOf(id));p.dead=false}return p};
function changeLine(side,manual=false){
 if(!iceActive||state!=='play'||faceoffTimer>0||iceClock-shiftChanged[side]<12){if(manual)toast('LINE CHANGE NOT READY');return false}
 const team=shiftTeam(side),on=new Set(icePlayers.filter(p=>p.side===side).map(p=>p.rosterId)),bench=team.roster.filter(id=>!on.has(id)&&league.players[id]&&(exhibitionMode||availableHockeyPlayer(id))&&league.players[id].pos!=='QB').sort((a,b)=>(shiftFatigue.get(a)||0)-(shiftFatigue.get(b)||0)||overall(league.players[b])-overall(league.players[a]));
 let options=icePlayers.filter(p=>p.side===side&&p.role!=='goalie'&&p!==holder&&!p.dead&&(!careerInGame||p.rosterId!==careerPlayerId)).sort((a,b)=>(shiftFatigue.get(b.rosterId)||0)-(shiftFatigue.get(a.rosterId)||0));
 let n=Math.min(bench.length,options.length,3);if(!n){if(manual)toast('NO AVAILABLE BENCH SKATERS');return false}
 for(let i=0;i<n;i++){let p=options[i],id=bench[i],q=league.players[id];shiftLineIds[side][p.index]=id;let fresh=skater(side,p.index);fresh.x=side===0?R.left+27:R.right-27;fresh.y=740+(i-1)*45;fresh.vx=fresh.vy=0;let at=icePlayers.indexOf(p);icePlayers[at]=fresh;if(control===p){control=fresh;runner=fresh}if(passTarget===p)passTarget=null;if(!exhibitionMode&&leagueGame&&!leagueGame.done){leagueGame.participants??=[];if(!leagueGame.participants.includes(id))leagueGame.participants.push(id)}}
 shiftChanged[side]=iceClock;shiftCount[side]++;if(manual)toast('LINE CHANGE · '+n+' FRESH SKATERS');return true
}
const shiftUpdate=update;update=function(dt){shiftUpdate(dt);if(!iceActive||state!=='play'||faceoffTimer>0)return;let active=new Set(icePlayers.map(p=>p.rosterId));for(let p of icePlayers){if(p.role==='goalie'||!p.rosterId)continue;let f=Math.min(1,(shiftFatigue.get(p.rosterId)||0)+dt*.021*(Math.hypot(p.vx,p.vy)>180?1.5:.7));shiftFatigue.set(p.rosterId,f);let k=1-f*.23;p.vx*=Math.pow(k,dt*5);p.vy*=Math.pow(k,dt*5)}for(let [id,f]of shiftFatigue)if(!active.has(id))shiftFatigue.set(id,Math.max(0,f-dt*.08));if(iceClock-shiftChanged[1]>35&&iceClock>28)changeLine(1);if(careerInGame&&iceClock-shiftChanged[0]>40&&iceClock>35)changeLine(0)};
const shiftCapture=captureGame;captureGame=function(){let m=shiftCapture();if(m?.hockey)m.hockey.shifts={ids:shiftLineIds,fatigue:[...shiftFatigue],changed:shiftChanged,count:shiftCount};return m};
const shiftResume=resumeSavedGame;resumeSavedGame=function(){let s=pendingMatch?.hockey?.shifts,ok=shiftResume();if(ok){if(s){shiftLineIds=s.ids;shiftFatigue=new Map(s.fatigue);shiftChanged=s.changed;shiftCount=s.count}else{initShifts();for(let p of icePlayers)shiftLineIds[p.side][p.index]=p.rosterId}}return ok};
let lineBtn=document.createElement('button');lineBtn.id='lineChange';lineBtn.className='action';lineBtn.textContent='LINE CHANGE';lineBtn.setAttribute('aria-label','Change hockey line');$('switch').after(lineBtn);lineBtn.addEventListener('click',()=>changeLine(0,true));
const lineHud=iceHud;iceHud=function(){lineHud();lineBtn.style.display=iceActive&&!careerInGame&&(state==='play'||state==='ready')?'':'none';let sk=icePlayers.filter(p=>p.side===0&&p.role!=='goalie'),f=sk.length?sk.reduce((n,p)=>n+(shiftFatigue.get(p.rosterId)||0),0)/sk.length:0;let label='LINE '+Math.round((1-f)*100)+'%';if(lineBtn.textContent!==label)lineBtn.textContent=label;lineBtn.title='Tap to replace tired skaters';};hud=iceHud;
document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='l'&&!e.repeat&&!careerInGame&&state==='play')changeLine(0,true)});
