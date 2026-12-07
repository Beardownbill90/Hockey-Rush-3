'use strict';
const STADIUM_KEY='hr2-stadium-studio-v1',studioStyles=['Classic coliseum','Industrial steel','Timber lodge','Futuristic dome','Metropolitan glass','Harbor terraces','Foundry hall','Retro bowl'];
let stadiumStudio={arenas:[],assignments:{}},studioPreview=null;
try{let v=JSON.parse(localStorage.getItem(STADIUM_KEY));if(Array.isArray(v?.arenas)&&v.assignments)stadiumStudio=v}catch{}
function saveStadiumStudio(){try{localStorage.setItem(STADIUM_KEY,JSON.stringify(stadiumStudio));return true}catch{$('tips').textContent='Could not save arena. Browser storage is full or unavailable.';return false}}
function savedArena(id){return stadiumStudio.arenas.find(a=>a.id===id)}
function assignedArena(team){return savedArena(stadiumStudio.assignments[team])}
function studioProfile(a,base){return{...base,id:'custom-'+a.id,name:a.name,style:studioStyles[a.pattern],pattern:a.pattern,rows:a.rows,capacity:a.capacity,primary:a.primary,secondary:a.secondary,led:a.led,fog:a.fog,lasers:a.lasers,outdoor:!!a.outdoor,roof:a.roof||'truss',crowd:a.crowd||'packed',boards:a.boards||'#c52b40',ice:a.ice||'#edf6fb',ribbon:a.ribbon||'dual',luxury:a.luxury!==false,light:a.light||'bright'}}
const studioBrand=teamBrand;teamBrand=function(id=0){let b=studioBrand(id),a=assignedArena(b?.stadium?.arenaId??id);if(!a)return b;return{...b,stadium:{...b.stadium,name:a.name,capacity:a.capacity,architecture:studioStyles[a.pattern],surface:'Ice',arenaId:b.stadium?.arenaId??id}}};
const studioCurrentArena=currentIceArena;currentIceArena=function(){let base=studioCurrentArena(),b=venueBrand(),a=studioPreview||assignedArena(b?.stadium?.arenaId??venueTeam());return a?studioProfile(a,base):base};
function studioDefault(){return{id:'',name:'My Ice Arena',pattern:3,rows:11,capacity:19000,primary:'#186b98',secondary:'#d6ebf1',led:'#49c8f0',fog:true,lasers:true,outdoor:false,roof:'truss',crowd:'packed',boards:'#c52b40',ice:'#edf6fb',ribbon:'dual',luxury:true,light:'bright'}}
function arenaPreviewSvg(a,svg){
 const ns='http://www.w3.org/2000/svg';svg.replaceChildren();svg.setAttribute('viewBox','0 0 360 220');svg.setAttribute('aria-label','Arena preview, rink is always clear');svg.setAttribute('role','img');
 function draw(tag,attrs){let e=document.createElementNS(ns,tag);for(let [k,v]of Object.entries(attrs))e.setAttribute(k,v);svg.append(e);return e}
 draw('rect',{width:360,height:220,rx:10,fill:'#101f30'});
 const rows=a.rows;for(let r=rows-1;r>=0;r--){let x=32-r*2.1,y=25-r*.75,w=296+r*4.2,h=170+r*1.5;draw('rect',{x,y,width:w,height:h,rx:Math.max(5,20-r),fill:r%2?a.primary:'#243848',stroke:a.secondary,'stroke-width':.45})}
 for(let i=0;i<57;i++){if(a.crowd==='sparse'&&i%4!==0||a.crowd==='normal'&&i%3===0)continue;let x=24+(i%19)*17,y=23+Math.floor(i/19)*5;draw('circle',{cx:x,cy:y,r:1.5,fill:a.secondary});draw('circle',{cx:x,cy:220-y,r:1.5,fill:a.secondary})}
 draw('rect',{x:50,y:45,width:260,height:130,rx:13,fill:a.led});draw('rect',{x:54,y:49,width:252,height:122,rx:11,fill:a.ice||'#edf6fb',stroke:a.boards||'#c52b40','stroke-width':2});
 for(let x of [134,226])draw('line',{x1:x,y1:50,x2:x,y2:170,stroke:'#2271ad','stroke-width':2});
 draw('line',{x1:180,y1:49,x2:180,y2:171,stroke:'#c33643','stroke-width':1.5});
 draw('circle',{cx:180,cy:110,r:18,fill:'none',stroke:'#2877aa','stroke-width':1.6});
 for(let x of [91,269])for(let y of [77,143])draw('circle',{cx:x,cy:y,r:12,fill:'none',stroke:'#c33643','stroke-width':1.1});
 for(let x of [65,295])draw('rect',{x:x-3,y:97,width:6,height:26,rx:1,fill:'none',stroke:'#b9243d','stroke-width':1.5});
 if(a.luxury!==false)for(let i=0;i<8;i++){draw('rect',{x:76+i*27,y:15,width:20,height:6,rx:1,fill:'#9ec9e0'});draw('rect',{x:76+i*27,y:199,width:20,height:6,rx:1,fill:'#9ec9e0'})}
 if(a.ribbon!=='none'){draw('rect',{x:43,y:37,width:274,height:146,rx:15,fill:'none',stroke:a.led,'stroke-width':a.ribbon==='dual'?3:1.5});}
 if(!a.outdoor){draw('rect',{x:7,y:6,width:346,height:208,rx:10,fill:'none',stroke:a.roof==='glass'?'#b7dfef':a.roof==='dome'?a.secondary:'#677d8b','stroke-width':3,'stroke-dasharray':a.roof==='truss'?'12 5':'none'});}
 for(let i=0;i<5+a.pattern;i++){let x=35+i*290/(4+a.pattern);draw('rect',{x:x-3,y:9,width:6,height:9,fill:a.secondary,rx:1});draw('rect',{x:x-3,y:202,width:6,height:9,fill:a.secondary,rx:1})}
}
function stadiumCreator(id=null){
 state='stadium-creator';let b=menuPage('STADIUM CREATOR','BUILD YOUR ARENA','Create an original hockey arena, save it, and assign it to any of the 32 teams.');
 let a=id?savedArena(id):studioDefault();if(!a)a=studioDefault();let f=document.createElement('form');f.className='career-form studio-form';
 f.innerHTML='<label>Arena name<input name="arenaName" maxlength="40" required></label><label>Architecture<select name="pattern"></select></label><label>Seating rows: <output name="rowLabel"></output><input name="rows" type="range" min="8" max="12" step="1"></label><label>Capacity<input name="capacity" type="number" min="10000" max="28000" step="100" required></label><div class="studio-colors"><label>Seats<input name="primary" type="color"></label><label>Accent<input name="secondary" type="color"></label><label>LEDs<input name="led" type="color"></label></div><div class="studio-section">ARENA STRUCTURE</div><label>Roof design<select name="roof"><option value="truss">Exposed steel trusses</option><option value="glass">Panoramic glass</option><option value="dome">Curved dome</option><option value="timber">Timber beams</option></select></label><label>Fan density<select name="crowd"><option value="packed">Packed house</option><option value="normal">Standard crowd</option><option value="sparse">Small crowd</option></select></label><label>LED ribbon boards<select name="ribbon"><option value="dual">Two levels</option><option value="single">Lower bowl only</option><option value="none">No ribbons</option></select></label><label>Game lighting<select name="light"><option value="bright">Bright broadcast</option><option value="cool">Cool white</option><option value="warm">Warm white</option></select></label><div class="studio-colors"><label>Board trim<input name="boards" type="color"></label><label>Ice tint<input name="ice" type="color"></label></div><label class="studio-check"><input name="luxury" type="checkbox"> Premium suites & glass club level</label><div class="studio-section">PRESENTATION</div><label class="studio-check"><input name="fog" type="checkbox"> Home goal fog machines</label><label class="studio-check"><input name="lasers" type="checkbox"> Pregame laser show</label><label class="studio-check"><input name="outdoor" type="checkbox"> Open-air outdoor arena</label><button type="submit" class="play">SAVE ARENA</button>';
 const e=f.elements;for(let [i,name]of studioStyles.entries()){let o=document.createElement('option');o.value=i;o.textContent=name;e.pattern.append(o)}
 e.arenaName.value=a.name;e.pattern.value=a.pattern;e.rows.value=a.rows;e.capacity.value=a.capacity;e.primary.value=a.primary;e.secondary.value=a.secondary;e.led.value=a.led;e.fog.checked=a.fog;e.lasers.checked=a.lasers;e.outdoor.checked=!!a.outdoor;e.roof.value=a.roof||'truss';e.crowd.value=a.crowd||'packed';e.ribbon.value=a.ribbon||'dual';e.light.value=a.light||'bright';e.boards.value=a.boards||'#c52b40';e.ice.value=a.ice||'#edf6fb';e.luxury.checked=a.luxury!==false;
 let svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('studio-preview');b.append(svg);
 function draft(){return{id:a.id||('arena-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6)),name:e.arenaName.value.trim(),pattern:+e.pattern.value,rows:+e.rows.value,capacity:+e.capacity.value,primary:e.primary.value,secondary:e.secondary.value,led:e.led.value,fog:e.fog.checked,lasers:e.lasers.checked,outdoor:e.outdoor.checked,roof:e.roof.value,crowd:e.crowd.value,ribbon:e.ribbon.value,light:e.light.value,boards:e.boards.value,ice:e.ice.value,luxury:e.luxury.checked}}
 function preview(){let d=draft();e.rowLabel.value=d.rows;arenaPreviewSvg(d,svg)}f.addEventListener('input',preview);preview();
 f.onsubmit=ev=>{ev.preventDefault();let d=draft();if(!d.name)return;let i=stadiumStudio.arenas.findIndex(q=>q.id===d.id);if(i<0&&stadiumStudio.arenas.length>=24){$('tips').textContent='The arena library holds up to 24 designs. Edit an existing arena.';return}if(i<0)stadiumStudio.arenas.push(d);else stadiumStudio.arenas[i]=d;if(saveStadiumStudio())stadiumLibrary(d.id)};
 b.append(f,lbutton('MY ARENAS',()=>stadiumLibrary(),'menu-back'));menuBack(b)
}
function stadiumLibrary(selected=null){
 state='stadium-library';let b=menuPage('STADIUM CREATOR','MY ARENAS','Assign your designs to teams, or test them in a real exhibition game.');
 b.append(lbutton('CREATE NEW ARENA',()=>stadiumCreator(),'play'));
 for(let a of stadiumStudio.arenas.slice().sort((x,y)=>x.id===selected?-1:y.id===selected?1:0)){
  let card=document.createElement('section');card.className='career-profile';let svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('studio-preview');arenaPreviewSvg(a,svg);
  card.append(ltext(a.name,'career-stage-title'),ltext((a.outdoor?'OUTDOOR · ':'')+studioStyles[a.pattern]+' · '+a.capacity.toLocaleString('en-US')+' seats','career-kicker'),svg);
  let teams=Object.entries(stadiumStudio.assignments).filter(([id,key])=>key===a.id).map(([id])=>league.teams[+id]?.name).filter(Boolean);
  if(teams.length)card.append(ltext('ASSIGNED: '+teams.join(', '),'newsline'));
  let sel=document.createElement('select');sel.className='nameinput';sel.setAttribute('aria-label','Choose team for '+a.name);for(let t of league.teams){let opt=document.createElement('option');opt.value=t.id;opt.textContent=t.name;sel.append(opt)}
  card.append(sel,lbutton('ASSIGN TO TEAM',()=>{stadiumStudio.assignments[sel.value]=a.id;if(saveStadiumStudio())stadiumLibrary(a.id)},'play'),lbutton('RESTORE SELECTED TEAM DEFAULT',()=>{delete stadiumStudio.assignments[sel.value];if(saveStadiumStudio())stadiumLibrary(a.id)}),lbutton('EDIT ARENA',()=>stadiumCreator(a.id)),lbutton('TEST ARENA · EXHIBITION',()=>{studioPreview=a;beginExhibition(1)}));b.append(card)
 }
 if(!stadiumStudio.arenas.length)b.append(ltext('No saved arenas yet. Create your first arena above.','newsline'));menuBack(b)
}
const studioMenu=mainMenu;mainMenu=function(){studioPreview=null;studioMenu();let box=$('extra').querySelector('.menu-content');if(state==='menu'&&box)box.append(menuChoice('STADIUM CREATOR','Design, preview and assign custom home arenas',()=>stadiumLibrary()))};
