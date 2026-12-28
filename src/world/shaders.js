// All movement of blocks happens in the vertex shader, so the phone's processor only moves the bones.
const NOISE = /* glsl */ `
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
vec3 h3(float n){return vec3(h1(n),h1(n+3.7),h1(n+9.1))*2.-1.;}
vec4 qmul(vec4 a,vec4 b){return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));}
vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec4 qaxis(vec3 a,float t){return vec4(normalize(a)*sin(t*.5),cos(t*.5));}
vec4 qnear(vec4 a,vec4 b,float t){return normalize(mix(a,dot(a,b)<0.?-b:b,t));}
float land(float t){float u=t-1.;return 1.+2.3*u*u*u+1.3*u*u;}
`;

export const BLOCK_POSE = /* glsl */ `
precision highp float;
attribute vec3 corner; attribute vec3 face;
attribute vec4 aHome; attribute vec4 aTurn; attribute vec4 aSize;   // on the robot: place + bone, turn, size + color + 16 x cut
attribute vec4 aPile;                                               // asleep: place + order of waking
attribute vec4 aCurve, aShape;                                      // the plate's own curve, taper and lean: flat when all are 0
#ifndef INNER
attribute vec4 aFly,aFlyTurn,aFlySize,aInk,aLit;                    // away from the robot: place + how far from being robot, turn, size + heat, color + metal, light + roughness
varying vec4 vInk,vLit;
#ifndef CREW
uniform float uDress;                                                   // the jacket for Contact. The whole part of aPile.w is this block's other color + 1, or 20 for a block that is only there with it
#endif
#endif
float tint_;
uniform vec4 uBones[BONES*2];
uniform float uTime,uWake,uStill;
#ifdef CREW
uniform float uDim[DIMS]; varying float vDim;                           // how lit each robot is, or each room
#endif
uniform vec4 uTouch[4];                                             // place + strength
uniform vec3 uCore;
varying vec3 vP,vN; varying vec4 vInfo; varying vec2 vMix; varying vec4 vCell; varying vec4 vPlate; varying vec3 vTx,vTy;   // cell: place on the plate + is it the front; plate: half size, cut, scale. info: heat, depth in the plate, seed, seam pulse
${NOISE}
/** One full turn round the body, wider in the middle of the way. */
vec3 whirl(vec3 p,float t,float wide){ vec2 o=p.xz-vec2(0.,.2); float r=length(o)+.0001, a=6.2832*t*t*(3.-2.*t); o*=(r+wide)/r; return vec3(mat2(cos(a),sin(a),-sin(a),cos(a))*o+vec2(0.,.2),p.y).xzy; }
#ifdef STEP
uniform vec2 uStairs;   // how far along the robot is, how far the stairs have risen
uniform vec3 uStep;     // the step under a finger: from, to, how much
vec3 poseBlock(out vec3 n){
  float t=clamp(uStairs.y*1.5-aHome.w*.5,0.,1.), e=t*t*(3.-2.*t), up=max(e+.06*sin(3.14159*t)*h1(aHome.x*9.1+aHome.y),.0001); vec3 s=aSize.xyz*vec3(mix(.3,1.,e),up,mix(.3,1.,e)), hs=s*.5, p=vec3(aHome.x-uStairs.x,aHome.y*up,aHome.z); float bev=min(.016,min(hs.x,min(hs.y,hs.z))*.45);
  float near=uStep.z*step(uStep.x,aHome.x)*step(aHome.x,uStep.y), edge=step(2.5,aSize.w)*step(aSize.w,3.5); p.z+=near*.05*h1(aHome.x*5.7+aHome.y*3.1)*step(1.,aHome.z);
  n=face; vTx=vec3(1.,0.,0.); vTy=vec3(0.,1.,0.); vCell=vec4(0.,0.,face.z,0.); vPlate=vec4(hs.xy,0.,0.); vInfo=vec4(near*edge*.5+.55*sin(3.14159*t)*step(.7,h1(aHome.x*3.3+aHome.z*7.)),corner.z*.5+.5,h1(aHome.x*7.3+aHome.y*13.1+aHome.z*31.7),.5); vMix=vec2(0.); tint_=mod(aSize.w,16.); return p+corner*(hs-bev)+face*bev;
}
#else
vec3 poseBlock(out vec3 n){
  float seed=h1(aHome.x*7.3+aHome.y*13.1+aHome.z*31.7+aHome.w), seed2=h1(seed*91.+aPile.x);
  int b=int(aHome.w+.5); vec4 bp=uBones[b*2], bq=uBones[b*2+1];
  vec3 R=bp.xyz+qrot(bq,aHome.xyz*(1.+bp.w)); vec4 rq=qmul(bq,aTurn);   // bp.w: how much this part swells
  float tw=clamp(uWake*1.75-fract(aPile.w)*.75,0.,1.), away=0., sharp=0., inked=0.; vec2 slant=vec2(0.);   // slant: how the two ends of a logo stone are cut
  float ew=clamp(land(tw),0.,1.12), aw=sin(3.14159*tw);
  // asleep: a heap on the floor that breathes a little
  vec4 pq=qmul(qaxis(vec3(0.,1.,0.),seed*6.28),qaxis(h3(seed*50.),.22+seed2*.5*step(.12,aPile.y)));
  vec3 P=aPile.xyz; P.y+=sin(uTime*1.3+seed*6.)*.012*(1.-tw)*uStill;
  vec3 p=mix(P,R,ew); vec4 q=qnear(pq,rq,smoothstep(.15,.95,tw)); vec3 s=aSize.xyz*(1.+bp.w);
  p=whirl(p,tw,aw*(.25+.55*seed)); p.y+=aw*(.1+.45*seed2);
  q=qmul(q,qaxis(h3(seed*20.),aw*5.*(seed-.5)));
  float coat=mod(aSize.w,16.), cut=floor(aSize.w/16.+.01);
  s=mix(min(s,vec3(coat>3.5?.15:.24)),s,smoothstep(.55,1.,tw)); float heat=pow(aw,2.)*.8*step(.62,seed2); tint_=coat;
#ifndef INNER
#ifndef CREW
  float other=floor(aPile.w+.001)-1.; if(other>=0.){ float t=clamp(uDress*1.7-.7*clamp((abs(R.y-4.4)+.5*abs(R.x))/4.4,0.,1.),0.,1.); if(other>18.){ float g=smoothstep(.45,1.,t); s*=max(g,.0001); heat+=(1.-g)*.9; } else { float dip=smoothstep(0.,.45,t)*(1.-smoothstep(.55,1.,t)); s*=1.-.93*dip; heat+=dip*.9; if(t>.5) tint_=other; } }
#endif
  // away from the robot: shift.js has worked out where this block is
#ifdef CREW
  inked=step(1.5,aFly.w); away=aFly.w-2.*inked; p=aFly.xyz; q=aFlyTurn; s=aFlySize.xyz; heat+=aFlySize.w;   // from 2 up: painted its own color, standing still or not
#else
  if(aFly.w>0.){ away=min(aFly.w,1.); if(aFly.w>1.5){ float c=aFly.w-2.; sharp=1.; slant=vec2(floor(c)/200.,fract(c))/.998*5.-2.5; } p=aFly.xyz; q=aFlyTurn; s=aFlySize.xyz; heat+=aFlySize.w; }
#endif
  vInk=aInk; vLit=aLit;
#endif
  // touch: plates near a finger lift, turn and settle
  vec3 outward=qrot(q,vec3(0.,0.,1.)); float awake=smoothstep(.9,1.,tw);
#ifdef CREW
  vDim=uDim[int(aPile.z+.5)];
#else
  for(int i=0;i<4;i++){ vec3 d=p-uTouch[i].xyz; float r=dot(d,d); float k=uTouch[i].w*exp(-r*(i==0?9.:5.))*awake*(1.-smoothstep(0.,.3,away));
    p+=(normalize(d+outward*.2)*.10+outward*.16+h3(seed*9.+float(i))*.07)*k; q=qmul(q,qaxis(h3(seed*5.),k*(1.4*seed-.4))); heat+=k*.55*step(.35,seed2); }
#endif
  // at rest the plates breathe, a wave of light runs out from the heart
  float wave=sin(uTime*1.9-distance(aHome.xyz+bp.xyz,uCore)*3.2); 
#ifndef CREW
  p+=outward*.007*wave*awake*uStill*(1.-away);
#endif
  vec3 hs=s*.5; float bev=min(.016,min(hs.x,min(hs.y,hs.z))*.45)*(1.-.68*sharp);   // the logo's stones have crisper edges
  vec3 l=corner*(hs-bev)+face*bev; vec2 c=clamp(l.xy/hs.xy,-1.,1.); l.x+=l.y*(corner.x>0.?slant.y:slant.x);
  // bend the flat plate onto the body, and flatten it again on its way to being something else
  float keep=min(min(s.x/aSize.x,s.y/aSize.y),1.), curl=1.-smoothstep(0.,.5,away);
#ifdef CREW
  vec4 C=aCurve*vec4(vec3(keep),1.)*curl, D=aShape*vec4(keep,keep,1.,keep)*curl;   // a smaller robot has the same shape
#else
  keep*=keep*curl; vec4 C=aCurve*keep, D=aShape*keep;
#endif
  
  vec3 bent=vec3(l.x*(1.+C.w*c.y)+D.x*c.y+D.w*c.y*c.y, l.y*(1.+D.z*c.x)+D.y*c.x*c.x, l.z+C.x*c.x*c.x+C.y*c.y*c.y+C.z*c.x*c.y);
  vec2 g=vec2(2.*C.x*c.x+C.z*c.y,2.*C.y*c.y+C.z*c.x)/max(hs.xy,vec2(.01)); vec3 nl=normalize(vec3(face.xy-g*face.z,face.z+dot(face.xy,g)));
  n=qrot(q,nl); vTx=qrot(q,normalize(vec3(1.,0.,g.x))); vTy=qrot(q,normalize(vec3(0.,1.,g.y)));
  vCell=vec4(l.xy,face.z,step(1e-5,abs(aCurve.x)+abs(aCurve.y))*step(.004,aSize.x)); vPlate=vec4(hs.xy,cut,0.);
  vInfo=vec4(heat,l.z/max(s.z,.001)+.5,seed,.5+.5*wave); vMix=vec2(away,inked);
  return p+qrot(q,bent);
}
#endif
`;

