'use strict';
// All goaltending decisions depend on position, velocity, angle and player ratings.
function goalieTarget(p,pk,owner){
 const net=p.side?R.top:R.bottom,inward=p.side?1:-1,depth=Math.abs(pk.y-net),attacking=owner&&owner.side!==p.side,incoming=!owner&&pk.vy*inward<-110;
 let ty=net+inward*(depth<170?24:Math.min(55,29+depth*.045)),x;
 if(incoming&&p.goalieTrackAge>Math.max(.08,.24-(p.stats?.agility||70)*.00135)*(p.side?(difficulty()?.reaction||1):1)){let time=(ty-pk.y)/pk.vy;x=pk.x+pk.vx*Math.max(0,Math.min(.7,time));if(time<0)x=pk.x}
 else {let f=attacking?.86:.54;x=280+(pk.x-280)*f}
 return{x:limit(x,R.netLeft+7,R.netRight-7),y:ty,incoming}
}
function moveGoalie(p,dt){
 if(p.goalieTrackedPuck!==puck){p.goalieTrackedPuck=puck;p.goalieTrackAge=0}p.goalieTrackAge=holder?0:(p.goalieTrackAge||0)+dt;let t=goalieTarget(p,puck,holder),ag=p.stats?.agility||70,rate=(205+ag*1.5)*(p.side?(difficulty()?.goalie||1):1),dx=t.x-p.x,dy=t.y-p.y,blend=1-Math.exp(-(t.incoming?23:15)*dt);
 p.vx+=(limit(dx*12,-rate,rate)-p.vx)*blend;p.vy+=(limit(dy*9,-145,145)-p.vy)*blend;
 p.x=limit(p.x+p.vx*dt,R.netLeft+5,R.netRight-5);p.y=limit(p.y+p.vy*dt,p.side?R.top+12:R.bottom-65,p.side?R.top+65:R.bottom-12);p.angle=p.side?Math.PI:0;
}
function goalieIntercept(p,x0,y0,x1,y1,pk){
 if(p.dead)return false;let net=p.side?R.top:R.bottom,dir=p.side?1:-1;if(pk.vy*dir>=-20)return false;
 // A swept puck segment is tested against the skater's pad/upper-body envelope.
 let factor=p.side?(difficulty()?.goalie||1):1,rx=(25+(p.stats?.agility||70)*.11)*factor*(p===control&&p.role==='goalie'&&p.butterfly>0?1.28:1),ry=19*factor,dx=(x1-x0)/rx,dy=(y1-y0)/ry,ox=(x0-p.x)/rx,oy=(y0-p.y)/ry,den=dx*dx+dy*dy,t=den?limit(-(ox*dx+oy*dy)/den,0,1):0;
 return (ox+dx*t)**2+(oy+dy*t)**2<=1;
}
function goalieRebound(p){
 let incomingSide=1-p.side,goalX=puck.x+puck.vx*((p.side?R.top:R.bottom)-puck.y)/(puck.vy||1),onTarget=puck.shot&&goalX>R.netLeft&&goalX<R.netRight;
 if(onTarget){matchShots[incomingSide]++;p.saveAnim=.5;hockeySave(p)}else{hockeyPuckClaim(p);playIceSfx('save',.6)}
 let sign=puck.x>=p.x?1:-1;puck.x=limit(puck.x,R.left+1,R.right-1);puck.y=p.y+(p.side?1:-1)*29;puck.vy=(p.side?1:-1)*380;puck.vx=sign*190;puck.shot=false;shotLock=.25;releaseOwner=p;looseAge=0;toast(onTarget?'BIG SAVE!':'PAD DEFLECTION');
}
function laneDistance(x,y,ax,ay,bx,by){let dx=bx-ax,dy=by-ay,t=limit(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-(ax+t*dx),y-(ay+t*dy))}
function choosePressure(side,skaters){
 let team=skaters.filter(p=>p.side===side&&p!==control);if(!team.length)return null;
 let target=holder||puck;return team.sort((a,b)=>(distance(a,target)+(a.index>=3?35:0))-(distance(b,target)+(b.index>=3?35:0)))[0]
}
function defensiveTargetAI(p,skaters){
 const own=p.side?R.top:R.bottom,dir=p.side?1:-1,carrier=holder||puck,depth=Math.abs(carrier.y-own),enemies=skaters.filter(q=>q.side!==p.side&&q!==holder),slotX=280+(carrier.x-280)*.27;
 if(p.index>=3){
  // Two defenders hold the dangerous central slot and the far-post passing lane.
  let lane=p.index===3?-1:1,depthTarget=Math.max(78,Math.min(230,depth*.6));
  let x=limit(slotX+lane*54,135,425),y=own+dir*depthTarget;
  let threat=enemies.filter(q=>Math.abs(q.y-own)<300&&Math.sign(q.x-280)===lane).sort((a,b)=>Math.abs(a.y-own)-Math.abs(b.y-own))[0];
  if(threat){x=limit(x*.55+threat.x*.45,105,455);y=own+dir*Math.max(72,Math.min(depthTarget,Math.abs(threat.y-own)-38))}
  return{x,y,speed:240};
 }
 // Backchecking forwards mark the closest useful outlet instead of chasing in a cluster.
 let lane=p.index===1?-1:p.index===2?1:0,threat=enemies.filter(q=>Math.sign(q.x-280)===lane||lane===0).sort((a,b)=>distance(a,carrier)-distance(b,carrier))[0];
 let x=threat?limit(threat.x*.72+slotX*.28,70,490):limit(slotX+lane*112,70,490);
 let y=own+dir*Math.max(115,Math.min(720,depth*.78+(p.index===0?85:125)));return{x,y,speed:250};
}
function aiShotTarget(p,skaters){
 const net=p.side?R.bottom:R.top,goalie=icePlayers.find(q=>q.side!==p.side&&q.role==='goalie'),enemies=skaters.filter(q=>q.side!==p.side);
 let best=null;for(let x of [R.netLeft+9,R.netLeft+27,280,R.netRight-27,R.netRight-9]){
  let block=enemies.reduce((m,q)=>Math.min(m,laneDistance(q.x,q.y,p.x,p.y,x,net)),999),open=Math.abs(x-(goalie?.x||280));
  let score=open*1.25+Math.min(100,block)*.65-Math.abs(x-p.x)*.05;if(!best||score>best.score)best={x,y:net,score,block}
 }return best
}
function deterministicTakeaway(challenger,owner,dt){
 let dx=owner.x-challenger.x,dy=owner.y-challenger.y,d=Math.hypot(dx,dy);if(d>33||d<.01)return false;
 let facing=(Math.sin(challenger.angle||0)*dx-Math.cos(challenger.angle||0)*dy)/d,closing=((challenger.vx-owner.vx)*dx+(challenger.vy-owner.vy)*dy)/d;
 if(facing<.25&&closing<80)return false;
 challenger.stickPressure=(challenger.stickPressure||0)+dt;
 return challenger.stickPressure>=(.12+(owner.stats?.agility||70)/1000)*(challenger.side?(difficulty()?.reaction||1):1)
}
