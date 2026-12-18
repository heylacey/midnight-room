/* Midnight Room — zero-dependency WebGL interior.
   All dimensions are world-space meters. Edit ROOM and TV bounds in the shader
   to add decor later. The wallpaper file is the Royal Damask artwork. */
(() => {
'use strict';
const room = document.getElementById('room');
const canvas = document.getElementById('view');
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
uniform sampler2D uWallpaper;
out vec4 outColor;

const vec3 ROOM_MIN=vec3(-3.85,0.,-4.20);
const vec3 ROOM_MAX=vec3(3.85,3.15,4.0);
const vec3 TV_MIN=vec3(-1.35,1.15,-4.15);
const vec3 TV_MAX=vec3(1.35,2.685,-4.065);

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
// Midnight-blue lacquered coffers, hand-gilded mouldings and small floral rosettes.
float trimBand(float distanceFromEdge,float center,float halfWidth,float aa){
  return 1.-smoothstep(halfWidth,halfWidth+aa,abs(distanceFromEdge-center));
}
vec3 ceilingFinish(vec2 pos){
  vec2 lo=ROOM_MIN.xz,hi=ROOM_MAX.xz;
  vec2 wallDist=min(pos-lo,hi-pos);
  float border=min(wallDist.x,wallDist.y);
  float aa=clamp(length(fwidth(pos))*.55,.001,.018);
  vec3 navy=vec3(.094,.155,.196);
  vec3 brass=vec3(.62,.435,.245);
  vec2 inset=vec2(.24);
  vec2 panelSize=(hi-lo-2.*inset)/vec2(4.,4.);
  vec2 panel=fract((pos-lo-inset)/panelSize);
  vec2 edge=min(panel,1.-panel)*panelSize;
  float e=min(edge.x,edge.y);
  float grain=noise(pos*42.);
  float plaster=noise(pos*2.5);
  vec3 c=navy*(.95+.08*plaster+.028*grain);
  // Raised rails and sloping inner edges suggest traditional boxed coffers.
  c=mix(vec3(.052,.090,.122),c,smoothstep(.045,.18,e));
  c+=vec3(.065,.080,.087)*exp(-pow((e-.075)/.033,2.));
  c*=.82+.18*smoothstep(.10,.22,e);
  float rim=trimBand(e,.105,.011,aa);
  float inner=trimBand(e,.153,.0045,aa);
  c=mix(c,brass*(.76+.24*grain),rim);
  c=mix(c,brass*.73,inner*.85);
  // Delicate daisy-shaped gilt ornaments inside the panels.
  vec2 q=(panel-.5)*panelSize;
  float r=length(q),theta=atan(q.y,q.x);
  float petals=.112+.046*cos(theta*8.);
  float motif=trimBand(r,petals,.0045,aa);
  motif=max(motif,trimBand(r,.175,.0035,aa)*.75);
  motif=max(motif,1.-smoothstep(.025,.025+aa,r));
  c=mix(c,brass*.87,motif*.78);
  // A continuous double-stripe cornice frames all the coffers.
  vec3 cornice=vec3(.064,.105,.137);
  cornice+=vec3(.052,.067,.073)*exp(-pow((border-.132)/.048,2.));
  cornice=mix(cornice,brass*.92,trimBand(border,.074,.012,aa));
  cornice=mix(cornice,brass*.74,trimBand(border,.205,.007,aa));
  c=mix(cornice,c,smoothstep(.232,.247,border));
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
void main(){
  vec2 screen=(gl_FragCoord.xy/uResolution)*2.-1.;
  float aspect=uResolution.x/uResolution.y;
  // Same room on every screen: landscape frames the two corners, portrait
  // retains a comfortable vertical field of view instead of stretching the scene.
  float tanY=clamp(.79/aspect,.36,.64);
  vec3 ro=vec3(0.,1.57,1.25);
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
      } else {
        c=vec3(.044,.046,.049);
        c*=.9+.15*max(0.,xy.y);
      }
    } else {c*=.6;}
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
const uRes=gl.getUniformLocation(program,'uResolution'),uLook=gl.getUniformLocation(program,'uLook');
const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
gl.uniform1i(gl.getUniformLocation(program,'uWallpaper'),0);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
let yaw=0,pitch=0,targetYaw=0,targetPitch=0,lastTime=0,raf=0,loaded=false,drag=null,dirty=true;
function size(){
  const r=room.getBoundingClientRect();
  // Bound pixel cost on high-DPI phones and large Wix embeds.
  const scale=Math.min(devicePixelRatio||1,1.6,1800/Math.max(r.width,r.height,1));
  const w=Math.max(1,Math.round(r.width*scale)),h=Math.max(1,Math.round(r.height*scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;dirty=true;}
  gl.viewport(0,0,w,h);
}
function draw(){
  size();gl.uniform2f(uRes,canvas.width,canvas.height);gl.uniform2f(uLook,yaw,pitch);
  gl.drawArrays(gl.TRIANGLES,0,3);dirty=false;
}
function frame(time){
  raf=0;if(!loaded)return;
  const dt=lastTime?Math.min((time-lastTime)/1000,.06):.016;lastTime=time;
  const ease=reduced.matches?1:1-Math.exp(-dt*9);
  yaw+=(targetYaw-yaw)*ease;pitch+=(targetPitch-pitch)*ease;
  const moving=Math.abs(targetYaw-yaw)+Math.abs(targetPitch-pitch)>.00015;
  if(!moving){yaw=targetYaw;pitch=targetPitch;}
  draw();if(moving)raf=requestAnimationFrame(frame);else lastTime=0;
}
function schedule(){if(loaded&&!raf)raf=requestAnimationFrame(frame);}
function setLook(x,y){targetYaw=clamp(x,-.37,.37);targetPitch=clamp(y,-.22,.22);schedule();}
function center(){setLook(0,0);}
room.addEventListener('pointermove',e=>{
  const r=room.getBoundingClientRect();
  if(e.pointerType==='touch'||drag){
    if(!drag||drag.id!==e.pointerId)return;
    setLook(drag.yaw-(e.clientX-drag.x)*.0023,drag.pitch+(e.clientY-drag.y)*.0023);
  } else if(!reduced.matches){setLook(((e.clientX-r.left)/r.width*2-1)*.37,(1-(e.clientY-r.top)/r.height*2)*.22);}
});
room.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||e.pointerType==='pen'){
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:targetYaw,pitch:targetPitch};
    room.setPointerCapture(e.pointerId);
  }
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])room.addEventListener(type,()=>{drag=null;});
room.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!drag)center();});
room.addEventListener('keydown',e=>{
  const step=.09;
  switch(e.key){
    case 'ArrowLeft':setLook(targetYaw-step,targetPitch);break;
    case 'ArrowRight':setLook(targetYaw+step,targetPitch);break;
    case 'ArrowUp':setLook(targetYaw,targetPitch+step);break;
    case 'ArrowDown':setLook(targetYaw,targetPitch-step);break;
    case 'Home':case 'Escape':center();break;
    default:return;
  }
  e.preventDefault();
});
new ResizeObserver(()=>{dirty=true;schedule();}).observe(room);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();room.classList.remove('ready');loaded=false;});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
const image=new Image();
image.onload=()=>{
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.generateMipmap(gl.TEXTURE_2D);
  loaded=true;draw();room.classList.add('ready');
};
image.onerror=()=>console.error('Midnight Room: wallpaper unavailable');
image.src='royal-damask.webp';
})();
