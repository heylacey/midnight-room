/* Midnight Room — zero-dependency WebGL interior.
   All dimensions are world-space meters. Edit ROOM and TV bounds in the shader
   to add decor later. The wallpaper file is the Royal Damask artwork. */
(() => {
'use strict';
const room = document.getElementById('room');
const canvas = document.getElementById('view');
const artButton=document.getElementById('art-action');
const lampButton=document.getElementById('lamp-action');
const tvButton=document.getElementById('tv-action');
const broadcast=window.LaceyBroadcast;
const stage=document.getElementById('broadcast-stage');
let onBroadcastChange=()=>{};
const entryStart=4.55;
function entryProgress(){
  return Math.max(0,Math.min(1,(broadcast.elapsed-entryStart)/(broadcast.duration-entryStart)));
}
function curve(t){return t*t*(3-2*t);}
function syncPresentation(){
  const t=tvFocused?entryProgress():0;
  // The first part of the move is real camera travel. A last gentle blend
  // replaces the remaining bezel/walls with the independent video feed.
  const blend=curve(Math.max(0,Math.min(1,(t-.53)/.47)));
  stage.style.opacity=String(blend);
  room.classList.toggle('tv-entering',tvFocused&&t>0);
  room.classList.toggle('tv-screen',tvFocused&&t>=.9);
}
broadcast.onChange=()=>{syncPresentation();onBroadcastChange();};
let tvWanted=false,tvFocused=false,onTvChange=()=>{resizeFallbackTV();};
function toggleTV(){
  tvWanted=!tvWanted;
  tvButton.setAttribute('aria-pressed',String(tvWanted));
  tvButton.setAttribute('aria-label',tvWanted?'Turn television off and return to the room':'Turn television on — play LaceyDaisy intro');
  room.classList.toggle('tv-lit',tvWanted);
  tvFocused=tvWanted;
  room.classList.toggle('tv-focused',tvFocused);
  broadcast.power(tvWanted);
  onTvChange();
}
tvButton.addEventListener('click',toggleTV);
const lampFallback=document.getElementById('fallback-lamp');
const fallback=document.querySelector('.fallback');
const fallbackArt=document.querySelector('.fallback-art');
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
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
  const innerW=Math.max(1,w-6)*.75,innerH=Math.max(1,h-6);
  const enterScale=Math.min(r.width/innerW,r.height/innerH);
  fallback.style.setProperty('--tv-enter-scale',enterScale);
  fallback.style.setProperty('--tv-enter-x',(r.width*.5-centerX*enterScale)+'px');
  fallback.style.setProperty('--tv-enter-y',(r.height*.5-centerY*enterScale)+'px');
}
let onArtChange=()=>{
  resizeFallbackApproach();
  setArtFocus(!artFocused);
};
artButton.addEventListener('click',()=>onArtChange());
room.addEventListener('click',e=>{
  if(artFocused&&!e.target.closest?.('.scene-control'))onArtChange();
});
document.addEventListener('keydown',e=>{
  if((e.key==='Escape'||e.key==='Home')&&tvFocused){
    e.preventDefault();toggleTV();
  }else if(artFocused&&(e.key==='Escape'||e.key==='Home')){
    e.preventDefault();onArtChange();
  }
});
window.addEventListener('resize',()=>{resizeFallbackApproach();resizeFallbackTV();});
function toggleLamp(){
  lampWanted=!lampWanted;
  lampButton.setAttribute('aria-pressed',String(lampWanted));
  lampButton.setAttribute('aria-label',lampWanted?'Turn floor lamp off':'Turn floor lamp on');
  lampFallback.src=lampWanted?'lamp-on.webp':'lamp-off.webp';
  room.classList.toggle('lamp-lit',lampWanted);
  onLampChange();
}
lampButton.addEventListener('click',toggleLamp);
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
uniform sampler2D uCabinet;
uniform float uCabinetReady;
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
// The supplied empty walnut display cabinet, standing to the right of the TV.
// Its transparent front artwork is anchored parallel to the rear wall.
const vec3 CABINET_BASE=vec3(2.60,.002,-3.76);
const vec2 CABINET_SIZE=vec2(1.203,2.75);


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
onBroadcastChange=()=>schedule();
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
let yaw=0,pitch=0,targetYaw=0,targetPitch=0,lastTime=0,raf=0,loaded=false,drag=null,dirty=true,lampLevel=lampWanted?1:0;
onLampChange=()=>{if(reduced.matches)lampLevel=lampWanted?1:0;schedule();};
// Project the world-space hit regions through exactly the same camera as
// the renderer. Transparent, accessible buttons track their objects.
const homeCamera=[0,1.57,1.25],artCenter=[-2.60,1.9175,-4.115],tvCenter=[0,1.9175,-4.065];
let camera=homeCamera.slice(),flight=null;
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
function insideTV(){
  const r=room.getBoundingClientRect(),aspect=Math.max(.1,r.width/Math.max(1,r.height));
  const ty=clamp(.79/aspect,.36,.64);
  // Match the projected 4:3 title area to the full-screen presentation
  // canvas exactly. The actual media is never stretched or cropped.
  const distance=Math.max((2.652*.75)/(2*ty*aspect),1.487/(2*ty));
  return [0,tvCenter[1],Math.min(3.72,tvCenter[2]+distance)];
}
function focusTV(){
  const t=curve(entryProgress());
  const near=closeTV(),inside=insideTV();
  return near.map((v,i)=>mix(v,inside[i],t));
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
  if(!loaded||!artLoaded||tvFocused||flight?.kind==='tv')return;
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
}
function updateControls(){
  const r=room.getBoundingClientRect();
  if(!r.width||!r.height)return;
  const artCorners=[];
  for(const x of [-2.60-.68,-2.60+.68])for(const y of [1.9175-.8255,1.9175+.8255])artCorners.push([x,y,-4.115]);
  placeControl(artButton,artCorners,r,artLoaded&&!tvFocused&&flight?.kind!=='tv');
  const tvCorners=[];
  for(const x of [-1.35,1.35])for(const y of [1.15,2.685])tvCorners.push([x,y,-4.065]);
  if(tvFocused&&room.classList.contains('tv-screen')){
    tvButton.hidden=false;
    Object.assign(tvButton.style,{left:'0px',top:'0px',width:'100%',height:'100%'});
  }else placeControl(tvButton,tvCorners,r,!artFocused&&(!flight||flight.kind==='tv'));
  const shadeCorners=[];
  for(const x of [-lampWidth*.5,lampWidth*.5])for(const y of [lampHeight*.715,lampHeight]){
    shadeCorners.push([lampBase[0]+lampRight[0]*x,lampBase[1]+y,lampBase[2]+lampRight[2]*x]);
  }
  placeControl(lampButton,shadeCorners,r,lampTexturesLoaded===2&&!artFocused&&!tvFocused&&!flight);
}
for(const button of [artButton,lampButton,tvButton]){
  button.addEventListener('pointerenter',()=>{if(!artFocused&&!tvFocused&&!flight){targetYaw=yaw;targetPitch=pitch;}});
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
  size();gl.uniform2f(uRes,canvas.width,canvas.height);gl.uniform2f(uLook,yaw,pitch);gl.uniform3fv(uCamera,camera);gl.uniform1f(uLampLevel,lampLevel);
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
    const end=flight.approach?(flight.kind==='tv'?focusTV():closeCamera()):homeCamera;
    camera=flight.position.map((value,i)=>mix(value,end[i],travel));
    if(flight.approach){
      // Turn toward the artwork first, then actually move toward it in the 3D room.
      const aim=flight.kind==='tv'?aimAtTV(camera):aimAtArt(camera),turn=smooth(clamp(progress/.50,0,1));
      yaw=mix(flight.yaw,aim[0],turn);pitch=mix(flight.pitch,aim[1],turn);
    }else{
      yaw=mix(flight.yaw,0,travel);pitch=mix(flight.pitch,0,travel);
    }
    targetYaw=yaw;targetPitch=pitch;
    if(progress===1){flight=null;}else cameraMoving=true;
  }else if(tvFocused){
    camera=focusTV();[yaw,pitch]=aimAtTV(camera);targetYaw=yaw;targetPitch=pitch;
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
  const moving=cameraMoving||lightMoving;
  draw();if(moving)raf=requestAnimationFrame(frame);else lastTime=0;
}
function schedule(){if(loaded&&!raf)raf=requestAnimationFrame(frame);}
function setLook(x,y){if(artFocused||tvFocused||flight)return;targetYaw=clamp(x,-.37,.37);targetPitch=clamp(y,-.22,.22);schedule();}
function center(){setLook(0,0);}
room.addEventListener('pointermove',e=>{
  if(artFocused||tvFocused||flight||e.target.closest?.('.scene-control'))return;
  const r=room.getBoundingClientRect();
  if(e.pointerType==='touch'||drag){
    if(!drag||drag.id!==e.pointerId)return;
    setLook(drag.yaw-(e.clientX-drag.x)*.0023,drag.pitch+(e.clientY-drag.y)*.0023);
  } else if(!reduced.matches){setLook(((e.clientX-r.left)/r.width*2-1)*.37,(1-(e.clientY-r.top)/r.height*2)*.22);}
});
room.addEventListener('pointerdown',e=>{
  if(artFocused||tvFocused||flight||e.target.closest?.('.scene-control'))return;
  if(e.pointerType==='touch'||e.pointerType==='pen'){
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:targetYaw,pitch:targetPitch};
    room.setPointerCapture(e.pointerId);
  }
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])room.addEventListener(type,()=>{drag=null;});
room.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!drag&&!artFocused&&!tvFocused&&!flight)center();});
room.addEventListener('keydown',e=>{
  if(artFocused||tvFocused||flight)return;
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
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();room.classList.remove('ready');loaded=false;flight=null;setArtFocus(false);onTvChange=resizeFallbackTV;resizeFallbackTV();onArtChange=()=>{resizeFallbackApproach();setArtFocus(!artFocused);};});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
const image=new Image();
image.onload=()=>{
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.generateMipmap(gl.TEXTURE_2D);
  loaded=true;lampLevel=lampWanted?1:0;draw();room.classList.add('ready');if(tvFocused)startTVFlight();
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
  gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1f(uCabinetReady,1.);
  if(loaded)draw();
};
cabinetImage.onerror=()=>console.error('Midnight Room: cabinet unavailable');
cabinetImage.src='display-cabinet.webp';
})();
