/* One hinged hardcover, shared by the nine shelf books. A selected spine is
   replaced with this 3D object until the book is closed and put back. */
(()=>{
'use strict';
const dialog=document.getElementById('virtue-reader');
const carrier=dialog.querySelector('.book-carrier');
const solid=dialog.querySelector('.hardback');
const cover=dialog.querySelector('.cover-hinge');
const leaf=dialog.querySelector('.title-leaf');
const shade=dialog.querySelector('.reader-shade');
const spread=dialog.querySelector('.open-spread-material');
const edgePrev=document.getElementById('virtue-edge-prev');
const edgeNext=document.getElementById('virtue-edge-next');
const front=dialog.querySelector('.cover-face');
const titlePage=dialog.querySelector('.title-page');
const verso=dialog.querySelector('.verso-page');
const next=document.getElementById('virtue-next');
const prev=document.getElementById('virtue-prev');
const close=document.getElementById('virtue-close');
// Three atlas images contain real photographed-style front-board art instead of CSS text.
const coverFiles=['virtue-covers-1.webp','virtue-covers-2.webp','virtue-covers-3.webp'];
const volumeNames=['Love','Joy','Peace','Patience','Kindness','Goodness','Faithfulness','Gentleness','Self Control'];
// The completed books have independent full-resolution artwork. Other
// volumes retain their original atlas covers until their art is finished.
const illustratedCovers={
  Love:{src:'virtue-love-cover.webp',ratio:1122/1402},
  Joy:{src:'virtue-joy-cover.webp',ratio:1122/1402}
};
const preloads=new Map([...coverFiles,...Object.values(illustratedCovers).map(c=>c.src),'virtue-open-paper.webp','virtue-books.webp'].map(src=>{const image=new Image();image.src=src;return [src,image];}));
const edgePreload=new Image();edgePreload.src='virtue-page-edges.webp';
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
let active=null,stage='shelf',width=340,height=493,depth=92,board=3,openScale=1;
let frozen=false;
// All three axes must scale together: scaling only X/Y leaves a full-size
// depth at shelf size, making the red binding appear to smear in perspective.
const transform=(x,y,scale)=>`translate3d(${x}px,${y}px,0) scale3d(${scale},${scale},${scale})`;
const closedAngle='rotateX(-1.8deg) rotateY(-2.5deg)';
const openAngle='rotateX(0deg) rotateY(0deg)';
const spineAngle='rotateX(0deg) rotateY(90deg)';
const hingeClosed=()=>`translateZ(${depth/2}px) rotateY(0deg)`;
const hingeOpen=()=>`translateZ(${-depth/2}px) rotateY(-180deg)`;
const leafClosed=()=>`translateZ(${depth/2-board-1}px) rotateY(0deg)`;
const leafOpen=()=>`translateZ(${depth/2-board-1}px) rotateY(-180deg)`;
function setStage(value){
  stage=value;dialog.dataset.stage=value;
  // Keep the hardcover out of sight throughout reading and page turns.
  // Restore it only when the book is actually being closed.
  if(value==='title'||value==='story'||value==='turning')dialog.dataset.pagesOnly='true';
  else if(value!=='returning')dialog.dataset.pagesOnly='false';
  const steady=['cover','title','story'].includes(value);
  front.tabIndex=value==='cover'?0:-1;
  titlePage.tabIndex=value==='title'?0:-1;
  verso.tabIndex=value==='story'?0:-1;
  close.disabled=!steady;next.disabled=!steady;prev.disabled=!steady;
  prev.hidden=value==='cover'||!steady;
  edgePrev.hidden=value!=='title'&&value!=='story';
  edgeNext.hidden=value!=='title';
  next.hidden=value==='story'||!steady;
  next.textContent=value==='cover'?'Open cover ›':'Turn page ›';
  next.setAttribute('aria-label',value==='cover'?'Open cover':'Turn title page');
  prev.setAttribute('aria-label',value==='title'?'Close front cover':'Turn back to title page');
}
function view(){
  const r=dialog.getBoundingClientRect();
  return {width:r.width||window.innerWidth,height:r.height||window.innerHeight,left:r.left||0,top:r.top||0};
}
function coverSource(book){
  return illustratedCovers[book.title]?.src??coverFiles[Math.floor(Math.max(0,volumeNames.indexOf(book.title))/3)];
}
async function prepareCover(book){
  // Do not show a plain colored front while the detailed art is decoding.
  const image=preloads.get(coverSource(book));
  if(!image||typeof image.decode!=='function')return;
  await image.decode().catch(()=>{});
}
function dimensions(){
  const v=view();
  // Finished illustrated covers keep their native aspect ratio, without
  // stretching or cropping the artwork. Atlas volumes retain their old shape.
  const illustrated=illustratedCovers[active.title],ratio=illustrated?.ratio??.69;
  height=Math.max(100,Math.min(v.height*.77,v.width*.85/ratio,720));
  width=height*ratio;
  board=Math.max(2,Math.min(6,width*.009));
  depth=height*(active.right-active.left)*2;
  openScale=Math.min(1,v.width*.89/(width*2));
  const titleScale=active.title.length>10?.105:active.title.length>8?.122:.153;
  carrier.style.setProperty('--w',width+'px');
  carrier.style.setProperty('--h',height+'px');
  carrier.style.setProperty('--d',depth+'px');
  carrier.style.setProperty('--board',board+'px');
  carrier.style.setProperty('--title-size',width*titleScale+'px');
  const frac=active.right-active.left;
  carrier.style.setProperty('--spine-size',100/frac+'%');
  carrier.style.setProperty('--spine-position',100*active.left/(1-frac)+'%');
  const coverIndex=Math.max(0,volumeNames.indexOf(active.title));
  carrier.style.setProperty('--cover-art',`url("${coverSource(active)}")`);
  carrier.style.setProperty('--cover-size',illustrated?'100% 100%':'300% 100%');
  carrier.style.setProperty('--cover-position',illustrated?'50%':(coverIndex%3)*50+'%');
  carrier.style.setProperty('--cloth',active.color);
  carrier.style.setProperty('--ink',active.color);
}
function shelfPosition(){
  const r=active.source.getBoundingClientRect(),v=view();
  return {x:r.left+r.width/2-v.left-v.width/2,
          y:r.top+r.height/2-v.top-v.height*.48,
          scale:Math.max(.014,r.height/height)};
}
function coverPosition(){return transform(0,0,1);}
// Build one matched, rigid pull/turn path in both directions. First move
// just clear of the shelf while the spine faces forward; only then rotate
// the entire book and approach the viewer. Each keyframe uses uniform XYZ
// scale, preserving the ratio of the spine, hardcover, and paper depth.
function shelfFlight(point,reverse=false){
  const start=transform(point.x,point.y,point.scale);
  const pull=transform(point.x*.92,point.y*.96,Math.min(1,point.scale*1.32));
  const near=transform(point.x*.39,point.y*.42,Math.min(1,Math.max(point.scale*2.1,.38)));
  const positions=[start,pull,near,coverPosition()];
  const angles=[spineAngle,spineAngle,'rotateX(-2.5deg) rotateY(38deg)',closedAngle];
  const offsets=[0,.25,.67,1];
  const frames=values=>values.map((value,i)=>({transform:value,offset:offsets[i]}));
  if(!reverse)return {carrier:frames(positions),solid:frames(angles)};
  const backwards=values=>frames(values).reverse().map(frame=>({...frame,offset:1-frame.offset}));
  return {carrier:backwards(positions),solid:backwards(angles)};
}
function spreadPosition(){return transform(width*openScale/2,0,openScale);}
function animate(el,keyframes,duration,easing='cubic-bezier(.2,.65,.2,1)'){
  const end=keyframes[keyframes.length-1];
  if(reduced.matches||!el.animate){Object.assign(el.style,end);return Promise.resolve();}
  const animation=el.animate(keyframes,{duration,easing,fill:'both'});
  return animation.finished.catch(()=>{}).then(()=>{Object.assign(el.style,end);animation.cancel();});
}
function motion(el,transforms,duration,easing){
  return animate(el,transforms.map(t=>({transform:t})),duration,easing);
}
function markFace(){
  front.setAttribute('aria-hidden',stage==='cover'?'false':'true');
  titlePage.setAttribute('aria-hidden',stage==='title'?'false':'true');
  verso.setAttribute('aria-hidden',stage==='story'?'false':'true');
}
function finish(value,focus){
  frozen=false;setStage(value);markFace();
  // On a viewport change, preserve the selected book and current page.
  layout();
  if(focus)focus.focus({preventScroll:true});
}
function layout(){
  if(!active||frozen)return;
  dimensions();
  carrier.style.transform=stage==='cover'?coverPosition():spreadPosition();
  solid.style.transform=stage==='cover'?closedAngle:openAngle;
  cover.style.transform=stage==='cover'?hingeClosed():hingeOpen();
  leaf.style.transform=stage==='story'?leafOpen():leafClosed();
  spread.style.opacity=stage==='cover'?'0':'1';
}
async function take(book){
  if(active||dialog.open)return;
  active=book;frozen=true;
  await prepareCover(book);
  for(const t of dialog.querySelectorAll('[data-book-title]'))t.textContent=book.title;
  setStage('extracting');markFace();
  dialog.showModal();dimensions();
  const start=shelfPosition();
  const flight=shelfFlight(start);
  carrier.style.transform=transform(start.x,start.y,start.scale);
  solid.style.transform=spineAngle;
  cover.style.transform=hingeClosed();leaf.style.transform=leafClosed();shade.style.opacity='0';spread.style.opacity='0';
  book.onRemove();
  await Promise.all([
    animate(carrier,flight.carrier,1250,'cubic-bezier(.4,.04,.24,1)'),
    animate(solid,flight.solid,1250,'cubic-bezier(.4,.04,.24,1)'),
    animate(shade,[{opacity:0},{opacity:0,offset:.19},{opacity:.87}],1250)
  ]);
  finish('cover',front);
}
async function openCover(){
  if(frozen||stage!=='cover')return;
  frozen=true;setStage('opening');markFace();
  await Promise.all([
    motion(carrier,[coverPosition(),spreadPosition()],880),
    motion(solid,[closedAngle,openAngle],880),
    motion(cover,[hingeClosed(),`translateZ(${depth/2-board-1}px) rotateY(-88deg)`,hingeOpen()],880,'cubic-bezier(.28,.06,.23,1)'),
    animate(spread,[{opacity:0},{opacity:0,offset:.72},{opacity:1}],880,'linear')
  ]);
  finish('title',titlePage);
}
async function turn(forward){
  if(frozen||stage!==(forward?'title':'story'))return;
  frozen=true;setStage('turning');markFace();
  const mid=`translateZ(${depth/2-board-1}px) rotateY(-90deg)`;
  await motion(leaf,forward?[leafClosed(),mid,leafOpen()]:[leafOpen(),mid,leafClosed()],760,'cubic-bezier(.3,.05,.25,1)');
  finish(forward?'story':'title',forward?prev:titlePage);
}
async function shutCover(){
  if(frozen||stage!=='title')return;
  frozen=true;setStage('opening');markFace();
  await Promise.all([
    motion(carrier,[spreadPosition(),coverPosition()],720),
    motion(solid,[openAngle,closedAngle],720),
    motion(cover,[hingeOpen(),`translateZ(${depth/2-board-1}px) rotateY(-92deg)`,hingeClosed()],720),
    animate(spread,[{opacity:1},{opacity:0,offset:.30},{opacity:0}],720,'linear')
  ]);
  finish('cover',front);
}
async function returnBook(){
  if(!active||frozen)return;
  frozen=true;
  const was=stage;setStage('returning');markFace();
  if(was==='story')await motion(leaf,[leafOpen(),leafClosed()],400);
  if(was==='title'||was==='story'){
    dialog.dataset.pagesOnly='false';
    await Promise.all([
      motion(cover,[hingeOpen(),`translateZ(${depth/2-board-1}px) rotateY(-92deg)`,hingeClosed()],650),
      motion(carrier,[spreadPosition(),coverPosition()],650),
      motion(solid,[openAngle,closedAngle],650),
      animate(spread,[{opacity:1},{opacity:0,offset:.30},{opacity:0}],650,'linear')
    ]);
  }
  const flight=shelfFlight(shelfPosition(),true);
  await Promise.all([
    animate(carrier,flight.carrier,1150,'cubic-bezier(.36,.04,.21,1)'),
    animate(solid,flight.solid,1150,'cubic-bezier(.36,.04,.21,1)'),
    animate(shade,[{opacity:.87},{opacity:.11,offset:.72},{opacity:0}],1150)
  ]);
  dialog.close();restore();
}
function restore(){
  if(!active)return;
  const b=active;active=null;frozen=false;setStage('shelf');
  b.onRestore();b.source.focus({preventScroll:true});
}
front.addEventListener('click',openCover);
titlePage.addEventListener('click',()=>turn(true));
verso.addEventListener('click',()=>turn(false));
next.addEventListener('click',()=>stage==='cover'?openCover():turn(true));
prev.addEventListener('click',()=>stage==='story'?turn(false):shutCover());
close.addEventListener('click',returnBook);
edgePrev.addEventListener('click',()=>stage==='story'?turn(false):shutCover());
edgeNext.addEventListener('click',()=>turn(true));
dialog.addEventListener('cancel',e=>{e.preventDefault();returnBook();});
dialog.addEventListener('close',restore);
dialog.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'&&!frozen){e.preventDefault();if(stage==='cover')openCover();else if(stage==='title')turn(true);}
  if(e.key==='ArrowLeft'&&!frozen){e.preventDefault();if(stage==='story')turn(false);else if(stage==='title')shutCover();}
});
window.addEventListener('resize',layout);
setStage('shelf');markFace();
window.VirtueReader={take};
})();
