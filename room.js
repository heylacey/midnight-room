/* Midnight Room — zero-dependency WebGL interior.
   All dimensions are world-space meters. Edit ROOM and TV bounds in the shader
   to add decor later. The wallpaper file is the Royal Damask artwork. */
(() => {
'use strict';
const room = document.getElementById('room');
// Keep the immersive objects visually frameless even when a click or dialog
// return moves focus. Only keyboard navigation reveals the small focus dot.
document.addEventListener('keydown',e=>{
  if(e.key==='Tab'||e.key.startsWith('Arrow'))document.body.classList.add('keyboard-navigation');
},true);
document.addEventListener('pointerdown',()=>document.body.classList.remove('keyboard-navigation'),true);
const canvas = document.getElementById('view');
const artButton=document.getElementById('art-action');
const lampButton=document.getElementById('lamp-action');
const catButton=document.getElementById('cat-action'),catAudio=document.getElementById('cat-purr');
const chairFallback=document.getElementById('fallback-chair');
// Trace the sleeping tabby itself, not the armchair, in native texture UVs.
const catOutline=[[.353,.405],[.369,.350],[.414,.306],[.479,.291],[.532,.301],[.576,.330],[.614,.329],[.636,.367],[.683,.392],[.693,.407],[.670,.440],[.660,.470],[.605,.486],[.466,.489],[.400,.477],[.363,.446]];
const chairBase=[-2.60,.002,-2.94],chairWidth=1.199,chairHeight=1.10;
const chairNorm=Math.hypot(-chairBase[0],1.25-chairBase[2]);
const chairRight=[(1.25-chairBase[2])/chairNorm,0,chairBase[0]/chairNorm];
let catLoaded=false;
let catHovered=false,catTapped=false,catTapTimer=0,purrFade=0;
catAudio.volume=0;
function catWantsPurr(){return !document.hidden&&!catButton.hidden&&(catHovered||catTapped);}
function updatePurr(){
  cancelAnimationFrame(purrFade);
  const wanted=catWantsPurr();
  if(wanted&&catAudio.paused){
    catAudio.volume=0;
    try{catAudio.play()?.then(()=>{if(!catWantsPurr())updatePurr();}).catch(()=>{});}catch(_){}
  }
  if(!wanted&&catAudio.paused){catAudio.volume=0;return;}
  const from=catAudio.volume,to=wanted?.52:0,start=performance.now(),duration=wanted?200:180;
  const fade=t=>{
    const f=Math.max(0,Math.min(1,(t-start)/duration));
    catAudio.volume=from+(to-from)*f;
    if(f<1)purrFade=requestAnimationFrame(fade);
    else if(!catWantsPurr()){catAudio.pause();try{catAudio.currentTime=0;}catch(_){}}
  };
  purrFade=requestAnimationFrame(fade);
}
function stopPurr(immediately=false){
  catHovered=catTapped=false;clearTimeout(catTapTimer);
  if(immediately){cancelAnimationFrame(purrFade);catAudio.volume=0;catAudio.pause();try{catAudio.currentTime=0;}catch(_){}}
  else updatePurr();
}
function catVisible(value){
  const wasVisible=!catButton.hidden;
  catButton.hidden=!value;
  if(!value&&(wasVisible||catHovered||catTapped))stopPurr();
}
catButton.addEventListener('pointerenter',e=>{
  if(e.pointerType==='touch')return;
  catHovered=true;updatePurr();
});
catButton.addEventListener('pointerleave',e=>{
  if(e.pointerType==='touch')return;
  catHovered=false;updatePurr();
});
catButton.addEventListener('click',e=>{
  // On browsers that require a click before audio, the first pet unlocks
  // playback. Touch and keyboard users also get a short, gentle purr.
  if(!catHovered||e.detail===0){
    catTapped=true;clearTimeout(catTapTimer);
    catTapTimer=setTimeout(()=>{catTapped=false;updatePurr();},4200);
  }
  updatePurr();
});
window.addEventListener('blur',()=>stopPurr(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPurr(true);});
// Position the transparent hit target from a projected native silhouette.
function placeCatPolygon(points,r){
  if(points.some(p=>!p)){catVisible(false);return;}
  const l=Math.min(...points.map(p=>p[0])),t=Math.min(...points.map(p=>p[1]));
  const w=Math.max(...points.map(p=>p[0]))-l,h=Math.max(...points.map(p=>p[1]))-t;
  if(!w||!h||l+w<0||t+h<0||l>r.width||t>r.height){catVisible(false);return;}
  Object.assign(catButton.style,{left:l+'px',top:t+'px',width:w+'px',height:h+'px',clipPath:'polygon('+points.map(([x,y])=>(x-l)+'px '+(y-t)+'px').join(',')+')'});
  catVisible(true);
}
function resizeFallbackCat(){
  if(room.classList.contains('ready'))return;
  if(tvFocused||artFocused||cabinetFocused||bookReader.open||!chairFallback.complete||!chairFallback.naturalWidth){catVisible(false);return;}
  const r=room.getBoundingClientRect(),s=chairFallback.getBoundingClientRect();
  placeCatPolygon(catOutline.map(([u,v])=>[s.left-r.left+u*s.width,s.top-r.top+v*s.height]),r);
}
const tvButton=document.getElementById('tv-action');
const broadcast=window.LaceyBroadcast;
const cabinetButton=document.getElementById('cabinet-action');
const moonButton=document.getElementById('moon-action');
const flowerButton=document.getElementById('flower-action');
const rabbitButton=document.getElementById('rabbit-action');
const horseButton=document.getElementById('horse-action');
const jarButton=document.getElementById('peppermint-action');
const memoryButton=document.getElementById('memory-action');
const suitcaseButton=document.getElementById('suitcase-action');
const suitcaseBaseImage=document.getElementById('suitcase-fallback');
let suitcaseLoaded=false, suitcaseFallbackReady=false;
let memoryReady=false;
const cabinetReturn=document.getElementById('cabinet-return');
const bookReader=document.getElementById('virtue-reader');
const bookTitles=['Love','Joy','Peace','Patience','Kindness','Goodness','Faithfulness','Gentleness','Self Control'];
const bookColors=['#8a2021','#ad7916','#06535b','#4a5b2c','#a05d57','#a44b1e','#243651','#655064','#09565c'];
const spineEdges=[0,.117,.229,.341,.450,.557,.665,.775,.888,1];
const shelf={x:.236,y:.2455,w:.528,h:.1155};
// UVs measured against the original cabinet artwork. The lamp's opaque foot
// meets the bottom open shelf, retaining the native 1199:1312 aspect ratio.
const moonRect={x:.151,y:.510,w:.2495,h:.1195};
// Keep the native 2:3 art proportions and align the bases to their shelves.
const flowerRect={x:.194,y:.382,w:.164,h:.108};
const rabbitRect={x:.447,y:.540,w:.134,h:.088};
// All four poses share the same native-size canvas and floor line.
const horseRect={x:.44,y:.361,w:.316,h:.134};
// Native 400:500 canvas, centered on the first shelf and grounded at v=.2348.
const jarRect={x:.402875,y:.1283,w:.19425,h:.1065};
// The original 4:3 transparent suitcase fits left of the peppermint jar,
// with the two brass feet on the same shelf baseline.
const suitcaseRect={x:.185,y:.18065,w:.165,h:.05415};
const cabinetView={centerV:.376,span:.555};
// Cabinet objects have persistent world-registered inspection bounds. The
// camera moves in the same room, rather than scaling an object into a popup.
const inspectRects={
  moon:moonRect,flower:flowerRect,rabbit:{x:rabbitRect.x,y:rabbitRect.y-.025,w:rabbitRect.w,h:rabbitRect.h+.025},
  horse:horseRect,jar:jarRect,suitcase:suitcaseRect,memory:{x:.660,y:.526,w:.177,h:.103},
  ...Object.fromEntries(bookTitles.map((_,i)=>['book-'+i,{
    x:shelf.x+shelf.w*spineEdges[i],y:shelf.y,
    w:shelf.w*(spineEdges[i+1]-spineEdges[i]),h:shelf.h
  }]))
};
let inspectTarget=null,fallbackInspectX=0,fallbackInspectY=0;
const pendingShelfGestures=new Set();
function cancelShelfGestures(){for(const cancel of pendingShelfGestures)cancel();}
function setInspection(key){
  inspectTarget=key;
  fallbackInspectX=fallbackInspectY=0;room.classList.remove('fallback-looking');
  room.classList.toggle('inspecting',key!==null);
  if(key!==null)room.dataset.inspect=key;else delete room.dataset.inspect;
  cabinetReturn.textContent=key!==null?'‹ Step back':'‹ Return to the room';
  cabinetReturn.setAttribute('aria-label',key!==null?'Step back to the dresser':'Return to the room');
  cabinetButton.setAttribute('aria-label',key!==null?'Step back to the dresser':cabinetFocused?'Return to the room':'Walk closer to the bookcase');
}
let onInspectChange=key=>{
  if(tvFocused||artFocused||bookReader.open)return;
  cancelShelfGestures();
  if(key!==null)setCabinetFocus(true);
  setInspection(key);resizeFallbackBooks();
};
function inspectObject(key){
  if(!Object.hasOwn(inspectRects,key))return;
  onInspectChange(inspectTarget===key?null:key);
}
// A double click is a camera gesture, never two activations. The moon alone
// waits for a possible third click, preserving its original secret.
const SHELF_CLICK_MS=340;
function bindShelfGesture(button,key,single,triple=null){
  let count=0,timer=0,lastEvent=null;
  const cancel=()=>{clearTimeout(timer);timer=0;count=0;lastEvent=null;};
  pendingShelfGestures.add(cancel);
  const settle=()=>{
    const n=count,e=lastEvent;cancel();
    if(tvFocused||artFocused||bookReader.open||button.hidden)return;
    if(n===2)inspectObject(key);
    else if(n===1&&single)single(e);
  };
  button.setAttribute('aria-description','Double-click or Shift+Enter to inspect; repeat to step back.');
  button.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.shiftKey){e.preventDefault();cancel();inspectObject(key);}
  });
  button.addEventListener('click',e=>{
    if(tvFocused||artFocused||bookReader.open||button.hidden)return;
    if(e.detail===0){cancel();if(single)single(e);else inspectObject(key);return;}
    if(key==='flower'&&e.shiftKey){cancel();single(e);return;}
    clearTimeout(timer);count++;lastEvent=e;
    if(count===3&&triple){cancel();triple();return;}
    if(count===2&&!triple){cancel();inspectObject(key);return;}
    timer=setTimeout(settle,SHELF_CLICK_MS);
  });
  button.addEventListener('dblclick',e=>{e.preventDefault();});
}
let moonWanted=false,moonDustStarted=-1,onMoonChange=()=>{},moonLoaded=false;
// Three taps within one and a half seconds unlock a tiny, repeatable secret.
// Keep the lamp illuminated on the third tap, no matter its initial state.
let moonTaps=[],dustTimeout=0;
const dustLayer=document.querySelector('.cabinet-moon-dust');
for(let i=0;i<76;i++){
  const seed=n=>{const v=Math.sin((i+1)*78.233+n*12.9898)*43758.5453;return v-Math.floor(v);};
  const fleck=document.createElement('i');
  fleck.style.setProperty('--sx', (24+seed(1)*10)+'%');
  fleck.style.setProperty('--sy',(53+seed(2)*4)+'%');
  const dx=(seed(3)-.23)*57;
  fleck.style.setProperty('--mx',(28+dx*.82)+'%');
  fleck.style.setProperty('--my',(51.1+seed(4)*3.7)+'%');
  fleck.style.setProperty('--ex',(28+dx+seed(5)*8)+'%');
  fleck.style.setProperty('--ey',(60.6+seed(6)*1.9)+'%');
  fleck.style.setProperty('--size',(.9+seed(7)*1.5)+'%');
  fleck.style.setProperty('--delay',(i*.012)+'s');
  fleck.style.setProperty('--duration',(3.4+seed(8)*1.15)+'s');
  fleck.style.setProperty('--twinkle',(seed(9)*.4)+'s');
  dustLayer.append(fleck);
}
function stopMoonDust(){
  moonDustStarted=-1;
  clearTimeout(dustTimeout);
  room.classList.remove('moon-dusting');
}
function startMoonDust(now){
  stopMoonDust();
  moonDustStarted=now;
  // Restart the finite CSS animations even for a second successful triple tap.
  void dustLayer.offsetWidth;
  room.classList.add('moon-dusting');
  dustTimeout=setTimeout(()=>{room.classList.remove('moon-dusting');},5600);
}
function toggleMoon(){
  if(tvFocused||artFocused||bookReader.open)return;
  const now=performance.now();
  moonTaps=moonTaps.filter(t=>now-t<=1500);
  moonTaps.push(now);
  const secret=moonTaps.length===3;
  if(secret){
    moonTaps=[];
    moonWanted=true;
    startMoonDust(now);
  }else{
    moonWanted=!moonWanted;
    if(!moonWanted)stopMoonDust();
  }
  moonButton.setAttribute('aria-pressed',String(moonWanted));
  moonButton.setAttribute('aria-label',moonWanted?'Turn moon lamp off':'Turn moon lamp on');
  room.classList.toggle('moon-lit',moonWanted);
  onMoonChange();
}
function moonTripleTap(){
  moonTaps=[];moonWanted=true;startMoonDust(performance.now());
  moonButton.setAttribute('aria-pressed','true');moonButton.setAttribute('aria-label','Turn moon lamp off');
  room.classList.add('moon-lit');onMoonChange();
}
bindShelfGesture(moonButton,'moon',toggleMoon,moonTripleTap);
let cabinetFocused=false,onCabinetChange=()=>{cancelShelfGestures();if(inspectTarget!==null){onInspectChange(null);return;}setCabinetFocus(!cabinetFocused);resizeFallbackBooks();};
let flowerWanted=false,flowerStarted=-1,flowerLoaded=false,rabbitLoaded=false,rabbitStarted=-1;
let onOrnamentChange=()=>{},rabbitTimer=0;
let flowerPattern=-1,flowerPatternStarted=-1,flowerPatternTimer=0;
let flowerDustStarted=-1,flowerDustSeed=0,flowerDustTimer=0,flowerDustEnd=0;
const FLOWER_PATTERN_MS=2100,FLOWER_RAIN_MS=3500;
const flowerPetals=document.querySelector('.cabinet-flower-petals');
const flowerDustLayer=document.querySelector('.cabinet-flower-dust');
// These soft, precisely registered petal highlights mirror the WebGL
// pattern in browsers running the fallback cabinet image.
for(let i=0;i<16;i++){
  const a=(i/16)*Math.PI*2-.13;
  const petal=document.createElement('i');
  petal.style.setProperty('--px',(50+Math.cos(a)*28.2)+'%');
  petal.style.setProperty('--py',(37.2+Math.sin(a)*18.8)+'%');
  petal.style.setProperty('--rotation',a+'rad');
  if(i%4===0)petal.classList.add('pattern-one');
  if(i%2===0)petal.classList.add('pattern-two');
  if(i%4!==3)petal.classList.add('pattern-three');
  flowerPetals.append(petal);
}
// Only a handful of dust flecks on the third activation, as an occasional
// little surprise; no continuous animation or orbiting lights.
for(let i=0;i<18;i++){
  const rand=n=>{const x=Math.sin((i+1)*78.233+n*12.9898)*43758.5453;return x-Math.floor(x);};
  const mote=document.createElement('i'),x=27.6+(rand(1)-.5)*14.8;
  const end=x+(rand(2)-.5)*7.5;
  mote.style.setProperty('--x',x+'%');
  mote.style.setProperty('--y',(38+rand(3)*2.4)+'%');
  mote.style.setProperty('--mx',(x+(end-x)*.48)+'%');
  mote.style.setProperty('--my',(43.4+rand(5)*1.6)+'%');
  mote.style.setProperty('--ex',end+'%');
  mote.style.setProperty('--ey',(47.4+rand(6)*1.5)+'%');
  mote.style.setProperty('--size',(.22+Math.pow(rand(7),2)*.49)+'%');
  mote.style.setProperty('--delay',(i*.043+rand(8)*.11)+'s');
  mote.style.setProperty('--life',(1.9+rand(9)*.72)+'s');
  mote.style.setProperty('--alpha',(.45+rand(10)*.35).toFixed(2));
  flowerDustLayer.append(mote);
}
function stopFlowerDust(){
  clearTimeout(flowerDustTimer);clearTimeout(flowerDustEnd);
  flowerDustTimer=flowerDustEnd=0;flowerDustStarted=-1;
  room.classList.remove('flower-dusting');
}
function startFlowerDust(){
  if(!flowerWanted||reduced.matches||document.hidden||tvFocused||artFocused||bookReader.open)return;
  flowerDustStarted=performance.now();flowerDustSeed=(flowerDustSeed+1)%97;
  room.classList.add('flower-dusting');
  flowerDustEnd=setTimeout(()=>{
    flowerDustStarted=-1;flowerDustEnd=0;
    room.classList.remove('flower-dusting');onOrnamentChange();
  },FLOWER_RAIN_MS);
  onOrnamentChange();
}
function clearFlowerPattern(){
  clearTimeout(flowerPatternTimer);flowerPatternTimer=0;flowerPatternStarted=-1;
  room.classList.remove('flower-patterning','flower-pattern-0','flower-pattern-1','flower-pattern-2');
}
function sleepFlower(){
  flowerWanted=false;flowerStarted=-1;
  clearFlowerPattern();stopFlowerDust();
  room.classList.remove('flower-lit');
  flowerButton.setAttribute('aria-label','Wake the sunflower');
  onOrnamentChange();
}
function toggleFlower(event){
  if(tvFocused||artFocused||bookReader.open)return;
  // Single clicks always give the next of the three patterns. The lamp
  // remains glowing; Shift-click lets it go to sleep. Double-click inspects.
  if(event&&event.shiftKey){sleepFlower();return;}
  const now=performance.now();
  if(!flowerWanted)flowerStarted=now;
  flowerWanted=true;
  clearFlowerPattern();stopFlowerDust();
  flowerPattern=(flowerPattern+1)%3;
  flowerPatternStarted=now;
  room.classList.add('flower-lit');
  void flowerPetals.offsetWidth;
  room.classList.add('flower-patterning','flower-pattern-'+flowerPattern);
  flowerPatternTimer=setTimeout(()=>{
    clearFlowerPattern();onOrnamentChange();
  },FLOWER_PATTERN_MS);
  if(flowerPattern===2&&!reduced.matches)flowerDustTimer=setTimeout(startFlowerDust,FLOWER_PATTERN_MS+150);
  flowerButton.setAttribute('aria-label','Light the next sunflower petal pattern');
  onOrnamentChange();
}
function hopRabbit(){
  if(tvFocused||artFocused||bookReader.open)return;
  rabbitStarted=performance.now();
  clearTimeout(rabbitTimer);
  room.classList.remove('rabbit-hopping');
  void room.offsetWidth; // restart even for rapid repeat clicks
  room.classList.add('rabbit-hopping');
  rabbitTimer=setTimeout(()=>room.classList.remove('rabbit-hopping'),850);
  onOrnamentChange();
}
function rabbitLift(age){
  if(age<0||age>=.85)return 0;
  if(age<.48){const p=age/.48;return .025*4*p*(1-p);}
  const p=(age-.48)/.37;return .013*4*p*(1-p);
}
bindShelfGesture(flowerButton,'flower',toggleFlower);
bindShelfGesture(rabbitButton,'rabbit',hopRabbit);
let onBookOpen=()=>{},onBookSelectionChanged=()=>{},removedSpine=null;
let horseFramesReady=false,horsePose=0,horseRearing=false,horseTimer=0;
let onHorseChange=()=>{},horseRevision=0,horseImages=[];
const horseSprite=document.getElementById('shelf-horse-sprite');
const horseCtx=horseSprite.getContext('2d',{alpha:true});
// The supplied images are already on equal transparent canvases; these small
// horizontal registration corrections share a hind-hoof pivot between poses.
const horseOffsets=[0,5,2,-11];
// Preload Lacey’s chosen horse recording. Start directly in the accepted click
// gesture, so browser autoplay rules don't delay the sound past the rear.
const horseNeigh=new Audio('horse-neigh.mp3?v=56');
horseNeigh.preload='auto';
horseNeigh.volume=.5;
function playHorseNeigh(){
  try{
    horseNeigh.currentTime=0;
    const playing=horseNeigh.play();
    if(playing)playing.catch(()=>{}); // animation still works if audio is blocked
  }catch(_){}
}