export const BLOCK_VERTEX = /* glsl */ `
uniform float uFlip; varying float vA;
void main(){ vec3 n; vec3 p=poseBlock(n); vP=p; vN=n; vA=tint_; p.y*=uFlip; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
export const SHADOW_VERTEX = /* glsl */ `uniform mat4 uLight; void main(){ vec3 n; vec3 p=poseBlock(n); gl_Position=uLight*vec4(p,1.); }`;

const LIGHT = /* glsl */ `
uniform mat4 uLight; uniform highp sampler2D uShadow; uniform float uShadowOn; uniform vec3 uEye,uCore; uniform float uGlow,uTime; uniform vec2 uCoat; uniform vec3 uMain,uSecond,uRim,uAir; uniform float uMood;
float shade(vec3 p,vec3 n){ if(uShadowOn<.5) return .85; vec4 q=uLight*vec4(p+n*.07,1.); vec3 c=q.xyz*.5+.5; if(c.x<0.||c.x>1.||c.y<0.||c.y>1.) return 1.;
  // nine looks, weighted by where the point lies between them: a soft edge without steps
  vec2 t=c.xy*SHADOW_SIZE/1.6-.5, f=fract(t), b=(floor(t)+.5)*1.6; vec3 wx=vec3(1.-f.x,1.,f.x), wy=vec3(1.-f.y,1.,f.y); float s=0.;
  for(int i=0;i<3;i++) for(int j=0;j<3;j++) s+=wx[i]*wy[j]*step(c.z-.006,texture2D(uShadow,(b+vec2(float(i-1),float(j-1))*1.6)/SHADOW_SIZE).r); return s*.25; }
