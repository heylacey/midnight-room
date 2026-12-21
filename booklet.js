/* A digital CD liner-notes booklet anchored to the actual projected television.
   Keeping real HTML buttons and text over the television makes it keyboard-accessible. */
(() => {
  'use strict';
  const room=document.getElementById('room'),tv=document.getElementById('tv-action'),
    mount=document.getElementById('broadcast-booklet'),stage=document.getElementById('booklet-stage'),
    returnButton=document.getElementById('booklet-return');
  const tracks=window.LaceyPlaylist||[];
  let opened=false,playing=false,compact=false,selected=null,page=0;
  let onPlay=()=>{},onReturn=()=>{},onOff=()=>tv.click();
  const ready=t=>Boolean(t&&(t.audio||t.video));
  const number=i=>String(i+1).padStart(2,'0');
  const el=(tag,cls,text)=>{
    const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;
  };
  function button(cls,label,click){
    const b=el('button',cls,label);b.type='button';b.addEventListener('click',click);return b;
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
  function header(label,brand=false){
    const h=el('header','booklet-page-head');
    if(brand){h.append(wordmark(),el('div','booklet-subtitle','MUSIC COLLECTION'));}
    else {h.append(el('div','booklet-section-title',label));}
    return h;
  }
  function row(i){
    const t=tracks[i],b=button('booklet-track','',()=>showTrack(i));
    b.append(el('span','track-number',number(i)),el('span','track-name',t.title),el('span','track-availability',ready(t)?'▶':'›'));
    b.setAttribute('aria-label',number(i)+'. '+t.title+(ready(t)?', recording available':', recording not yet added'));
    return b;
  }
  function indexPage(start,end,first){
    const p=el('section','booklet-page');
    p.append(header('TRACK LIST',first));
    const list=el('div','booklet-tracks');
    for(let i=start;i<end;i++)list.append(row(i));p.append(list);
    return p;
  }
  function footer(left,center,right){
    const f=el('footer','booklet-footer');f.append(left,center,right);return f;
  }
  function renderIndex(){
    selected=null;stage.replaceChildren();
    const spread=el('div','booklet-spread index-spread');
    if(compact){
      const start=page*4,end=Math.min(start+4,tracks.length);
      spread.append(indexPage(start,end,true));
      const pager=el('div','booklet-pager');
      const prev=button('booklet-icon','‹',()=>{page=Math.max(0,page-1);renderIndex();});
      const next=button('booklet-icon','›',()=>{page=Math.min(Math.ceil(tracks.length/4)-1,page+1);renderIndex();});
      prev.disabled=page===0;next.disabled=end===tracks.length;
      prev.setAttribute('aria-label','Previous tracks');next.setAttribute('aria-label','Next tracks');
      pager.append(prev,el('span','',number(start)+'–'+number(end-1)+' / '+tracks.length),next);
      spread.querySelector('.booklet-page-head').append(pager);
    }else{
      spread.append(indexPage(0,8,true),indexPage(8,Math.min(16,tracks.length),false));
    }
    const first=tracks.findIndex(ready);
    const play=button('booklet-primary','▶  Play all',()=>{if(first>=0)onPlay(first,true);});play.disabled=first<0;
    const count=tracks.filter(ready).length;
    stage.append(spread,footer(play,el('span','booklet-footnote',count+' of '+tracks.length+' recordings ready'),button('booklet-quiet','TV off',()=>onOff())));
  }
  function art(t){
    const wrap=el('div','track-art');
    if(t.artwork||t.poster){
      const img=el('img');img.src=t.artwork||t.poster;img.alt=t.title+' artwork';wrap.append(img);
    }else{
      const sleeve=el('div','placeholder-sleeve');
      sleeve.append(el('span','sleeve-ring'),flower(),el('span','sleeve-title',t.title));
      wrap.append(sleeve);
    }
    return wrap;
  }
  function showTrack(i){
    selected=i;stage.replaceChildren();const t=tracks[i];if(!t){renderIndex();return;}
    const spread=el('div','booklet-spread detail-spread');
    const cover=el('section','booklet-page track-cover');
    cover.append(el('div','track-label','TRACK '+number(i)),el('h2','track-heading',t.title),art(t));
    const notes=el('section','booklet-page track-notes');
    if(t.lyrics){notes.append(el('h3','notes-heading','Lyrics'),el('div','lyrics-copy',t.lyrics));}
    else notes.append(el('h3','notes-heading','Lyrics'),el('p','note-status','Lyrics will be added to this page.'));
    if(t.notes){notes.append(el('h3','notes-heading','Liner notes'),el('div','notes-copy',t.notes));}
    notes.append(el('div','recording-status',ready(t)?(t.video?'Music video ready':'Audio ready · video in production'):'Recording not added yet'));
    spread.append(cover,notes);
    const play=button('booklet-primary','▶  Play track',()=>onPlay(i));play.disabled=!ready(t);
    stage.append(spread,footer(button('booklet-quiet','‹ Track list',renderIndex),el('span','booklet-footnote',number(i)+' / '+tracks.length),play));
  }
  function position(){
    if(!opened&&!playing)return;
    const box=tv.getBoundingClientRect(),r=room.getBoundingClientRect();
    if(!box.width||!box.height)return;
    const inset=Math.max(2,box.width*.013),w=Math.max(1,box.width-inset*2),h=Math.max(1,box.height-inset*2);
    const isCompact=w<650,designWidth=isCompact?520:960,designHeight=designWidth*9/16;
    const scale=Math.min(w/designWidth,h/designHeight);
    Object.assign(mount.style,{left:(box.left-r.left+inset)+'px',top:(box.top-r.top+inset)+'px',width:w+'px',height:h+'px'});
    Object.assign(stage.style,{width:designWidth+'px',height:designHeight+'px',transform:'translate(-50%,-50%) scale('+scale+')'});
    if(isCompact!==compact){
      compact=isCompact;stage.classList.toggle('compact',compact);
      if(opened){if(selected===null)renderIndex();else showTrack(selected);}
    }
    Object.assign(returnButton.style,{left:(box.left-r.left+inset+7)+'px',top:(box.top-r.top+inset+7)+'px'});
  }
  function open(handlers={}){
    if(handlers.play)onPlay=handlers.play;if(handlers.returnToMenu)onReturn=handlers.returnToMenu;if(handlers.off)onOff=handlers.off;
    opened=true;playing=false;selected=null;page=0;
    returnButton.hidden=true;mount.hidden=false;position();renderIndex();
  }
  function hide(){opened=false;playing=false;mount.hidden=true;returnButton.hidden=true;}
  function showPlaying(){opened=false;playing=true;mount.hidden=true;returnButton.hidden=false;position();}
  returnButton.addEventListener('click',()=>onReturn());
  addEventListener('resize',position);
  if(window.ResizeObserver)new ResizeObserver(position).observe(tv);
  window.LaceyBooklet={open,hide,showPlaying,position};
})();