function setHorsePose(pose){
  if(!horseCtx||!horseImages[pose])return;
  horsePose=pose;
  horseCtx.clearRect(0,0,horseSprite.width,horseSprite.height);
  horseCtx.drawImage(horseImages[pose],horseOffsets[pose],0,horseSprite.width,horseSprite.height);
  horseRevision++;onHorseChange();
}
function rearHorse(){
  if(tvFocused||artFocused||bookReader.open||!horseFramesReady||horseRearing)return;
  horseRearing=true;
  playHorseNeigh();
  // Gentle anticipation, a little suspended hold, then the same poses in
  // reverse. Never restart mid-rear, which would make the figurine snap.
  const sequence=reduced.matches?[[3,700],[0,0]]:[[1,180],[2,190],[3,460],[2,200],[1,190],[0,0]];
  let i=0;
  const next=()=>{
    const [pose,duration]=sequence[i++];
    setHorsePose(pose);
    if(i===sequence.length){horseRearing=false;horseTimer=0;return;}
    horseTimer=setTimeout(next,duration);
  };
  next();
}
bindShelfGesture(horseButton,'horse',rearHorse);
// The uploaded .gif is actually one transparent PNG. Animate its real lid,
// jar body and one of its own candy swirls instead of inventing a new jar.
let jarLoaded=false,jarOpen=false,jarProgress=0,jarNoteVisible=false,jarFrame=0,jarRevision=0;
let onJarChange=()=>{};
const jarSprite=document.getElementById('shelf-peppermint-sprite'), jarCtx=jarSprite.getContext('2d',{alpha:true});
const jarNote=document.getElementById('peppermint-note');
let jarArt,jarLid,jarBody;
function lidPath(ctx){
  // Trace the lower edge of the lid around the dark green ribbon and daisy.
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(400,0);ctx.lineTo(400,236);
  ctx.lineTo(332,236);ctx.lineTo(310,244);ctx.lineTo(290,246);ctx.lineTo(271,242);
  ctx.lineTo(252,245);ctx.lineTo(230,249);ctx.lineTo(218,251);ctx.lineTo(0,251);ctx.closePath();
}
function paintJar(p){
  if(!jarCtx||!jarLoaded)return;
  jarCtx.clearRect(0,0,400,500);
  if(p<=.001){jarCtx.drawImage(jarArt,0,0);}
  else{
    const ease=t=>Math.max(0,Math.min(1,t));
    const lift=ease(p/.74),offer=ease((p-.28)/.72);
    // A warm, shadowed glass mouth becomes visible under the lifted lid.
    jarCtx.save();
    jarCtx.globalAlpha=Math.min(1,lift*3);
    const rim=jarCtx.createLinearGradient(0,227,0,265);
    rim.addColorStop(0,'#e8bc7a');rim.addColorStop(.43,'#8b552d');rim.addColorStop(.74,'#f4d09c');rim.addColorStop(1,'#6e4429');
    jarCtx.fillStyle=rim;jarCtx.beginPath();jarCtx.ellipse(199,245,111,17,0,0,Math.PI*2);jarCtx.fill();
    const inside=jarCtx.createRadialGradient(201,243,7,199,243,100);
    inside.addColorStop(0,'#22120b');inside.addColorStop(.62,'#53321b');inside.addColorStop(1,'#92704a');
    jarCtx.fillStyle=inside;jarCtx.beginPath();jarCtx.ellipse(199,244,102,12,0,0,Math.PI*2);jarCtx.fill();
    jarCtx.restore();
    jarCtx.drawImage(jarBody,0,0);
    // The independent lid rises and tips gently away, with no stretching.
    jarCtx.save();jarCtx.translate(199-29*lift,245-60*lift);jarCtx.rotate(-.16*lift);jarCtx.drawImage(jarLid,-199,-245);jarCtx.restore();
    // Offer one of the identical red-and-white peppermints from the artwork.
    if(offer>0){
      const x=199+102*offer,y=255-67*offer;
      jarCtx.save();jarCtx.translate(x,y);jarCtx.rotate(.44*offer);
      jarCtx.globalAlpha=Math.min(1,offer*5);
      jarCtx.shadowColor='rgba(24,10,4,.5)';jarCtx.shadowBlur=4;jarCtx.shadowOffsetY=2;
      jarCtx.fillStyle='#b87652';jarCtx.beginPath();jarCtx.ellipse(0,0,28,28,0,0,Math.PI*2);jarCtx.fill();
      jarCtx.shadowColor='transparent';jarCtx.beginPath();jarCtx.ellipse(0,0,27,27,0,0,Math.PI*2);jarCtx.clip();
      jarCtx.drawImage(jarArt,189,336,49,49,-28,-28,56,56);
      jarCtx.restore();
    }
  }
  jarRevision++;onJarChange();
}
function positionJarNote(anchor,r){
  const visible=jarNoteVisible&&anchor&&!tvFocused&&!artFocused&&!bookReader.open&&anchor[0]>-20&&anchor[0]<r.width+20&&anchor[1]>=0&&anchor[1]<=r.height;
  jarNote.hidden=!visible;
  if(!visible)return;
  const width=Math.min(142,Math.max(106,r.width*.16));
  const right=anchor[0]+9, x=right+width<r.width-7?right:Math.max(7,anchor[0]-width-20);
  Object.assign(jarNote.style,{left:x+'px',top:Math.max(12,Math.min(r.height-45,anchor[1]-16))+'px',width:width+'px'});
}
function loadPeppermint(){
  if(!jarCtx)return;
  jarArt=new Image();
  jarArt.onload=()=>{
    const make=()=>Object.assign(document.createElement('canvas'),{width:400,height:500});
    jarLid=make();const l=jarLid.getContext('2d');l.save();lidPath(l);l.clip();l.drawImage(jarArt,0,0);l.restore();
    jarBody=make();const b=jarBody.getContext('2d');b.drawImage(jarArt,0,0);
    b.globalCompositeOperation='destination-out';lidPath(b);b.fill();b.globalCompositeOperation='source-over';
    jarLoaded=true;paintJar(0);if(!room.classList.contains('ready'))resizeFallbackBooks();
  };jarArt.onerror=()=>console.error('Midnight Room: peppermint jar unavailable');jarArt.src='peppermint-jar.png';
}
function togglePeppermint(){
  if(!jarLoaded||jarOpen||tvFocused||artFocused||bookReader.open)return;
  jarOpen=true;
  jarButton.setAttribute('aria-pressed','true');
  jarButton.setAttribute('aria-label','Offering a peppermint');
  const start=performance.now(),duration=2250;
  const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  // One complete offer: lift, wait with the invitation, then return to the
  // closed original artwork exactly 2.25 seconds after the accepted click.
  function tick(now){
    const elapsed=Math.max(0,now-start),finished=elapsed>=duration;
    const p=finished?0:reduced.matches?1:elapsed<700?ease(elapsed/700):elapsed<1750?1:ease((duration-elapsed)/500);
    const note=!finished&&p>=.86&&(reduced.matches||elapsed<1750);
    const changed=p!==jarProgress||note!==jarNoteVisible;
    jarNoteVisible=note;
    if(!note)jarNote.hidden=true;
    if(changed){
      jarProgress=p;paintJar(p);
      if(!room.classList.contains('ready'))resizeFallbackBooks();
    }
    if(finished){
      jarOpen=false;jarFrame=0;
      jarButton.setAttribute('aria-pressed','false');
      jarButton.setAttribute('aria-label','Open the peppermint jar and offer a candy');
    }else jarFrame=requestAnimationFrame(tick);
  }
  tick(start);
}
bindShelfGesture(jarButton,'jar',togglePeppermint);

const shelfLeft=document.querySelector('.cabinet-books'),shelfRight=document.querySelector('.cabinet-books-right');
function selectSpine(index){
  removedSpine=index;
  room.classList.toggle('book-selected',index!==null);
  if(index===null){
    shelfLeft.style.clipPath='none';shelfRight.hidden=true;
  }else{
    shelfLeft.style.clipPath='inset(0 '+((1-spineEdges[index])*100)+'% 0 0)';
    shelfRight.style.clipPath='inset(0 0 0 '+(spineEdges[index+1]*100)+'%)';
    shelfRight.hidden=false;
  }
  onBookSelectionChanged();
}
function setCabinetFocus(value){
  cabinetFocused=value;room.classList.toggle('cabinet-focused',value);
  cabinetReturn.hidden=!value;cabinetButton.setAttribute('aria-pressed',String(value));
  cabinetButton.setAttribute('aria-label',value?'Return to the room':'Walk closer to the bookcase');
}
cabinetButton.addEventListener('click',()=>onCabinetChange());
cabinetReturn.addEventListener('click',()=>onCabinetChange());
const bookButtons=bookTitles.map((title,i)=>{
  const button=document.createElement('button');
  button.type='button';button.className='scene-control virtue-spine';button.hidden=true;
  button.setAttribute('aria-label','Open '+title);button.title=title;
  bindShelfGesture(button,'book-'+i,()=>{
    if(tvFocused||artFocused||bookReader.open)return;
    cancelShelfGestures();onBookOpen();
    window.VirtueReader.take({
      title,color:bookColors[i],left:spineEdges[i],right:spineEdges[i+1],
      source:button,
      onRemove:()=>selectSpine(i),onRestore:()=>selectSpine(null)
    });
  });
  document.getElementById('virtue-spines').append(button);return button;
});
function resizeFallbackBooks(){
  if(room.classList.contains('ready'))return;
  resizeFallbackCat();
  const r=room.getBoundingClientRect(),c=document.querySelector('.fallback-cabinet');
  const w=c.offsetWidth,h=c.offsetHeight;if(!w||!h)return;
  let left=r.width*.83-w/2,top=r.height*.83-h,scale=1;
  if(cabinetFocused){
    const rect=inspectTarget!==null?inspectRects[inspectTarget]:null;
    const u=rect?rect.x+rect.w*.5:.5,v=rect?rect.y+rect.h*.5:cabinetView.centerV;
    scale=rect?Math.min(r.width*.76/(w*rect.w),r.height*.72/(h*rect.h)):
               Math.min(r.width*.83/w,r.height*.88/(h*cabinetView.span));
    const tx=r.width*.5-(left+w*u)*scale-(rect?fallbackInspectX*r.width*.21:0),
          ty=r.height*(rect ? .5 : .48)-(top+h*v)*scale+(rect?fallbackInspectY*r.height*.17:0);
    fallback.style.setProperty('--cabinet-scale',scale);
    fallback.style.setProperty('--cabinet-x',tx+'px');fallback.style.setProperty('--cabinet-y',ty+'px');
    left=left*scale+tx;top=top*scale+ty;
  }
  const place=(b,x,y,bw,bh)=>{
    b.hidden=tvFocused||artFocused;b.style.clipPath='none';Object.assign(b.style,{left:x+'px',top:y+'px',width:bw+'px',height:bh+'px',transform:'none'});
  };
  place(cabinetButton,left,top,w*scale,h*scale);
  place(moonButton,left+moonRect.x*w*scale,top+moonRect.y*h*scale,moonRect.w*w*scale,moonRect.h*h*scale);
  place(flowerButton,left+flowerRect.x*w*scale,top+flowerRect.y*h*scale,flowerRect.w*w*scale,flowerRect.h*h*scale);
  place(rabbitButton,left+rabbitRect.x*w*scale,top+(rabbitRect.y-.025)*h*scale,rabbitRect.w*w*scale,(rabbitRect.h+.025)*h*scale);
  place(horseButton,left+.470*w*scale,top+.375*h*scale,.251*w*scale,.116*h*scale);
  horseButton.hidden=horseButton.hidden||!horseFramesReady;
  place(jarButton,left+(jarRect.x+.018)*w*scale,top+(jarRect.y+jarRect.h*.18)*h*scale,(jarRect.w-.036)*w*scale,jarRect.h*.82*h*scale);
  jarButton.hidden=jarButton.hidden||!jarLoaded;
  place(suitcaseButton,left+(suitcaseRect.x+suitcaseRect.w*.10)*w*scale,top+suitcaseRect.y*h*scale,suitcaseRect.w*.80*w*scale,suitcaseRect.h*h*scale);
  suitcaseButton.hidden=suitcaseButton.hidden||!suitcaseFallbackReady;
  place(memoryButton,left+.660*w*scale,top+.526*h*scale,.177*w*scale,.103*h*scale);
  memoryButton.hidden=memoryButton.hidden||!memoryReady;
  positionJarNote([left+(jarRect.x+jarRect.w*.85)*w*scale,top+(jarRect.y+jarRect.h*.376)*h*scale],r);
  bookButtons.forEach((b,i)=>place(b,left+(shelf.x+shelf.w*spineEdges[i])*w*scale,top+shelf.y*h*scale,shelf.w*(spineEdges[i+1]-spineEdges[i])*w*scale,shelf.h*h*scale));
}