vec3 tone(vec3 c){ c*=1.05; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }`;

export const BLOCK_FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vP,vN; varying vec4 vInfo; varying vec2 vMix; varying vec4 vCell,vPlate; varying vec3 vTx,vTy; varying float vA; uniform float uFlip,uDetail;
#ifndef INNER
varying vec4 vInk,vLit;
#endif
#ifdef CREW
varying float vDim;
#endif

float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float cloud(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+1.),f.x),f.y); }
float rbox(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
${LIGHT}
float lobe(float x,float w,float soft){ return (1.-smoothstep(w-soft,w+soft,abs(x))); }
/** A small studio: one big window high on the left, two tall strips behind, a warm floor. */
vec3 studio(vec3 r,float rough){ float s=.05+rough*.7; float az=atan(r.x,r.z), el=r.y;
  vec3 c=mix(vec3(.030,.040,.042),uAir*1.05,smoothstep(-.2,1.,el)); c+=vec3(.16,.09,.04)*(1.-smoothstep(-.9,.1,el));
  c+=vec3(1.5,1.42,1.25)*lobe(az+.75,.34,s)*lobe(el-.52,.26,s)/(1.+rough*2.);
  c+=uRim*lobe(az+2.15,.20,s)*lobe(el-.15,.75,s)/(1.+rough*1.5); c+=vec3(3.2,1.55,.5)*lobe(az-1.95,.20,s)*lobe(el-.1,.7,s)/(1.+rough*1.5);
  c+=vec3(.5,.7,.75)*lobe(az-.9,.16,s)*lobe(el-.25,.5,s); return c; }
void look(float id,vec3 main,vec3 second,vec2 coat,out vec3 base,out float metal,out float rough,out vec3 emit){ base=id>6.5?uMain:main; if(id>6.5&&id<8.5) coat=uCoat; metal=coat.x; rough=coat.y; emit=vec3(0.);
  if(id>.5&&id<1.5){ base=second; } else if(id>1.5&&id<2.5){ base=vec3(.013,.0132,.014); metal=.5; rough=.42; }
  else if(id>2.5&&id<3.5){ base=vec3(.83,.48,.15); metal=1.; rough=.22; } else if(id>3.5&&id<4.5){ base=vec3(.05,.02,.0); emit=vec3(1.25,.36,.045); rough=.6; }
  else if(id>4.5&&id<5.5){ base=vec3(.42,.78,.06); metal=0.; rough=.4; emit=vec3(.16,.34,.02); } else if(id>9.5){ base=vec3(.020,.0195,.020); metal=.5; rough=.34; } else if(id>8.5){ base=vec3(.012,.0118,.012); metal=.25; rough=.2; } else if(id>7.5){ base=uSecond; } else if(id>5.5&&id<6.5){ base=vec3(.012,.0155,.017); metal=.2; rough=.32; } }
void main(){
  if(uFlip<0.&&vP.y<0.) discard;
  vec3 base,emit; float metal,rough,k=smoothstep(.4,.95,vMix.x), kp=max(k,vMix.y); look(vA,uMain,uSecond,uCoat,base,metal,rough,emit);
#ifndef INNER
  base=mix(base,vInk.rgb,kp); metal=mix(metal,vInk.w,kp); rough=mix(rough,vLit.w,kp); emit=mix(emit,vLit.rgb,kp);
#endif
  emit*=(.75+.45*vInfo.w)*uGlow;
  base*=.92+.15*fract(vInfo.z*17.); rough=clamp(rough+.06*(fract(vInfo.z*29.)-.5),.1,.9);
  vec3 n=normalize(vN); float groove=0.;
#ifdef FINE
  // what is cut into a plate. Lines thinner than a pixel fade out instead of flickering
  if(uDetail>.01&&vCell.z>.5&&k<.5){ vec2 p=vCell.xy, hs=vPlate.xy; float px=max(max(fwidth(p.x),fwidth(p.y)),1e-5), cut=floor(vPlate.z+.5), edge=min(hs.x-abs(p.x),hs.y-abs(p.y)), inlay=0.; vec2 tilt=vec2(0.);
    #define LINE(d,w) ((1.-smoothstep((w)-px*.7,(w)+px*.7,d))*min(1.,(w)*2.2/px))
    if(cut>.5&&cut<4.5){ vec2 b=hs-.021; float d=rbox(p,b,.012), w=LINE(abs(d),.0021); groove=w; vec2 dir=abs(p.x)-b.x>abs(p.y)-b.y?vec2(sign(p.x),0.):vec2(0.,sign(p.y)); tilt+=dir*sign(d)*LINE(abs(abs(d)-.003),.0018)*.5; }
    if(cut>1.5&&cut<3.5){ vec2 q=(abs(p)-(hs-.040))*sign(p); float r=length(q), disc=LINE(r,.0105), a=vInfo.z*40.+sign(p.x)*2.+sign(p.y); groove=max(groove,LINE(abs(r-.0122),.0018)); groove=max(groove,LINE(abs(dot(q,vec2(cos(a),sin(a)))),.0016)*step(r,.0078)*.9);
      base=mix(base,vec3(.83,.48,.15),disc); metal=mix(metal,1.,disc); rough=mix(rough,.2,disc); tilt+=q/.0105*disc*smoothstep(.45,1.,r/.0105)*.6; }
    if(cut>2.5&&cut<3.5){ float y=p.y, lane=clamp(floor(p.x/.022+1.5),0.,2.), x=p.x-(lane-1.)*.022, hi=hs.y*.42-lane*.020, lo=-hs.y*.40+lane*.014; float w=LINE(max(abs(x),max(y-hi,lo-y)),.0019); float e=min(length(vec2(x,y-hi)),length(vec2(x,y-lo))); w=max(w*step(.0055,e),LINE(abs(e-.0055),.0019)); inlay=w; }
    if(cut>3.5&&cut<4.5){ float y=(p.y+hs.y*.18)/.0165, row=abs(fract(y)-.5)*.0165; float w=LINE(max(row,max(abs(p.x)-hs.x*.45,abs(p.y+hs.y*.18)-.041)),.0034); groove=max(groove,w); tilt.y+=w*.35; }
    if(cut>4.5){ bool tall=hs.y>hs.x; vec2 q=tall?p.yx:p, h=tall?hs.yx:hs; inlay=LINE(max(abs(q.y),abs(q.x)-h.x*.72),.0030); }
    inlay*=uDetail; groove*=uDetail; tilt*=uDetail; base=mix(base,vec3(.86,.50,.15),inlay); metal=mix(metal,1.,inlay); rough=mix(rough,.18,inlay);
    bool paint=vA<1.5||vA>6.5; float far=clamp(.0022/px,0.,1.)*uDetail;
    if(paint){ float w=cloud(p*46.+vInfo.z*90.)*.62+cloud(p*150.+vInfo.z*50.)*.38; float worn=smoothstep(.60,.70,w+.10*(1.-smoothstep(.002,.014,edge))-.03)*(1.-smoothstep(.004,.013,edge)); base=mix(base,vec3(.13,.11,.09),worn*.55*far); rough=mix(rough,.45,worn*far); }
    float an=vInfo.z*6.28; vec2 sp=mat2(cos(an),sin(an),-sin(an),cos(an))*p; rough=clamp(rough+far*(smoothstep(.94,1.,cloud(vec2(sp.x*18.,sp.y*620.)+vInfo.z*77.))*.16+.07*(cloud(p*26.+vInfo.z*9.)-.5)),.08,.9);
    base*=1.-.88*groove; n=normalize(n+vTx*tilt.x+vTy*tilt.y); }
#endif
  vec3 v=normalize(uEye-vP), r=reflect(-v,n); float nv=max(dot(n,v),0.);
  float ao=mix(1.,mix(.28,1.,smoothstep(-.05,.85,vInfo.y)),vCell.w); ao=mix(ao,1.,max(k,step(5.5,vA)*step(vA,6.5))); ao*=1.-.55*groove;
  vec3 Lk=normalize(mix(vec3(-.50,.72,.62),vec3(-.78,.58,.52),uMood)); float nk=max(dot(n,Lk),0.), sh=nk>0.?mix(.16,1.,shade(vP,n)):0.;
  vec3 lit=mix(vec3(1.0,.94,.84)*1.9,vec3(1.0,.86,.66)*2.0,uMood)*nk*sh; lit+=uRim*mix(.64,.30,uMood)*max(dot(n,normalize(vec3(-.8,.35,-.6))),0.); lit+=vec3(1.,.5,.18)*mix(2.0,.9,uMood)*max(dot(n,normalize(vec3(.85,.2,-.5))),0.);
  lit+=mix(mix(vec3(.06,.045,.03),vec3(.045,.032,.02),uMood),uAir*1.3,n.y*.5+.5);
  vec3 cd=uCore-vP; float d2=dot(cd,cd); vec3 warm=vec3(1.,.42,.10)*uGlow*(.55*max(dot(n,normalize(cd)),0.)+.02)/(.25+d2*2.2); lit+=warm*.8;
  float occ=mix(1.,sh,.45); vec3 f0=mix(vec3(.045),base,metal); vec3 fr=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  vec3 c=base*(1.-metal*.75)*lit*ao; c+=studio(r,rough)*fr*mix(mix(.45,.35,uMood),1.,occ)*ao*mix(1.15,.85,uMood); c+=studio(r,.06)*(.035+.5*pow(1.-nv,5.))*(1.-metal)*ao*occ;
  vec3 h=normalize(Lk+v); float sp=pow(max(dot(n,h),0.),mix(700.,30.,rough)); c+=mix(vec3(1.),base,metal)*sp*sh*mix(5.,.8,rough)*ao;
  // light leaks out between the plates
  c+=vec3(1.5,.46,.07)*uGlow*pow(clamp(1.-vInfo.y*1.35,0.,1.),2.)*(.03+.20*vInfo.w)*(1.-k)*vCell.w;
  c+=emit; float hot=clamp(vInfo.x,0.,1.3); c=mix(c,vec3(1.25,.30,.03),hot*hot*.8);
#ifdef CREW
  c*=vDim;
#endif
  float fade=uFlip<0.?exp(-vP.y*1.15)*.55:1.; gl_FragColor=vec4(tone(c)*fade,1.);
}`;

