'use strict';
function gameUniform(side){
 const id=side===0?0:leagueGame?.opponent||1,home=venueTeam()===0?0:1,b=teamBrand(id),custom=league?.teams?.[id]?.hockeyStyle,primary=custom?.primary||b?.primary||'#1765b8',secondary=custom?.secondary||b?.secondary||'#e7f5ff';
 return side===home?{primary,secondary,logo:custom?.logo||'★',helmet:primary}:{primary:'#f5f7fb',secondary:primary,logo:custom?.logo||'★',helmet:primary};
}
const uniformSkater=skater;skater=function(side,i){let p=uniformSkater(side,i);p.color=gameUniform(side).primary;return p};
const uniformRagdoll=ragdoll;ragdoll=function(p,...args){if(iceActive&&p&&[0,1].includes(p.side))p.color=gameUniform(p.side).primary;return uniformRagdoll(p,...args)};
