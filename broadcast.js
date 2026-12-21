/* LaceyDaisy — an original, in-room station ident.
   One canvas supplies both the 3D television and the accessible CSS fallback.
   The ending is intentionally held: a future music-video player can replace
   this frame using the same texture feed without changing any room geometry. */
(() => {
  'use strict';
  const screen = document.getElementById('broadcast-screen');
  const ctx = screen.getContext('2d', {alpha:false});
  const W=screen.width=960,H=screen.height=540;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const palette={ink:'#121924',cream:'#fff4d4',lime:'#c9d963',teal:'#70d3c4',pink:'#f18f83',gold:'#f3c65a',plum:'#40304f'};
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const smooth=n=>{n=clamp(n,0,1);return n*n*(3-2*n);};
  const pop=n=>{n=clamp(n,0,1);const t=n-1;return 1+2.1*t*t*t+1.1*t*t;};
  const rnd=(seed)=>{const z=Math.sin(seed*91.713+21.91)*43758.5453;return z-Math.floor(z);};
  let active=false,start=0,raf=0,last=-Infinity,revision=0,onChange=()=>{};
  // Ink grain is made once: no heavy noise loops during animation.
  const grain=document.createElement('canvas');grain.width=480;grain.height=270;
  const gx=grain.getContext('2d');const pixels=gx.createImageData(480,270);
  for(let i=0;i<480*270;i++){
    const v=rnd(i+9);pixels.data[i*4]=pixels.data[i*4+1]=pixels.data[i*4+2]=v>.55?255:0;pixels.data[i*4+3]=Math.floor(29*rnd(i+503));
  }
  gx.putImageData(pixels,0,0);
  function polygon(points,fill){ctx.beginPath();ctx.moveTo(...points[0]);points.slice(1).forEach(p=>ctx.lineTo(...p));ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
  function disc(x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
  function daisy(x,y,r,angle,petals=10){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    for(let i=0;i<petals;i++){
      ctx.rotate(Math.PI*2/petals);
      ctx.beginPath();ctx.ellipse(0,-r*.68,r*.18,r*.46,0,0,Math.PI*2);
      ctx.fillStyle=palette.cream;ctx.fill();
      ctx.strokeStyle=palette.ink;ctx.lineWidth=1.6;ctx.stroke();
    }
    disc(0,0,r*.30,palette.gold);ctx.lineWidth=2;ctx.strokeStyle=palette.ink;ctx.stroke();
    for(let i=0;i<19;i++)disc((rnd(i)*2-1)*r*.17,(rnd(i+14)*2-1)*r*.17,1.15,palette.plum);
    ctx.restore();
  }
  function star(x,y,r,color){
    polygon([[x,y-r],[x+r*.16,y-r*.16],[x+r,y],[x+r*.16,y+r*.16],[x,y+r],[x-r*.16,y+r*.16],[x-r,y],[x-r*.16,y-r*.16]],color);
  }
  function label(value,x,y,font,color,spacing=0){
    ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
    if(!spacing){ctx.fillText(value,x,y);return;}
    const letters=[...value];let width=letters.reduce((sum,c)=>sum+ctx.measureText(c).width,0)+spacing*(letters.length-1);
    let left=x-width/2;ctx.textAlign='left';
    for(const c of letters){ctx.fillText(c,left,y);left+=ctx.measureText(c).width+spacing;}
    ctx.textAlign='center';
  }
  function tape(time){
    // An original block-print collage: asymmetric paper wedges, halftones,
    // checkerboard, and offset ink, inspired by the analog broadcast era.
    ctx.fillStyle=palette.ink;ctx.fillRect(0,0,W,H);
    const reveal=smooth((time-.28)/.72);
    ctx.save();ctx.translate(-180*(1-reveal),0);
    polygon([[0,0],[360,0],[178,540],[0,540]],palette.teal);
    polygon([[0,0],[200,0],[0,335]],palette.plum);
    polygon([[0,392],[207,237],[166,540],[0,540]],palette.pink);
    ctx.restore();
    ctx.save();ctx.translate(180*(1-reveal),0);
    polygon([[960,0],[765,0],[614,540],[960,540]],palette.lime);
    polygon([[960,0],[872,0],[720,290],[960,235]],palette.pink);
    polygon([[960,410],[682,540],[960,540]],palette.teal);
    ctx.restore();
    // Graphic printing textures, restrained around the central type.
    ctx.save();ctx.globalAlpha=.23;
    for(let y=14;y<540;y+=15)for(let x=12;x<960;x+=15){
      if(x<176-y*.11||x>840-(540-y)*.15)disc(x,y,2.3,palette.ink);
    }
    ctx.restore();
    ctx.save();ctx.translate(82,455);ctx.rotate(-.25);
    for(let y=0;y<3;y++)for(let x=0;x<7;x++){
      ctx.fillStyle=(x+y)%2?palette.ink:palette.cream;ctx.fillRect(x*19-65,y*19-30,19,19);
    }
    ctx.restore();
    ctx.save();ctx.translate(873,86);ctx.rotate(.23);
    for(let y=0;y<3;y++)for(let x=0;x<5;x++){
      ctx.fillStyle=(x+y)%2?palette.ink:palette.cream;ctx.fillRect(x*18-45,y*18-27,18,18);
    }
    ctx.restore();
    // Two offset paper pieces frame the title without competing with it.
    ctx.save();ctx.translate(480,267);ctx.rotate(-.045);
    polygon([[-302,-122],[312,-127],[322,110],[-312,119]],palette.plum);
    polygon([[-302,-117],[302,-117],[302,113],[-302,113]],palette.cream);
    ctx.restore();
    ctx.save();ctx.translate(480,267);ctx.rotate(-.045);
    polygon([[-300,3],[302,-9],[302,113],[-302,113]],palette.lime);
    ctx.restore();
    // A warm cream nameplate with offset outline, vintage italic top word,
    // and wide punchy bottom word. Deliberately not any existing channel mark.
    const a=smooth((time-.83)/.53),b=pop((time-1.21)/.56),c=smooth((time-1.87)/.56);
    ctx.save();ctx.globalAlpha=a;ctx.translate(0,(1-a)*-16);
    label('P R E S E N T I N G . . .   A',480,76,'bold 27px Arial, sans-serif',palette.cream);
    ctx.restore();
    ctx.save();ctx.translate(480,267);ctx.scale(Math.max(.001,b),Math.max(.001,b));ctx.rotate(-.045);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='italic bold 123px Georgia, Times New Roman, serif';
    ctx.lineJoin='round';ctx.lineWidth=8;ctx.strokeStyle=palette.ink;
    ctx.fillStyle=palette.pink;ctx.fillText('Lacey',4,-54);ctx.strokeText('Lacey',0,-60);ctx.fillStyle=palette.cream;ctx.fillText('Lacey',0,-60);
    ctx.font='900 133px Arial Black, Impact, sans-serif';
    ctx.lineWidth=13;ctx.strokeStyle=palette.ink;ctx.strokeText('DAISY',7,61);
    ctx.fillStyle=palette.ink;ctx.fillText('DAISY',7,61);
    ctx.strokeStyle=palette.ink;ctx.lineWidth=3;ctx.strokeText('DAISY',0,53);ctx.fillStyle=palette.teal;ctx.fillText('DAISY',0,53);
    ctx.restore();
    ctx.save();ctx.globalAlpha=c;ctx.translate(0,(1-c)*18);
    ctx.fillStyle=palette.ink;ctx.fillRect(281,414,398,51);
    ctx.strokeStyle=palette.cream;ctx.lineWidth=2;ctx.strokeRect(281,414,398,51);
    label('P R O D U C T I O N !',480,440,'bold 28px Arial, sans-serif',palette.cream);
    ctx.restore();
    const accent=smooth((time-1.2)/.8);
    ctx.save();ctx.globalAlpha=accent;
    daisy(178,164,60,-.17+Math.min(time,3)*.13);
    daisy(788,385,73,.24-Math.min(time,3)*.14);
    star(248,414,25,palette.teal);star(717,120,29,palette.gold);
    star(110,335,15,palette.cream);star(845,272,17,palette.ink);
    ctx.restore();
    ctx.globalAlpha=.62;ctx.drawImage(grain,0,0,W,H);ctx.globalAlpha=1;
    ctx.fillStyle='rgba(12,15,24,.095)';for(let y=0;y<H;y+=5)ctx.fillRect(0,y,W,1);
    // A sparse, fleeting analog tracking stripe, never a rapid flash.
    if(time<1.0 && time>.38){
      const track=(time-.38)/.62*H;
      ctx.fillStyle='rgba(255,244,212,.09)';ctx.fillRect(0,track,W,10);
    }
    const v=ctx.createRadialGradient(480,270,210,480,270,570);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.25)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
  }
  function render(time){
    ctx.fillStyle='#05070a';ctx.fillRect(0,0,W,H);
    if(time<.21){
      const s=smooth(time/.21);ctx.fillStyle=palette.cream;ctx.globalAlpha=.3+.7*s;
      ctx.fillRect(W*(1-s)*.5,H*.5-1,W*s,3);ctx.globalAlpha=1;
    }else if(time<.48){
      const s=smooth((time-.21)/.27);
      ctx.save();ctx.beginPath();ctx.rect(0,H*(1-s)/2,W,H*s);ctx.clip();tape(time);ctx.restore();
    }else tape(time);
    revision++;onChange();
  }
  function tick(now){
    raf=0;if(!active)return;
    const time=Math.min((now-start)/1000,3.5);
    if(now-last>=1000/24||time===3.5){render(time);last=now;}
    if(time<3.5)raf=requestAnimationFrame(tick);
  }
  function power(on){
    active=on;cancelAnimationFrame(raf);raf=0;screen.hidden=!on;
    if(on){start=performance.now();last=-Infinity;render(reduce.matches?3.5:0);if(!reduce.matches)raf=requestAnimationFrame(tick);}
    else{revision++;onChange();}
  }
  reduce.addEventListener('change',()=>{if(active&&reduce.matches){cancelAnimationFrame(raf);raf=0;render(3.5);}});
  window.LaceyBroadcast={screen,power,get active(){return active;},get revision(){return revision;},set onChange(fn){onChange=fn;}};
})();