let tvWanted=false,tvFocused=false,onTvChange=()=>{resizeFallbackTV();};
function toggleTV(){
  cancelShelfGestures();
  tvWanted=!tvWanted;
  tvButton.setAttribute('aria-pressed',String(tvWanted));
  tvButton.setAttribute('aria-label',tvWanted?'Turn television off':'Turn television on — play LaceyDaisy intro');
  room.classList.toggle('tv-lit',tvWanted);
  tvFocused=tvWanted;
  room.classList.toggle('tv-focused',tvFocused);
  broadcast.power(tvWanted);
  onTvChange();
  resizeFallbackBooks();
}
tvButton.addEventListener('click',toggleTV);
const lampFallback=document.getElementById('fallback-lamp');
const fallback=document.querySelector('.fallback');
const fallbackArt=document.querySelector('.fallback-art');
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
// On non-WebGL devices show the untouched photograph, never a whole-photo pan.
bindShelfGesture(suitcaseButton,'suitcase',null);
function suitcaseFallbackLoaded(){suitcaseFallbackReady=true;resizeFallbackBooks();}
suitcaseBaseImage.addEventListener('load',suitcaseFallbackLoaded);
if(suitcaseBaseImage.complete&&suitcaseBaseImage.naturalWidth)queueMicrotask(suitcaseFallbackLoaded);

