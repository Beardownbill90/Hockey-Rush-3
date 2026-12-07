'use strict';
// Mesh-based skaters projected into the same rink coordinate system as the simulation.
// Small meshes are deliberately bounded for mobile frame rates.
const hrShadeCache=new Map();const hrMeshPalette={dark:'#172735',steel:'#c1d2dd',skin:'#cda387',black:'#101c26'};
function hrRGB(hex){let n=parseInt(String(hex).replace('#',''),16);return Number.isFinite(n)?[n>>16&255,n>>8&255,n&255]:[130,160,180]}
function hrShade(hex,f){f=Math.round(f*12)/12;let key=hex+'|'+f;if(hrShadeCache.has(key))return hrShadeCache.get(key);let c=hrRGB(hex).map(x=>Math.round(Math.max(0,Math.min(255,x*f)))),v='rgb('+c.join(',')+')';if(hrShadeCache.size<512)hrShadeCache.set(key,v);return v}
function meshPart(faces,center,radii,color,angle=0,tilt=0,segments=8,rings=4){
 let [cx,cy,cz]=center,[rx,ry,rz]=radii,ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt),vertices=[];
 for(let j=0;j<=rings;j++){let lat=-Math.PI/2+Math.PI*j/rings;for(let i=0;i<segments;i++){let lon=i*2*Math.PI/segments,x=rx*Math.cos(lat)*Math.cos(lon),y=ry*Math.cos(lat)*Math.sin(lon),z=rz*Math.sin(lat),yy=y*ct-z*st,zz=y*st+z*ct;vertices.push({x:cx+x*ca-yy*sa,y:cy+x*sa+yy*ca,z:cz+zz,nx:Math.cos(lat)*Math.cos(lon)*ca-Math.cos(lat)*Math.sin(lon)*sa,ny:Math.cos(lat)*Math.cos(lon)*sa+Math.cos(lat)*Math.sin(lon)*ca,nz:Math.sin(lat)})}}
 for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){let next=(i+1)%segments,q=[vertices[j*segments+i],vertices[j*segments+next],vertices[(j+1)*segments+next],vertices[(j+1)*segments+i]],points=q.map(v=>project(v.x,v.y,v.z));let cross=(points[1].x-points[0].x)*(points[2].y-points[0].y)-(points[1].y-points[0].y)*(points[2].x-points[0].x);if(cross>0)continue;let n=q.reduce((a,v)=>({x:a.x+v.nx/4,y:a.y+v.ny/4,z:a.z+v.nz/4}),{x:0,y:0,z:0});let light=.58+.53*Math.max(0,-n.x*.4-n.y*.45+n.z*.8);faces.push({pts:points,color:hrShade(color,light),depth:q.reduce((a,v)=>a+v.y-v.z*.6,0)/4})}
}
function meshLimb(faces,a,b,r1,r2,color,angle){let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz),mid=a.map((v,i)=>(v+b[i])/2),yaw=Math.atan2(dx,-dy)||angle;meshPart(faces,mid,[r1,r2,Math.max(2,len*.55)],color,yaw,Math.atan2(Math.hypot(dx,dy),Math.abs(dz)||.001),6,3)}
function meshPaint(faces){faces.sort((a,b)=>a.depth-b.depth);for(let f of faces){ctx.fillStyle=f.color;ctx.beginPath();f.pts.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.closePath();ctx.fill()}}
skateModel=function(p){
 if(p.dead)return;
 let center=project(p.x,p.y),s=center.s,style=gameUniform(p.side),yaw=p.angle||0,dx=Math.sin(yaw),dy=-Math.cos(yaw),px=Math.cos(yaw),py=Math.sin(yaw),speed=Math.hypot(p.vx,p.vy),stride=Math.sin(p.phase||0)*Math.min(10,speed*.045),celebrate=faceoffTimer>0&&p.side===celebratingSide,hop=celebrate?Math.abs(Math.sin(p.phase))*18:0,
 pt=(x,y,z)=>[p.x+px*x+dx*y,p.y+py*x+dy*y,z+hop],faces=[],low=W<650,seg=low?6:8,rings=low?3:4;
 let reflection=ctx.createRadialGradient(center.x,center.y,1,center.x,center.y,Math.max(7,25*s));reflection.addColorStop(0,'#1e3a5540');reflection.addColorStop(1,'#1e3a5500');ctx.fillStyle=reflection;ctx.beginPath();ctx.ellipse(center.x,center.y+2,Math.max(7,28*s),Math.max(4,12*s),0,0,Math.PI*2);ctx.fill();
 if(p===control){ctx.strokeStyle='#47e7c5';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(center.x,center.y,Math.max(7,22*s),Math.max(4,10*s),0,0,Math.PI*2);ctx.stroke()}
 const part=(x,y,z,rx,ry,rz,color,tilt=0)=>meshPart(faces,pt(x,y,z),[rx,ry,rz],color,yaw,tilt,seg,rings),limb=(a,b,r1,r2,col)=>meshLimb(faces,pt(...a),pt(...b),r1,r2,col,yaw);
 const motion=(p.shotAnim||0)*40+(p.passAnim||0)*24+(celebrate?28+Math.sin(p.phase)*18:0);
 // Athletic posture: bent knees, forward torso, bulky shoulder and shin protection.
 part(0,1,30,12,8,10,'#142332',.15);part(0,5,43,13,8,14,style.primary,.35);part(0,3,32,12,8,3,style.secondary,.12);
 for(let side of [-1,1]){
   let k=7+stride*side,foot=2+stride*side;
   limb([side*6,0,30],[side*9,k,16],6,6,'#1a2a38');
   limb([side*9,k,16],[side*11,foot,5],5,5,style.primary);part(side*10,k,13,5.7,5,5,style.secondary,.15);
   part(side*11,foot+4,3,5,11,4,'#101c26');part(side*11,foot+4,1,2,11,1,'#cbdde7');
   part(side*12,3,47,6,7,6,style.primary);limb([side*12,4,44],[side*16,11,34],5,5,style.primary);
   limb([side*16,11,34],[side*10+motion*.2,21,25+motion*.22],4.8,4.8,style.secondary);part(side*10+motion*.2,22,24+motion*.22,5,6,5,'#14212e');
 }
 part(0,7,55,6.3,6.1,7.5,'#d1a687');let helmetColor=p.careerHelmet||(p.side===0&&seasonPass.equipped.cosmetic)||style.helmet;part(0,6,59,7.4,7.2,5.8,helmetColor);part(0,12,55,5.5,1.2,2.5,'#a5c9df');
 if(p.role==='goalie'){for(let side of [-1,1]){part(side*10,11,15,8,5,13,'#ecf2f3');part(side*10,16,15,5,1,10,style.primary)}part(-17,14,30,8,5,8,'#d9e3eb')}
 meshPaint(faces);
 let hand=pt(10+motion*.2,22,24+motion*.22),blade=pt(21+motion,40-motion*.35,2+motion*.25);let q=project(...hand),b=project(...blade),tip=project(...pt(9+motion,46-motion*.35,2+motion*.25));ctx.strokeStyle='#13202b';ctx.lineWidth=Math.max(1.2,2.3*s);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(b.x,b.y);ctx.lineTo(tip.x,tip.y);ctx.stroke();let num=project(...pt(0,-3,43));ctx.fillStyle=style.secondary;ctx.font='bold '+Math.max(7,12*s)+'px system-ui';ctx.textAlign='center';ctx.fillText(p.number,num.x,num.y);
};
