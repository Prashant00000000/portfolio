// The world of scene 3: a red supergiant that falls in on itself and explodes, and the glowing gas it leaves behind.
// The ship is always at the origin and the axes do not turn with it. The gas flies apart so that every part keeps its place in the picture and only the
// scale grows (a real explosion in empty space does the same), so all of it is worked out in units of the present radius: the ship stands at uC, the front at 1.
// The gas hangs in thin shells, one inside the other, cut out of 3D noise. A line of sight meets each shell at most twice, so nothing has to be marched step by step.
import * as T from '../vendor/three.module.min.js';
import { fsMat, pass, noise3D } from './blackhole.js';
import { bbTexture, milkyCube, starList } from './sky.js';
import { ESCORT } from './voyage.js';
import { BB_T0, BB_T1 } from './gr.js';

const { max, min, floor } = Math, V = (x, y, z) => new T.Vector3(x, y, z);
const ADD = { depthTest: true, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };

export async function makeNebula(R, o = {}) {
  const step = o.step || (async () => {}), [cube, list] = await Promise.all([milkyCube(R), starList()]); await step(.4);
  const RT = (w, h, mip) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: !!mip });
  const mir = RT(320, 180, true), gas = RT(4, 4), PIC = { value: new T.Vector4(-1, -1, 1, 1) }, PICW = { value: new T.Vector4(-1, -1, 1, 1) }, FULL = new T.Vector4(-1, -1, 1, 1), keep = new T.Vector4();

  /* ---------- shared by all shaders here ---------- */
  const U = { tBB: { value: bbTexture() }, tN: { value: noise3D() }, tMw: { value: cube.texture }, tGas: { value: gas.texture }, uInvP: { value: new T.Matrix4() }, uCamW: { value: new T.Matrix4() }, uPix: { value: .001 }, uT: { value: 0 }, uDark: { value: 1 }, uMw: { value: .5 }, uSky: { value: new T.Matrix3() }, uGain: { value: .8 },
    uG: { value: new T.Vector4(10, 4, -36, 14) }, uMoon: { value: new T.Vector4(0, 0, -10, 0) } };      // the star and a planet: centre and radius
  const vert = `uniform vec4 uPic; varying vec2 vU; void main(){ vec2 p=mix(uPic.xy,uPic.zw,uv); vU=p*.5+.5; gl_Position=vec4(p,1.,1.); }`, full = { vertexShader: vert, depthTest: true };
  const HEAD = `precision highp float; precision highp sampler3D; uniform sampler3D tN; uniform sampler2D tBB; uniform samplerCube tMw; uniform mat3 uSky; uniform float uPix,uT,uDark,uMw; uniform mat4 uInvP,uCamW; varying vec2 vU;
    vec3 eye(vec2 u){ vec4 p=uInvP*vec4(u*2.-1.,1.,1.); return normalize(mat3(uCamW)*(p.xyz/p.w)); }
    vec3 heat(float T, float pw){ vec4 q=textureLod(tBB,vec2(clamp(log(T/${BB_T0}.)/${Math.log(BB_T1 / BB_T0).toFixed(5)},.002,.998),.5),0.); return q.rgb*exp(q.a*pw); }
    vec3 milky(vec3 d){ vec3 c=textureLod(tMw,uSky*d,0.).rgb; return mix(vec3(dot(c,vec3(.3,.55,.15))),c,.8)*uMw; }`;

  /* ---------- 1. the red supergiant, with a planet and a small ship in front of it ---------- */
  const aU = { ...U, uPic: PIC, uBoil: { value: 1 }, uHot: { value: 0 }, uWhite: { value: 0 }, uSoft: { value: 1 }, uGap: { value: 0 }, uLit: { value: 1 }, uEsc: { value: new T.Vector4(0, 0, 0, 0) }, uEscL: { value: 0 }, uEscV: { value: new T.Vector2(-.80, .46) } };
  const giantM = fsMat(aU, `${HEAD} uniform vec4 uG,uMoon,uEsc; uniform vec2 uEscV; uniform float uBoil,uHot,uWhite,uSoft,uGap,uLit,uEscL,uGain; const vec3 CR=vec3(1.,.20,.17);
    ${ESCORT}
    vec4 giant(vec3 d){
      float b=dot(uG.xyz,d); if(b<=0.) return vec4(0.); float h2=max(dot(uG.xyz,uG.xyz)-b*b,0.), R=uG.w, h=sqrt(h2), px=b*uPix, a=0.; vec3 c=vec3(0.), s=(d*b-uG.xyz)/max(h,1e-4);
      vec4 Fq=textureLod(tN,s*1.7+uT*.012*uBoil,log2(max(px/R*220.,1.))); float rim=R*(1.+.030*(Fq.g-.5)*uSoft); if(h<rim+R*.02){ float z=sqrt(max(R*R-h2,0.)), mu=z/R; vec3 n=normalize(d*(b-z)-uG.xyz), w=vec3(.3*uT,uT,.6*uT)*.011*uBoil; a=smoothstep(rim+px+R*.011*uSoft,rim-px-R*.016*uSoft,h);
        // a few huge cells of rising gas, smaller ones inside them, and dark lanes where the gas sinks again
        float l=log2(max(px/R/max(mu,.12)*64.,1.)); vec4 A=textureLod(tN,n*.42+.3+w,max(l-1.2,0.)), B=textureLod(tN,n*1.25+(A.rga-.5)*.60-w*1.6,l), C=textureLod(tN,n*4.1+(B.rga-.5)*.45+w*3.,l+1.6);
        float lane=B.b*.55+C.b*.45, v=.66*smoothstep(.30,.70,A.r*.62+B.r*.40)+.46*smoothstep(.34,.70,B.g*.45+C.r*.58)-.46*smoothstep(.60,.96,lane); v=v*mix(.72,1.,mu)-.10*(1.-mu)+uHot*(.35+.65*A.r);
        c=vec3(1.,.045,.030)*.20+vec3(1.,.145,.060)*1.30*smoothstep(-.05,.70,v)+vec3(1.,.50,.21)*2.5*pow(clamp(v,0.,1.5),3.2); c=mix(c,vec3(.78,.88,1.)*(1.4+2.2*v),uWhite)*uLit; float cr=smoothstep(.74,1.,lane); c+=vec3(1.,.80,.74)*cr*cr*uGap*3.2; }
      // the air of the star: a thin glowing skin, tongues of gas, and a wide halo
      float x=max(h-R,0.)/R; vec4 P=textureLod(tN,s*.62+uT*.006*uBoil,1.), Q=textureLod(tN,s*2.1+vec3(x*1.6)+(P.rgb-.5)*.5-uT*.010*uBoil,1.); float tall=.012+.17*smoothstep(.50,.78,P.r);
      float fl=smoothstep(.50,.95,Q.b)*smoothstep(tall,tall*.10,x); c+=(mix(CR,vec3(1.,.42,.24),fl)*fl*(1.6+uGap)+CR*(.42*exp(-x*16.)*(.45+1.1*Fq.r)+.12*exp(-x*6.)*(.35+1.3*P.r)+.030*exp(-x*2.2)))*(1.-a)*uLit*(1.-uWhite*.8); return vec4(c,a); }
    // a planet, lit only from behind: a black disk with a burning rim of air
    vec4 planet(vec3 d){ float b=dot(uMoon.xyz,d), r=uMoon.w; if(r<=0.||b<=0.) return vec4(0.); float h=sqrt(max(dot(uMoon.xyz,uMoon.xyz)-b*b,0.)), px=b*uPix, a=smoothstep(r+px,r-px,h), x=max(h-r,0.)/r, m=sqrt(max(1.-h*h/(r*r),0.)); vec3 s=normalize(d*b-uMoon.xyz), l=normalize(uG.xyz-uMoon.xyz), n=s*min(h/r,1.)-d*m; float k=smoothstep(-.7,.6,dot(s,l));
      vec4 A=textureLod(tN,n*.9,1.); vec3 c=vec3(1.,.32,.22)*(max(dot(n,l),0.)*(.25+.5*A.r)+pow(1.-m,5.)*1.2*k)*a+vec3(1.,.42,.26)*(exp(-x*34.)*1.1*k+exp(-x*9.)*.10)*(1.-a); return vec4(c*uLit,a); }
    void main(){ vec3 d=eye(vU), c=milky(d); vec4 g=giant(d), m=planet(d), e=escort(d); c=c*(1.-g.a)+g.rgb; c=c*(1.-m.a)+m.rgb; c=c*(1.-e.a)+e.rgb; gl_FragColor=vec4(min(max(c,0.),vec3(80.))*uDark,0.); }`, full); giantM.name = 'giant star';

  /* ---------- 2. the gas, at half resolution ---------- */
  const gU = { ...U, uPic: PICW, uC: { value: V(0, 0, 3) }, uBall: { value: new T.Vector3(1, 20000, 1) }, uFront: { value: 0 }, uShell: { value: 1 }, uHalf: { value: 2 }, uGlow: { value: 1 }, uBright: { value: 1 }, uRays: { value: 0 } };
  const gasM = fsMat(gU, `${HEAD} uniform vec3 uC,uBall; uniform float uFront,uShell,uHalf,uGlow,uBright,uRays;
    const vec3 ROSE=vec3(1.,.11,.22), AQUA=vec3(.06,.62,.72), HOT=vec3(1.,.62,.50); const mat3 TURN=mat3(0.,.80,.60,-.80,.36,-.48,-.60,-.48,.64);      // the noise is turned, so that nobody looks along its grid
    // one piece of a shell. p = place in the cloud, t = distance, f = which shell, k = how much of the shell the line of sight runs along.
    // Whole regions are empty. Where gas is, it glows softly, and long ropes run along its folds
    vec3 soft(vec3 p){ vec3 q=p*64.-.5, i=floor(q), f=q-i; return (i+f*f*f*(f*(f*6.-15.)+10.)+.5)/64.; }
    vec3 sheet(vec3 p, float t, float f, float k){
      float px=t*uPix*uHalf*64.; vec4 A=textureLod(tN,soft(p*.34+f*.137),max(log2(max(px*.34,1.)),0.)); float a=A.r*.74+A.g*.30, m=smoothstep(.515,.70,a); if(m<=0.) return vec3(0.);
      vec4 B=textureLod(tN,soft(p*.95+(A.gar-.5)*.9+f*.071),log2(max(px*.95,1.))), C=textureLod(tN,p*2.9+(B.rga-.5)*.85+f*.31,log2(max(px*2.9,1.)));
      float r=B.b*.72+C.b*.30, rope=smoothstep(.70,.985,r), fine=C.b*C.b; fine*=fine; float knot=rope*rope*fine, edge=smoothstep(.515,.60,a)*smoothstep(.72,.60,a), hue=smoothstep(.36,.62,A.a*.55+B.a*.25+f*.040);
      vec3 col=mix(ROSE,AQUA,hue); return (col*(.030+.085*B.r*smoothstep(.35,.7,C.r)+rope*(.10+.75*fine)*(.35+edge))+mix(HOT,vec3(.62,.94,1.),hue)*knot*1.7)*m*k*smoothstep(.02,.20,t); }
    void main(){ vec3 d=eye(vU), c=vec3(0.); float b=dot(uC,d), cc=dot(uC,uC), h2=cc-b*b, tr=1.; vec4 W=textureLod(tN,d*.31+.4,1.);
      // the hot ball inside: a torn, glowing cloud that thins out
      if(uBall.z>.002&&b<0.&&cc>uBall.x*uBall.x){ float R=uBall.x*(.86+.45*(W.r-.5)); if(h2<R*R){ float z=sqrt(R*R-h2), mu=z/R; vec3 n=(uC+d*(-b-z))/R; vec4 A=textureLod(tN,n*.50+uT*.05,0.), B=textureLod(tN,n*1.5+(A.rga-.5)*.9-uT*.08,1.);
        float lump=A.r*.45+B.r*.35+B.b*.40, w=smoothstep(.45,.98,lump), T=uBall.y*mix(.30,1.3,w), a=uBall.z*smoothstep(0.,.9,mu); c=heat(T,.14)*(.06+1.6*w*w)*uBright*a; tr=1.-a; } }
      // rays of matter shot out of the middle
      if(b<0.&&uRays>.002){ vec3 s=normalize(uC-d*b); float h=sqrt(max(h2,0.)); vec4 A=textureLod(tN,s*.83,0.), B=textureLod(tN,s*2.3+h*.06,0.); float ray=smoothstep(.56,1.,A.b*.45+B.b*.62), e=smoothstep(.10,.62,h); c+=mix(vec3(.62,.80,1.)*3.2,vec3(1.,.13,.10)*1.5,e)*(ray*ray*(1.+ray*ray*e*2.2)+.02)*exp(-h*h*2.6)*smoothstep(1.04,.80,h)*uRays; }
      vec3 g=vec3(0.), P=TURN*uC, D=TURN*d; float w0=W.r-.5, w1=W.g-.5; for(int i=0;i<6;i++){ float f=float(i), r=.985-.115*f, q=r*r-h2+(w0*sin(f*2.1)+w1*cos(f*3.7))*(i==0?.10:.55); if(q<=0.) continue; float s=sqrt(q), k=min(r/max(s,.02),2.4)*(1.-.06*f)*smoothstep(0.,.05,q), t1=-b+s, t0=-b-s; if(t1>0.) g+=sheet(P+D*t1,t1,f,k)*(b<0.&&h2<uBall.x*uBall.x?tr:1.); if(t0>0.) g+=sheet(P+D*t0,t0,f+.5,k); }
      c+=g*uShell; { float h=sqrt(max(h2,0.)), x=h-1.; c+=vec3(.62,.86,1.)*uFront*step(b,0.)*(exp(-abs(x)*80.)*1.0+exp(-max(x,0.)*10.)*.16+exp(-max(-x,0.)*18.)*.20); if(b<0.) c+=vec3(.30,.50,1.)*exp(-h2/max(cc,1e-4)*85.)*.12*uGlow; }      // the front, and the light round the core
      gl_FragColor=vec4(min(max(c,0.),vec3(40.)),clamp(1.-dot(c,vec3(.33))*1.3,.15,1.)*tr); }`, { vertexShader: vert.replace('vec4(p,1.,1.)', 'vec4(p,0.,1.)') }); gasM.name = 'gas';

  /* ---------- 3. the sky after the explosion ---------- */
  const bU = { ...U, uPic: PIC, uO: { value: V(0, 0, -1) }, uCore: { value: 0 } };
  const novaM = fsMat(bU, `${HEAD} uniform sampler2D tGas; uniform vec3 uO; uniform float uCore; void main(){ vec3 d=eye(vU); vec4 g=textureLod(tGas,vU,0.); vec3 c=milky(d)*g.a+g.rgb; float an=acos(clamp(dot(d,uO),-1.,1.));
      c+=vec3(.62,.80,1.)*(exp(-an*an/(uPix*uPix*5.))*30.+exp(-an*150.)*2.2+exp(-an*26.)*.20)*uCore; gl_FragColor=vec4(min(max(c,0.),vec3(80.))*uDark,0.); }`, full); novaM.name = 'remnant';
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), giantM); quad.frustumCulled = false; quad.renderOrder = 0; await step(.7);

  /* ---------- far stars: short lines while the view turns; the giant and the planet hide those behind them ---------- */
  const q4 = new T.PlaneGeometry(2, 2), geo = n => { const g = new T.InstancedBufferGeometry(); g.index = q4.index; g.setAttribute('position', q4.attributes.position); g.instanceCount = n; return g; };
  const sG = geo(list.n); sG.setAttribute('aP', new T.InstancedBufferAttribute(list.dir, 3)); sG.setAttribute('aC', new T.InstancedBufferAttribute(list.col, 4));
  const RES = { value: new T.Vector2(1, 1) }, sU = { uG: U.uG, uMoon: U.uMoon, uVP: { value: new T.Matrix4() }, uVP0: { value: new T.Matrix4() }, uRes: RES, uStar: { value: 1 }, uSkyI: { value: new T.Matrix3() }, uHide: { value: 1 } };
  const stars = new T.Mesh(sG, new T.ShaderMaterial({ uniforms: sU, ...ADD,
    vertexShader: `precision highp float; uniform mat4 uVP,uVP0; uniform mat3 uSkyI; uniform vec2 uRes; uniform float uStar,uHide; uniform vec4 uG,uMoon; attribute vec3 aP; attribute vec4 aC; varying vec2 vQ; varying float vL; varying vec3 vC; void none(){ gl_Position=vec4(2.,2.,2.,1.); }
      bool behind(vec3 d, vec4 g){ float b=dot(d,g.xyz); return b>0.&&dot(g.xyz,g.xyz)-b*b<g.w*g.w; }
      void main(){ vec3 d=uSkyI*aP; vec4 q=uVP*vec4(d,0.), p=uVP0*vec4(d,0.); if(q.w<.03||(uHide>.5&&(behind(d,uG)||behind(d,uMoon)))){ none(); return; } vec2 b=q.xy/q.w*.5*uRes, a=p.w>.03?mix(b,p.xy/p.w*.5*uRes,.5):b, m=b-a; float l=min(length(m),uRes.y*.3), r=mix(.62,1.05,clamp(log(aC.w)/4.8,0.,1.))*uRes.y/1080.;
        vec2 u=l>.01?normalize(m):vec2(1.,0.), w=vec2(-u.y,u.x), z=position.xy*vec2(l*.5+r*2.6+.5,r*2.6+.5); vQ=z/r; vL=l*.5/r; vC=mix(vec3(1.),aC.rgb,.85)*pow(aC.w,1.12)*.085*uStar/(1.+l*.5/max(r,.5)); if(max(vC.r,max(vC.g,vC.b))<.0015){ none(); return; } gl_Position=vec4((b-u*l*.5+u*z.x+w*z.y)/uRes*2.,.99999,1.); }`,
    fragmentShader: `precision highp float; varying vec2 vQ; varying float vL; varying vec3 vC; void main(){ vec2 q=vec2(max(abs(vQ.x)-vL,0.),vQ.y); float a=exp(-dot(q,q)*1.1); if(a<.003) discard; gl_FragColor=vec4(vC*a,0.); }` })); stars.frustumCulled = false; stars.renderOrder = 1;

  /* ---------- the stars of the chart, and the lines between them. Placed anew every frame, in pixels ---------- */
  const NS = 160, NL = 720, dyn = (g, n, k) => k.map(q => { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(q, a); return a; });
  const cG = geo(0), [cA, cB, cC] = dyn(cG, NS, ['aA', 'aB', 'aC']), lG = geo(0), [lA, lB, lC] = dyn(lG, NL, ['aA', 'aB', 'aC']), cU = { uRes: RES, uPic: { value: new T.Vector4(-1, -1, 1, 1) } };
  // aA: centre now, and when the shutter opened · aB: size of the core, reach of the rays, out of focus (all px), turn of the rays · aC: colour, strength of the rays
  const starM = out => new T.ShaderMaterial({ uniforms: cU, ...ADD,
    vertexShader: `precision highp float; uniform vec2 uRes; attribute vec4 aA,aB,aC; varying vec2 vP,vM; varying vec4 vB,vC; void main(){ vec2 d=(aA.xy-aA.zw)*.5; float e=max(aB.y*aC.w,aB.x*7.+aB.z*1.3)+length(d)+2.; ${out ? 'if(aB.x<2.){ gl_Position=vec4(2.,2.,2.,1.); return; }' : ''} vP=position.xy*e; vM=d; vB=aB; vC=aC; gl_Position=vec4(((aA.xy+aA.zw)*.5+vP)/uRes*2.,.99994,1.); }`,
    fragmentShader: `precision highp float; uniform vec2 uRes; uniform vec4 uPic; varying vec2 vP,vM; varying vec4 vB,vC; void main(){ vec2 n=gl_FragCoord.xy/uRes*2.-1.; bool in_=n.x>uPic.x&&n.x<uPic.z&&n.y>uPic.y&&n.y<uPic.w; ${out ? 'if(in_||n.y<uPic.y) discard;' : 'if(!in_) discard;'}
      float R=vB.x, Z=vB.z, mm=dot(vM,vM); vec2 q=vP-vM*(mm>.25?clamp(dot(vP,vM)/mm,-1.,1.):0.); float r=length(q), k=1.+sqrt(mm)/max(R+Z,.8)*.6, foc=smoothstep(R*1.6+1.,R*.4,Z);
      float a=exp(-r*r/(R*R)*1.15)*foc*1.6+foc*max(.20/(1.+r*r/(R*R)*.55)-.0072,0.); if(foc<1.){ float D=Z+R; a+=(1.-foc)*smoothstep(D+1.2,D-1.2,r)*(.55+.55*smoothstep(D*.55,D,r))*min(2.2*R*R/(D*D)+.05,1.); }
      if(vC.w>.01&&foc>.1){ float ca=cos(vB.w), sa=sin(vB.w), L=vB.y*.20*vC.w, w=max(R*.34,.62); vec2 e=abs(vec2(vP.x*ca+vP.y*sa,-vP.x*sa+vP.y*ca)); a+=foc*(exp(-e.x/L-e.y*e.y/(w*w))+exp(-e.y/L-e.x*e.x/(w*w)))*.85*vC.w*smoothstep(vB.y*vC.w,vB.y*vC.w*.5,max(e.x,e.y)); }
      a/=k; if(a<.002) discard; gl_FragColor=vec4(min(vC.rgb*a,vec3(60.)),0.); }` });
  const chart = [0, 1].map(k => { const m = new T.Mesh(cG, starM(k)); m.frustumCulled = false; m.renderOrder = k ? 43 : 3; return m; });
  // aA: both ends (px) · aB: half width (px), drawn from, drawn to (0..1), brightness at the drawing end · aC: colour, how much weaker at the start
  const lines = new T.Mesh(lG, new T.ShaderMaterial({ uniforms: cU, ...ADD,
    vertexShader: `precision highp float; uniform vec2 uRes; attribute vec4 aA,aB,aC; varying vec2 vQ; varying vec4 vB,vC; varying float vL; void main(){ vec2 d=aA.zw-aA.xy; float l=max(length(d),.01), e=aB.x*6.+2.; vec2 u=d/l, w=vec2(-u.y,u.x), z=vec2((position.x*.5+.5)*(l+2.*e)-e,position.y*e); vQ=z; vL=l; vB=aB; vC=aC; gl_Position=vec4((aA.xy+u*z.x+w*z.y)/uRes*2.,.99995,1.); }`,
    fragmentShader: `precision highp float; uniform vec2 uRes; uniform vec4 uPic; varying vec2 vQ; varying vec4 vB,vC; varying float vL; void main(){ vec2 n=gl_FragCoord.xy/uRes*2.-1.; if(n.x<uPic.x||n.x>uPic.z||n.y<uPic.y||n.y>uPic.w) discard; float x=clamp(vQ.x,vB.y*vL,vB.z*vL), r=length(vec2(vQ.x-x,vQ.y)), w=vB.x, s=x/vL; float a=(exp(-r*r/(w*w))+.16*exp(-r/(w*2.2)))*mix(1.-vC.w,1.,s); float h=length(vec2(vQ.x-vB.z*vL,vQ.y)); a+=vB.w*(exp(-h*h/(w*w*5.))*2.5+exp(-h/(w*2.5))*.5); if(a<.002) discard; gl_FragColor=vec4(vC.rgb*a,0.); }` })); lines.frustumCulled = false; lines.renderOrder = 2;

  { const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(1.15, .35, -.55)); U.uSky.value.setFromMatrix4(m); sU.uSkyI.value.copy(U.uSky.value).transpose(); }
  const m4 = new T.Matrix4(), vp = new T.Matrix4(), prev = new T.Matrix4(); let fresh = 1, mode = 0, nS = 0, nL = 0;
  return {
    U, giant: aU, gas: gU, nova: bU, star: sU, quad, stars, mir, tN: U.tN, pic: PIC.value, meshes: [quad, stars, lines, ...chart], materials: [giantM, gasM, novaM],
    resize(W, H, q) { gas.setSize(max(8, W >> 1), max(8, H >> 1)); RES.value.set(W, H); sG.instanceCount = floor(list.n * q.stars); fresh = 1; }, reset() { fresh = 1; },
    begin() { nS = nL = 0; },
    // a star of the chart, in pixels from the middle of the screen: now (x, y), when the shutter opened (x0, y0), core, rays, blur, colour, strength of the rays, turn
    dot(x, y, x0, y0, r, L, z, c, k, a = 0) { if (nS >= NS) return; const i = nS++ * 4; cA.array[i] = x; cA.array[i + 1] = y; cA.array[i + 2] = x0; cA.array[i + 3] = y0; cB.array[i] = r; cB.array[i + 1] = L; cB.array[i + 2] = z; cB.array[i + 3] = a; cC.array[i] = c[0]; cC.array[i + 1] = c[1]; cC.array[i + 2] = c[2]; cC.array[i + 3] = k; },
    line(x0, y0, x1, y1, w, f, t, h, r, g, b, k = 0) { if (nL >= NL) return; const i = nL++ * 4; lA.array[i] = x0; lA.array[i + 1] = y0; lA.array[i + 2] = x1; lA.array[i + 3] = y1; lB.array[i] = w; lB.array[i + 1] = f; lB.array[i + 2] = t; lB.array[i + 3] = h; lC.array[i] = r; lC.array[i + 1] = g; lC.array[i + 2] = b; lC.array[i + 3] = k; },
    end() { cG.instanceCount = nS; lG.instanceCount = nL; for (const [a, n] of [[cA, nS], [cB, nS], [cC, nS], [lA, nL], [lB, nL], [lC, nL]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = n > 0; } chart[0].visible = chart[1].visible = nS > 0; lines.visible = nL > 0; },
    // m: 0 = the giant star, 1 = after the explosion
    update(cam, m, pix, pic) { mode = m; quad.material = m ? novaM : giantM; U.uPix.value = pix; U.uInvP.value.copy(cam.projectionMatrixInverse); U.uCamW.value.copy(cam.matrixWorld); m4.extractRotation(cam.matrixWorldInverse); vp.multiplyMatrices(cam.projectionMatrix, m4); sU.uVP.value.copy(vp); sU.uVP0.value.copy(fresh ? vp : prev); prev.copy(vp); fresh = 0; sU.uHide.value = m ? 0 : 1; cU.uPic.value.set(-pic.x, -pic.y, pic.x, pic.y); },
    render() { if (mode) { const p = PIC.value, w = PICW.value, m = 8 / gas.height; w.set(max(p.x - m, -1), max(p.y - m, -1), min(p.z + m, 1), min(p.w + m, 1)); pass(R, gasM, gas); } keep.copy(PIC.value); PIC.value.copy(FULL); pass(R, quad.material, mir); PIC.value.copy(keep); R.setRenderTarget(null); }
  };
}
