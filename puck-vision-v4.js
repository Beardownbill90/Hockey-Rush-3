'use strict';
let puckVisionMatrix=null,puckVisionTrail=[],puckVisionLast=0;
const puckVisionCanvas=document.createElement('canvas');puckVisionCanvas.id='puckVision';puckVisionCanvas.setAttribute('aria-hidden','true');hrGLCanvas.after(puckVisionCanvas);
const pv=puckVisionCanvas.getContext('2d');
function puckScreen(x,y,z=0){
 if(puckVisionMatrix&&hrGLCanvas.style.display!=='none'){
  let m=puckVisionMatrix,X=(x-280)/10,Y=z,Z=(y-740)/10,w=m[3]*X+m[7]*Y+m[11]*Z+m[15],cx=m[0]*X+m[4]*Y+m[8]*Z+m[12],cy=m[1]*X+m[5]*Y+m[9]*Z+m[13];
  if(w<=.01)return{behind:true,x:W/2-cx,y:H/2+cy};return{x:(cx/w*.5+.5)*W,y:(.5-cy/w*.5)*H,scale:Math.max(.4,Math.min(1.4,64/w))};
 }
 let q=project(x,y,z*10);return{x:q.x,y:q.y,scale:Math.max(.4,Math.min(1.4,q.s||1))};
}
function renderPuckVision(){
 let active=iceActive&&(state==='play'||state==='ready')&&!cinematicMode&&faceoffTimer<=0;
 puckVisionCanvas.style.display=active?'block':'none';if(!active||!pv)return;
 let ratio=Math.min(devicePixelRatio||1,2),w=Math.round(W*ratio),h=Math.round(H*ratio);if(puckVisionCanvas.width!==w||puckVisionCanvas.height!==h){puckVisionCanvas.width=w;puckVisionCanvas.height=h}
 pv.setTransform(ratio,0,0,ratio,0,0);pv.clearRect(0,0,W,H);
 let point=firstPersonPuckPoint(),q=puckScreen(point.x,point.y,.25);
 // Small contrast-backed rings stay readable against both ice and dark uniforms.
 function ring(x,y,r,color,width){pv.beginPath();pv.arc(x,y,r,0,Math.PI*2);pv.lineWidth=width+2;pv.strokeStyle='#0c1520d9';pv.stroke();pv.lineWidth=width;pv.strokeStyle=color;pv.stroke()}
 if(control&&!control.dead&&!firstPersonActive()){
  let c=puckScreen(control.x,control.y,.1);if(!c.behind&&c.x>10&&c.x<W-10&&c.y>10&&c.y<H-10){
   ring(c.x,c.y,Math.max(8,Math.min(13,10*c.scale)),holder===control?'#20efd2':'#459fff',2.1);
   if(showPlayerNames){let tag='#'+(control.number??'')+' '+String(control.stats?.name||'').split(' ').pop();
   pv.font='700 8px system-ui';pv.textAlign='center';pv.textBaseline='middle';let ty=c.y+16,tw=Math.max(20,pv.measureText(tag).width+6);
   pv.fillStyle='#071626b8';pv.fillRect(c.x-tw/2,ty-5,tw,10);pv.fillStyle='#f5fbff';pv.fillText(tag,c.x,ty);}
  }
 }
 if(q.behind||q.x<8||q.x>W-8||q.y<8||q.y>H-8){
  // A small puck direction arrow only appears when the puck is off screen.
  let dx=q.x-W*.5,dy=q.y-H*.5;if(q.behind){dx=-dx;dy=-dy}if(Math.abs(dx)+Math.abs(dy)<1)dy=-1;let theta=Math.atan2(dy,dx),m=Math.min((W*.5-22)/Math.max(1,Math.abs(dx)),(H*.5-85)/Math.max(1,Math.abs(dy))),x=W*.5+dx*m,y=H*.5+dy*m;
  pv.save();pv.translate(x,y);pv.rotate(theta);pv.beginPath();pv.moveTo(9,0);pv.lineTo(-6,-5);pv.lineTo(-6,5);pv.closePath();pv.lineWidth=2;pv.strokeStyle='#101b26';pv.stroke();pv.fillStyle='#ffdc38';pv.fill();pv.restore();return;
 }
 ring(q.x,q.y,5.5,'#ffdc38',1.7);

}
const visionDraw=draw;draw=function(){visionDraw();renderPuckVision()};
const visionHud=iceHud;iceHud=function(){visionHud();if(!careerInGame&&iceActive&&holder){let el=$('bcPossession'),name=holder.stats?.name||'Player',text=(holder.side===0?'YOUR':'OPPONENT')+' PUCK · #'+holder.number+' '+name;if(el.textContent!==text)el.textContent=text}};hud=iceHud;