export const FLOOR_FRAGMENT = /* glsl */ `
precision highp float; varying vec3 vP; uniform float uMirror,uWake; uniform vec3 uTap;
${LIGHT}
void main(){ vec3 v=uEye-vP; float r=length(vP.xz-vec2(0.,.2)); float sh=shade(vP,vec3(0.,1.,0.));
  vec3 c=(uAir*.4+.008)*exp(-r*r*.05)*(.35+.65*sh); c+=mix(uRim*.065,vec3(1.5,1.02,.6)*.014,uMood)*exp(-dot(vP.xz-vec2(-3.4,-.6),vP.xz-vec2(-3.4,-.6))*.22)*.8; c+=mix(vec3(.22,.115,.04),vec3(.12,.06,.02),uMood)*exp(-dot(vP.xz-vec2(3.3,-.4),vP.xz-vec2(3.3,-.4))*.22)*.8;
  float g=abs(r-1.62); float ring=exp(-g*g*900.)+.18*exp(-g*g*16.); float a=atan(vP.x,vP.z); c+=vec3(1.1,.42,.08)*ring*uGlow*(.45+.55*smoothstep(.2,1.,sin(a*3.+uTime*.7)*.5+.5))*(.35+.65*sh);
  float rr=distance(vP.xz,uTap.xy)-uTap.z*3.; c+=vec3(.9,.36,.08)*exp(-rr*rr*60.)*max(0.,1.-uTap.z)*step(.001,uTap.z);
  float fres=pow(1.-normalize(v).y,3.); float alpha=mix(1.,.62-.30*fres,uMirror); alpha=mix(alpha,1.,smoothstep(2.5,5.,r)); alpha*=1.-smoothstep(5.,12.,r);
  c+=mix(uAir*.18,uAir*.05,smoothstep(4.,13.,r)); gl_FragColor=vec4(tone(c),alpha); }`;
