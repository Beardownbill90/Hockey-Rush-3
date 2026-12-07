'use strict';
// Real depth-tested WebGL scene, using existing physics coordinates.
let hrGLCanvas=document.createElement('canvas');hrGLCanvas.id='hr3d';hrGLCanvas.setAttribute('aria-hidden','true');canvas.after(hrGLCanvas);
const gl=hrGLCanvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'});
if(gl){
const vert=`attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform mat4 vp;varying vec3 color;varying vec3 normal;varying vec3 world;void main(){world=p;gl_Position=vp*vec4(p,1.0);color=c;normal=n;}`;
const frag=`precision mediump float;varying vec3 color;varying vec3 normal;varying vec3 world;uniform vec2 spotCenter;uniform float spotOn;uniform float arenaLight;uniform float emissive;uniform vec3 cameraPos;void main(){vec3 nn=normalize(normal);float l=.58+.42*max(dot(nn,normalize(vec3(-.4,.9,.3))),0.0);vec3 view=normalize(cameraPos-world);float rim=pow(1.0-max(0.0,dot(nn,view)),3.0)*.1;float ice=step(.88,nn.y)*step(.84,color.r)*step(.86,color.g)*(1.0-step(.15,abs(world.y)));float polish=pow(max(0.0,dot(reflect(normalize(vec3(.4,-.9,-.3)),nn),view)),12.0)*.16;float grain=sin(world.x*8.5+world.z*3.9)*sin(world.z*11.7)*.011;float spot=spotOn*(1.0-smoothstep(4.2,9.0,distance(world.xz,spotCenter)));vec3 lit=color*mix(l*max(arenaLight,spot*1.15),1.0,emissive);lit+=vec3(.30,.55,.75)*(rim+ice*(polish+grain))*arenaLight*(1.0-emissive);gl_FragColor=vec4(lit,1.0);}`;
function shader(type,s){let x=gl.createShader(type);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x}
let prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vert));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(prog);gl.useProgram(prog);
const loc=['p','n','c'].map(x=>gl.getAttribLocation(prog,x)),vpLoc=gl.getUniformLocation(prog,'vp'),lightLoc=gl.getUniformLocation(prog,'arenaLight'),emissiveLoc=gl.getUniformLocation(prog,'emissive'),spotCenterLoc=gl.getUniformLocation(prog,'spotCenter'),spotOnLoc=gl.getUniformLocation(prog,'spotOn'),cameraPosLoc=gl.getUniformLocation(prog,'cameraPos'),buf=gl.createBuffer(),staticBuffer=gl.createBuffer();
gl.enable(gl.DEPTH_TEST);gl.clearColor(.055,.09,.14,1);
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l)},dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
// Soft, translucent world-space fog particles from fixed rink-side machines.
const fogProgram=gl.createProgram();
gl.attachShader(fogProgram,shader(gl.VERTEX_SHADER,`attribute vec3 p;attribute float radius;attribute float opacity;uniform mat4 vp;uniform float scale;varying float fade;void main(){gl_Position=vp*vec4(p,1.0);gl_PointSize=clamp(radius*scale/max(1.0,gl_Position.w),1.0,110.0);fade=opacity;}`));
gl.attachShader(fogProgram,shader(gl.FRAGMENT_SHADER,`precision mediump float;varying float fade;uniform vec3 tint;void main(){vec2 q=gl_PointCoord*2.0-1.0;float a=exp(-dot(q,q)*3.7)*(1.0-smoothstep(0.65,1.0,length(q)))*fade;gl_FragColor=vec4(tint,a);}`));
gl.linkProgram(fogProgram);
const fogBuf=gl.createBuffer(),fogAttrs=['p','radius','opacity'].map(k=>gl.getAttribLocation(fogProgram,k)),fogVp=gl.getUniformLocation(fogProgram,'vp'),fogScale=gl.getUniformLocation(fogProgram,'scale'),fogTint=gl.getUniformLocation(fogProgram,'tint');
function renderGoalFog(vp,h){
 if(!homeFogActive()||!gl.getProgramParameter(fogProgram,gl.LINK_STATUS))return;
 const t=(performance.now()-homeFogStart)/1000,parts=[],fade=Math.max(0,Math.min(1,(5.4-t)/1.4));
 for(let side of [-1,1])for(let z of [-54,-18,18,54])for(let i=0;i<18;i++){let delay=i*.105,age=t-delay;if(age<0||age>3.3)continue;let a=age/3.3,drift=Math.sin(i*5.73+z)*age*1.7,x=side*(29.3+age*1.5)+drift,y=1.2+age*7.4-0.72*age*age,zz=z+Math.cos(i*2.61)*age*2.2;parts.push(x,y,zz,1.8+age*3.7,Math.min(.3,(1-a)*.32)*fade)}
 if(!parts.length)return;gl.useProgram(fogProgram);gl.uniformMatrix4fv(fogVp,false,vp);gl.uniform1f(fogScale,h*1.1);let color=rgb(clubStyle().primary);gl.uniform3f(fogTint,.55+color[0]*.38,.55+color[1]*.38,.65+color[2]*.30);
 gl.bindBuffer(gl.ARRAY_BUFFER,fogBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(parts),gl.DYNAMIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(fogAttrs[i]);gl.vertexAttribPointer(fogAttrs[i],i===0?3:1,gl.FLOAT,false,20,i===0?0:i===1?12:16)}
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArrays(gl.POINTS,0,parts.length/5);gl.depthMask(true);gl.disable(gl.BLEND);
}
function mul(a,b){let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c}
function perspective(fov,aspect,near,far){let f=1/Math.tan(fov/2);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0])}
function look(eye,at){let z=norm(sub(eye,at)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function rgb(hex){if(Array.isArray(hex))return hex;let n=parseInt(hex.replace('#',''),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}
let geo=[];function tri(a,b,c,col,normal=null){let n=normal||norm(cross(sub(b,a),sub(c,a))),k=rgb(col);for(let v of [a,b,c])geo.push(...v,...n,...k)}
function quad(a,b,c,d,col,n){tri(a,b,c,col,n);tri(a,c,d,col,n)}
function box(x,y,z,w,h,d,col){let a=[x-w/2,y-h/2,z-d/2],b=[x+w/2,y-h/2,z-d/2],c=[x+w/2,y+h/2,z-d/2],e=[x-w/2,y+h/2,z-d/2],f=[a[0],a[1],z+d/2],g=[b[0],b[1],z+d/2],i=[c[0],c[1],z+d/2],j=[e[0],e[1],z+d/2];quad(a,e,c,b,col,[0,0,-1]);quad(f,g,i,j,col,[0,0,1]);quad(a,b,g,f,col,[0,-1,0]);quad(e,j,i,c,col,[0,1,0]);quad(a,f,j,e,col,[-1,0,0]);quad(b,c,i,g,col,[1,0,0])}
const sphereCache=new Map();function sphere(x,y,z,rx,ry,rz,col,yaw=0,pitch=0,segments=10,rings=6){
 let key=segments+'x'+rings,unit=sphereCache.get(key);if(!unit){let arr=[];for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){let a=Math.PI*j/rings,b=Math.PI*(j+1)/rings,c=i*2*Math.PI/segments,d=(i+1)*2*Math.PI/segments;for(let [u,v] of [[a,c],[b,c],[b,d],[a,c],[b,d],[a,d]])arr.push(Math.sin(u)*Math.cos(v),Math.cos(u),Math.sin(u)*Math.sin(v))}unit=new Float32Array(arr);sphereCache.set(key,unit)}
 let ca=Math.cos(yaw),sa=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),color=rgb(col),r=color[0],g=color[1],b=color[2];
 for(let i=0;i<unit.length;i+=3){let u=unit[i],v=unit[i+1],w=unit[i+2],xx=u*rx,yy=v*ry,zz=w*rz,y2=yy*cp-zz*sp,z2=yy*sp+zz*cp,nx=u/Math.max(.01,rx),ny=v/Math.max(.01,ry),nz=w/Math.max(.01,rz),n2=ny*cp-nz*sp,n3=ny*sp+nz*cp,n0=nx*ca-n3*sa,n1=nx*sa+n3*ca,l=Math.hypot(n0,n2,n1)||1;geo.push(x+xx*ca-z2*sa,y+y2,z+xx*sa+z2*ca,n0/l,n2/l,n1/l,r,g,b)}
}
function beam(a,b,r,col){let axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);function at(p,t){return p.map((n,i)=>n+r*(u[i]*Math.cos(t)+v[i]*Math.sin(t)))}for(let i=0;i<8;i++){let t=i*Math.PI/4,j=(i+1)*Math.PI/4;quad(at(a,t),at(b,t),at(b,j),at(a,j),col,norm(at([0,0,0],(t+j)/2)))}}
const wx=x=>(x-280)/10,wz=y=>(y-740)/10;
function floorRect(x1,z1,x2,z2,col,y=.025){quad([x1,y,z1],[x1,y,z2],[x2,y,z2],[x2,y,z1],col,[0,1,0])}
function circle(x,z,r,col){for(let i=0;i<72;i++){let t=i*Math.PI/36,u=(i+1)*Math.PI/36,pt=(a,r)=>[x+Math.cos(a)*r,.04,z+Math.sin(a)*r];quad(pt(t,r),pt(u,r),pt(u,r+.2),pt(t,r+.2),col,[0,1,0])}}
let rinkFloats=0;const rinkBuffer=gl.createBuffer();let rinkGeo=null;
function arena(){let profile=currentIceArena();floorRect(-27,-67,27,67,'#edf6fb',0);for(let z of [-23,23])floorRect(-27,z-.35,27,z+.35,'#176db3');floorRect(-27,-.28,27,.28,'#bb253a');circle(0,0,8.5,'#1a76b1');floorRect(-.35,-.35,.35,.35,'#165a91',.045);for(let z of [-63,63]){let dir=z<0?1:-1;for(let i=0;i<32;i++){let a=i*Math.PI/32,b=(i+1)*Math.PI/32;tri([0,.033,z],[Math.cos(a)*7,.033,z+dir*Math.sin(a)*7],[Math.cos(b)*7,.033,z+dir*Math.sin(b)*7],'#b4dcf4',[0,1,0])}}for(let x of [-14,14])for(let z of [-42,42])floorRect(x-.28,z-.28,x+.28,z+.28,'#b7273b',.055);for(let x of [-14,14])for(let z of [-42,42])circle(x,z,6.5,'#c53844');for(let z of [-63,63]){floorRect(-27,z-.12,27,z+.12,'#c33d4d');let back=z+(z<0?-3:3);for(let x of [-6.6,6.6]){beam([x,0,z],[x,4.2,z],.19,'#b72439');beam([x,4.2,z],[x,3.1,back],.16,'#b72439');beam([x,0,back],[x,3.1,back],.14,'#b72439')}beam([-6.6,4.2,z],[6.6,4.2,z],.19,'#b72439');beam([-6.6,3.1,back],[6.6,3.1,back],.15,'#b72439');for(let x=-6.4;x<6.6;x+=1.1)beam([x,0,back],[x,3.1,back],.055,'#a8becd');for(let y=.5;y<3.2;y+=.6)beam([-6.6,y,back],[6.6,y,back],.055,'#a8becd')}
// Keep rink geometry in a separate foreground pass, never obscured by arena architecture.
for(let x of [-27.5,27.5]){box(x,1,0,1,2,136,'#e8eef3');box(x,2.05,0,1.1,.17,136,'#ba283d');box(x,.15,0,1.1,.3,136,'#e7b72f');}
for(let z of [-68,68])box(0,1,z,55,2,1,'#dbe8ef');rinkFloats=geo.length;if(profile.outdoor)floorRect(-140,-165,140,165,'#dbe7ed',-.03);
for(let side of [-1,1]){
 for(let r=0;r<profile.rows;r++){let x=side*(32+r*3.8),y=2+r*1.65;box(x,y,0,3.9,1.5,154,'#263747');for(let z=-72;z<=72;z+=4){let col=[profile.primary,profile.secondary,'#d2d8e0','#273c55','#527c90'][Math.floor(Math.abs(z+r*(profile.pattern+3)))%5];if((z+72)%24===0)continue;box(x,y+1.05,z,1.4,.85,1.3,col)}}
 for(let r=0;r<profile.rows;r++){let z=side*(72+r*3.8),y=2+r*1.65;box(0,y,z,64+r*6,1.5,3.9,'#263747');for(let x=-28-r*3;x<=28+r*3;x+=4){if(Math.floor((x+100)/4)%8===0)continue;let col=[profile.primary,profile.secondary,'#c1d3e2','#273c55'][Math.floor(Math.abs(x+r*(profile.pattern+3)))%4];box(x,y+1.05,z,1.3,.85,1.4,col)}}
 if(!profile.outdoor){let wall=['#483b35','#253743','#273b33','#243a50','#2b4054','#233d48','#422f2b','#303244'][profile.pattern];box(side*78,15,0,2,25,232,wall);box(0,15,side*118,156,25,2,wall);
 // Outer-bowl signature architecture: varying columns, clubs, panels, banners and window banks.
 let bays=5+profile.pattern;
 for(let j=0;j<bays;j++){let z=-98+j*196/Math.max(1,bays-1),x=side*76.5;
  if(profile.pattern===0||profile.pattern===6){box(x,15,z,2.4,27,4,profile.primary);box(x-side*.7,24,z,1.1,2,7,profile.secondary)}
  else if(profile.pattern===1||profile.pattern===5){box(x,19,z,1.4,8,10,profile.primary);box(x-side*.8,19,z,.2,5,8,'#9bb5c4')}
  else if(profile.pattern===2||profile.pattern===7){box(x,22,z,2.1,13,3.3,profile.secondary);box(x-side*.6,16,z,.3,7,6,profile.primary)}
  else {box(x,22,z,1.2,6,12,profile.primary);box(x-side*.65,22,z,.3,3,9,profile.secondary)}
  box(side*70,20,z,1.2,2.2,5.5,profile.primary);
 }
 for(let z of [-111,111]){box(side*38,22,z,19,4,1.2,profile.primary);box(side*38,20,z,19,.5,1.4,profile.secondary)}}else{for(let z=-90;z<=90;z+=30){box(side*74,8,z,1.3,16,1.3,'#526d80');box(side*74,16,z,5,.6,2,'#d9e5ed')}for(let z=-135;z<=135;z+=30){let x=side*108,h=22+Math.abs(Math.sin(z))*16;tri([x,0,z-25],[x,h,z],[x,0,z+25],'#a8c0d0');tri([x,h,z],[x,h*.7,z-7],[x,h*.7,z+7],'#f3f7fa')}}
 for(let y of [9.5,19.5]){box(side*(y<10?46:68),y,0,1.4,1.1,156,'#0d1d2d');box(0,y,side*(y<10?87:110),y<10?93:141,1.1,1.4,'#0d1d2d')}
 // Structural roof trusses and fixed arena floodlight housings.
 for(let z=-66;z<=66;z+=22){box(side*38,29.9,z,4,1.4,3.8,'#172635');box(side*36.5,29.2,z,1.2,.35,3,'#d9e7ec')}
}
for(let side of [-1,1])for(let z of [-54,-18,18,54]){box(side*29.3,.65,z,1.3,1.3,1.8,'#23313d');box(side*29.3,1.35,z,.65,.22,.75,'#8b9baa')}

}
function player(p){if(p.dead)return;let x=wx(p.x),z=wz(p.y),a=p.angle||0,c=Math.cos(a),s=Math.sin(a),style=gameUniform(p.side),col=style.primary,accent=style.secondary,speed=Math.hypot(p.vx||0,p.vy||0),celebrate=championshipActive&&p.side===0||faceoffTimer>0&&p.side===celebratingSide,shot=Math.min(1,(p.shotAnim||0)/.3),pass=Math.min(1,(p.passAnim||0)/.25),hit=Math.min(1,(p.hitAnim||0)/.28),cycle=ambient*6+(p.index||0)*1.7,styleMove=(p.index||0)%3,lean=hit*.8+Math.min(.65,speed/500)+shot*.3,crouch=p.role==='goalie'?.55+(p.saveAnim||0)*2.8:hit*.25+Math.min(.3,speed/1000),hop=(championshipActive&&p.side===0||faceoffTimer>0&&p.side===celebratingSide)?Math.abs(Math.sin(cycle))* (styleMove===1?1.7:.8):0,stride=Math.sin(p.phase||0)*Math.min(.8,Math.hypot(p.vx,p.vy)*.005),pt=(u,v,w)=>[x+u*c+(w+lean*Math.max(0,v-2))*s,v+hop-crouch*Math.min(1,v/3),z+u*s-(w+lean*Math.max(0,v-2))*c],sp=(u,v,w,rx,ry,rz,k,tilt=0)=>{let q=pt(u,v,w);sphere(...q,rx,ry,rz,k,-a,tilt,rushDetail<1?6:W<650?8:10,rushDetail<1?4:W<650?5:6)},link=(a,b,r,k)=>beam(pt(...a),pt(...b),r,k);
sp(0,3.1,0,1.15,.9,.7,'#172635');sp(0,4.35,.3,1.25,1.45,.8,col,.22);sp(0,3.55,.13,1.27,.22,.83,accent);if(style.variant==='alternate')sp(0,4.12,.32,1.27,.13,.86,accent);for(let i of [-1,1]){let k=stride*i,raise=celebrate?(styleMove===0?2.2:styleMove===1?1.5+Math.sin(cycle+i)*.6:1.1+Math.cos(cycle+i)*.7):0,arm=shot*2.6+pass*1.5,spread=p.role==='goalie'?1.2+(p.saveAnim||0)*2:0;link([i*.57,3.0,0],[i*(.78+spread),1.55,.6+k],.53,'#182735');link([i*(.78+spread),1.55,.6+k],[i*(.96+spread),.48,k],.47,col);sp(i*.95,.31,k+.3,.48,.37,.88,'#111b24');link([i*.96,.13,k-.35],[i*.96,.13,k+1],.09,'#c5d7df');sp(i*1.15,5,.2,.58,.69,.68,col);let elbow=[i*(1.55+raise*.35+spread*.5),3.85+raise*.8,1+hit*.9],hand=[i*(.9+raise*.55+spread*.6)+arm*.55,2.9+raise*1.75+shot*.8,2.1+hit*.9+arm*.4];link([i*1.2,4.9,.2],elbow,.46,col);link(elbow,hand,.39,accent);sp(...hand,.44,.4,.52,'#152331');if(p.role==='goalie')sp(i*.96,1.4,.9,.67,1.1,.5,'#f7f9fa')}sp(0,5.75,.5,.62,.81,.66,p.careerSkin||'#c79c7d');sp(0,6.08,.38,.76,.61,.74,p.careerHelmet||(p.side===0&&seasonPass.equipped.cosmetic)||style.helmet||col);sp(0,5.78,1.04,.53,.22,.12,'#a9cfdf');for(let k=-.42;k<=.42;k+=.21)link([k,5.5,1.04],[k,5.92,1.04],.028,'#c6d9e7');link([-.48,5.52,1.02],[.48,5.52,1.02],.025,'#d6e2eb');let swing=shot*3.4+pass*2.1, lift=celebrate?3+Math.sin(cycle)*.7:shot*1.5,handY=celebrate?5.3:2.9+shot*.8;link([.9+swing*.3,handY,2.1],[1.65+swing,.14+lift,4.6],.11,'#24323a');link([1.65+swing,.14+lift,4.6],[.4+swing,.14+lift,5.15],.16,'#15212a');if(p===control){let q=pt(0,.05,0);circle(q[0],q[2],1.7,'#1aa48c')}}
function firstPersonStick(){let p=control,a=careerViewYaw(),x=wx(p.x),z=wz(p.y),pt=(side,y,front)=>[x+Math.cos(a)*side+Math.sin(a)*front,y,z+Math.sin(a)*side-Math.cos(a)*front];let shot=(p.shotAnim||0)*4,hand=career.hand==='Left'?-1:1;beam(pt(hand*1.6,3.4,2.3),pt(hand*.8,1.8+shot,4.8),.15,'#232b32');beam(pt(hand*.8,1.8+shot,4.8),pt(-hand*.6,1.6+shot,5.5),.17,'#111c24');sphere(...pt(hand*1.6,3.4,2.3),.42,.38,.46,gameUniform(p.side).secondary,0,0,6,4)}
function introTunnel(){let t=entranceTime(),color=clubStyle().primary,accent=clubStyle().secondary;box(0,-.25,8,18,.5,56,'#252c35');for(let side of [-1,1]){box(side*9,5,8,1,10,56,'#172b3c');box(side*8.4,4,8,.15,3,56,color);for(let z=-17;z<37;z+=5){box(side*8.1,.4,z,.15,.35,4.5,accent);box(side*8.0,7,z,.25,.45,3.5,Math.sin(ambient*4+z)>0?color:accent)}}for(let z=-15;z<35;z+=7){box(0,11,z,18,.5,.45,'#354352');box(0,10.6,z,9,.3,.6,accent)}box(0,4,-20,17,8,.5,color);let home=icePlayers.filter(p=>p.side===0);for(let i=0;i<home.length;i++){let q=home[i],z=t<4?-3+(i%3)*3:1+(t-4)*4-i*2.7,x=t<4?((i%2)*2-1)*2.6:((i%2)*2-1)*1.8;player({...q,x:x*10+280,y:z*10+740,angle:Math.PI,phase:ambient*6+i,vx:0,vy:t<4?0:100})}}
// Arena laser fixtures and slow, synchronized fan sweeps during the walkout.
function walkoutLasers(t,tunnel){
 if(t<4||t>=12)return;
 const primary=rgb(clubStyle().primary),secondary=rgb(clubStyle().secondary);
 const vibrant=(c)=>c.map(v=>.22+.78*v),palette=[vibrant(primary),vibrant(secondary),[.35,.85,1]];
 for(let side of [-1,1]){
  let count=tunnel?3:4;
  for(let i=0;i<count;i++){
   let z=tunnel?-8+i*13:-55+i*36,x=side*(tunnel?8:31),y=tunnel?9.8:13.5,origin=[x,y,z];
   box(x,y+.25,z,.55,.55,.85,'#44505c');
   sphere(x-side*.24,y,z,.24,.24,.24,palette[i%3],0,0,6,4);
   for(let j=0;j<3;j++){
    let phase=t*1.25+i*.8+side*.4+j*.23,reach=tunnel?12:54;
    let target=[x-side*reach,Math.max(tunnel?6.9:8,y+Math.sin(phase)*2.1+j*.3),z+Math.sin(phase*.88)* (tunnel?7:27)+(j-1)*(tunnel?2.8:10)];
    let color=palette[(i+j)%3];beam(origin,target,tunnel?.065:.095,color);
    beam(origin,target,tunnel?.023:.032,color.map(v=>Math.min(1,v+.28)));
   }
  }
 }
}
// Ceremony-only player clones and a gently waving flag; gameplay positions stay untouched.
function anthemIce(){
 let t=anthemElapsed();
 for(let side of [0,1]){
  let team=icePlayers.filter(p=>p.side===side);
  for(let i=0;i<team.length;i++){let p=team[i],x=-20+i*8,z=side===0?23:-23;player({...p,x:x*10+280,y:z*10+740,angle:0,phase:0,vx:0,vy:0,dead:false,shotAnim:0,passAnim:0,hitAnim:0})}
 }
 // US flag above the far end, built in world space with thirteen stripes and a star field.
 let left=-15,width=30,top=23,height=15.8,z=-57,point=(u,v)=>[left+u*width,top-v*height,z+Math.sin(u*7+t*1.8)*.7*u*Math.sin(v*Math.PI)];
 for(let r=0;r<13;r++)for(let k=0;k<20;k++){let a=k/20,b=(k+1)/20;quad(point(a,r/13),point(b,r/13),point(b,(r+1)/13),point(a,(r+1)/13),r<7&&k<8?'#253c77':r%2===0?'#bd2536':'#f6f7f4',[0,0,1])}

 for(let r=0;r<9;r++)for(let c=0;c<(r%2?5:6);c++){let u=(c+(.5+(r%2)*.5))*.4/6,v=(r+.5)*(7/13)/9,q=point(u,v);box(q[0],q[1],q[2]+.19,.25,.25,.12,'#ffffff')}
}
function introSkate(){let t=entranceTime(),home=icePlayers.filter(p=>p.side===0);for(let i=0;i<home.length;i++){let q=home[i],progress=Math.max(0,Math.min(1,(t-8-i*.22)/3.8)),x=(i%3-1)*15*progress,z=63-progress*(35+i*4);player({...q,x:x*10+280,y:z*10+740,angle:0,phase:ambient*9+i,vx:0,vy:-180})}}
function playoffFans(){for(let side of [-1,1])for(let i=0;i<(rushDetail<1?21:36);i++){let row=i%3,x=side*(32+row*3.8),z=-67+Math.floor(i/3)*12,y=3.5+row*1.65+Math.max(0,Math.sin(ambient*5+i*1.4))*.7,col=i%4===0?'#f4f4ed':clubStyle().primary;box(x,y,z,1.15,1.4,1.15,col);box(x,y+1,z,.64,.65,.64,'#c79c7d');for(let a of [-1,1])box(x,y+.8+Math.sin(ambient*5+i)*.28,z+a*.9,.4,1.2,.4,col)}}
function championshipIce(){let t=(performance.now()-championshipStart)/1000;let home=icePlayers.filter(p=>p.side===0);for(let i=0;i<home.length;i++){let a=i*6.283/home.length+t*.15,r=9+Math.sin(t*2+i)*.8;player({...home[i],x:280+Math.sin(a)*r*10,y:740+Math.cos(a)*r*10,angle:a,phase:t*9+i,vx:0,vy:0,dead:false})}let y=6+Math.sin(t*2)*.4;box(0,y-1.5,0,2.6,.6,2.6,'#c4a350');beam([0,y-1.2,0],[0,y+1,0],.74,'#dcae46');sphere(0,y+1.25,0,1.65,1.3,1.65,'#ffe69a');box(0,y+2.1,0,3.1,.25,3.1,'#f5d375');for(let a of [-1,1]){beam([a*1.35,y+1.75,0],[a*2.2,y+1.65,0],.16,'#ffdf81');beam([a*2.2,y+1.65,0],[a*1.25,y+.5,0],.16,'#ffdf81')}for(let i=0;i<85;i++){let x=Math.sin(i*71.7)*25,z=Math.cos(i*17.3)*38,h=2+((i*2.71-t*5)%24+24)%24;box(x+Math.sin(t+i)*1.3,h,z,.25,.12,.55,i%2?'#ffdc71':clubStyle().secondary)}}
// Dedicated bounded ice-groove buffer: only rebuilt when new cuts are sampled.
const wearBuffer=gl.createBuffer();let lastWearRevision=-1,wearVertexCount=0;
function bindIceWear(){
 if(lastWearRevision!==skateCutRevision){
  lastWearRevision=skateCutRevision;let data=new Float32Array(skateCuts.length*54),at=0;
  for(let [x,z,x2,z2,w,hard] of skateCuts){
   let d=Math.hypot(x2-x,z2-z)||1,px=-(z2-z)/d*w,pz=(x2-x)/d*w;
   let shade=hard?[.66,.77,.84]:[.79,.87,.92],y=.068;
   let a=[x+px,y,z+pz],b=[x-px,y,z-pz],c=[x2-px,y,z2-pz],e=[x2+px,y,z2+pz];
   for(let v of [a,b,c,a,c,e]){data.set(v,at);data.set([0,1,0],at+3);data.set(shade,at+6);at+=9}
  }
  wearVertexCount=data.length/9;gl.bindBuffer(gl.ARRAY_BUFFER,wearBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
 }
 return wearVertexCount;
}
let staticGeo=null,arenaKey="",lastW=0,lastH=0;
function render3D(){if(!iceActive)return;let ratio=Math.max(.7,Math.min(devicePixelRatio||1,W<650?1.45:1.8)*rushRenderScale),w=Math.round(W*ratio),h=Math.round(H*ratio);if(w!==lastW||h!==lastH){lastW=w;lastH=h;hrGLCanvas.width=w;hrGLCanvas.height=h;gl.viewport(0,0,w,h)}let a=currentIceArena(),key=[a.id,a.primary,a.secondary,a.rows,a.pattern,a.led,a.outdoor].join("|");if(!staticGeo||arenaKey!==key){arenaKey=key;geo=[];arena();rinkGeo=new Float32Array(geo.slice(0,rinkFloats));staticGeo=new Float32Array(geo.slice(rinkFloats));gl.bindBuffer(gl.ARRAY_BUFFER,rinkBuffer);gl.bufferData(gl.ARRAY_BUFFER,rinkGeo,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,staticGeo,gl.STATIC_DRAW)}geo=[];let replay=rushReplayFrame();let tunnel=homeEntrance&&cinematicMode==='pregame'&&entranceTime()<8;let entrance=homeEntrance&&cinematicMode==='pregame';if(entrance)entranceStage();if(state==='fight'&&fight){for(let p of fightScenePlayers())player(p)}else if(replay){for(let p of replay.players)player(p)}else if(cinematicMode==='anthem')anthemIce();else if(championshipActive)championshipIce();else if(tunnel)introTunnel();else if(entrance&&entranceTime()<12)introSkate();else for(let p of icePlayers){if(firstPersonActive()&&p===control)continue;player(p)};if(firstPersonActive())firstPersonStick();for(let d of dolls){for(let [a,b] of d.links.slice(0,11)){let x=d.pts[a],y=d.pts[b];beam([wx(x.x),Math.max(.15,x.z/10),wz(x.y)],[wx(y.x),Math.max(.15,y.z/10),wz(y.y)],a<3?.5:.32,a<7?d.color:'#e4ebf1')}let q=d.pts[0];sphere(wx(q.x),Math.max(.3,q.z/10),wz(q.y),.68,.68,.68,d.color,0,0,6,4)}if(faceoffTimer>0&&celebratingSide>=0){for(let side of [-1,1])for(let i=0;i<18;i++){let y=4+Math.max(0,Math.sin(ambient*8+i))*.8;box(side*33,y,-57+i*6.5,.85,1.1,.85,celebratingSide===0?clubStyle().primary:'#ad253b')}}let fansStart=geo.length/9;if(!tunnel&&(isPlayoffMatch()||careerInGame&&career.phase==='playoffs'||performance.now()<crowdEventUntil))playoffFans();let fansEnd=geo.length/9;if(state!=='fight'&&!entrance&&!championshipActive&&cinematicMode!=='anthem'){let q=replay?replay.puck:firstPersonPuckPoint();sphere(wx(q.x),.22,wz(q.y),.62,.20,.62,'#13191e',0,0,10,4)}let ledStart=geo.length/9,blackout=homeGoalBlackout();let hot=championshipActive||blackout||faceoffTimer>0&&celebratingSide>=0||entrance,led=championshipActive?'#ffd36b':hot?(blackout?a.primary:((celebratingSide===0||entrance)?clubStyle().primary:'#ff2c4b')):(a.led||a.primary);
 // Physical fascia and floodlight panels, attached to built-in fixtures.
 for(let side of [-1,1]){for(let y of [9.5,19.5]){let x=side*(y<10?45.2:67.2),zEnd=side*(y<10?86.2:109.2);for(let z=-74;z<75;z+=7.5){let color=blackout&&Math.sin(ambient*7+z)>.25?'#081018':hot&&Math.sin(ambient*7+z)>.25?'#eaf8ff':led;box(x,y,z,.18,.62,7.1,color)}for(let x=-44;x<45;x+=7.5){let color=blackout&&Math.sin(ambient*7+x)>.25?'#081018':hot&&Math.sin(ambient*7+x)>.25?'#eaf8ff':led;box(x,y,zEnd,7.1,.62,.18,color)}}for(let z=-66;z<=66;z+=22){let color=blackout?'#020408':hot&&Math.sin(ambient*5+z)>.15?led:'#f4faff';box(side*36.5,29,z,1.15,.22,2.9,color)}}
 if(entrance&&a.lasers!==false)walkoutLasers(entranceTime(),tunnel);else if(goalSpotActive()&&a.lasers!==false)walkoutLasers(4+(performance.now()-goalSpotStart)/1000,false);
 let aspect=W/H,cam=hrCamera(aspect),vp=mul(perspective(cam.fov*Math.PI/180,aspect,.5,450),look(cam.eye,cam.at));puckVisionMatrix=vp;gl.clearColor(blackout?.004:a.outdoor?.54:.055,blackout?.007:a.outdoor?.71:.09,blackout?.012:a.outdoor?.85:.14,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(prog);gl.uniform3f(cameraPosLoc,...cam.eye);let spot=!replay&&goalSpotActive()?goalSpotPlayer:null;gl.uniform1f(spotOnLoc,spot?1:0);gl.uniform2f(spotCenterLoc,spot?wx(spot.x):0,spot?wz(spot.y):0);gl.uniform1f(lightLoc,replay?1:blackout?.075:spot?.42:entrance&&entranceTime()>=4&&entranceTime()<12?.48:1);gl.uniform1f(emissiveLoc,0);gl.uniformMatrix4fv(vpLoc,false,vp);function bind(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);for(let i=0;i<3;i++){gl.enableVertexAttribArray(loc[i]);gl.vertexAttribPointer(loc[i],3,gl.FLOAT,false,36,i*12)}}bind(buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(geo),gl.DYNAMIC_DRAW);
 if(!tunnel){
  // Draw stadium and crowd first, then reset depth for the complete rink and skaters.
  // Even a low or corner camera cannot have its ice view blocked by the stands.
  bind(staticBuffer);gl.drawArrays(gl.TRIANGLES,0,staticGeo.length/9);
  bind(buf);if(fansEnd>fansStart)gl.drawArrays(gl.TRIANGLES,fansStart,fansEnd-fansStart);
  gl.uniform1f(emissiveLoc,1);gl.drawArrays(gl.TRIANGLES,ledStart,geo.length/9-ledStart);
  gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(emissiveLoc,0);
  bind(rinkBuffer);gl.drawArrays(gl.TRIANGLES,0,rinkGeo.length/9);
  if(bindIceWear()){bind(wearBuffer);gl.drawArrays(gl.TRIANGLES,0,wearVertexCount)}
  bind(buf);gl.drawArrays(gl.TRIANGLES,0,fansStart);if(ledStart>fansEnd)gl.drawArrays(gl.TRIANGLES,fansEnd,ledStart-fansEnd);
  if(a.fog!==false)renderGoalFog(vp,h)
 }else{bind(buf);gl.drawArrays(gl.TRIANGLES,0,ledStart);gl.uniform1f(emissiveLoc,1);gl.drawArrays(gl.TRIANGLES,ledStart,geo.length/9-ledStart)}}
const fallbackDraw=draw;let failed=false;draw=function(){if(!iceActive||failed){hrGLCanvas.style.display='none';fallbackDraw();return}try{hrGLCanvas.style.display='block';render3D()}catch(e){console.warn('3D fallback',e);failed=true;hrGLCanvas.style.display='none';fallbackDraw()}};
hrGLCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;hrGLCanvas.style.display='none'});
}