// The non-WebGL scene translates the same registered shelf and its hit areas.
function fallbackShelfLook(x,y){
  if(room.classList.contains('ready')||inspectTarget===null||bookReader.open||reduced.matches)return;
  fallbackInspectX=Math.max(-1,Math.min(1,x));fallbackInspectY=Math.max(-1,Math.min(1,y));
  room.classList.add('fallback-looking');resizeFallbackBooks();
}
room.addEventListener('pointermove',e=>{
  if(e.pointerType!=='touch'&&!e.buttons&&!room.classList.contains('ready')&&inspectTarget!==null){
    const r=room.getBoundingClientRect();
    fallbackShelfLook((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
  }
});
room.addEventListener('pointerleave',()=>fallbackShelfLook(0,0));
let lampWanted=false,onLampChange=()=>{},artFocused=false;
function setArtFocus(value){
  artFocused=value;
  room.classList.toggle('art-focused',value);
  artButton.setAttribute('aria-pressed',String(value));
  artButton.setAttribute('aria-label',value?'Return to the room':'Walk closer to the framed Wonderland artwork');
}
// Non-WebGL devices still approach the art in context, rather than opening a modal.
function resizeFallbackApproach(){
  if(room.classList.contains('ready'))return;
  const r=room.getBoundingClientRect();
  const w=fallbackArt.offsetWidth,h=fallbackArt.offsetHeight;
  if(!w||!h)return;
  const scale=Math.min(r.height*.72/h,r.width*.76/w);
  fallback.style.setProperty('--approach-scale',scale);
  fallback.style.setProperty('--approach-x',(r.width*.5-r.width*.23*scale)+'px');
  fallback.style.setProperty('--approach-y',(r.height*.5-r.height*.4124*scale)+'px');
}
// CSS-only TV approach for devices without WebGL.
function resizeFallbackTV(){
  if(room.classList.contains('ready'))return;
  const r=room.getBoundingClientRect(),tv=document.querySelector('.fallback-tv');
  const w=tv.offsetWidth,h=tv.offsetHeight;
  if(!w||!h)return;
  const scale=Math.min(r.width*.88/w,r.height*.82/h);
  const centerX=r.width*.5,centerY=r.height*.4124;
  fallback.style.setProperty('--tv-scale',scale);
  fallback.style.setProperty('--tv-x',(r.width*.5-centerX*scale)+'px');
  fallback.style.setProperty('--tv-y',(r.height*.5-centerY*scale)+'px');
  room.style.setProperty('--tv-hit-w',w*scale+'px');
  room.style.setProperty('--tv-hit-h',h*scale+'px');
}
let onArtChange=()=>{
  resizeFallbackApproach();
  setArtFocus(!artFocused);resizeFallbackBooks();
};
artButton.addEventListener('click',()=>onArtChange());
room.addEventListener('click',e=>{
  if(artFocused&&!e.target.closest?.('.scene-control'))onArtChange();
});
document.addEventListener('keydown',e=>{
  if(bookReader.open)return;
  if((e.key==='Escape'||e.key==='Home')&&cabinetFocused){e.preventDefault();onCabinetChange();}
  else if((e.key==='Escape'||e.key==='Home')&&tvFocused){
    e.preventDefault();toggleTV();
  }else if(artFocused&&(e.key==='Escape'||e.key==='Home')){
    e.preventDefault();onArtChange();
  }
});
window.addEventListener('resize',()=>{resizeFallbackApproach();resizeFallbackTV();resizeFallbackBooks();});
resizeFallbackBooks();
chairFallback.addEventListener('load',resizeFallbackCat);
function toggleLamp(){
  lampWanted=!lampWanted;
  lampButton.setAttribute('aria-pressed',String(lampWanted));
  lampButton.setAttribute('aria-label',lampWanted?'Turn floor lamp off':'Turn floor lamp on');
  lampFallback.src=lampWanted?'lamp-on.webp':'lamp-off.webp';
  room.classList.toggle('lamp-lit',lampWanted);
  onLampChange();
}
lampButton.addEventListener('click',toggleLamp);
// One stationary heirloom frame, with separately changing photographic content.
const memoryFrame=document.getElementById('shelf-memory-frame');
const memoryCtx=memoryFrame.getContext('2d',{alpha:true});
const memorySources=['memory-01.webp','memory-02.webp','memory-03.webp','memory-04.webp','memory-05.webp'];
const MEMORY_HOLD_MS=4000,MEMORY_GLITCH_MS=280;
let memoryRevision=0,onMemoryChange=()=>{};
// The photograph stays on its shelf, using the same live slideshow texture.
bindShelfGesture(memoryButton,'memory',null);

function startMemoryFrame(){
  if(!memoryCtx)return;
  const W=memoryFrame.width,H=memoryFrame.height;
  const makeCanvas=()=>Object.assign(document.createElement('canvas'),{width:W,height:H});
  const scratch=makeCanvas(),paint=scratch.getContext('2d',{alpha:true});
  const mask=makeCanvas(),maskCtx=mask.getContext('2d',{alpha:true,willReadFrequently:true});
  const photos=memorySources.map(src=>new Promise(resolve=>{
    const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=src;
  }));
  Promise.all(photos).then(loadedPhotos=>{
    const images=loadedPhotos.filter(Boolean);if(!images.length)return;
    const frameImage=images[0];
    // The supplied frames share the same registration. Isolate the monochrome
    // photographic opening by flood-filling neutral pixels from its center.
    // The golden border, daisies and feet remain the literal first frame.
    maskCtx.drawImage(frameImage,0,0,W,H);
    const original=maskCtx.getImageData(0,0,W,H);
    const result=maskCtx.createImageData(W,H),pixels=original.data,alpha=result.data;
    const seen=new Uint8Array(W*H),queue=new Int32Array(W*H);
    let head=0,tail=0;
    const eligible=i=>{
      const x=i%W,y=Math.floor(i/W),j=i*4;
      if(x<W*.128||x>W*.868||y<H*.092||y>H*.868||pixels[j+3]<200)return false;
      return Math.max(pixels[j],pixels[j+1],pixels[j+2])-Math.min(pixels[j],pixels[j+1],pixels[j+2])<=25;
    };
    const add=i=>{if(i<0||i>=W*H||seen[i]||!eligible(i))return;seen[i]=1;queue[tail++]=i;};
    add(Math.floor(H*.46)*W+Math.floor(W*.50));
    while(head<tail){
      const i=queue[head++],x=i%W;
      const j=i*4;alpha[j]=alpha[j+1]=alpha[j+2]=255;alpha[j+3]=255;
      if(x>0)add(i-1);if(x<W-1)add(i+1);add(i-W);add(i+W);
    }
    maskCtx.clearRect(0,0,W,H);maskCtx.putImageData(result,0,0);
    // Composite the registered photos behind the fixed ornamental frame.
    // The brief analog tracking tear is clipped to the photo, not the gold.
    function render(index,next=index,progress=-1){
      memoryCtx.clearRect(0,0,W,H);
      memoryCtx.drawImage(frameImage,0,0,W,H);
      paint.clearRect(0,0,W,H);
      const transition=progress>=0&&progress<1;
      const selected=transition&&progress>=.5?next:index;
      paint.drawImage(images[selected],0,0,W,H);
      if(transition){
        const strength=Math.sin(progress*Math.PI);
        for(let i=0;i<6;i++){
          const k=Math.floor(progress*5),seed=(i*73+k*41)%100;
          const y=Math.floor(H*(.13+((i*.137+seed*.006)% .69)));
          const h=Math.max(2,Math.floor(H*(.007+(seed%7)*.005)));
          const dx=Math.round(W*.028*strength*(i%2?1:-1));
          paint.save();paint.beginPath();paint.rect(W*.13,y,W*.74,h);paint.clip();
          paint.drawImage(images[(i+k)%3===0?index:next],dx,0,W,H);
          paint.restore();
          // A muted tracking line instead of a bright full-frame flash.
          paint.fillStyle='rgba(22,25,29,'+(strength*.17)+')';
          paint.fillRect(W*.13,y,W*.74,Math.max(1,H*.0016));
        }
      }
      paint.globalCompositeOperation='destination-in';paint.drawImage(mask,0,0);
      paint.globalCompositeOperation='source-over';
      memoryCtx.drawImage(scratch,0,0);
      const first=!memoryReady;memoryReady=true;
      memoryRevision++;onMemoryChange();
      if(first&&!room.classList.contains('ready'))resizeFallbackBooks();
    }
    let index=0;
    render(0);
    if(images.length<2)return;
    function hold(){setTimeout(advance,MEMORY_HOLD_MS);}
    function advance(){
      const next=(index+1)%images.length;
      if(reduced.matches){index=next;render(index);hold();return;}
      const start=performance.now();
      function glitch(now){
        const progress=(now-start)/MEMORY_GLITCH_MS;
        if(progress>=1){index=next;render(index);hold();return;}
        render(index,next,Math.max(0,progress));requestAnimationFrame(glitch);
      }
      requestAnimationFrame(glitch);
    }
    hold();
  });
}
startMemoryFrame();
function loadHorseFrames(){
  if(!horseCtx)return;
  const loads=[1,2,3,4].map(n=>new Promise(resolve=>{
    const img=new Image();img.onload=()=>resolve(img);
    img.onerror=()=>resolve(null);img.src='horse-rear-0'+n+'.png';
  }));
  Promise.all(loads).then(images=>{
    horseImages=images;
    horseFramesReady=images.every(Boolean);
    if(images[0])setHorsePose(0);
    // A failed animation asset must not leave a broken display or a dead button.
    if(!images[0]){
      const fallbackHorse=new Image();
      fallbackHorse.onload=()=>{
        horseCtx.clearRect(0,0,horseSprite.width,horseSprite.height);
        horseCtx.drawImage(fallbackHorse,30,240,700,467);
        horseRevision++;onHorseChange();
      };fallbackHorse.src='shelf-horse.webp';
    }
    if(!room.classList.contains('ready'))resizeFallbackBooks();
    onHorseChange();
  });
}
loadHorseFrames();
loadPeppermint();
const gl = canvas.getContext('webgl2', { antialias:false, alpha:false, powerPreference:'low-power' });
if (!gl) return;
const vs = `#version 300 es
in vec2 aPosition;
void main(){gl_Position=vec4(aPosition,0.,1.);}
`;
const fs = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform vec2 uLook;
uniform vec3 uCamera;
uniform sampler2D uWallpaper;
uniform sampler2D uArt;
uniform float uArtReady;
uniform sampler2D uLampOff;
uniform sampler2D uLampOn;
uniform float uLampReady;
uniform float uLampLevel;
uniform sampler2D uChair;
uniform float uChairReady;
uniform sampler2D uCabinet;
uniform float uCabinetReady;
uniform sampler2D uMoon;
uniform float uMoonReady;
uniform float uMoonLevel;
uniform float uMoonDust;
uniform float uMoonShake;
uniform sampler2D uFlower;
uniform float uFlowerReady;
uniform float uFlowerLevel;
uniform float uFlowerAge;
uniform float uFlowerDust;
uniform float uFlowerPatternTime;
uniform float uFlowerPattern;
uniform float uFlowerSeed;
uniform sampler2D uRabbit;
uniform float uRabbitReady;
uniform float uRabbitHop;
uniform float uRabbitAge;
uniform sampler2D uMemoryFrame;
uniform float uMemoryFrameReady;
uniform sampler2D uHorse;
uniform float uHorseReady;
uniform sampler2D uSuitcase;
uniform float uSuitcaseReady;
uniform float uSuitcaseTime;
uniform sampler2D uPeppermint;
uniform float uPeppermintReady;
uniform sampler2D uBooks;
uniform float uBooksReady;
uniform vec2 uMissingSpine;
uniform sampler2D uBroadcast;
uniform float uTvOn;
out vec4 outColor;

const vec3 ROOM_MIN=vec3(-3.85,0.,-4.20);
const vec3 ROOM_MAX=vec3(3.85,3.15,4.0);
const vec3 TV_MIN=vec3(-1.35,1.15,-4.15);
const vec3 TV_MAX=vec3(1.35,2.685,-4.065);
// Framed Wonderland: centered in the 2.50m span left of the TV.
const vec2 ART_CENTER=vec2(-2.60,1.9175);
const vec2 ART_SIZE=vec2(1.36,1.651);
const float ART_FRONT=-4.115;
// A fixed, floor-anchored cutout facing the stationary camera position.
const vec3 LAMP_BASE=vec3(-3.34,.002,-3.54);
const vec2 LAMP_SIZE=vec2(.625,2.06);
// Cozy chair and asleep tabby, anchored to the oak floor below the portrait.
const vec3 CHAIR_BASE=vec3(-2.60,.002,-2.94);
const vec2 CHAIR_SIZE=vec2(1.199,1.10);
// The supplied empty walnut display cabinet, standing to the right of the TV.
// Its transparent front artwork is anchored parallel to the rear wall.
const vec3 CABINET_BASE=vec3(2.60,.002,-3.76);
const vec2 CABINET_SIZE=vec2(1.203,2.75);
const vec2 MOON_MIN=vec2(.151,.510);
const vec2 MOON_SIZE=vec2(.2495,.1195);
const vec2 FLOWER_MIN=vec2(.194,.382);
const vec2 FLOWER_SIZE=vec2(.164,.108);
const vec2 RABBIT_MIN=vec2(.447,.540);
const vec2 RABBIT_SIZE=vec2(.134,.088);
// Right side of the bottom open shelf; both feet share the ornaments' baseline.
const vec2 MEMORY_MIN=vec2(.660,.526);
const vec2 MEMORY_SIZE=vec2(.177,.103);
// Native 760:736 pose canvas; the visible rearing silhouette stays below
// the shelf above, and the deepest hooves rest at the shelf baseline.
const vec2 HORSE_MIN=vec2(.440,.361);
const vec2 HORSE_SIZE=vec2(.316,.134);
const vec2 SUITCASE_MIN=vec2(.185,.18065);
const vec2 SUITCASE_SIZE=vec2(.165,.05415);
const vec2 JAR_MIN=vec2(.402875,.1283);
const vec2 JAR_SIZE=vec2(.19425,.1065);



// Five individually choreographed, living snapshots. All coordinates below
// are landmarks in Papa Rick's actual 2048x1536 photograph. No image-wide
// crop, zoom, drift, exposure animation or translation is applied. Only the
// subjects' eyes, expressions, heads, shoulders, hand and horse move.
float localMask(vec2 p,vec2 center,vec2 radii){
  float d=length((p-center)/radii);
  return 1.-smoothstep(.32,1.,d);
}
vec2 localMove(vec2 p,vec2 center,vec2 radii,vec2 travel){
  return p-travel*localMask(p,center,radii);
}
vec2 localTurn(vec2 p,vec2 pivot,vec2 center,vec2 radii,float angle,vec2 travel){
  float m=localMask(p,center,radii);
  float a=-angle*m;
  vec2 d=p-pivot;
  return pivot+mat2(cos(a),sin(a),-sin(a),cos(a))*d-travel*m;
}
// A quick close and slightly slower reopen, on independent clocks.
float blinkAt(float seconds,float period,float offset){
  float age=mod(seconds+offset,period);
  return smoothstep(0.,.105,age)*(1.-smoothstep(.15,.35,age));
}
// Eyelid contraction maps the original eye onto a narrower slit. The skin
// above and below stretches down/up to it, not the entire portrait. The
// rotated eye coordinates respect the angle of each individual print.
vec2 eyelid(vec2 p,vec2 center,vec2 radii,float angle,float amount){
  vec2 d=p-center;
  mat2 rot=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  vec2 v=transpose(rot)*d;
  float horizontal=1.-smoothstep(.56,1.,abs(v.x)/radii.x);
  float close=clamp(amount*horizontal,0.,1.);
  float extent=radii.y*2.55;
  if(close<=0.001||abs(v.y)>=extent)return p;
  float halfEye=radii.y;
  float halfNew=halfEye*mix(1.,.17,close);
  // Slightly lowered center line mimics a descending upper eyelid.
  float centerLine=halfEye*.25*close;
  float y=v.y-centerLine;
  float mapped;
  if(y<-halfNew){
    mapped=mix(-extent,-halfEye,clamp((v.y+extent)/(extent+centerLine-halfNew),0.,1.));
  }else if(y>halfNew){
    mapped=mix(halfEye,extent,clamp((v.y-centerLine-halfNew)/(extent-centerLine-halfNew),0.,1.));
  }else{
    mapped=y*halfEye/max(.1,halfNew);
  }
  return center+rot*vec2(v.x,mapped);
}
vec2 smileCorners(vec2 p,vec2 left,vec2 right,float smile,float size){
  p=localMove(p,left,vec2(size,size*.82),vec2(-3.0,-5.5)*smile);
  p=localMove(p,right,vec2(size,size*.82),vec2(3.0,-5.5)*smile);
  return p;
}
vec4 livingPhoto(vec2 p,vec2 tl,vec2 tr,vec2 bl,float period,float phase,int scene){
  mat2 basis=mat2(tr-tl,bl-tl);
  vec2 q=inverse(basis)*(p-tl);
  float edge=min(min(q.x,q.y),min(1.-q.x,1.-q.y));
  if(edge<=.004)return vec4(0.);
  float t=uSuitcaseTime*6.2831853/period+phase;
  float seconds=uSuitcaseTime;
  vec2 d=p;
  if(scene==0){
    // Childhood portrait: tiny head tilt, a bigger grin and a soft blink.
    d=localTurn(d,vec2(529.,886.),vec2(522.,778.),vec2(146.,169.),.028*sin(t),vec2(4.5*sin(t+.7),2.5*cos(t)));
    float b=blinkAt(seconds,4.9,1.07);
    d=eyelid(d,vec2(478.,798.),vec2(24.,7.0),-.24,b);
    d=eyelid(d,vec2(548.,779.),vec2(24.,7.0),-.24,b);
    d=smileCorners(d,vec2(493.,850.),vec2(568.,825.),.5+.5*sin(t-.5),29.);
  }else if(scene==1){
    // A shared moment: the child brightens into a smile; Papa Rick blinks
    // behind his glasses and subtly turns his head toward the child.
    d=localTurn(d,vec2(924.,983.),vec2(926.,870.),vec2(105.,145.),.027*sin(t+.6),vec2(3.8*sin(t),2.1*cos(t)));
    d=localTurn(d,vec2(1097.,972.),vec2(1092.,817.),vec2(112.,162.),.023*sin(t-1.),vec2(3.9*sin(t-.6),3.1*cos(t+.2)));
    float bc=blinkAt(seconds,5.15,.5),br=blinkAt(seconds,6.4,2.3);
    d=eyelid(d,vec2(890.,870.),vec2(19.,7.5),-.01,bc);
    d=eyelid(d,vec2(954.,870.),vec2(19.,7.5),.02,bc);
    d=smileCorners(d,vec2(897.,922.),vec2(944.,920.),.72+.37*sin(t+.8),22.);
    d=eyelid(d,vec2(1047.,816.),vec2(18.,6.5),-.08,br);
    d=eyelid(d,vec2(1121.,810.),vec2(19.,6.5),-.12,br);
    d=localMove(d,vec2(1091.,904.),vec2(52.,37.),vec2(0.,-2.5*(.5+.5*sin(t-.9))));
  }else if(scene==2){
    // Young adult portrait: straighten ever so slightly, blink and half-smile.
    d=localTurn(d,vec2(1516.,934.),vec2(1535.,787.),vec2(128.,176.),.025*sin(t+.8),vec2(4.*sin(t),2.6*cos(t)));
    float b=blinkAt(seconds,5.7,3.07);
    d=eyelid(d,vec2(1494.,778.),vec2(24.,7.8),.16,b);
    d=eyelid(d,vec2(1566.,791.),vec2(24.,7.8),.17,b);
    d=smileCorners(d,vec2(1490.,863.),vec2(1558.,875.),.5+.5*sin(t-.2),27.);
  }else if(scene==3){
    // Out in the field: horse gently nods and flicks an ear; Papa Rick's
    // shoulder and resting hand move while the pasture stays put.
    d=localTurn(d,vec2(550.,1134.),vec2(596.,1099.),vec2(104.,111.),.048*sin(t+.5),vec2(6.*sin(t),4.*cos(t)));
    d=localTurn(d,vec2(560.,1059.),vec2(557.,1038.),vec2(32.,36.),.17*sin(t*2.0),vec2(2.*sin(t*2.0),0.));
    d=eyelid(d,vec2(598.,1076.),vec2(15.,6.),.08,blinkAt(seconds,5.5,1.6));
    d=localTurn(d,vec2(346.,1176.),vec2(341.,1128.),vec2(43.,57.),.035*sin(t-.8),vec2(2.2*sin(t-.7),1.5*cos(t)));
    d=localMove(d,vec2(409.,1125.),vec2(36.,30.),vec2(0.,3.8*sin(t-.3)));
  }else{
    // Papa Rick at a gathering: a little nod and the raised hand gives an
    // affectionate small wave, with all other people and scenery fixed.
    d=localTurn(d,vec2(1491.,1204.),vec2(1492.,1135.),vec2(60.,80.),.035*sin(t+.4),vec2(3.2*sin(t),2.1*cos(t)));
    float b=blinkAt(seconds,5.95,2.7);
    d=eyelid(d,vec2(1471.,1132.),vec2(13.,5.),.16,b);
    d=eyelid(d,vec2(1508.,1139.),vec2(13.,5.),.13,b);
    d=smileCorners(d,vec2(1469.,1164.),vec2(1507.,1171.),.37+.32*sin(t),16.);
    d=localTurn(d,vec2(1540.,1223.),vec2(1544.,1202.),vec2(36.,54.),.09*sin(t+.5),vec2(2.5*sin(t),1.9*cos(t)));
  }
  // Fade only the displacement near the print edges; outside each local
  // influence the source UV is exactly the original pixel.
  d=mix(p,d,smoothstep(.004,.055,edge));
  return vec4(texture(uSuitcase,d/vec2(2048.,1536.)).rgb,1.);
}
vec4 suitcasePicture(vec2 uv){
  vec4 base=texture(uSuitcase,uv);
  if(uSuitcaseTime<0.||base.a<.5)return base;
  vec2 p=uv*vec2(2048.,1536.);
  if(p.y<592.||p.y>1360.)return base;
  vec4 photo=vec4(0.);
  if(p.x>339.&&p.x<708.&&p.y>599.&&p.y<991. ){
    photo=livingPhoto(p,vec2(340.,667.),vec2(633.,600.),vec2(412.,990.),6.1,0.28,0);
    if(photo.a>0.)return vec4(mix(base.rgb,photo.rgb,photo.a),base.a);
  }
  if(p.x>778.&&p.x<1271.&&p.y>627.&&p.y<1104. ){
    photo=livingPhoto(p,vec2(808.,628.),vec2(1270.,659.),vec2(779.,1073.),7.5,1.65,1);
    if(photo.a>0.)return vec4(mix(base.rgb,photo.rgb,photo.a),base.a);
  }
  if(p.x>1367.&&p.x<1706.&&p.y>605.&&p.y<999. ){
    photo=livingPhoto(p,vec2(1424.,606.),vec2(1705.,656.),vec2(1368.,949.),6.8,2.1,2);
    if(photo.a>0.)return vec4(mix(base.rgb,photo.rgb,photo.a),base.a);
  }
  if(p.x>276.&&p.x<702.&&p.y>1002.&&p.y<1329. ){
    photo=livingPhoto(p,vec2(277.,1057.),vec2(664.,1003.),vec2(312.,1328.),5.4,0.83,3);
    if(photo.a>0.)return vec4(mix(base.rgb,photo.rgb,photo.a),base.a);
  }
  if(p.x>1328.&&p.x<1758.&&p.y>992.&&p.y<1355. ){
    photo=livingPhoto(p,vec2(1388.,993.),vec2(1757.,1073.),vec2(1329.,1276.),6.4,3.15,4);
    if(photo.a>0.)return vec4(mix(base.rgb,photo.rgb,photo.a),base.a);
  }
  return base;
}

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
vec3 oak(vec2 pos){
  // Boards run toward the rear wall; staggered end joints and fine longitudinal grain.
  float boardWidth=.25;
  float row=floor(pos.x/boardWidth);
  float shiftedZ=pos.y+hash(vec2(row,3.))*2.8;
  float plank=floor(shiftedZ/2.8);
  vec2 local=vec2(fract(pos.x/boardWidth),fract(shiftedZ/2.8));
  float variation=hash(vec2(row,plank));
  vec3 c=mix(vec3(.36,.267,.19),vec3(.55,.425,.31),variation);
  float grain=noise(vec2(pos.x*56.,pos.y*2.9));
  float fine=noise(vec2(pos.x*165.,pos.y*17.));
  c*=.87+.22*grain+.065*fine;
  float joint=min(min(local.x,1.-local.x),min(local.y,1.-local.y)*9.);
  float edge=1.-smoothstep(.002,.012,joint);
  c*=1.-edge*.34;
  return c;
}
// Quiet satin midnight-blue ceiling, with a single narrow antique-gold cornice.
vec3 ceilingFinish(vec2 pos){
  vec2 wallDist=min(pos-ROOM_MIN.xz,ROOM_MAX.xz-pos);
  float border=min(wallDist.x,wallDist.y);
  float aa=clamp(length(fwidth(pos))*.55,.001,.018);
  float grain=noise(pos*48.);
  float wash=noise(pos*1.35);
  vec3 navy=vec3(.096,.149,.192);
  vec3 c=navy*(.97+.055*wash+.018*grain);
  // A little shading at the junction gives the quiet finish architectural depth.
  c*=.75+.25*smoothstep(.0,.19,border);
  float trim=1.-smoothstep(.009,.009+aa,abs(border-.080));
  c=mix(c,vec3(.50,.355,.20)*(.88+.12*grain),trim);
  return c;
}
float boxEntry(vec3 ro,vec3 rd,vec3 lo,vec3 hi,out vec3 n){
  vec3 a=(lo-ro)/rd,b=(hi-ro)/rd;
  vec3 p=min(a,b),q=max(a,b);
  float t=max(max(p.x,p.y),p.z);
  float end=min(min(q.x,q.y),q.z);
  n=vec3(0.);
  if(p.x>=p.y && p.x>=p.z) n.x=-sign(rd.x);
  else if(p.y>=p.z) n.y=-sign(rd.y);
  else n.z=-sign(rd.z);
  return (end>=max(t,0.) && t>0.)?t:1e6;
}
// Slender copper wire, gently draped between ceiling-level anchors.
float fairyHeight(float phase){
  return ROOM_MAX.y-.055-.115*sin(3.14159265*fract(phase));
}
vec3 fairyLights(vec3 wallColor, vec2 wall, float wallWidth){
  float spanCount=floor(wallWidth/.85+.5);
  float phase=wall.x/wallWidth*spanCount;
  float wireY=fairyHeight(phase);
  float pixel=clamp(length(fwidth(wall))*.55,.001,.012);
  float wire=1.-smoothstep(.0025,.0025+pixel,abs(wall.y-wireY));
  // Six warm microbulbs per swag, with a luminous warm halo on the paper.
  float bulbPhase=floor(phase*6.+.5)/6.;
  float bulbX=bulbPhase*wallWidth/spanCount;
  vec2 delta=wall-vec2(bulbX,fairyHeight(bulbPhase)-.008);
  float d=length(delta*vec2(1.,.8));
  float halo=exp(-d*d/.0064);
  float glow=exp(-d*d/.0009);
  float core=1.-smoothstep(.013,.013+pixel,d);
  float sparkle=1.-smoothstep(.005,.005+pixel,d);
  vec3 c=mix(wallColor,vec3(.19,.115,.055),wire*.8);
  c+=vec3(.22,.118,.035)*halo+vec3(.48,.26,.075)*glow;
  c+=vec3(.035,.018,.005)*exp(-pow((wall.y-wireY)/.16,2.));
  c=mix(c,vec3(1.,.90,.61),core);
  c=mix(c,vec3(1.,.995,.94),sparkle);
  return c;
}
float rectDistance(vec2 p,vec2 halfSize){
  vec2 q=abs(p)-halfSize;
  return length(max(q,0.))+min(max(q.x,q.y),0.);
}
float moonStar(vec2 p,vec2 at,float size){
  vec2 d=abs(p-at);
  return .24*exp(-dot(d,d)/(size*size*4.))+
         .75*exp(-dot(d,d)/(size*size))+
         .30*exp(-d.x/(size*.32)-d.y/(size*2.2))+
         .30*exp(-d.y/(size*.32)-d.x/(size*2.2));
}
// Iridescent, fine dust released by the little shake. Each mote has its
// own size, drift and lifetime. Everything is attached to the cabinet plane.
vec3 fairyDust(vec2 uv,float time){
  vec2 p=uv*CABINET_SIZE;
  vec3 color=vec3(0.);
  for(int i=0;i<76;i++){
    float j=float(i)+1.;
    float a=hash(vec2(j,15.7)),b=hash(vec2(j,38.2));
    float r=hash(vec2(j,73.1)),s=hash(vec2(j,91.4));
    float life=3.4+s*1.15;
    float age=time-float(i)*.012;
    if(age<0.||age>=life)continue;
    float t=age/life;
    vec2 start=vec2(.24+a*.10,.530+b*.04);
    vec2 peak=vec2(.28+(r-.23)*.57*.82,.511+s*.037);
    vec2 end=vec2(.28+(r-.23)*.57+b*.08,.606+a*.019);
    vec2 center=mix(mix(start,peak,t),mix(peak,end,t),t);
    // The arc lifts briefly and then settles on the shelf.
    center.y-=.033*sin(3.14159265*t);
    center.x+=.013*sin(t*9.+j)*sin(3.14159265*t);
    float size=.0026+.0034*pow(hash(vec2(j,43.2)),2.);
    // Localize the glow calculation to each fleck to keep the larger cloud cheap.
    if(any(greaterThan(abs(p-center*CABINET_SIZE),vec2(size*5.))))continue;
    float alpha=smoothstep(0.,.08,t)*(1.-smoothstep(.67,1.,t));
    float twinkle=.74+.26*sin(age*8.+j*2.2);
    vec3 hue=mix(vec3(1.,.93,.74),vec3(.75,.90,1.),b*.68);
    color+=hue*moonStar(p,center*CABINET_SIZE,size)*alpha*twinkle;
  }
  return color;
}
// Fine, rare gold dust which settles toward the wooden shelf on the
// third lighting sequence. A few soft motes, not a fireworks display.
vec3 sunflowerDust(vec2 uv,float age,float seed,float pixelWorld){
  vec3 color=vec3(0.);
  vec2 p=uv*CABINET_SIZE;
  // Never evaluate screen-space derivatives inside a non-uniform region.
  // Some GPUs produce an enormous derivative at its edge, turning tiny
  // motes into a bright rectangular outline. Use bounded projection size.
  float aa=clamp(pixelWorld*.60,.00055,.0040);
  for(int i=0;i<18;i++){
    float j=float(i)+1.+seed*57.13;
    float a=hash(vec2(j,11.4)),b=hash(vec2(j,32.8)),r=hash(vec2(j,57.2)),q=hash(vec2(j,79.7));
    float life=1.9+q*.72;
    float elapsed=age-float(i)*.043-b*.11;
    if(elapsed<0.||elapsed>=life)continue;
    float t=elapsed/life;
    float x=.276+(a-.5)*.148;
    vec2 center=vec2(x+(r-.5)*.075*t+.006*sin(t*4.+j)*sin(t*3.14159265),
      mix(.380+b*.024,.474+q*.015,pow(t,1.13)));
    float size=max(aa,.0012+.0014*pow(r,2.));
    vec2 d=p-center*CABINET_SIZE;
    if(any(greaterThan(abs(d),vec2(size*4.5))))continue;
    float alpha=smoothstep(0.,.16,t)*(1.-smoothstep(.68,1.,t));
    float k=dot(d,d)/(size*size);
    color+=mix(vec3(1.,.75,.38),vec3(1.,.96,.80),b)*(.65*exp(-k)+.19*exp(-k*.20))*alpha;
  }
  return color;
}
// The petals are divided into 16 registered, softly edged lighting
// sectors. Different, non-rotating groups are illuminated on each click.
float petalSelect(float angle,float radius,float pattern){
  float theta=angle+.27*(radius-.5);
  float sector=theta*2.54647909+.35;
  float index=mod(floor(sector+.5),16.);
  float selected=pattern<.5?1.-step(.5,mod(index,4.)):
                 pattern<1.5?1.-step(.5,mod(index,2.)):
                 1.-step(2.5,mod(index,4.));
  float edge=1.-smoothstep(.37,.50,abs(sector-floor(sector+.5)));
  return selected*edge;
}
void main(){
  vec2 screen=(gl_FragCoord.xy/uResolution)*2.-1.;
  float aspect=uResolution.x/uResolution.y;
  // Same room on every screen: landscape frames the two corners, portrait
  // retains a comfortable vertical field of view instead of stretching the scene.
  float tanY=clamp(.79/aspect,.36,.64);
  vec3 ro=uCamera;
  float yaw=uLook.x,pitch=uLook.y;
  vec3 forward=vec3(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch));
  vec3 right=vec3(cos(yaw),0.,sin(yaw));
  vec3 up=normalize(cross(right,forward));
  vec3 rd=normalize(forward+right*screen.x*tanY*aspect+up*screen.y*tanY);
  // Find the first surface of the enclosing room, viewed from inside.
  vec3 toward=mix(ROOM_MIN,ROOM_MAX,step(vec3(0.),rd));
  vec3 d=(toward-ro)/rd;
  float t=min(d.x,min(d.y,d.z));
  vec3 p=ro+rd*t;
  vec3 n=vec3(0.), c;
  bool floorSurface=false,ceilingSurface=false,backWall=false;
  if(d.x<=d.y && d.x<=d.z) n.x=-sign(rd.x);
  else if(d.y<=d.z){n.y=-sign(rd.y);floorSurface=rd.y<0.;ceilingSurface=!floorSurface;}
  else {n.z=-sign(rd.z);backWall=rd.z<0.;}

  if(floorSurface){
    c=oak(p.xz);
    float wallDistance=min(min(p.x-ROOM_MIN.x,ROOM_MAX.x-p.x),min(p.z-ROOM_MIN.z,ROOM_MAX.z-p.z));
    c*=.74+.26*smoothstep(.0,.5,wallDistance);
    // Contact shadow under the brass foot keeps it firmly on the oak.
    if(uLampReady>.5){
      vec2 baseDelta=(p.xz-LAMP_BASE.xz)/vec2(.27,.22);
      c*=1.-.53*exp(-dot(baseDelta,baseDelta)*2.);
      c*=1.-.12*exp(-dot(baseDelta,baseDelta)*.32);
    }
    // Soft contact occlusion under the feet and cabinet body.
    if(uCabinetReady>.5){
      vec2 delta=p.xz-CABINET_BASE.xz;
      float shadow=rectDistance(delta+vec2(0.,.18),vec2(.55,.23));
      c*=1.-.43*exp(-pow(max(0.,shadow)/.20,2.));
    }
  } else if(ceilingSurface){
    c=ceilingFinish(p.xz);
  } else {
    // Uniform wallpaper scale on all vertical faces, including in the corners.
    vec2 texel=abs(n.x)>.5?vec2(-p.z,p.y):vec2(p.x,p.y);
    vec2 uv=vec2(texel.x/.9+.13,1.-texel.y/.95625+.05);
    c=texture(uWallpaper,uv).rgb;
    c*=vec3(1.15,1.12,1.10);
    // Baseboard follows the room perimeter and is flush with the floor.
    if(p.y<.115){
      c=vec3(.075,.081,.087);
      c*=1.+.22*exp(-pow((p.y-.101)/.008,2.));
    }
    float edgeDist=abs(n.x)>.5?min(p.z-ROOM_MIN.z,ROOM_MAX.z-p.z):min(p.x-ROOM_MIN.x,ROOM_MAX.x-p.x);
    c*=.79+.21*smoothstep(0.,.55,edgeDist);
    c*=.89+.11*smoothstep(0.,.31,min(p.y,ROOM_MAX.y-p.y));
    if(backWall){
      float sd=rectDistance(vec2(p.x,p.y-1.9175),vec2(1.35,.7675));
      // Soft ambient occlusion immediately around the mounted television.
      c*=1.-.56*exp(-max(0.,sd)*12.);
      if(uCabinetReady>.5){
        float cabinetShadow=rectDistance(p.xy-vec2(CABINET_BASE.x,CABINET_SIZE.y*.5),CABINET_SIZE*.5);
        c*=1.-.28*exp(-pow(max(0.,cabinetShadow)/.23,2.));
      }
      if(uArtReady>.5){
        float artShadow=rectDistance(p.xy-ART_CENTER-vec2(.025,-.030),ART_SIZE*.5);
        c*=1.-.46*exp(-max(0.,artShadow)*16.);
      }
    }
  }
  // Broad, warm, indirect overhead illumination, without visible fixtures.
  vec3 light=vec3(-1.0,2.93,.8);
  vec3 l=light-p;
  float diffuse=max(dot(n,normalize(l)),0.);
  float illumination=.78+.56*diffuse/(1.+.055*dot(l,l));
  if(ceilingSurface) illumination=.81+.13*exp(-.09*dot(p.xz,p.xz));
  if(floorSurface) illumination+=.08;
  c*=illumination*vec3(1.04,1.01,.98);

  // A local warm, attenuated light source turns on with the shade;
  // nearby walls and floor receive the light, not the entire room.
  if(uLampReady>.5 && uLampLevel>.001){
    vec3 ll=LAMP_BASE+vec3(0.,1.79,0.)-p;
    float d2=dot(ll,ll);
    float incidence=max(dot(n,normalize(ll)),0.);
    float warm=uLampLevel*exp(-d2*.62)*(.25+.75*incidence);
    c*=1.+warm*vec3(.83,.43,.13);
    c+=warm*vec3(.195,.095,.022);
    if(floorSurface){
      vec2 delta=p.xz-LAMP_BASE.xz;
      float pool=uLampLevel*exp(-dot(delta,delta)*.8);
      c+=pool*vec3(.12,.055,.012);
    }
  }
  // The photographed armchair has three visible feet at different depths.
  // Match each foot's actual opaque tip, rather than using a centered blob
  // shadow. These fixed world points are the floor intersections of the tips
  // from the home camera; they remain attached when the viewer looks around.
  if(floorSurface && uChairReady>.5){
    vec2 chairNormal=normalize(vec2(-CHAIR_BASE.x,1.25-CHAIR_BASE.z));
    vec2 chairRight=vec2(chairNormal.y,-chairNormal.x);
    vec2 delta=p.xz-CHAIR_BASE.xz;
    vec2 local=vec2(dot(delta,chairRight),dot(delta,chairNormal));
    // Broad ambient occlusion is behind the front foot, beneath the seat.
    vec2 body=(local-vec2(.025,-.275))/vec2(.57,.35);
    float bodyOcclusion=.44*exp(-dot(body,body)*1.30)+.13*exp(-dot(body,body)*.47);
    // Tight, slightly elongated, soft contact at each individual wooden foot.
    vec2 leftRear=(local-vec2(-.47145,-.51530))/vec2(.067,.069);
    vec2 leftFront=(local-vec2(-.23746,-.02367))/vec2(.076,.089);
    vec2 rightFront=(local-vec2(.47529,-.26434))/vec2(.070,.086);
    float contact=max(exp(-dot(leftRear,leftRear)*1.9),
      max(exp(-dot(leftFront,leftFront)*1.9),exp(-dot(rightFront,rightFront)*1.9)));
    float penumbra=max(exp(-dot(leftRear,leftRear)*.45),
      max(exp(-dot(leftFront,leftFront)*.45),exp(-dot(rightFront,rightFront)*.45)));
    c*=(1.-bodyOcclusion)*(1.-.78*contact)*(1.-.20*penumbra);
  }
  // Restrained spill from the TV, mostly on the wall around its bezel.
  if(uTvOn>.5 && backWall){
    float sd=rectDistance(vec2(p.x,p.y-1.9175),vec2(1.35,.7675));
    c+=vec3(.035,.065,.061)*exp(-max(0.,sd)*4.);
  }
  // Lights hug all four walls, including corners, and move with the camera.
  if(!floorSurface&&!ceilingSurface){
    float width=abs(n.x)>.5?ROOM_MAX.z-ROOM_MIN.z:ROOM_MAX.x-ROOM_MIN.x;
    float along=abs(n.x)>.5?p.z-ROOM_MIN.z:p.x-ROOM_MIN.x;
    c=fairyLights(c,vec2(along,p.y),width);
  }
  if(ceilingSurface){
    float wallGap=min(min(p.x-ROOM_MIN.x,ROOM_MAX.x-p.x),min(p.z-ROOM_MIN.z,ROOM_MAX.z-p.z));
    c+=vec3(.19,.10,.028)*exp(-wallGap*wallGap/.10);
  }

  // A thin actual 3-D mounted television, rather than a sticker on the wall.
  vec3 tvn;
  float tvt=boxEntry(ro,rd,TV_MIN,TV_MAX,tvn);
  if(tvt<t){
    vec3 h=ro+rd*tvt;
    c=vec3(.020,.022,.026);
    if(tvn.z>.5){
      vec2 xy=vec2(h.x,h.y-1.9175);
      float frame=rectDistance(xy,vec2(1.326,.7435));
      if(frame<0.){
        // Off-screen glass: quiet, nuanced black with a very faint diffuse reflection.
        float glow=exp(-dot((xy-vec2(-.65,.3))*vec2(.93,2.1),(xy-vec2(-.65,.3))*vec2(.93,2.1)));
        c=vec3(.014,.017,.022)+glow*vec3(.026,.028,.030);
        c*=.84+.16*smoothstep(0.,.03,-frame);
        if(uTvOn>.5){
          vec2 uv=vec2(xy.x/(2.*1.326)+.5,.5-xy.y/(2.*.7435));
          vec3 broadcast=texture(uBroadcast,uv).rgb;
          c=broadcast*(.96+.04*smoothstep(0.,.03,-frame));
        }
      } else {
        c=vec3(.044,.046,.049);
        c*=.9+.15*max(0.,xy.y);
      }
    } else {c*=.6;}
  }
  // The side of the wood moulding is a shallow physical box, with the
  // transparent source image on its front plane, preserving the ornate edge.
  if(uArtReady>.5){
    vec2 inside=ART_SIZE*.5-vec2(.011);
    vec3 artN;
    float artBox=boxEntry(ro,rd,vec3(ART_CENTER-inside,-4.19),
                         vec3(ART_CENTER+inside,ART_FRONT-.003),artN);
    if(artBox<t && artBox<tvt){
      vec3 side=ro+rd*artBox;
      c=vec3(.085,.049,.026);
      c+=vec3(.13,.078,.036)*exp(-pow((side.z-(ART_FRONT-.019))/.009,2.));
      if(artN.y<-.5)c*=.63;
    }
    if(rd.z<0.){
      float artT=(ART_FRONT-ro.z)/rd.z;
      vec2 h=(ro+rd*artT).xy;
      vec2 artUV=(h-ART_CENTER)/ART_SIZE+.5;
      if(artT>0. && artT<t && artT<tvt &&
         all(greaterThanEqual(artUV,vec2(0.))) && all(lessThanEqual(artUV,vec2(1.)))){
        vec4 picture=texture(uArt,vec2(artUV.x,1.-artUV.y));
        c=mix(c,picture.rgb*vec3(.99,.97,.94),picture.a);
      }
    }
  }
  // Perspective-correct, floor-mounted display cabinet to the TV's right.
  // The cabinet is fixed in world space, even as the camera walks through the room.
  if(uCabinetReady>.5){
    // Fixed front plane: its horizontal axis is exactly parallel to the
    // wallpapered back wall, so both shelves and feet sit square, not angled.
    if(rd.z<-.0001){
      float cabinetT=(CABINET_BASE.z-ro.z)/rd.z;
      vec3 h=ro+rd*cabinetT-CABINET_BASE;
      vec2 xy=h.xy;
      vec2 uv=vec2(xy.x/CABINET_SIZE.x+.5,1.-xy.y/CABINET_SIZE.y);
      if(cabinetT>0. && cabinetT<t && cabinetT<tvt &&
          all(greaterThanEqual(uv,vec2(0.))) && all(lessThanEqual(uv,vec2(1.)))){
        vec4 cabinet=texture(uCabinet,uv);
        c=mix(c,cabinet.rgb*vec3(.98,.95,.91),cabinet.a);
        // The lower open compartment receives warm light only when the moon
        // is on, without any projected symbol.
        if(uMoonReady>.5){
          if(uv.x>.118 && uv.x<.878 && uv.y>.502 && uv.y<.629){
            float feather=smoothstep(.118,.144,uv.x)*(1.-smoothstep(.852,.878,uv.x))*
                          smoothstep(.502,.515,uv.y)*(1.-smoothstep(.617,.629,uv.y));
            vec2 d=(uv-(MOON_MIN+MOON_SIZE*vec2(.52,.47)))*CABINET_SIZE;
            float halo=exp(-dot(d,d)/.021);
            c+=feather*uMoonLevel*(halo*vec3(.23,.105,.030)+
                    exp(-dot(d-vec2(.032,.125),d-vec2(.032,.125))/.012)*vec3(.10,.048,.010));
          }
          vec2 moonUV=uv;
          if(uMoonShake>.0){
            // Inverse rotation about the resting foot keeps the object grounded.
            vec2 pivot=MOON_MIN+MOON_SIZE*vec2(.50,.978);
            float angle=.085*sin(uMoonShake*23.)*exp(-uMoonShake*3.1)*(1.-smoothstep(.62,.92,uMoonShake));
            vec2 local=(uv-pivot)*CABINET_SIZE;
            float co=cos(angle),si=sin(angle);
            moonUV=pivot+vec2(co*local.x-si*local.y,si*local.x+co*local.y)/CABINET_SIZE;
          }
          vec2 muv=(moonUV-MOON_MIN)/MOON_SIZE;
          if(all(greaterThanEqual(muv,vec2(0.))) && all(lessThanEqual(muv,vec2(1.)))){
            vec4 moon=texture(uMoon,muv);
            float globe=1.-smoothstep(.95,1.06,length((muv-vec2(.520,.430))/vec2(.345,.310)));
            float lum=dot(moon.rgb,vec3(.299,.587,.114));
            vec3 asleep=mix(moon.rgb*.76,mix(vec3(lum)*vec3(.39,.43,.50),moon.rgb*.39,.24),globe);
            vec3 awake=moon.rgb*vec3(1.02,1.,.96);
            vec3 illuminated=mix(asleep,awake,uMoonLevel);
            c=mix(c,illuminated,moon.a);
          }
          // In front of the lamp: no wandering spark on an ordinary click.
          if(uMoonDust>=0. && uMoonDust<5.6){
            float dustMask=smoothstep(.118,.145,uv.x)*(1.-smoothstep(.851,.878,uv.x))*
                           smoothstep(.502,.513,uv.y)*(1.-smoothstep(.619,.629,uv.y));
            if(dustMask>0.)c+=fairyDust(uv,uMoonDust)*dustMask;
          }
        }
        // Mommy's little sun: each material catches a different part of
        // the light. The core wakes first, then petals, gilding, glass and daisy.
        if(uFlowerReady>.5){
          float age=max(0.,uFlowerAge);
          float warm=clamp(uFlowerLevel,0.,1.);
          float patternAge=max(0.,uFlowerPatternTime);
          float stage=uFlowerPatternTime>=0.?(1.-smoothstep(1.15,2.05,patternAge)):0.;
          float patternReveal=smoothstep(.02,.48,patternAge);
          float heart=smoothstep(.0,.70,age)*warm;
          float petalWake=smoothstep(.27,1.65,age)*warm;
          float glassWake=smoothstep(.75,2.25,age)*warm;
          float daisyWake=smoothstep(1.40,2.8,age)*warm;
          // Local illumination is restricted to the real wood compartment
          // plus a thin reflection along the shelf's front edge.
          if(uv.x>.119 && uv.x<.875 && uv.y>.368 && uv.y<.502){
            float feather=smoothstep(.119,.147,uv.x)*(1.-smoothstep(.847,.875,uv.x))*
                          smoothstep(.368,.381,uv.y)*(1.-smoothstep(.496,.502,uv.y));
            vec2 d=(uv-(FLOWER_MIN+FLOWER_SIZE*vec2(.5,.37)))*CABINET_SIZE;
            float glow=exp(-pow(d.x/.154,2.)-pow(d.y/.137,2.));
            float amber=exp(-pow(d.x/.237,2.)-pow(d.y/.215,2.));
            float shelfGold=exp(-pow((uv.x-.276)/.163,2.)-pow((uv.y-.491)/.0048,2.));
            c+=feather*(heart*glow*vec3(.27,.128,.027)+
                        glassWake*amber*vec3(.080,.036,.007)+
                        glassWake*shelfGold*vec3(.135,.071,.018));
          }
          vec2 fuv=(uv-FLOWER_MIN)/FLOWER_SIZE;
          if(all(greaterThanEqual(fuv,vec2(0.))) && all(lessThanEqual(fuv,vec2(1.)))){
            vec2 center=vec2(.5,.372);
            vec2 local=(fuv-center)/vec2(.382,.255);
            float radius=length(local);
            vec4 flower=texture(uFlower,fuv);
            vec2 delta=(fuv-center)/vec2(.30,.238);
            float core=exp(-dot(delta,delta)*4.3);
            float inner=exp(-dot(delta,delta)*1.7);
            float petalShape=1.-smoothstep(.82,1.16,radius);
            float goldMask=smoothstep(.065,.28,flower.r-flower.b)*smoothstep(.48,.71,flower.r);
            float petals=petalShape*goldMask;
            float lum=dot(flower.rgb,vec3(.299,.587,.114));
            vec3 asleep=flower.rgb*mix(.77,.49,petalShape);
            vec3 lit=mix(asleep,flower.rgb,glassWake*.82);
            lit=mix(lit,flower.rgb,petals*petalWake);
            lit+=vec3(.23,.13,.028)*inner*heart*(.45+.55*lum);
            lit=mix(lit,vec3(1.,.91,.60)*(.72+.28*lum),core*heart*.39);
            lit+=vec3(.12,.060,.011)*petals*petalWake;

            float selected=petalSelect(atan(local.y,local.x),radius,uFlowerPattern);
            // At first only the chosen petals glow. Unselected petals keep
            // their original amber texture. Then all softly brighten.
            float sectionMask=petals*smoothstep(.265,.34,radius)*stage*warm;
            vec3 resting=flower.rgb*vec3(.57,.48,.38);
            vec3 shining=mix(flower.rgb,vec3(1.,.92,.70)*(.72+.28*lum),.48);
            shining+=vec3(.16,.11,.047)*(.5+.5*lum);
            lit=mix(lit,mix(resting,shining,selected*patternReveal),sectionMask*.97);
            // Light catches the curved glass shoulders, narrow vertical
            // reflections, brass finial, daisy and golden rim at their own UVs.
            float glassCurve=exp(-pow((length((fuv-vec2(.5,.427))/vec2(.407,.325))-1.)/.045,2.))*(1.-smoothstep(.14,.50,fuv.y));
            float glassSide=(exp(-pow((fuv.x-.102)/.023,2.))+exp(-pow((fuv.x-.899)/.022,2.)))*smoothstep(.20,.39,fuv.y)*(1.-smoothstep(.71,.84,fuv.y));
            float finial=exp(-pow((fuv.x-.5)/.067,2.)-pow((fuv.y-.045)/.055,2.));
            float daisy=exp(-pow((fuv.x-.608)/.094,2.)-pow((fuv.y-.713)/.060,2.));
            float brass=exp(-pow((fuv.y-.822)/.015,2.))*exp(-pow((fuv.x-.5)/.45,4.));
            lit+=vec3(.32,.22,.083)*glassWake*(glassCurve*.75+glassSide*.48+finial*.50+brass*.42);
            lit+=vec3(.20,.14,.050)*daisy*daisyWake;
            c=mix(c,lit,flower.a);
          }
          // A brief, weightless rain survives outside the narrow silhouette,
          // but never crosses the compartment's wooden shelf or the horse.
          if(uFlowerDust>=0.){
            // An elliptical, smoothly transparent envelope, instead of a
            // hard rectangular particle area. Projection-derived antialiasing
            // remains finite even on browsers with divergent shader lanes.
            float dustMask=1.-smoothstep(.78,1.,length((uv-vec2(.276,.429))/vec2(.188,.072)));
            if(dustMask>0.){
              float pixelWorld=2.*cabinetT*tanY/(uResolution.y*max(.25,abs(rd.z)));
              c+=sunflowerDust(uv,uFlowerDust,uFlowerSeed,pixelWorld)*warm*dustMask;
            }
          }
        }
        if(uHorseReady>.5){
          vec2 huv=(uv-HORSE_MIN)/HORSE_SIZE;
          // A little contact shadow directly under the three grounded hooves.
          vec2 foot=(uv-(HORSE_MIN+HORSE_SIZE*vec2(.54,.956)))*CABINET_SIZE;
          float shadow=exp(-pow(foot.x/.095,2.)-pow(foot.y/.010,2.));
          c*=1.-.25*shadow;
          if(all(greaterThanEqual(huv,vec2(0.))) && all(lessThanEqual(huv,vec2(1.)))){
            vec4 horse=texture(uHorse,huv);
            vec3 porcelain=horse.rgb*vec3(.94,.90,.85);
            // Reflect a whisper of warm light from the neighboring sunflower.
            porcelain+=horse.rgb*uFlowerLevel*vec3(.12,.057,.010)*pow(1.-huv.x,2.2);
            c=mix(c,porcelain,horse.a);
          }
        }
        if(uRabbitReady>.5){
          // The contact shadow softens as the rigid porcelain figurine lifts.
          vec2 foot=(uv-(RABBIT_MIN+RABBIT_SIZE*vec2(.48,.985)))*CABINET_SIZE;
          float lift=clamp(uRabbitHop/.025,0.,1.);
          float contact=exp(-pow(foot.x/mix(.068,.087,lift),2.)-pow(foot.y/.011,2.));
          c*=1.-contact*mix(.36,.13,lift);
          vec2 ruv=(uv+vec2(0.,uRabbitHop)-RABBIT_MIN)/RABBIT_SIZE;
          if(all(greaterThanEqual(ruv,vec2(0.))) && all(lessThanEqual(ruv,vec2(1.)))){
            vec4 rabbit=texture(uRabbit,ruv);
            float response=uRabbitAge>=0.?(.04*(1.-smoothstep(0.,.85,uRabbitAge))):0.;
            vec3 porcelain=rabbit.rgb*vec3(.93,.89,.83)+rabbit.rgb*response;
            porcelain+=rabbit.rgb*uMoonLevel*vec3(.065,.032,.009)*(1.-ruv.x);
            c=mix(c,porcelain,rabbit.a);
          }
        }
        if(uMemoryFrameReady>.5){
          vec2 memUV=(uv-MEMORY_MIN)/MEMORY_SIZE;
          // The contact shadow and the ornate frame stay perfectly stationary.
          vec2 foot=(uv-(MEMORY_MIN+MEMORY_SIZE*vec2(.5,.977)))*CABINET_SIZE;
          float shade=exp(-pow(foot.x/.096,2.)-pow(foot.y/.009,2.));
          c*=1.-.27*shade;
          if(all(greaterThanEqual(memUV,vec2(0.))) && all(lessThanEqual(memUV,vec2(1.)))){
            vec4 memory=texture(uMemoryFrame,memUV);
            c=mix(c,memory.rgb*vec3(.94,.91,.87),memory.a);
          }
        }
        if(uSuitcaseReady>.5){
          vec2 suv=(uv-SUITCASE_MIN)/SUITCASE_SIZE;
          // Foot contacts and gentle occlusion on the real wooden shelf.
          vec2 d=(uv-(SUITCASE_MIN+SUITCASE_SIZE*vec2(.5,.988)))*CABINET_SIZE;
          vec2 leftFoot=(uv-(SUITCASE_MIN+SUITCASE_SIZE*vec2(.246,.989)))*CABINET_SIZE;
          vec2 rightFoot=(uv-(SUITCASE_MIN+SUITCASE_SIZE*vec2(.752,.989)))*CABINET_SIZE;
          c*=1.-.24*exp(-pow(d.x/.074,2.)-pow(d.y/.0055,2.));
          c*=1.-.35*max(exp(-pow(leftFoot.x/.014,2.)-pow(leftFoot.y/.003,2.)),
            exp(-pow(rightFoot.x/.014,2.)-pow(rightFoot.y/.003,2.)));
          if(all(greaterThanEqual(suv,vec2(0.)))&&all(lessThanEqual(suv,vec2(1.)))){
            vec4 suitcase=suitcasePicture(suv);
            c=mix(c,suitcase.rgb*vec3(.94,.91,.87),suitcase.a);
          }
        }
        if(uPeppermintReady>.5){
          vec2 juv=(uv-JAR_MIN)/JAR_SIZE;
          vec2 foot=(uv-(JAR_MIN+JAR_SIZE*vec2(.50,.989)))*CABINET_SIZE;
          c*=1.-.28*exp(-pow(foot.x/.072,2.)-pow(foot.y/.00675,2.));
          if(all(greaterThanEqual(juv,vec2(0.))) && all(lessThanEqual(juv,vec2(1.)))){
            vec4 jar=texture(uPeppermint,juv);
            c=mix(c,jar.rgb*vec3(.96,.92,.87),jar.a);
          }
        }
        // The book row is exactly registered to the second shelf in cabinet UVs.
        vec2 buv=(uv-vec2(.236,.2455))/vec2(.528,.1155);
        if(uBooksReady>.5 && all(greaterThanEqual(buv,vec2(0.))) && all(lessThanEqual(buv,vec2(1.)))){
          vec4 books=texture(uBooks,buv);
          // A selected volume leaves an actual gap until it is returned.
          if(buv.x<uMissingSpine.x || buv.x>uMissingSpine.y)
            c=mix(c,books.rgb*vec3(.96,.93,.89),books.a);
        }
      }
    }
  }
  // Perspective-correct lamp sprite, situated in the left rear corner.
  // Keep the cutout fixed at its original orientation during a camera walk.
  // The shade and projected interaction region stay anchored to the same plane.
  if(uLampReady>.5){
    vec3 lampNormal=normalize(vec3(-LAMP_BASE.x,0.,1.25-LAMP_BASE.z));
    vec3 lampRight=vec3(lampNormal.z,0.,-lampNormal.x);
    float denom=dot(rd,lampNormal);
    if(denom<-.0001){
      float lampT=dot(LAMP_BASE-ro,lampNormal)/denom;
      vec3 h=ro+rd*lampT-LAMP_BASE;
      vec2 xy=vec2(dot(h,lampRight),h.y);
      if(lampT>0. && lampT<t && lampT<tvt){
        float halo=exp(-pow(xy.x/.40,2.)-pow((xy.y-1.77)/.29,2.));
        c+=uLampLevel*halo*vec3(.10,.046,.012);
        vec2 uv=vec2(xy.x/LAMP_SIZE.x+.5,1.-xy.y/LAMP_SIZE.y);
        if(all(greaterThanEqual(uv,vec2(0.))) && all(lessThanEqual(uv,vec2(1.)))){
          vec4 off=texture(uLampOff,uv),on=texture(uLampOn,uv);
          vec4 lamp=mix(off,on,uLampLevel);
          c=mix(c,lamp.rgb*mix(vec3(.92,.89,.85),vec3(1.02,1.,.96),uLampLevel),lamp.a);
        }
      }
    }
  }
  // A perspective-correct fixed furniture prop, nearer than the floor lamp.
  // The photo already has the chair's three-quarter angle. Keep it stationary
  // in the room, rather than rotating toward the moving viewer.
  if(uChairReady>.5){
    vec3 chairNormal=normalize(vec3(-CHAIR_BASE.x,0.,1.25-CHAIR_BASE.z));
    vec3 chairRight=vec3(chairNormal.z,0.,-chairNormal.x);
    float denom=dot(rd,chairNormal);
    if(denom<-.0001){
      float chairT=dot(CHAIR_BASE-ro,chairNormal)/denom;
      if(chairT>0. && chairT<t && chairT<tvt){
        vec3 h=ro+rd*chairT-CHAIR_BASE;
        vec2 xy=vec2(dot(h,chairRight),h.y);
        vec2 uv=vec2(xy.x/CHAIR_SIZE.x+.5,1.-xy.y/CHAIR_SIZE.y);
        if(all(greaterThanEqual(uv,vec2(0.))) && all(lessThanEqual(uv,vec2(1.)))){
          vec4 chair=texture(uChair,uv);
          float localWarm=uLampLevel*exp(-.50*dot(h+CHAIR_BASE-LAMP_BASE-vec3(0.,1.55,0.),h+CHAIR_BASE-LAMP_BASE-vec3(0.,1.55,0.)));
          vec3 color=chair.rgb*vec3(.93,.90,.86)*(1.+localWarm*vec3(.27,.17,.06));
          c=mix(c,color,chair.a);
        }
      }
    }
  }
  float vignette=1.-.12*dot(screen*.75,screen*.75);
  c*=vignette;
  outColor=vec4(clamp(c,0.,1.),1.);
}
`;
function shader(type,source){
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
  return s;
}
let program;
try{
  program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
} catch(e){console.error('Midnight Room:',e);return;}
gl.useProgram(program);
const verts=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,verts);
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
const a=gl.getAttribLocation(program,'aPosition');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
const uRes=gl.getUniformLocation(program,'uResolution'),uLook=gl.getUniformLocation(program,'uLook'),uCamera=gl.getUniformLocation(program,'uCamera');
const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
gl.uniform1i(gl.getUniformLocation(program,'uWallpaper'),0);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
// A second, local image texture keeps the portrait independent of wallpaper.
const artTexture=gl.createTexture();
gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,artTexture);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
gl.generateMipmap(gl.TEXTURE_2D);
gl.uniform1i(gl.getUniformLocation(program,'uArt'),1);
const uArtReady=gl.getUniformLocation(program,'uArtReady');
gl.uniform1f(uArtReady,0);
const uLampReady=gl.getUniformLocation(program,'uLampReady');
const uLampLevel=gl.getUniformLocation(program,'uLampLevel');
gl.uniform1f(uLampReady,0);gl.uniform1f(uLampLevel,0);
let lampTexturesLoaded=0,artLoaded=false;
function loadLampTexture(unit,uniformName,src){
  const tex=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.uniform1i(gl.getUniformLocation(program,uniformName),unit);
  const img=new Image();
  img.onload=()=>{
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.generateMipmap(gl.TEXTURE_2D);lampTexturesLoaded++;
    if(lampTexturesLoaded===2){gl.uniform1f(uLampReady,1.);if(loaded)draw();}
  };
  img.onerror=()=>console.error('Midnight Room: lamp texture unavailable',src);
  img.src=src;
}
loadLampTexture(2,'uLampOff','lamp-off.webp');
loadLampTexture(3,'uLampOn','lamp-on.webp');
// Dynamic canvas texture: identical perspective and screen bounds as the TV glass.
const tvTexture=gl.createTexture(), uTvOn=gl.getUniformLocation(program,'uTvOn');
gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tvTexture);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.uniform1i(gl.getUniformLocation(program,'uBroadcast'),5);gl.uniform1f(uTvOn,0);
let uploadedBroadcast=-1;
broadcast.onChange=()=>schedule();
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
let yaw=0,pitch=0,targetYaw=0,targetPitch=0,lastTime=0,raf=0,loaded=false,drag=null,dirty=true,lampLevel=lampWanted?1:0;
onLampChange=()=>{if(reduced.matches)lampLevel=lampWanted?1:0;schedule();};
let moonLevel=moonWanted?1:0;
onMoonChange=()=>{if(reduced.matches)moonLevel=moonWanted?1:0;schedule();};
let flowerLevel=flowerWanted?1:0;
onOrnamentChange=()=>{if(reduced.matches)flowerLevel=flowerWanted?1:0;schedule();};
// Project the world-space hit regions through exactly the same camera as
// the renderer. Transparent, accessible buttons track their objects.
const homeCamera=[0,1.57,1.25],artCenter=[-2.60,1.9175,-4.115],tvCenter=[0,1.9175,-4.065];
let camera=homeCamera.slice(),flight=null;
const cabinetBase=[2.60,.002,-3.76],cabinetWidth=1.203,cabinetHeight=2.75;
const cabinetCenter=[cabinetBase[0],cabinetBase[1]+cabinetHeight*(1-cabinetView.centerV),cabinetBase[2]];
let cabinetLoaded=false,booksLoaded=false;
function closeCabinet(){
  const r=room.getBoundingClientRect(),aspect=Math.max(.1,r.width/Math.max(1,r.height)),ty=clamp(.79/aspect,.36,.64);
  const distance=Math.max(cabinetHeight*cabinetView.span/(2*ty*.86),cabinetWidth/(2*ty*aspect*.83),1.25);
  return [cabinetCenter[0],cabinetCenter[1],Math.min(3.75,cabinetCenter[2]+distance)];
}
function aimAtCabinet(pos){
  const dx=cabinetCenter[0]-pos[0],dy=cabinetCenter[1]-pos[1],dz=cabinetCenter[2]-pos[2];
  return [Math.atan2(dx,-dz),Math.atan2(dy,Math.hypot(dx,dz))];
}
function inspectionCenter(key){
  const r=inspectRects[key];
  return [cabinetBase[0]+(r.x+r.w*.5-.5)*cabinetWidth,
          cabinetBase[1]+(1-r.y-r.h*.5)*cabinetHeight,cabinetBase[2]];
}
function closeInspection(key){
  const rect=inspectRects[key],center=inspectionCenter(key);
  const v=room.getBoundingClientRect(),aspect=Math.max(.1,v.width/Math.max(1,v.height));
  const ty=clamp(.79/aspect,.36,.64);
  // Fit the whole object and keep the genuine shelf around it in the frame.
  const distance=Math.max(rect.w*cabinetWidth/(2*ty*aspect*.76),
      rect.h*cabinetHeight/(2*ty*.72),key==='suitcase'?.145:.28);
  return [center[0],center[1],center[2]+distance];
}
function aimAtInspection(pos,key){
  const p=inspectionCenter(key),dx=p[0]-pos[0],dy=p[1]-pos[1],dz=p[2]-pos[2];
  return [Math.atan2(dx,-dz),Math.atan2(dy,Math.hypot(dx,dz))];
}
onInspectChange=key=>{
  if(!loaded||!cabinetLoaded||tvFocused||artFocused||bookReader.open||flight)return;
  cancelShelfGestures();setCabinetFocus(true);setInspection(key);drag=null;
  flight={kind:'inspect',key,approach:true,start:performance.now(),
          duration:key===null?1050:1250,position:camera.slice(),yaw,pitch};
  schedule();
};
onCabinetChange=()=>{
  if(!loaded||!cabinetLoaded||tvFocused||artFocused||bookReader.open||(flight&&!cabinetFocused))return;
  cancelShelfGestures();
  if(inspectTarget!==null){onInspectChange(null);return;}
  const approach=!cabinetFocused;setCabinetFocus(approach);drag=null;
  flight={kind:'cabinet',approach,start:performance.now(),duration:approach?1500:1300,position:camera.slice(),yaw,pitch};schedule();
};
onBookOpen=()=>{targetYaw=yaw;targetPitch=pitch;drag=null;};
onBookSelectionChanged=()=>{if(loaded)draw();};

const lampBase=[-3.34,.002,-3.54],lampWidth=.625,lampHeight=2.06;
const lampNorm=Math.hypot(-lampBase[0],homeCamera[2]-lampBase[2]);
const lampRight=[(homeCamera[2]-lampBase[2])/lampNorm,0,lampBase[0]/lampNorm];
function closeCamera(){
  const r=room.getBoundingClientRect(),aspect=Math.max(.1,r.width/Math.max(1,r.height));
  const ty=clamp(.79/aspect,.36,.64);
  // The frame remains comfortably inside the view, including on narrow phones.
  // Stop slightly to the right of center to leave the lamp out of its way.
  const distance=Math.max(1.651/(2*ty*.70),1.36/(2*ty*aspect*.74),1.65);
  return [artCenter[0]+.24,1.77,Math.min(1.0,artCenter[2]+distance)];
}
function closeTV(){
  const r=room.getBoundingClientRect(),aspect=Math.max(.1,r.width/Math.max(1,r.height));
  const ty=clamp(.79/aspect,.36,.64);
  const distance=Math.max(2.70/(2*ty*aspect*.88),1.535/(2*ty*.82),1.05);
  return [0,tvCenter[1],Math.min(3.72,tvCenter[2]+distance)];
}
function aimAtTV(pos){
  const dx=tvCenter[0]-pos[0],dy=tvCenter[1]-pos[1],dz=tvCenter[2]-pos[2];
  return [Math.atan2(dx,-dz),Math.atan2(dy,Math.hypot(dx,dz))];
}
function startTVFlight(){
  if(!loaded){resizeFallbackTV();return;}
  drag=null;
  flight={kind:'tv',approach:tvFocused,start:performance.now(),duration:tvFocused?2350:1550,
          position:camera.slice(),yaw,pitch};
  schedule();
}
onTvChange=startTVFlight;
function aimAtArt(pos){
  const dx=artCenter[0]-pos[0],dy=artCenter[1]-pos[1],dz=artCenter[2]-pos[2];
  return [Math.atan2(dx,-dz),Math.atan2(dy,Math.hypot(dx,dz))];
}
function startArtFlight(){
  if(!loaded||!artLoaded||tvFocused||cabinetFocused||flight?.kind==='tv')return;
  if(flight&&!artFocused)return; // already on our way back
  const approach=!artFocused;
  setArtFocus(approach);
  drag=null;
  flight={kind:'art',approach,start:performance.now(),duration:approach?1750:1550,
          position:camera.slice(),yaw,pitch};
  schedule();
}
onArtChange=startArtFlight;
function projectPoint(point,r){
  const v=point.map((val,i)=>val-camera[i]);
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const f=[sy*cp,sp,-cy*cp],right=[cy,0,sy],up=[-sy*sp,cp,cy*sp];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const depth=dot(v,f),aspect=r.width/r.height,ty=clamp(.79/aspect,.36,.64);
  if(depth<=0)return null;
  return [(dot(v,right)/depth/(ty*aspect)+1)*r.width*.5,
          (1-dot(v,up)/depth/ty)*r.height*.5];
}
function placeControl(button,points,r,ready){
  if(!ready){button.hidden=true;return;}
  const ps=points.map(p=>projectPoint(p,r));
  if(ps.some(p=>!p)){button.hidden=true;return;}
  const left=Math.min(...ps.map(p=>p[0])),right=Math.max(...ps.map(p=>p[0]));
  const top=Math.min(...ps.map(p=>p[1])),bottom=Math.max(...ps.map(p=>p[1]));
  if(right<0||left>r.width||bottom<0||top>r.height){button.hidden=true;return;}
  button.hidden=false;
  Object.assign(button.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px'});
  // Exact quadrilateral hit polygons prevent neighboring spines from overlapping at oblique angles.
  if(button.classList.contains('virtue-spine')||[moonButton,flowerButton,rabbitButton,horseButton,jarButton,suitcaseButton].includes(button)){
    const polygon=[ps[0],ps[1],ps[3],ps[2]].map(([x,y])=>`${x-left}px ${y-top}px`).join(',');
    button.style.clipPath='polygon('+polygon+')';
  }
}
function updateControls(){
  const r=room.getBoundingClientRect();
  if(!r.width||!r.height)return;
  const artCorners=[];
  for(const x of [-2.60-.68,-2.60+.68])for(const y of [1.9175-.8255,1.9175+.8255])artCorners.push([x,y,-4.115]);
  placeControl(artButton,artCorners,r,artLoaded&&!tvFocused&&flight?.kind!=='tv');
  const tvCorners=[];
  for(const x of [-1.35,1.35])for(const y of [1.15,2.685])tvCorners.push([x,y,-4.065]);
  placeControl(tvButton,tvCorners,r,!artFocused&&(!flight||flight.kind==='tv'));
  const shadeCorners=[];
  for(const x of [-lampWidth*.5,lampWidth*.5])for(const y of [lampHeight*.715,lampHeight]){
    shadeCorners.push([lampBase[0]+lampRight[0]*x,lampBase[1]+y,lampBase[2]+lampRight[2]*x]);
  }
  placeControl(lampButton,shadeCorners,r,lampTexturesLoaded===2&&!artFocused&&!tvFocused&&!flight&&!cabinetFocused);
  if(catLoaded&&!artFocused&&!tvFocused&&!flight&&!cabinetFocused&&!bookReader.open){
    const world=(u,v)=>[chairBase[0]+chairRight[0]*(u-.5)*chairWidth,chairBase[1]+(1-v)*chairHeight,chairBase[2]+chairRight[2]*(u-.5)*chairWidth];
    placeCatPolygon(catOutline.map(([u,v])=>projectPoint(world(u,v),r)),r);
  }else catVisible(false);
  const cabinetPoint=(u,v)=>[cabinetBase[0]+(u-.5)*cabinetWidth,cabinetBase[1]+(1-v)*cabinetHeight,cabinetBase[2]];
  const corners=(u0,v0,u1,v1)=>[cabinetPoint(u0,v0),cabinetPoint(u1,v0),cabinetPoint(u0,v1),cabinetPoint(u1,v1)];
  const shelfReady=cabinetLoaded&&!artFocused&&!tvFocused&&!flight;
  placeControl(cabinetButton,corners(0,0,1,1),r,shelfReady);
  placeControl(moonButton,corners(moonRect.x,moonRect.y,moonRect.x+moonRect.w,moonRect.y+moonRect.h),r,shelfReady&&moonLoaded);
  placeControl(flowerButton,corners(flowerRect.x,flowerRect.y,flowerRect.x+flowerRect.w,flowerRect.y+flowerRect.h),r,shelfReady&&flowerLoaded);
  placeControl(rabbitButton,corners(rabbitRect.x,rabbitRect.y-.025,rabbitRect.x+rabbitRect.w,rabbitRect.y+rabbitRect.h),r,shelfReady&&rabbitLoaded);
  placeControl(horseButton,corners(.470,.375,.721,.491),r,shelfReady&&horseFramesReady);
  placeControl(jarButton,corners(jarRect.x+.018,jarRect.y+jarRect.h*.18,jarRect.x+jarRect.w-.018,jarRect.y+jarRect.h),r,shelfReady&&jarLoaded);
  placeControl(memoryButton,corners(.660,.526,.837,.629),r,shelfReady&&memoryReady);
  placeControl(suitcaseButton,corners(suitcaseRect.x+suitcaseRect.w*.10,suitcaseRect.y,suitcaseRect.x+suitcaseRect.w*.90,suitcaseRect.y+suitcaseRect.h),r,shelfReady&&suitcaseLoaded);
  positionJarNote(shelfReady?projectPoint(cabinetPoint(jarRect.x+jarRect.w*.85,jarRect.y+jarRect.h*.376),r):null,r);
  bookButtons.forEach((button,i)=>placeControl(button,corners(shelf.x+shelf.w*spineEdges[i],shelf.y,shelf.x+shelf.w*spineEdges[i+1],shelf.y+shelf.h),r,shelfReady&&booksLoaded));
}
for(const button of [artButton,lampButton,catButton,tvButton,cabinetButton,moonButton,flowerButton,rabbitButton,horseButton,jarButton,memoryButton,suitcaseButton,...bookButtons]){
  button.addEventListener('pointerenter',()=>{if(inspectTarget===null&&!artFocused&&!tvFocused&&!flight){targetYaw=yaw;targetPitch=pitch;}});
}

function size(){
  const r=room.getBoundingClientRect();
  // Bound pixel cost on high-DPI phones and large Wix embeds.
  const scale=Math.min(devicePixelRatio||1,1.6,1800/Math.max(r.width,r.height,1));
  const w=Math.max(1,Math.round(r.width*scale)),h=Math.max(1,Math.round(r.height*scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;dirty=true;}
  gl.viewport(0,0,w,h);
}
function draw(){
  size();gl.uniform2f(uMissingSpine,removedSpine===null?-2:spineEdges[removedSpine],removedSpine===null?-1:spineEdges[removedSpine+1]);gl.uniform2f(uRes,canvas.width,canvas.height);gl.uniform2f(uLook,yaw,pitch);gl.uniform3fv(uCamera,camera);gl.uniform1f(uLampLevel,lampLevel);
  gl.uniform1f(uMoonLevel,moonLevel);
  const dustAge=moonDustStarted<0?-1:(performance.now()-moonDustStarted)/1000;
  gl.uniform1f(uMoonDust,dustAge<0||dustAge>=5.6?-1:(reduced.matches?1.0:dustAge));
  gl.uniform1f(uMoonShake,!reduced.matches&&dustAge>0&&dustAge<.92?dustAge:0);
  const now=performance.now(),flowerAge=flowerStarted<0?-1:(now-flowerStarted)/1000;
  const rabbitAge=rabbitStarted<0?-1:(now-rabbitStarted)/1000;
  gl.uniform1f(uSuitcaseTime,reduced.matches?-1:now/1000);
  gl.uniform1f(uFlowerLevel,flowerLevel);
  gl.uniform1f(uFlowerAge,flowerStarted<0||reduced.matches?3:Math.min(flowerAge,3));
  const flowerPatternAge=flowerPatternStarted<0?-1:(now-flowerPatternStarted)/1000;
  const flowerDustAge=flowerDustStarted<0?-1:(now-flowerDustStarted)/1000;
  gl.uniform1f(uFlowerPatternTime,reduced.matches||flowerPatternAge<0||flowerPatternAge>=FLOWER_PATTERN_MS/1000?-1:flowerPatternAge);
  gl.uniform1f(uFlowerPattern,Math.max(0,flowerPattern));
  gl.uniform1f(uFlowerDust,reduced.matches||flowerDustAge<0||flowerDustAge>=FLOWER_RAIN_MS/1000?-1:flowerDustAge);
  gl.uniform1f(uFlowerSeed,flowerDustSeed);
  gl.uniform1f(uRabbitHop,reduced.matches?0:rabbitLift(rabbitAge));
  gl.uniform1f(uRabbitAge,rabbitAge>=0&&rabbitAge<.85?rabbitAge:-1);
  if(horseRevision>0 && uploadedHorseRevision!==horseRevision){
    gl.activeTexture(gl.TEXTURE11);gl.bindTexture(gl.TEXTURE_2D,horseTexture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,horseSprite);
    gl.uniform1f(uHorseReady,1);uploadedHorseRevision=horseRevision;
  }
  if(jarRevision>0 && uploadedJarRevision!==jarRevision){
    gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,jarTexture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,jarSprite);
    gl.uniform1f(uPeppermintReady,1);uploadedJarRevision=jarRevision;
  }
  if(memoryRevision>0 && uploadedMemoryRevision!==memoryRevision){
    gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,memoryTexture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,memoryFrame);
    gl.uniform1f(uMemoryFrameReady,1);uploadedMemoryRevision=memoryRevision;
  }
  gl.uniform1f(uTvOn,tvWanted?1:0);
  if(tvWanted&&uploadedBroadcast!==broadcast.revision){
    gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tvTexture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,broadcast.screen);
    uploadedBroadcast=broadcast.revision;
  }
  gl.drawArrays(gl.TRIANGLES,0,3);dirty=false;updateControls();
}
function frame(time){
  raf=0;if(!loaded)return;
  const dt=lastTime?Math.min((time-lastTime)/1000,.06):.016;lastTime=time;
  let cameraMoving=false;
  if(flight){
    const progress=reduced.matches?1:clamp((time-flight.start)/flight.duration,0,1);
    const travel=smooth(progress);
    const end=flight.kind==='inspect'?(flight.key===null?closeCabinet():closeInspection(flight.key)):
      flight.approach?(flight.kind==='tv'?closeTV():flight.kind==='cabinet'?closeCabinet():closeCamera()):homeCamera;
    camera=flight.position.map((value,i)=>mix(value,end[i],travel));
    if(flight.approach){
      // Turn toward the artwork first, then actually move toward it in the 3D room.
      const aim=flight.kind==='inspect'?(flight.key===null?aimAtCabinet(camera):aimAtInspection(camera,flight.key)):
        flight.kind==='tv'?aimAtTV(camera):flight.kind==='cabinet'?aimAtCabinet(camera):aimAtArt(camera),turn=smooth(clamp(progress/.50,0,1));
      yaw=mix(flight.yaw,aim[0],turn);pitch=mix(flight.pitch,aim[1],turn);
    }else{
      yaw=mix(flight.yaw,0,travel);pitch=mix(flight.pitch,0,travel);
    }
    targetYaw=yaw;targetPitch=pitch;
    if(progress===1){flight=null;}else cameraMoving=true;
  }else if(tvFocused){
    camera=closeTV();[yaw,pitch]=aimAtTV(camera);targetYaw=yaw;targetPitch=pitch;
  }else if(inspectTarget!==null){
    // Stay at the same inspection distance and rotate only the viewer's gaze.
    camera=closeInspection(inspectTarget);
    const limits=inspectionLookLimits();
    targetYaw=clamp(targetYaw,-limits.yaw,limits.yaw);targetPitch=clamp(targetPitch,-limits.pitch,limits.pitch);
    const ease=reduced.matches?1:1-Math.exp(-dt*10);
    yaw+=(targetYaw-yaw)*ease;pitch+=(targetPitch-pitch)*ease;
    cameraMoving=Math.abs(targetYaw-yaw)+Math.abs(targetPitch-pitch)>.00012;
    if(!cameraMoving){yaw=targetYaw;pitch=targetPitch;}
  }else if(cabinetFocused){
    camera=closeCabinet();[yaw,pitch]=aimAtCabinet(camera);targetYaw=yaw;targetPitch=pitch;
  }else if(artFocused){
    // Maintain an uncropped close-up after a viewport resize.
    camera=closeCamera();[yaw,pitch]=aimAtArt(camera);
    targetYaw=yaw;targetPitch=pitch;
  }else{
    const ease=reduced.matches?1:1-Math.exp(-dt*9);
    yaw+=(targetYaw-yaw)*ease;pitch+=(targetPitch-pitch)*ease;
    cameraMoving=Math.abs(targetYaw-yaw)+Math.abs(targetPitch-pitch)>.00015;
    if(!cameraMoving){yaw=targetYaw;pitch=targetPitch;}
  }
  const lightTarget=lampWanted?1:0;
  lampLevel+=(lightTarget-lampLevel)*(reduced.matches?1:1-Math.exp(-dt*14));
  const lightMoving=Math.abs(lightTarget-lampLevel)>.001;
  if(!lightMoving)lampLevel=lightTarget;
  const moonTarget=moonWanted?1:0;
  moonLevel+=(moonTarget-moonLevel)*(reduced.matches?1:1-Math.exp(-dt*4.5));
  const moonMoving=Math.abs(moonTarget-moonLevel)>.001;
  if(!moonMoving)moonLevel=moonTarget;
  const dusting=moonDustStarted>=0&&time-moonDustStarted<5600;
  const flowerTarget=flowerWanted?1:0;
  flowerLevel+=(flowerTarget-flowerLevel)*(reduced.matches?1:1-Math.exp(-dt*3.4));
  const flowerMoving=Math.abs(flowerTarget-flowerLevel)>.001;
  if(!flowerMoving)flowerLevel=flowerTarget;
  const sunRising=!reduced.matches&&flowerStarted>=0&&time-flowerStarted<3000;
  const flowerShower=!reduced.matches&&flowerDustStarted>=0&&time-flowerDustStarted<FLOWER_RAIN_MS;
  const flowerPatternMoving=!reduced.matches&&flowerPatternStarted>=0&&time-flowerPatternStarted<FLOWER_PATTERN_MS;
  const rabbitHopping=rabbitStarted>=0&&time-rabbitStarted<850;
  const moving=cameraMoving||lightMoving||moonMoving||dusting||flowerMoving||sunRising||flowerShower||flowerPatternMoving||rabbitHopping;
  draw();if(moving)raf=requestAnimationFrame(frame);else lastTime=0;
}
function schedule(){if(loaded&&!raf)raf=requestAnimationFrame(frame);}
// A close-up uses a smaller range tied to the field of view; even portrait
// phones can look around without moving the entire inspected object offscreen.
function inspectionLookLimits(){
  const r=room.getBoundingClientRect(),aspect=Math.max(.1,r.width/Math.max(1,r.height));
  const ty=clamp(.79/aspect,.36,.64);
  return {yaw:Math.min(.30,Math.atan(ty*aspect*.43)),pitch:Math.min(.19,Math.atan(ty*.34))};
}
function canLook(){
  return !bookReader.open&&!artFocused&&!tvFocused&&!flight&&(!cabinetFocused||inspectTarget!==null);
}
function setLook(x,y){
  if(!canLook())return;
  const limit=inspectTarget!==null?inspectionLookLimits():{yaw:.37,pitch:.22};
  targetYaw=clamp(x,-limit.yaw,limit.yaw);targetPitch=clamp(y,-limit.pitch,limit.pitch);schedule();
}
function center(){setLook(0,0);}
let suppressInspectClickUntil=0;
room.addEventListener('click',e=>{
  if(inspectTarget!==null&&performance.now()<suppressInspectClickUntil){
    e.preventDefault();e.stopImmediatePropagation();
  }
},true);
room.addEventListener('pointermove',e=>{
  if(!canLook()||(inspectTarget===null&&e.target.closest?.('.scene-control')))return;
  const r=room.getBoundingClientRect();
  if(!r.width||!r.height)return;
  if(e.pointerType==='touch'||drag){
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(drag.pending){
      if(Math.hypot(dx,dy)<8)return; // A tap still reaches the shelf button.
      drag.pending=false;cancelShelfGestures();room.setPointerCapture(e.pointerId);
    }
    const limit=inspectTarget!==null?inspectionLookLimits():null;
    if(limit){
      suppressInspectClickUntil=performance.now()+400;
      setLook(drag.yaw-dx*limit.yaw*2/Math.max(1,r.width*.65),
              drag.pitch+dy*limit.pitch*2/Math.max(1,r.height*.65));
    }else setLook(drag.yaw-dx*.0023,drag.pitch+dy*.0023);
  }else if(!e.buttons&&!reduced.matches){
    const limit=inspectTarget!==null?inspectionLookLimits():{yaw:.37,pitch:.22};
    setLook(((e.clientX-r.left)/r.width*2-1)*limit.yaw,(1-(e.clientY-r.top)/r.height*2)*limit.pitch);
  }
});
room.addEventListener('pointerdown',e=>{
  if(!canLook())return;
  const inspecting=inspectTarget!==null;
  if(!inspecting&&e.target.closest?.('.scene-control'))return;
  // Stop easing at the exact projected hit position when the user presses.
  if(inspecting){targetYaw=yaw;targetPitch=pitch;suppressInspectClickUntil=0;}
  if(e.pointerType==='touch'||e.pointerType==='pen'){
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:targetYaw,pitch:targetPitch,pending:inspecting};
    if(!inspecting)room.setPointerCapture(e.pointerId);
  }
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])room.addEventListener(type,()=>{
  if(drag&&inspectTarget!==null&&!drag.pending)suppressInspectClickUntil=performance.now()+400;
  drag=null;
});
room.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!drag&&canLook())center();});
room.addEventListener('keydown',e=>{
  if(!canLook())return;
  const step=inspectTarget!==null ? .045 : .09;
  switch(e.key){
    case 'ArrowLeft':setLook(targetYaw-step,targetPitch);break;
    case 'ArrowRight':setLook(targetYaw+step,targetPitch);break;
    case 'ArrowUp':setLook(targetYaw,targetPitch+step);break;
    case 'ArrowDown':setLook(targetYaw,targetPitch-step);break;
    case 'Home':case 'Escape':if(inspectTarget!==null)return;center();break;
    default:return;
  }
  e.preventDefault();
});
new ResizeObserver(()=>{dirty=true;schedule();}).observe(room);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();room.classList.remove('ready');loaded=false;flight=null;setArtFocus(false);setCabinetFocus(false);setInspection(null);
  onInspectChange=key=>{cancelShelfGestures();if(key!==null)setCabinetFocus(true);setInspection(key);resizeFallbackBooks();};
  onCabinetChange=()=>{cancelShelfGestures();if(inspectTarget!==null){onInspectChange(null);return;}setCabinetFocus(!cabinetFocused);resizeFallbackBooks();};resizeFallbackBooks();onTvChange=resizeFallbackTV;resizeFallbackTV();onArtChange=()=>{resizeFallbackApproach();setArtFocus(!artFocused);resizeFallbackBooks();};});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
const image=new Image();
image.onload=()=>{
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.generateMipmap(gl.TEXTURE_2D);
  loaded=true;lampLevel=lampWanted?1:0;moonLevel=moonWanted?1:0;flowerLevel=flowerWanted?1:0;draw();room.classList.add('ready');if(tvFocused)startTVFlight();else if(cabinetFocused||artFocused||moonDustStarted>=0||flowerStarted>=0||rabbitStarted>=0)schedule();
};
image.onerror=()=>console.error('Midnight Room: wallpaper unavailable');
image.src='royal-damask.webp';
const artImage=new Image();
artImage.onload=()=>{
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,artTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,artImage);
  gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1f(uArtReady,1.);artLoaded=true;
  if(loaded)draw();
};
artImage.onerror=()=>console.error('Midnight Room: framed art unavailable');
artImage.src='framed-wonderland-detail.webp';
// Cabinet texture uses its own texture unit to preserve the other interactive objects.
const cabinetTexture=gl.createTexture(),uCabinetReady=gl.getUniformLocation(program,'uCabinetReady');
gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,cabinetTexture);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
gl.generateMipmap(gl.TEXTURE_2D);
gl.uniform1i(gl.getUniformLocation(program,'uCabinet'),4);gl.uniform1f(uCabinetReady,0);
const cabinetImage=new Image();
cabinetImage.onload=()=>{
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,cabinetTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cabinetImage);
  gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1f(uCabinetReady,1.);cabinetLoaded=true;
  if(loaded)draw();
};
cabinetImage.onerror=()=>console.error('Midnight Room: cabinet unavailable');
cabinetImage.src='display-cabinet.webp';
const booksTexture=gl.createTexture(),uBooksReady=gl.getUniformLocation(program,'uBooksReady'),uMissingSpine=gl.getUniformLocation(program,'uMissingSpine');
gl.uniform2f(uMissingSpine,-2,-1);
gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,booksTexture);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
gl.generateMipmap(gl.TEXTURE_2D);
gl.uniform1i(gl.getUniformLocation(program,'uBooks'),6);gl.uniform1f(uBooksReady,0);
const booksImage=new Image();
booksImage.onload=()=>{
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,booksTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,booksImage);
  gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1f(uBooksReady,1.);booksLoaded=true;
  if(loaded)draw();
};
booksImage.onerror=()=>console.error('Midnight Room: virtue books unavailable');
booksImage.src='virtue-books.webp';
// Local original lamp image, on its own texture unit; all other decor unchanged.
const moonTexture=gl.createTexture(),uMoonReady=gl.getUniformLocation(program,'uMoonReady'),
      uMoonLevel=gl.getUniformLocation(program,'uMoonLevel'),
      uMoonDust=gl.getUniformLocation(program,'uMoonDust'),uMoonShake=gl.getUniformLocation(program,'uMoonShake');
gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,moonTexture);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
gl.generateMipmap(gl.TEXTURE_2D);
gl.uniform1i(gl.getUniformLocation(program,'uMoon'),7);
gl.uniform1f(uMoonReady,0);gl.uniform1f(uMoonLevel,0);gl.uniform1f(uMoonDust,-1);gl.uniform1f(uMoonShake,0);
const moonImage=new Image();
moonImage.onload=()=>{
  gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,moonTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,moonImage);
  gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1f(uMoonReady,1.);moonLoaded=true;
  if(loaded)draw();
};
moonImage.onerror=()=>console.error('Midnight Room: moon lamp unavailable');
moonImage.src='moon-lamp.webp';
const uFlowerLevel=gl.getUniformLocation(program,'uFlowerLevel'),uFlowerAge=gl.getUniformLocation(program,'uFlowerAge'),
      uFlowerDust=gl.getUniformLocation(program,'uFlowerDust'),uFlowerPatternTime=gl.getUniformLocation(program,'uFlowerPatternTime'),uFlowerPattern=gl.getUniformLocation(program,'uFlowerPattern'),uFlowerSeed=gl.getUniformLocation(program,'uFlowerSeed'),
      uRabbitHop=gl.getUniformLocation(program,'uRabbitHop'),uRabbitAge=gl.getUniformLocation(program,'uRabbitAge');
function loadShelfOrnament(unit,name,src,onReady){
  const tex=gl.createTexture(),ready=gl.getUniformLocation(program,name+'Ready');
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(gl.getUniformLocation(program,name),unit);gl.uniform1f(ready,0);
  const img=new Image();
  img.onload=()=>{
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1f(ready,1);
    onReady();if(loaded)draw();
  };
  img.onerror=()=>console.error('Midnight Room: '+src+' unavailable');
  img.src=src;
}
const uSuitcaseTime=gl.getUniformLocation(program,'uSuitcaseTime');
gl.uniform1f(uSuitcaseTime,reduced.matches?-1:0);
loadShelfOrnament(14,'uSuitcase','papa-rick-suitcase.webp',()=>{suitcaseLoaded=true;});
// Throttle the room when still: small photos need fewer refreshes at a
// distance, while the close-up has almost video-like cadence. Hidden
// tabs, TV/book views and reduced-motion preferences stay idle.
function suitcaseClock(){
  if(suitcaseLoaded&&loaded&&!suitcaseButton.hidden&&!document.hidden&&
     !reduced.matches&&!tvFocused&&!artFocused&&!bookReader.open)schedule();
  setTimeout(suitcaseClock,cabinetFocused?42:125);
}
setTimeout(suitcaseClock,125);
reduced.addEventListener?.('change',()=>schedule());
loadShelfOrnament(13,'uChair','cozy-chair-tabby.webp',()=>{catLoaded=true;});
loadShelfOrnament(8,'uFlower','shelf-sunflower.webp',()=>{flowerLoaded=true;});
loadShelfOrnament(9,'uRabbit','shelf-rabbit.webp',()=>{rabbitLoaded=true;});
const horseTexture=gl.createTexture(),uHorseReady=gl.getUniformLocation(program,'uHorseReady');
let uploadedHorseRevision=-1;
gl.activeTexture(gl.TEXTURE11);gl.bindTexture(gl.TEXTURE_2D,horseTexture);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
gl.uniform1i(gl.getUniformLocation(program,'uHorse'),11);gl.uniform1f(uHorseReady,0);
onHorseChange=()=>schedule();
const jarTexture=gl.createTexture(),uPeppermintReady=gl.getUniformLocation(program,'uPeppermintReady');
let uploadedJarRevision=-1;
gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,jarTexture);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
gl.uniform1i(gl.getUniformLocation(program,'uPeppermint'),12);gl.uniform1f(uPeppermintReady,0);
onJarChange=()=>schedule();
// Re-upload only when the picture changes, rather than continuously rendering
// the entire room during each four-second still.
const memoryTexture=gl.createTexture(),uMemoryFrameReady=gl.getUniformLocation(program,'uMemoryFrameReady');
let uploadedMemoryRevision=-1;
gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,memoryTexture);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
gl.uniform1i(gl.getUniformLocation(program,'uMemoryFrame'),10);gl.uniform1f(uMemoryFrameReady,0);
onMemoryChange=()=>schedule();
})();