export const FLOOR_VERTEX = /* glsl */ `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;

export const BACK_FRAGMENT = /* glsl */ `
precision highp float; varying vec2 vUv; uniform float uAspect,uHorizon,uGlow; uniform vec3 uBackA,uBackB;
void main(){ vec2 p=(vUv-vec2(.5,uHorizon+.22))*vec2(uAspect,1.); float d=length(p*vec2(.8,1.)); vec3 c=mix(uBackA,uBackB,smoothstep(.0,.8,d)); c+=vec3(.10,.035,.01)*exp(-d*d*16.)*uGlow*.6;
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.*2.; gl_FragColor=vec4(c,1.); }`;
export const BACK_VERTEX = /* glsl */ `varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,.9999,1.); }`;

/** The face: a grid of small lights. Each light asks whether it is inside an eye or the mouth. */
export const FACE_VERTEX = /* glsl */ `varying vec2 vUv; varying vec3 vW,vNn; uniform vec4 uHeadP,uHeadQ;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){ vUv=uv; vec3 l=position*(uHeadP.w>0.?uHeadP.w:1.); vW=uHeadP.xyz+qr(uHeadQ,l); vNn=qr(uHeadQ,normal); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
export const FACE_FRAGMENT = /* glsl */ `
precision highp float; varying vec2 vUv; varying vec3 vW,vNn; uniform vec4 uFace[5]; uniform vec3 uEye,uAir; uniform float uTime,uFade;
// face 0 and 1: left and right eye as width, height, upper lid (1 open), its slant. 2: lower lids, mouth curve, mouth width. 3: mouth open, mouth shift, look x, look y. 4: brightness, tears of joy, star, blush
float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  vec2 grid=vec2(62.,42.), g=vUv*grid, cell=(floor(g)+.5)/grid, f=fract(g)-.5; vec2 p=(cell-.5)*vec2(2.,1.37); vec4 M=uFace[3]; float on=0., code=floor(uFace[4].y/10.); if(fract(sin(dot(floor(g*.25),vec2(12.99,78.23)))*4375.5)>=uFace[4].y) discard;
  for(int i=0;i<2;i++){ float s=i==0?-1.:1.; vec4 E=i==0?uFace[0]:uFace[1]; float low=i==0?uFace[2].x:uFace[2].y; vec2 c=vec2(s*(.40+(code>.5&&abs(code-3.)>.1?.07:0.)),.09)+M.zw*vec2(.17,.13), q=p-c; vec2 b=max(E.xy*(1.+M.z*s*.10),vec2(.02,.018)); float d=box(q,b,min(.15,min(b.x,b.y)));
    d=max(d,q.y-(E.z*2.-1.)*b.y*1.02-q.x*s*E.w); // upper lid
    d=max(d,b.y*(.58+1.66*low)-length(q-vec2(0.,-b.y*1.6))); // lower lid, pushed up by the cheek
    float star=abs(q.x)+abs(q.y)*.85+2.6*abs(q.x*q.y)/.2-.27; d=mix(d,star,uFace[4].z); on=max(on,(1.-smoothstep(-.010,.018,d))); }
  // mouth: a soft curve with round ends. Open, it is a small round o, never a grin
  vec2 m=p-vec2(M.z*.10+M.y,-.36+M.w*.05); float w=max(uFace[2].w,.02), xe=clamp(m.x/w,-1.,1.), dm=length(vec2(m.x-xe*w,m.y-uFace[2].z*(xe*xe-.5)*.16+M.x*.05))-.023-M.x*.075; if(code<.5) on=max(on,(1.-smoothstep(-.008,.016,dm))*.85);
  // the crew's signs: a question mark, a tick, dots while thinking, a lightbulb
  if(code>.5){ vec2 q=p-vec2(M.z*.17,-.01+M.w*.10); float d=9.;
    if(code<1.5){ d=abs(length(q-vec2(0.,.17))-.135)-.048; if(q.x<0.&&q.y<.17) d=max(d,.17-q.y-.01); d=min(d,box(q-vec2(0.,-.05),vec2(.048,.085),.01)); d=min(d,box(q-vec2(0.,-.29),vec2(.055,.055),.02)); }
    else if(code<2.5){ vec2 a=q-vec2(-.05,-.22), b1=vec2(-.15,.15), b2=vec2(.24,.40); d=min(length(a-b1*clamp(dot(a,b1)/dot(b1,b1),0.,1.)),length(a-b2*clamp(dot(a,b2)/dot(b2,b2),0.,1.)))-.055; }
    else if(code<3.5){ float n=mod(uFace[4].y,10.); for(int i=0;i<3;i++) if(float(i)<n) d=min(d,length(p-vec2(M.z*.10+(float(i)-1.)*.17,-.36+.05*sin(3.14*clamp(n-float(i),0.,1.))))-.058); }
    else { d=min(length(q-vec2(0.,.12))-.165,box(q-vec2(0.,-.045),vec2(.085,.05),.01)); d=min(d,box(q-vec2(0.,-.155),vec2(.085,.022),.005)); d=min(d,box(q-vec2(0.,-.235),vec2(.055,.022),.005)); }
    on=max(on,(1.-smoothstep(-.008,.016,d))*1.15); }
  vec2 bl=vec2(abs(p.x-M.z*.12)-.70,p.y+.16); float blush=(1.-smoothstep(.05,.16,length(bl*vec2(1.,1.5))))*uFace[4].w;
  float scan=.92+.08*sin(uTime*3.+cell.y*20.), lamp=uFace[4].x, r2=dot(f,f), px=max(fwidth(g.x),fwidth(g.y)); on*=lamp; float blur=smoothstep(.16,.40,px), dot_=mix((1.-smoothstep(.34,.46,max(abs(f.x),abs(f.y)))),.82,blur); r2=mix(r2,.12,blur);
  vec3 v=normalize(uEye-vW), n=normalize(vNn), r=reflect(-v,n); float az=atan(r.x,r.z); float win=(1.-smoothstep(.30,.42,abs(az+.62)))*(1.-smoothstep(.18,.30,abs(r.y-.45)));
  vec3 c=vec3(.007)+uAir*.16*dot_; c+=vec3(1.9,1.22,.52)*on*dot_*scan*(1.15-.9*r2)+vec3(.30,.14,.035)*on; c+=vec3(1.1,.28,.10)*blush*dot_*.55*lamp; c+=vec3(.17,.175,.18)*win+uAir*1.1*pow(1.-max(dot(n,v),0.),4.);
  vec2 e=abs(vUv-.5)*vec2(1.,.72); c*=(1.-.55*smoothstep(.44,.5,max(e.x,e.y+.14)))*uFade;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`;

/** Cables: a curve between two bones, wrapped in a braid. */
export const CABLE_VERTEX = /* glsl */ `
precision highp float; attribute vec2 aRing; attribute vec4 aA,aAd,aB,aBd; uniform vec4 uBones[BONES*2]; uniform vec2 uCable; uniform float uFlip; varying vec3 vP,vN; varying vec3 vC;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 at(vec4 a){ int b=int(a.w+.5); return uBones[b*2].xyz+qr(uBones[b*2+1],a.xyz); }
void main(){ vec3 p0=at(aA), p1=at(vec4(aA.xyz+aAd.xyz,aA.w)), p3=at(aB), p2=at(vec4(aB.xyz+aBd.xyz,aB.w)); float t=aRing.y, u=1.-t, inner=step(9.5,aBd.w), color=aBd.w-10.*inner;
  vec3 c=u*u*u*p0+3.*u*u*t*p1+3.*u*t*t*p2+t*t*t*p3, d=normalize(3.*u*u*(p1-p0)+6.*u*t*(p2-p1)+3.*t*t*(p3-p2)), x=normalize(cross(d,vec3(.13,.21,.97))), y=cross(d,x);
  vec3 n=x*cos(aRing.x)+y*sin(aRing.x); float end=smoothstep(.0,.03,min(t,u)); float r=aAd.w*mix(uCable.x,uCable.y,inner)*(1.+.45*(1.-smoothstep(.05,.07,min(t,u)))); vP=c+n*r; vN=n; vC=vec3(aRing.x,t*distance(p0,p3)*1.25/max(aAd.w,.001),color+step(min(t,u),.06)*(3.-color)); vec3 q=vP; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`;
export const CABLE_FRAGMENT = /* glsl */ `
precision highp float; varying vec3 vP,vN; varying vec3 vC;
${LIGHT}
void main(){ bool gold=vC.z>2.5; vec3 base=gold?vec3(.83,.48,.15):vec3(.018,.0175,.018), n=normalize(vN), v=normalize(uEye-vP), r=reflect(-v,n); float px=fwidth(vC.y), braid=sin(vC.x*3.+vC.y*2.2)*sin(vC.x*3.-vC.y*2.2)*(1.-smoothstep(.3,1.2,px)); float groove=(1.-smoothstep(-.25,.35,braid))*.45*(1.-smoothstep(.3,1.2,px));
  vec3 Lk=normalize(vec3(-.5,.72,.62)); float nk=max(dot(n,Lk),0.), sh=shade(vP,n); vec3 cd=uCore-vP; float d2=dot(cd,cd); vec3 lit=vec3(1.,.94,.84)*1.9*nk*sh+uAir*1.3+vec3(1.,.42,.1)*uGlow*.5*max(dot(n,normalize(cd)),0.)/(.25+d2*2.2)+uRim*.4*max(dot(n,normalize(vec3(-.8,.35,-.6))),0.);
  vec3 c=base*lit*(gold?.5:1.)*(1.-groove); float sp=pow(max(dot(n,normalize(Lk+v)),0.),gold?90.:26.); c+=(gold?base*2.4:vec3(.16))*sp*sh; if(gold) c+=base*(.25+.9*smoothstep(.1,.8,r.y)+.7*smoothstep(.3,.9,r.x)); c+=uRim*.05*pow(1.-max(dot(n,v),0.),3.); gl_FragColor=vec4(tone(c),1.); }`;
