'use strict';
const FRANCHISE_ROSTER_MAX=12;
// Keep the strongest available player at every required lineup position,
// then release the weakest remaining surplus players into free agency.
function enforceRosterCap(){
 if(exhibitionMode||!league||league.teams?.length!==32)return [];
 let released=[];
 for(let t of league.teams){
  t.roster=[...new Set(t.roster)].filter(id=>league.players[id]);
  if(t.roster.length<=FRANCHISE_ROSTER_MAX)continue;
  const order=t.roster.slice().sort((a,b)=>overall(league.players[b])-overall(league.players[a])||(league.players[b].potential||0)-(league.players[a].potential||0));
  const protectedIds=new Set();
  for(let pos of positions){let id=order.find(id=>league.players[id].pos===pos);if(id)protectedIds.add(id)}
  for(let id of order){if(protectedIds.size>=FRANCHISE_ROSTER_MAX)break;protectedIds.add(id)}
  const cuts=t.roster.filter(id=>!protectedIds.has(id));t.roster=t.roster.filter(id=>protectedIds.has(id));
  for(let pos of positions)if(!t.roster.includes(t.starters[pos]))t.starters[pos]=order.find(id=>protectedIds.has(id)&&league.players[id].pos===pos);
  for(let id of cuts)released.push({team:t.id,id,name:league.players[id].name,ovr:overall(league.players[id]),year:league.year,week:league.week});
 }
 if(released.length){
  save.owned=[...league.teams[0].roster];save.rb=league.teams[0].starters.RB;save.lb=league.teams[0].starters.LB;
  league.rosterCuts=[...released.filter(x=>x.team===0).reverse(),...(league.rosterCuts||[])].slice(0,30);
  for(let r of released.filter(x=>x.team===0))league.news.unshift('Roster limit: released '+r.name+' ('+r.ovr+' OVR) to free agency.');
 }
 return released;
}
const capSave=Lsave;Lsave=function(){enforceRosterCap();return capSave()};
const capPersist=persistAll;persistAll=function(){enforceRosterCap();return capPersist()};
const capSync=syncClub;syncClub=function(){capSync();enforceRosterCap()};
const capInit=initLeague;initLeague=function(){capInit();enforceRosterCap();Lsave()};
const capRender=renderClub;renderClub=function(box){let t=league.teams[0];box.append(ltext('ROSTER · '+t.roster.length+' / '+FRANCHISE_ROSTER_MAX+' PLAYERS','matchtile'),ltext('Goalies count toward the 12-player limit. Lowest-rated surplus players are automatically released.','office-caption'));capRender(box);if(league.rosterCuts?.length){box.append(ltext('RECENT AUTOMATIC RELEASES','sectionlabel'));for(let r of league.rosterCuts.slice(0,5))box.append(ltext(r.name+' · '+r.ovr+' OVR · Season '+r.year,'newsline'))}};
