/* LaceyDaisy Television — original 1980s-inspired station identification.
   The 4:3 broadcast is deliberately presented within the widescreen television.
   A 480 x 360 raster, chroma ghosts, tracking and scanlines emulate period video
   without copying an existing broadcaster's identity. */
(() => {
  'use strict';
  const screen=document.getElementById('broadcast-screen');
  const out=screen.getContext('2d',{alpha:false});
  const W=screen.width=960,H=screen.height=540;
  const raster=document.createElement('canvas');raster.width=480;raster.height=360;
  const ctx=raster.getContext('2d',{alpha:false});
  const A=480,B=360;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const gold='#d4af72',pale='#fff1c9',navy='#0a1523';
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const ease=n=>{n=clamp(n,0,1);return n*n*(3-2*n);};
  const rnd=seed=>{const n=Math.sin(seed*91.713+21.91)*43758.5453;return n-Math.floor(n);};
  let active=false,start=0,raf=0,last=-Infinity,revision=0,onChange=()=>{};
  const introDuration=6.1;
  const still=document.createElement('canvas');still.width=A;still.height=B;
  const grain=still.getContext('2d'),pixels=grain.createImageData(A,B);
  for(let i=0;i<A*B;i++){
    const v=rnd(i+3);pixels.data[i*4]=pixels.data[i*4+1]=pixels.data[i*4+2]=v>.5?255:0;pixels.data[i*4+3]=Math.floor(36*rnd(i+503));
  }
  grain.putImageData(pixels,0,0);
  function line(x1,y1,x2,y2,color,width=1){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  }
  function ring(x,y,r,col,width=1){
    ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
  }
  function star(x,y,r,col){
    ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.13,y-r*.13);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.13,y+r*.13);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.13,y+r*.13);ctx.lineTo(x-r,y);ctx.lineTo(x-r*.13,y-r*.13);ctx.closePath();ctx.fill();
  }
  function text(value,x,y,font,color,spacing=0){
    ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
    if(!spacing){ctx.fillText(value,x,y);return;}
    const chars=[...value];let width=chars.reduce((w,c)=>w+ctx.measureText(c).width,0)+spacing*(chars.length-1),left=x-width/2;
    ctx.textAlign='left';for(const c of chars){ctx.fillText(c,left,y);left+=ctx.measureText(c).width+spacing;}ctx.textAlign='center';
  }
  function gilding(y1,y2){
    const g=ctx.createLinearGradient(0,y1,0,y2);
    g.addColorStop(0,'#fff7d6');g.addColorStop(.27,'#e5c88a');g.addColorStop(.45,'#a47236');g.addColorStop(.69,'#f3d9a1');g.addColorStop(1,'#b48748');return g;
  }
  function daisy(x,y,r,angle){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    // A little compass dial around a daisy, drawn as an original gold emblem.
    ring(0,0,r*1.25,gold,.65);ring(0,0,r*1.36,'#986b3e',.6);
    for(let j=0;j<32;j++){
      const a=j*Math.PI/16;line(Math.cos(a)*r*1.25,Math.sin(a)*r*1.25,Math.cos(a)*r*1.34,Math.sin(a)*r*1.34,gold,j%8===0?1.5:.65);
    }
    for(let i=0;i<12;i++){
      ctx.rotate(Math.PI/6);ctx.beginPath();ctx.ellipse(0,-r*.66,r*.16,r*.45,0,0,Math.PI*2);
      ctx.fillStyle='#ead6a6';ctx.fill();ctx.strokeStyle='#bd9354';ctx.lineWidth=.85;ctx.stroke();
      line(0,-r*.4,0,-r*.94,'#9e743b',.5);
    }
    ctx.fillStyle='#98703b';ctx.beginPath();ctx.arc(0,0,r*.31,0,Math.PI*2);ctx.fill();ring(0,0,r*.32,pale,.9);
    for(let i=0;i<25;i++){
      const a=rnd(i+4)*Math.PI*2,d=Math.sqrt(rnd(i+31))*r*.26;ctx.fillStyle=i%2?gold:'#513e25';ctx.fillRect(Math.cos(a)*d,Math.sin(a)*d,1.5,1.5);
    }
    ctx.restore();
    star(x,y-r*1.48,r*.17,pale);star(x+r*1.48,y,r*.13,gold);star(x-r*1.48,y,r*.13,gold);
  }
  function background(t){
    // An original analog broadcast graphic, not a room texture.
    const base=ctx.createLinearGradient(0,0,190,B);
    base.addColorStop(0,'#090a24');
    base.addColorStop(.43,'#172d59');
    base.addColorStop(.72,'#1c173d');
    base.addColorStop(1,'#080b1e');
    ctx.fillStyle=base;ctx.fillRect(0,0,A,B);
    // A softly lit cobalt studio field, with a little period video color separation.
    const blue=ctx.createRadialGradient(185,118,6,185,118,255);
    blue.addColorStop(0,'rgba(49,107,168,.53)');
    blue.addColorStop(.56,'rgba(22,54,102,.18)');
    blue.addColorStop(1,'rgba(10,12,39,0)');
    ctx.fillStyle=blue;ctx.fillRect(0,0,A,B);
    const arrive=ease((t-.28)/1.3),shift=(1-arrive)*260;
    // Large diagonal ribbon edges evoke eighties station graphics and stay out of the lettering.
    ctx.save();ctx.globalAlpha=arrive;
    const colors=['#176b85','#36b7bf','#e9b863','#ca6a73'];
    const widths=[17,5,4,9];
    function streak(x,y,x2,y2){
      let d=0;
      for(let i=0;i<colors.length;i++){
        ctx.shadowColor=colors[i];ctx.shadowBlur=i===1?6:2;
        line(x,y+d,x2,y2+d,colors[i],widths[i]);
        d+=(widths[i]+(widths[i+1]||0))*.5+3;
      }
    }
    // Bands traverse the corners during tune-in, leaving generous open space around the logo.
    streak(-80-shift,-38,-80-shift+220,31);
    streak(345+shift,338,565+shift,407);
    ctx.shadowBlur=0;
    // The familiar horizontal line produced by a vintage video character generator.
    const horizon=ctx.createLinearGradient(0,0,A,0);
    horizon.addColorStop(0,'rgba(90,192,216,0)');
    horizon.addColorStop(.23,'rgba(59,153,202,.22)');
    horizon.addColorStop(.52,'rgba(125,159,213,.1)');
    horizon.addColorStop(.8,'rgba(116,94,168,.16)');
    horizon.addColorStop(1,'rgba(170,120,190,0)');
    ctx.fillStyle=horizon;ctx.fillRect(0,154,A,1);ctx.fillRect(0,157,A,1);
    ctx.restore();
    // Dark edge falloff produces a soft phosphor-screen feel.
    const edge=ctx.createRadialGradient(240,180,92,240,180,300);
    edge.addColorStop(0,'rgba(0,0,0,0)');
    edge.addColorStop(.64,'rgba(0,0,0,.03)');
    edge.addColorStop(1,'rgba(0,0,0,.5)');
    ctx.fillStyle=edge;ctx.fillRect(0,0,A,B);
  }
  // Brand invariant: LaceyDaisy's i is always dotted with a white daisy.
  // The actual font glyph is dotless; the flower is drawn separately at the
  // position of the conventional dot, measured from the browser's own font.
  const brandFont='italic bold 57px Georgia, Times New Roman, serif';
  const brandName='LaceyDa\u0131sy';
  function brandDot(){
    const glyph=document.createElement('canvas');glyph.width=80;glyph.height=100;
    const g=glyph.getContext('2d',{willReadFrequently:true});
    g.font=brandFont;g.textAlign='left';g.textBaseline='middle';
    g.fillStyle='#fff';g.fillText('i',20,50);
    const data=g.getImageData(0,0,80,100).data;
    let minX=80,maxX=-1,minY=100,maxY=-1;
    // The first connected row group is the floating tittle, above the stem.
    for(let y=0;y<100;y++){
      let occupied=false;
      for(let x=0;x<80;x++){
        if(data[(y*80+x)*4+3]>64){
          occupied=true;minX=Math.min(minX,x);maxX=Math.max(maxX,x);
          minY=Math.min(minY,y);maxY=Math.max(maxY,y);
        }
      }
      if(!occupied&&maxY>=0)break;
    }
    ctx.save();ctx.font=brandFont;
    const left=240-ctx.measureText(brandName).width/2;
    const x=left+ctx.measureText('LaceyDa').width+(maxX>=0?(minX+maxX)/2-20:14);
    const y=222+(maxY>=0?(minY+maxY)/2-50:-33)-1.8;
    ctx.restore();return [x,y];
  }
  const brandFlower=brandDot();
  function signatureDaisy(x,y,r){
    // Naturalistic white petals with gently irregular lengths and a warm, textured
    // yellow pollen center. No emoji, font symbol, or second dot under the flower.
    ctx.save();ctx.translate(x,y);
    ctx.shadowColor='rgba(0,0,0,.65)';ctx.shadowBlur=2;ctx.shadowOffsetY=.8;
    for(let k=0;k<2;k++){
      const n=k===0?15:12,outer=k===0?1:.80;
      for(let i=0;i<n;i++){
        const a=(i+(k===1?.45:0))*Math.PI*2/n,rr=r*outer*(.91+.11*rnd(i+37*k+11)),w=r*(k===0?.155:.125);
        ctx.save();ctx.rotate(a);
        const petal=ctx.createLinearGradient(0,-r*.24,0,-rr);
        petal.addColorStop(0,'#b7b9aa');petal.addColorStop(.42,k===0?'#dce0d8':'#f2f2e9');petal.addColorStop(1,'#fffdf4');
        ctx.fillStyle=petal;ctx.beginPath();ctx.moveTo(-w*.38,-r*.22);
        ctx.bezierCurveTo(-w*1.28,-rr*.52,-w,-rr*.98,0,-rr);
        ctx.bezierCurveTo(w,-rr*.97,w*1.12,-rr*.52,w*.34,-r*.22);
        ctx.closePath();ctx.fill();ctx.restore();
      }
    }
    ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    const disk=ctx.createRadialGradient(-r*.09,-r*.1,0,0,0,r*.34);
    disk.addColorStop(0,'#ffe47c');disk.addColorStop(.55,'#e9ad28');disk.addColorStop(1,'#ab6917');
    ctx.beginPath();ctx.arc(0,0,r*.34,0,Math.PI*2);ctx.fillStyle=disk;ctx.fill();
    for(let i=0;i<30;i++){
      const a=i*2.39996,d=Math.sqrt((i+.5)/30)*r*.28;
      ctx.fillStyle=i%3===0?'#fff1a1':i%3===1?'#c38b23':'#f7cb55';
      ctx.beginPath();ctx.arc(Math.cos(a)*d,Math.sin(a)*d,.34,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function scene(t){
    background(t);
    const em=ease((t-.9)/1.35);
    const title=ease((t-2.3)/1.05);
    const footer=ease((t-3.45)/.75);
    const sy=143-50*ease((t-1.85)/.9);
    const rr=31+4*(1-em);
    // The emblem gathers from soft lines of light, then settles over the title.
    ctx.save();ctx.globalAlpha=em;ctx.shadowColor='rgba(219,171,88,.45)';ctx.shadowBlur=9;
    daisy(240,sy,rr,(1-em)*1.5);
    ctx.restore();
    // Thin lines grow out from the compass/daisy, a mechanical station-ID flourish.
    const lineGrow=ease((t-1.75)/1.1);
    ctx.save();ctx.globalAlpha=lineGrow;
    line(240-52,sy,240-52-105*lineGrow,sy,'#b48d56',.9);
    line(240+52,sy,240+52+105*lineGrow,sy,'#b48d56',.9);
    star(240-52-105*lineGrow,sy,3,gold);star(240+52+105*lineGrow,sy,3,gold);
    ctx.restore();
    ctx.save();ctx.globalAlpha=title;
    // Matching uppercase captions form a cohesive title lockup around the signature wordmark.
    const captionFont='bold 14px Georgia, serif',captionTracking=2.8;
    text('PRESENTING A',240,165,captionFont,pale,captionTracking);
    // Broad bevel-like gold lettering, with period-correct offset video ghosting.
    ctx.translate(0,(1-title)*7);
    const name=brandName,font=brandFont;
    text(name,242,222,font,'#4b4f68');text(name,238.8,222,font,'#785638');
    ctx.shadowColor='#9e753c';ctx.shadowBlur=3;
    text(name,240,222,font,gilding(190,250));
    ctx.shadowBlur=0;
    signatureDaisy(brandFlower[0],brandFlower[1],10.2);
    ctx.restore();
    ctx.save();ctx.globalAlpha=footer;
    line(80,263,400,263,'#a5814b',.7);
    star(80,263,3,gold);star(400,263,3,gold);
    text('PRODUCTION!',240,280,captionFont,pale,captionTracking);
    ctx.restore();
    const sweepStart=3.75,sweepTravel=1.48,sweepLinger=.28;
    const sweep=ease((t-sweepStart)/sweepTravel);
    const gleam=1-ease((t-sweepStart-sweepTravel)/sweepLinger);
    if(t>sweepStart&&gleam>0){
      const x=55+sweep*370;
      ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=gleam;
      const flare=ctx.createRadialGradient(x,222,0,x,222,26);
      flare.addColorStop(0,'rgba(255,222,150,.35)');flare.addColorStop(1,'rgba(255,222,150,0)');
      ctx.fillStyle=flare;ctx.fillRect(x-26,196,52,52);star(x,222,13,'#fff3c3');ctx.restore();
    }
  }
  function draw(t){
    out.fillStyle='#03060a';out.fillRect(0,0,W,H);
    const X=120,WW=720;
    if(t<.23){
      const e=ease(t/.23);out.fillStyle='#e8d9b2';out.globalAlpha=.25+.75*e;
      out.fillRect(W/2-WW*e/2,H/2-1,WW*e,2);out.globalAlpha=1;
    }else{
      scene(t);
      const open=ease((t-.23)/.35);
      out.save();out.beginPath();out.rect(X,(1-open)*H/2,WW,H*open);out.clip();
      out.imageSmoothingEnabled=true;
      // Slight horizontal color bleed, very light at the final title.
      out.globalAlpha=.2;out.drawImage(raster,X+2,0,WW,H);
      out.globalAlpha=.94;out.drawImage(raster,X,0,WW,H);out.globalAlpha=1;
      const strength=t<.85?.75*(1-ease((t-.38)/.47)):0;
      if(strength>0){
        const j=Math.floor(t*22),row=Math.floor(rnd(j+7)*B),band=9+Math.floor(rnd(j+2)*20),offset=(rnd(j+4)-.5)*26*strength;
        out.drawImage(raster,0,row,A,band,X+offset,row*1.5,WW,band*1.5);
      }
      // Fine tape grain and actual scanline raster, present even in the held card.
      out.globalAlpha=.65;out.drawImage(still,X,0,WW,H);out.globalAlpha=1;
      out.fillStyle='rgba(0,4,9,.13)';for(let y=0;y<H;y+=3)out.fillRect(X,y,WW,1);
      out.fillStyle='rgba(255,239,197,.055)';out.fillRect(X,Math.floor((t*89)%H),WW,2);
      const vignette=out.createRadialGradient(480,270,125,480,270,390);
      vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(.67,'rgba(0,0,0,.04)');vignette.addColorStop(1,'rgba(0,0,0,.39)');out.fillStyle=vignette;out.fillRect(X,0,WW,H);
      out.restore();
    }
    revision++;onChange();
  }
  // The original station sting plays only when the TV is switched on. Music
  // waits for a booklet selection, and the booklet itself is always silent.
  const startupSound=document.getElementById('tv-startup');
  function stopStartup(){
    if(!startupSound)return;
    startupSound.pause();
    try{startupSound.currentTime=0;}catch{}
  }
  function playStartup(){
    if(!startupSound)return;
    stopStartup();
    // Called directly inside the TV click (not after the camera animation).
    const thisSession=session;
    const playback=startupSound.play();
    if(playback)playback.catch(err=>{
      if(active&&phase==='intro'&&session===thisSession)console.warn('TV startup sound:',err.name);
    });
  }
  const media=document.getElementById('broadcast-media');
  const status=document.getElementById('broadcast-status');
  const resumeButton=document.getElementById('broadcast-resume');
  const tracks=window.LaceyPlaylist||[],booklet=window.LaceyBooklet;
  const isPlayable=t=>Boolean(t&&(t.audio||t.video));
  let playAll=false;
  const introFrame=document.createElement('canvas');introFrame.width=W;introFrame.height=H;
  const introCopy=introFrame.getContext('2d');
  let phase='off',trackIndex=-1,track=null,poster=null,transitionAt=0;
  let audioCtx=null,gain=null,analyser=null,spectrum=null,session=0,sourceToken=0;
  let blocked=false,signalError=false;
  function announce(message){status.textContent=message;}
  function unlockAudio(){
    if(!audioCtx){
      const C=window.AudioContext||window.webkitAudioContext;
      if(C)try{
        audioCtx=new C();
        const source=audioCtx.createMediaElementSource(media);
        gain=audioCtx.createGain();gain.gain.value=0;
        analyser=audioCtx.createAnalyser();analyser.fftSize=256;spectrum=new Uint8Array(analyser.frequencyBinCount);
        source.connect(gain);gain.connect(analyser);analyser.connect(audioCtx.destination);
      }catch(e){console.warn('Broadcast audio gate unavailable',e);}
    }
    if(audioCtx?.state==='suspended')audioCtx.resume().catch(()=>{});
  }
  function silence(){
    if(gain){gain.gain.cancelScheduledValues(audioCtx.currentTime);gain.gain.setValueAtTime(0,audioCtx.currentTime);}
    else media.muted=true;
  }
  function releaseSound(){
    if(!active||phase!=='program'||media.paused||media.seeking||media.readyState<2)return;
    if(audioCtx&&gain){
      if(audioCtx.state!=='running'){showResume(true);return;}
      gain.gain.cancelScheduledValues(audioCtx.currentTime);
      gain.gain.setTargetAtTime(1,audioCtx.currentTime,.035);
    }
    media.muted=false;
    if(!signalError)showResume(false);
  }
  function showResume(value){
    blocked=value;
    // Playback is controlled on the printed page, not by a separate floating prompt.
    resumeButton.hidden=true;
    if(value&&active&&phase==='program')announce(signalError?'The broadcast could not load. Retry broadcast.':'Playback was blocked. Resume broadcast.');
  }
  function tryPlay(){
    const thisSession=session,thisSource=sourceToken;
    const promise=media.play();
    if(promise)promise.then(()=>{
      if(thisSession!==session||thisSource!==sourceToken||!active)return;
      if(phase==='program')releaseSound();
    }).catch(err=>{
      if(thisSession!==session||thisSource!==sourceToken||!active)return;
      console.warn('Broadcast playback:',err.name);
      showResume(true);syncBooklet();
    });
  }
  function loadTrack(i){
    sourceToken++;trackIndex=i;track=tracks[i]||null;poster=null;signalError=false;blocked=false;
    resumeButton.hidden=true;
    if(!isPlayable(track))return;
    if(track.poster){
      const image=new Image();image.crossOrigin='anonymous';image.src=track.poster;
      poster=image;
    }
    silence();
    media.pause();media.loop=false;
    media.src=track.video||track.audio;
    tryPlay();announce('Now playing: '+track.title);
  }
  function stopMedia(){
    sourceToken++;track=null;poster=null;trackIndex=-1;blocked=false;signalError=false;
    resumeButton.hidden=true;silence();media.pause();media.loop=false;
    media.removeAttribute('src');media.load();
  }
  function showBooklet(){
    if(!active)return;
    session++;phase='menu';cancelAnimationFrame(raf);raf=0;stopStartup();stopMedia();
    out.fillStyle='#111620';out.fillRect(0,0,W,H);revision++;onChange();
    booklet.open({play:playTrack,toggle:togglePlayback,stop:stopProgram,off:()=>document.getElementById('tv-action').click()});
    announce('Music collection booklet. Select a track or play all.');
  }
  function playTrack(i,all=false){
    if(!active||!isPlayable(tracks[i]))return;
    session++;phase='program';playAll=all;cancelAnimationFrame(raf);raf=0;
    unlockAudio();introCopy.drawImage(screen,0,0);transitionAt=performance.now();last=-Infinity;
    booklet.beginPlayback(i);loadTrack(i);drawProgram(transitionAt);
    raf=requestAnimationFrame(tick);
  }
  function nextTrack(){
    if(!active||phase!=='program')return;
    if(!playAll){stopProgram();return;}
    for(let n=1;n<=tracks.length;n++){
      const i=(trackIndex+n)%tracks.length;
      if(isPlayable(tracks[i])){
        transitionAt=performance.now();introCopy.drawImage(screen,0,0);
        booklet.beginPlayback(i);loadTrack(i);return;
      }
    }
    stopProgram();
  }
  function stopProgram(){
    if(!active||phase!=='program')return;
    session++;phase='menu';playAll=false;cancelAnimationFrame(raf);raf=0;stopMedia();
    booklet.endPlayback();
    announce('Music collection booklet.');
  }
  function togglePlayback(){
    if(!active||phase!=='program'||!track)return;
    if(!media.paused&&!blocked&&!signalError){
      sourceToken++;silence();media.pause();announce('Paused: '+track.title);syncBooklet();return;
    }
    unlockAudio();showResume(false);
    if(signalError){signalError=false;media.load();}
    tryPlay();syncBooklet();
  }
  function syncBooklet(){
    if(active&&phase==='program'&&track)booklet.updatePlayback({index:trackIndex,time:media.currentTime||0,paused:media.paused,blocked,error:signalError,frame:screen});
  }
  media.addEventListener('playing',()=>{releaseSound();syncBooklet();});
  media.addEventListener('seeked',()=>{releaseSound();syncBooklet();});
  media.addEventListener('pause',syncBooklet);
  media.addEventListener('ended',nextTrack);
  media.addEventListener('error',()=>{
    if(!active||!track)return;
    signalError=true;
    showResume(true);syncBooklet();
    console.warn('Cannot load broadcast:',track.title,media.error?.message);
  });
  resumeButton.addEventListener('click',e=>{
    e.stopPropagation();if(!active||phase!=='program')return;
    togglePlayback();
  });
  // Original music television credits: generous title-safe margins, sharp white type,
  // subtle station-color accents, and a separate timed trivia cue.
  function drawCredit(isVideo){
    if(!track)return;
    const time=media.currentTime||0,duration=media.duration;
    const closing=Number.isFinite(duration)&&duration-time<9;
    if(isVideo&&time>10&&!closing&&!signalError)return;
    const alpha=isVideo&&!reduced.matches&&!closing?Math.min(1,Math.max(.15,time/.55),Math.max(0,(10-time)/.65)):1;
    out.save();out.globalAlpha=alpha;
    const x=44,y=H-87,limit=650;
    let size=34;
    out.font='bold '+size+'px Arial, sans-serif';
    while(out.measureText(track.title).width>limit&&size>20){
      size--;out.font='bold '+size+'px Arial, sans-serif';
    }
    const titleWidth=Math.min(limit,out.measureText(track.title).width);
    const plate=out.createLinearGradient(x-12,0,x+Math.max(250,titleWidth+90),0);
    plate.addColorStop(0,'rgba(5,9,17,.92)');plate.addColorStop(.78,'rgba(5,9,17,.65)');plate.addColorStop(1,'rgba(5,9,17,0)');
    out.fillStyle=plate;out.fillRect(x-12,y-13,Math.max(262,titleWidth+102),73);
    out.fillStyle='#39a5ab';out.fillRect(x,y+1,4,22);
    out.fillStyle='#e0b66e';out.fillRect(x,y+23,4,16);
    out.fillStyle='#b96b73';out.fillRect(x,y+39,4,12);
    out.textAlign='left';out.textBaseline='alphabetic';
    out.font='bold 13px Arial, sans-serif';out.fillStyle='#ebc78d';
    out.fillText(signalError?'SIGNAL INTERRUPTED':'NOW PLAYING',x+15,y+10);
    out.font='bold '+size+'px Arial, sans-serif';out.fillStyle='#f9f5e9';
    out.shadowColor='rgba(0,0,0,.65)';out.shadowBlur=3;out.shadowOffsetY=1;
    out.fillText(track.title,x+15,y+45,limit);
    out.restore();
  }
  function wrapCue(value,maxWidth){
    const words=String(value).trim().split(/\s+/),lines=[];
    let line='';
    for(const word of words){
      const next=line?line+' '+word:word;
      if(line&&out.measureText(next).width>maxWidth){lines.push(line);line=word;}
      else line=next;
    }
    if(line)lines.push(line);
    return lines;
  }
  function drawFact(){
    if(!track||signalError||blocked||media.paused||media.seeking)return;
    const time=media.currentTime||0;
    const cue=(track.facts||[]).find(f=>Number.isFinite(f.at)&&time>=f.at&&time<f.at+(f.duration||12));
    if(!cue?.text)return;
    const elapsed=time-cue.at,remaining=(cue.duration||12)-elapsed;
    const fade=reduced.matches?1:Math.min(ease(elapsed/.42),ease(remaining/.45));
    if(fade<=0)return;
    const pad=20,w=358,x=W-w-38,top=36;
    out.save();out.globalAlpha=fade;
    out.translate(reduced.matches?0:(1-fade)*16,0);
    out.font='20px Arial, sans-serif';
    let rows=wrapCue(cue.text,w-pad*2);
    // Long notes are fitted rather than extending off screen.
    let size=20;
    while(rows.length>5&&size>15){size--;out.font=size+'px Arial, sans-serif';rows=wrapCue(cue.text,w-pad*2);}
    if(rows.length>5){rows=rows.slice(0,5);rows[4]=rows[4].replace(/\s+\S+$/,'')+'…';}
    const lineH=size*1.27,h=56+rows.length*lineH;
    out.shadowColor='rgba(0,0,0,.38)';out.shadowBlur=16;
    out.fillStyle='rgba(9,19,35,.93)';out.fillRect(x,top,w,h);
    out.shadowBlur=0;
    out.fillStyle='#389da7';out.fillRect(x,top,7,h);
    out.fillStyle='#d8b071';out.fillRect(x+7,top,6,30);
    out.fillStyle='#d49291';out.fillRect(x+7,top+30,6,12);
    out.strokeStyle='rgba(228,199,142,.44)';out.lineWidth=1;out.strokeRect(x+.5,top+.5,w-1,h-1);
    out.textAlign='left';out.textBaseline='alphabetic';
    out.font='bold 14px Arial, sans-serif';out.fillStyle='#f3d495';out.fillText('DID YOU KNOW?',x+pad+6,top+25);
    out.fillStyle='#f4f2ec';out.font=size+'px Arial, sans-serif';
    rows.forEach((row,i)=>out.fillText(row,x+pad+6,top+52+i*lineH,w-pad*2-6));
    out.restore();
  }
  function disc(cx,cy,r,seconds){
    out.save();out.translate(cx,cy);
    const vinyl=out.createRadialGradient(-26,-50,20,0,0,r);
    vinyl.addColorStop(0,'#383a44');vinyl.addColorStop(.6,'#11121e');vinyl.addColorStop(1,'#05070c');
    out.fillStyle=vinyl;out.beginPath();out.arc(0,0,r,0,Math.PI*2);out.fill();
    for(let i=0;i<27;i++){
      out.beginPath();out.arc(0,0,r*(.41+i*.021),0,Math.PI*2);out.strokeStyle=i%3===0?'#b8b9c124':'#ffffff12';out.lineWidth=.9;out.stroke();
    }
    out.rotate(reduced.matches?0:seconds*.65);
    out.strokeStyle='#adbfcd35';out.lineWidth=18;out.beginPath();out.arc(0,0,r*.78,-.55,.25);out.stroke();
    out.fillStyle='#276673';out.beginPath();out.arc(0,0,r*.38,0,Math.PI*2);out.fill();
    out.strokeStyle='#d5b774';out.lineWidth=2;out.stroke();
    // Daisy label at the center of the record.
    for(let i=0;i<14;i++){
      out.rotate(Math.PI/7);out.beginPath();out.ellipse(0,-r*.19,r*.048,r*.12,0,0,Math.PI*2);out.fillStyle='#e9dfc8';out.fill();
    }
    out.fillStyle='#d3a24e';out.beginPath();out.arc(0,0,r*.08,0,Math.PI*2);out.fill();
    out.restore();
  }
  function drawPlaceholder(now){
    const time=media.currentTime||0;
    out.fillStyle='#06101d';out.fillRect(0,0,W,H);
    if(poster?.complete&&poster.naturalWidth){
      const zoom=reduced.matches?1:1.035+.017*Math.sin(time/21);
      const scale=Math.max(W/poster.naturalWidth,H/poster.naturalHeight)*zoom;
      const pw=poster.naturalWidth*scale,ph=poster.naturalHeight*scale;
      out.drawImage(poster,(W-pw)/2,(H-ph)/2,pw,ph);
      const shade=out.createLinearGradient(0,H*.45,0,H);
      shade.addColorStop(0,'#02030b00');shade.addColorStop(.55,'#02030b45');shade.addColorStop(1,'#02030bd9');
      out.fillStyle=shade;out.fillRect(0,0,W,H);
    }else{
      const bg=out.createLinearGradient(0,0,W,H);
      bg.addColorStop(0,'#131b37');bg.addColorStop(.55,'#223b55');bg.addColorStop(1,'#0b1021');
      out.fillStyle=bg;out.fillRect(0,0,W,H);
      for(let i=0;i<4;i++){
        out.strokeStyle=['#247c8b','#57c0c2','#d5b36e','#b96976'][i];
        out.lineWidth=[25,8,6,12][i];out.beginPath();out.moveTo(-50,70+i*21);out.lineTo(250,170+i*21);out.stroke();
      }
      disc(724,240,192,time);
    }
    if(track){
      if(analyser&&spectrum&&!signalError&&!blocked&&!media.paused){
        analyser.getByteFrequencyData(spectrum);
        for(let i=0;i<24;i++){
          const h=2+spectrum[2+i*2]/255*33;
          out.fillStyle=i%4===0?'#efca83':'#e5dfc0bc';
          out.fillRect(W-160+i*4,H-45-h,2,h);
        }
      }
    }else{
      out.textAlign='center';out.font='bold 30px Georgia, serif';out.fillStyle='#fff1cb';
      out.fillText('Programming coming soon',W/2,H/2);
    }
    // Low-key analog grain, never applied to finished music videos.
    out.globalAlpha=.20;out.drawImage(still,0,0,W,H);out.globalAlpha=1;
  }
  function drawProgram(now){
    const isVideo=Boolean(track?.video&&media.readyState>=2&&media.videoWidth&&!signalError);
    if(isVideo){
      out.fillStyle='#000';out.fillRect(0,0,W,H);
      const scale=Math.min(W/media.videoWidth,H/media.videoHeight);
      const w=media.videoWidth*scale,h=media.videoHeight*scale;
      out.drawImage(media,(W-w)/2,(H-h)/2,w,h);
    }else drawPlaceholder(now);
    drawCredit(isVideo);drawFact();
    if(!reduced.matches){
      const fade=1-ease((now-transitionAt)/680);
      if(fade>0){out.globalAlpha=fade;out.drawImage(introFrame,0,0);out.globalAlpha=1;}
    }
    revision++;onChange();syncBooklet();
  }
  function tick(now){
    raf=0;if(!active)return;
    if(phase==='intro'){
      const t=Math.min((now-start)/1000,introDuration);
      if(!reduced.matches&&(now-last>=1000/22||t===introDuration)){draw(t);last=now;}
      if(t===introDuration){showBooklet();return;}
    }else if(phase==='program'&&(now-last>=1000/25)){
      drawProgram(now);last=now;
    }
    if(phase!=='menu')raf=requestAnimationFrame(tick);
  }
  function power(on){
    session++;active=on;cancelAnimationFrame(raf);raf=0;screen.hidden=!on;
    resumeButton.hidden=true;
    if(on){
      phase='intro';start=performance.now();last=-Infinity;
      booklet.hide();playStartup();
      draw(reduced.matches?introDuration:0);announce('Broadcast introduction');
      raf=requestAnimationFrame(tick);
    }else{
      phase='off';booklet.hide();stopStartup();stopMedia();announce('Television off');
      revision++;onChange();
    }
  }
  reduced.addEventListener('change',()=>{if(active&&phase==='intro'&&reduced.matches)draw(introDuration);});
  window.LaceyBroadcast={screen,power,get active(){return active;},get revision(){return revision;},set onChange(fn){onChange=fn;}};
})();
