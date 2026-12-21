/* A physical CD insert, anchored to the projected television. */
(() => {
  'use strict';
  const room=document.getElementById('room'),tv=document.getElementById('tv-action'),
    mount=document.getElementById('broadcast-booklet'),stage=document.getElementById('booklet-stage'),
    returnButton=document.getElementById('booklet-return');
  const tracks=window.LaceyPlaylist||[];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let opened=false,playing=false,compact=false,view={kind:'cover',page:0},turning=false,turnTimer=0,touch=null;
  let onPlay=()=>{},onReturn=()=>{},onOff=()=>tv.click();
  const ready=t=>Boolean(t&&(t.audio||t.video));
  const number=i=>String(i+1).padStart(2,'0');
  const el=(tag,cls,text)=>{
    const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;
  };
  function button(cls,label,click,aria=label){
    const b=el('button',cls,label);b.type='button';b.addEventListener('click',click);if(aria)b.setAttribute('aria-label',aria);return b;
  }
  function flower(){
    const f=el('span','brand-flower');
    for(let i=0;i<12;i++){const p=el('i','petal');p.style.setProperty('--a',i*30+'deg');f.append(p);}
    f.append(el('i','pollen'));f.setAttribute('aria-hidden','true');return f;
  }
  function wordmark(){
    const w=el('span','booklet-wordmark');w.setAttribute('aria-label','LaceyDaisy');
    w.append(document.createTextNode('LaceyDa'));
    const i=el('span','brand-i','ı');i.append(flower());w.append(i,document.createTextNode('sy'));return w;
  }
  const indexCount=()=>compact?Math.ceil(tracks.length/4):1;
  function move(direction){
    if(turning||!opened)return;
    if(view.kind==='cover'){if(direction>0)go({kind:'index',page:0},1);return;}
    if(view.kind==='index'){
      const p=view.page+direction;
      if(p<0)go({kind:'cover',page:0},-1);
      else if(p>=indexCount())go({kind:'track',page:0},1);
      else go({kind:'index',page:p},direction);
      return;
    }
    const p=view.page+direction;
    if(p<0)go({kind:'index',page:indexCount()-1},-1);
    else if(p<tracks.length)go({kind:'track',page:p},direction);
  }
  function showContents(){
    go({kind:'index',page:compact&&view.kind==='track'?Math.floor(view.page/4):0},view.kind==='cover'?1:-1);
  }
  function cover(){
    const surface=el('div','cover-surface');
    const b=button('closed-cover','',()=>move(1),'Open the CD booklet');
    b.append(el('span','cover-photo'),el('span','cover-shadow'));
    const type=el('span','cover-type');
    type.append(wordmark(),el('span','cover-subtitle','The Music Collection'));
    b.append(type,el('span','cover-detail','16 songs'),el('span','cover-open-mark','Open ›'));
    surface.append(b);
    return surface;
  }
  function row(i){
    const t=tracks[i],b=button('booklet-track','',()=>go({kind:'track',page:i},1),number(i)+'. '+t.title+(ready(t)?', recording available':', recording pending'));
    b.append(el('span','track-number',number(i)),el('span','track-name',t.title));
    return b;
  }
  function contentsPage(start,end,dark){
    const p=el('section','paper-page contents-page'+(dark?' ink-page':''));
    const h=el('header','paper-head');
    h.append(el('div','printed-heading',start===0?'The tracks':'Continued'),el('span','printed-kicker',number(start)+'–'+number(end-1)));
    p.append(h);
    const list=el('div','booklet-tracks');
    for(let i=start;i<end;i++)list.append(row(i));
    p.append(list);
    const foot=el('div','paper-foot');
    if(start===0){foot.append(wordmark());}
    else foot.append(el('span','print-edition','THE MUSIC COLLECTION'));
    foot.append(el('span','printed-page-number',number(compact?view.page:start===0?0:1)));
    p.append(foot);
    return p;
  }
  function contents(){
    const spread=el('div','booklet-spread contents-spread');
    if(compact){
      const start=view.page*4;
      spread.append(contentsPage(start,Math.min(start+4,tracks.length),view.page%2!==0));
    }else spread.append(contentsPage(0,8,false),contentsPage(8,Math.min(16,tracks.length),true));
    return spread;
  }
  function artwork(t,i){
    const art=el('div','track-art');
    if(t.artwork||t.poster){
      const img=el('img');img.src=t.artwork||t.poster;img.alt=t.title+' artwork';art.append(img);
    }else{
      // Temporary printed sleeve artwork. Actual music-video artwork can replace it.
      const sleeve=el('div','placeholder-sleeve');
      sleeve.style.setProperty('--tint', ['#213b49','#263f39','#503548','#3d3c59'][i%4]);
      sleeve.style.setProperty('--turn', (i%4)*12-18+'deg');
      sleeve.append(el('span','sleeve-orbit'),el('span','sleeve-picture'),el('span','sleeve-track',number(i)));
      art.append(sleeve);
    }
    return art;
  }
  function trackView(i){
    const t=tracks[i],spread=el('div','booklet-spread track-spread');
    const left=el('section','paper-page track-cover');
    const headline=el('header','track-head');
    headline.append(el('span','printed-kicker','TRACK '+number(i)),el('h2','track-heading',t.title));
    left.append(headline,artwork(t,i));
    const play=button('paper-play',t.video?'▶  Play video':'▶  Play track',()=>onPlay(i));play.disabled=!ready(t);
    const status=el('span','recording-status',ready(t)?(t.video?'Music video':'Audio · video in production'):'Recording pending');
    const controls=el('div','track-controls');controls.append(play,status);left.append(controls);
    const right=el('section','paper-page track-notes');
    const title=el('header','notes-head');title.append(el('h3','notes-heading','Lyrics'),el('span','printed-kicker',number(i)));right.append(title);
    const content=el('div','notes-body');
    if(t.lyrics)content.append(el('div','lyrics-copy',t.lyrics));
    else content.append(el('p','note-status','Lyrics coming soon.'));
    if(t.notes)content.append(el('h3','notes-heading subheading','Liner notes'),el('div','notes-copy',t.notes));
    right.append(content);
    const foot=el('div','paper-foot');foot.append(wordmark(),el('span','printed-page-number',number(i*2+3)));right.append(foot);
    spread.append(left,right);
    return spread;
  }
  function toolbar(){
    const f=el('footer','booklet-toolbar');
    const nav=el('div','toolbar-group');
    const prev=button('turn-control','‹',()=>move(-1),'Previous page');prev.disabled=view.kind==='cover';
    const next=button('turn-control','›',()=>move(1),'Next page');next.disabled=view.kind==='track'&&view.page===tracks.length-1;
    nav.append(prev,next);
    const middle=el('div','toolbar-middle');
    if(view.kind==='cover'){
      middle.append(button('toolbar-label open-label','Open booklet',()=>move(1)));
    }else if(view.kind==='track'){
      middle.append(button('toolbar-label','Contents',showContents));
      middle.append(el('small','page-count',number(view.page)+' / '+tracks.length));
    }else if(compact){
      middle.append(el('small','page-count',(view.page+1)+' / '+indexCount()));
    }
    const actions=el('div','toolbar-group toolbar-actions');
    const first=tracks.findIndex(ready),all=button('toolbar-label play-all','▶ Play all',()=>{if(first>=0)onPlay(first,true);});
    all.disabled=first<0;
    actions.append(all,button('toolbar-label power-control','TV off',()=>onOff()));
    f.append(nav,middle,actions);return f;
  }
  function render(){
    stage.replaceChildren();
    const surface=el('div','booklet-surface');
    if(view.kind==='cover')surface.append(cover());
    else if(view.kind==='index')surface.append(contents());
    else surface.append(trackView(view.page));
    stage.append(surface,toolbar());
  }
  function finishTurn(){
    clearTimeout(turnTimer);turnTimer=0;turning=false;
    stage.querySelectorAll('.turn-overlay,.single-turn-overlay').forEach(n=>n.remove());
    stage.classList.remove('is-turning');
  }
  function clonePage(page){
    const copy=page.cloneNode(true);copy.setAttribute('aria-hidden','true');copy.inert=true;return copy;
  }
  function flip(previous,next,direction){
    if(reduced.matches||!previous||!next)return;
    const oldPages=Array.from(previous.querySelectorAll(':scope > .paper-page'));
    const newPages=Array.from(next.querySelectorAll(':scope > .paper-page'));
    if(oldPages.length!==2||newPages.length!==2||compact){
      // On the smaller single-page layout, a full sheet curls away instead.
      const overlay=el('div','single-turn-overlay'+(direction<0?' backwards':''));
      overlay.append(clonePage(previous));
      next.append(overlay);
      turning=true;stage.classList.add('is-turning');
      turnTimer=setTimeout(finishTurn,610);
      return;
    }
    const forward=direction>0,overlay=el('div','turn-overlay'+(forward?' forward':' backwards'));
    overlay.inert=true;overlay.setAttribute('aria-hidden','true');
    const fixed=el('div','turn-stationary');
    fixed.append(clonePage(oldPages[forward?0:1]));
    const leaf=el('div','turn-leaf'),front=el('div','turn-face turn-front'),back=el('div','turn-face turn-back');
    front.append(clonePage(oldPages[forward?1:0]));
    back.append(clonePage(newPages[forward?0:1]));
    leaf.append(front,back);overlay.append(fixed,leaf);next.append(overlay);
    turning=true;stage.classList.add('is-turning');
    turnTimer=setTimeout(finishTurn,850);
  }
  function go(nextView,direction){
    if(turning||!opened)return;
    if(nextView.kind===view.kind&&nextView.page===view.page)return;
    const old=stage.querySelector('.booklet-spread');
    const oldKind=view.kind,oldCover=stage.querySelector('.closed-cover');
    view=nextView;render();
    const next=stage.querySelector('.booklet-spread');
    if(old&&next)flip(old,next,direction);
    else if(!reduced.matches&&oldKind==='cover'&&next){
      next.classList.add('opening-spread');turning=true;stage.classList.add('is-turning');
      // The cover unfolds with the same two-sided leaf animation on larger screens.
      if(!compact&&oldCover){
        const overlay=el('div','turn-overlay forward cover-unfold');
        overlay.inert=true;overlay.setAttribute('aria-hidden','true');
        const fixed=el('div','turn-stationary cover-backing');
        const leaf=el('div','turn-leaf'),front=el('div','turn-face turn-front'),back=el('div','turn-face turn-back');
        front.append(clonePage(oldCover));back.append(clonePage(next.querySelector('.paper-page')));
        leaf.append(front,back);overlay.append(fixed,leaf);next.append(overlay);
        turnTimer=setTimeout(finishTurn,850);
      }else turnTimer=setTimeout(finishTurn,640);
    }
  }
  function position(){
    if(!opened&&!playing)return;
    const box=tv.getBoundingClientRect(),r=room.getBoundingClientRect();
    if(!box.width||!box.height)return;
    const inset=Math.max(2,box.width*.013),w=Math.max(1,box.width-inset*2),h=Math.max(1,box.height-inset*2);
    const isCompact=w<650,designWidth=isCompact?540:960,designHeight=designWidth*9/16;
    const scale=Math.min(w/designWidth,h/designHeight);
    Object.assign(mount.style,{left:(box.left-r.left+inset)+'px',top:(box.top-r.top+inset)+'px',width:w+'px',height:h+'px'});
    Object.assign(stage.style,{width:designWidth+'px',height:designHeight+'px',transform:'translate(-50%,-50%) scale('+scale+')'});
    if(isCompact!==compact){
      finishTurn();compact=isCompact;stage.classList.toggle('compact',compact);
      if(view.kind==='index')view.page=0;
      if(opened)render();
    }
    Object.assign(returnButton.style,{left:(box.left-r.left+inset+7)+'px',top:(box.top-r.top+inset+7)+'px'});
  }
  function open(handlers={}){
    if(handlers.play)onPlay=handlers.play;if(handlers.returnToMenu)onReturn=handlers.returnToMenu;if(handlers.off)onOff=handlers.off;
    finishTurn();const resume=playing;opened=true;playing=false;if(!resume)view={kind:'cover',page:0};
    returnButton.hidden=true;mount.hidden=false;position();render();
  }
  function hide(){finishTurn();opened=false;playing=false;mount.hidden=true;returnButton.hidden=true;}
  function showPlaying(){finishTurn();opened=false;playing=true;mount.hidden=true;returnButton.hidden=false;position();}
  returnButton.addEventListener('click',()=>onReturn());
  stage.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'&&!e.target.closest('button,.notes-body'))touch={x:e.clientX,y:e.clientY};
  });
  stage.addEventListener('pointerup',e=>{
    if(!touch)return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;
    if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)*1.4)move(dx<0?1:-1);
  });
  stage.addEventListener('pointercancel',()=>{touch=null;});
  document.addEventListener('keydown',e=>{
    if(!opened||e.target.closest?.('.notes-body'))return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1);}
  });
  addEventListener('resize',position);
  if(window.ResizeObserver)new ResizeObserver(position).observe(tv);
  // Preload the cover and photographed paper stock before the TV is activated.
  const preloads=['booklet-cover.webp','booklet-paper-spread.webp','booklet-paper-cream.webp'].map(src=>{const img=new Image();img.src=src;return img;});
  window.LaceyBooklet={open,hide,showPlaying,position};
})();
