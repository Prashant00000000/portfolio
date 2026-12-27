// The world of scene 1: a launch shaft, the clouds above it, a real atmosphere, and the Earth from space just before sunrise.
// Sky: single scattering (Rayleigh, Mie, ozone) worked out each frame into a small table over view height and direction to the sun, then looked up.
// Units: kilometres for the sky, metres for the shaft. World: y = up at the ship, -z = east, where the sun is.
import * as T from '../vendor/three.module.min.js';
import { fsMat, pass, noise3D } from './blackhole.js';

const { PI, sin, cos, exp, sqrt, max, min, acos } = Math, RE = 6371, V = (x, y, z) => new T.Vector3(x, y, z);
export const SHAFT = 92, SUN_EL = -9.5 * PI / 180;                      // height of the shaft (m); the sun stands 9.5 degrees below the horizon at launch
const BR = [5.8e-3, 13.5e-3, 33.1e-3], BM = 4.4e-3, BO = [.65e-3, 1.88e-3, .085e-3];
// colour of the sun as it arrives at height h (km): light that passed through the air near the ground is red; behind the Earth there is none
export function sunAt(h, out = [0, 0, 0]) {
  const r = RE + h, m = sin(SUN_EL), low = r * sqrt(1 - m * m) - RE, hid = min(1, max(0, (low + .5) / 7)); if (hid <= 0 && m < 0) return out.fill(0);
  const L = 1600 + sqrt(max(h * (2 * RE + h), 0)) , n = 60; let a = 0, b = 0, o = 0; for (let i = 0; i < n; i++) { const t = (i + .5) / n * L, y = max(sqrt(r * r + t * t + 2 * r * t * m) - RE, 0); a += exp(-y / 8); b += exp(-y / 1.2); o += max(0, 1 - Math.abs(y - 25) / 15); }
  const k = L / n; for (let c = 0; c < 3; c++) out[c] = hid * exp(-(BR[c] * a + BM * b + BO[c] * o) * k); return out;
}

const AIR = `const float RE=${RE}., PI=3.14159265; const vec3 BR=vec3(${BR.join(',')}), BO=vec3(${BO.join(',')}); const float BM=${BM};
  // optical depth from height h towards a direction with cosine m, for an exponential layer of scale H (Chapman function)
  float chap(float h, float H, float m){ float X=RE/H, y=h/H, c=sqrt(X+y); if(m>=0.) return H*c/(c*m+1.)*exp(-y)*1.2533; float x0=sqrt(max(1.-m*m,0.))*(X+y), c0=sqrt(x0); return H*(2.5066*c0*exp(min(X-x0,20.))-1.2533*c/(1.-c*m)*exp(-y)); }
  vec3 sunT(float h, float m){ float r=RE+h, lo=r*sqrt(max(1.-m*m,0.))-RE; float vis=m>0.?1.:smoothstep(-2.,6.,lo); if(vis<=0.) return vec3(0.); return vis*exp(-(BR*min(chap(h,8.,m),4000.)+BM*min(chap(h,1.2,m),4000.)+BO*(m>0.?15./max(m,.12):130.))); }`;
const LUTMAP = `uniform float uH,uDip; uniform vec3 uSun;
  vec2 lutUV(vec3 d){ float el=asin(clamp(d.y,-1.,1.))+uDip, az=acos(clamp(dot(normalize(d.xz+1e-6),normalize(uSun.xz)),-1.,1.)); float v=el>=0.?.5+.5*sqrt(el/(1.5707963+uDip)):.5-.5*sqrt(-el/max(1.5707963-uDip,.01)); if(el>=0.) v=max(v,.5+.5/256.); else v=min(v,.5-.5/256.); return vec2(sqrt(az/3.14159265),v); }`;

export async function makeAscent(R, o) {
  const load = (n, srgb) => new Promise(r => new T.TextureLoader().load(new URL('../space/' + n, import.meta.url).href, t => { t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; r(t); }, undefined, () => { const t = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; r(t); }));
  const [night, day, cloud, sb] = await Promise.all([load('earth_night_4k.jpg', true), load('earth_day_2k.jpg', true), load('earth_clouds_2k.jpg'), fetch(new URL('./stars.bin', import.meta.url)).then(r => r.arrayBuffer())]);
  const RT = (w, h, mip) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: !!mip });
  const lut = RT(128, 256), mir = RT(320, 180, true), PIC = { value: new T.Vector4(-1, -1, 1, 1) }, FULL = new T.Vector4(-1, -1, 1, 1), keep = new T.Vector4();
  const U = { uH: { value: 0 }, uDip: { value: 0 }, uSun: { value: V(0, sin(SUN_EL), -cos(SUN_EL)) } };

  const lutM = fsMat(U, `precision highp float; varying vec2 vU; uniform float uH,uDip; uniform vec3 uSun; ${AIR}
    void main(){ float v=(vU.y-.5)*2., el=v>=0.?v*v*(PI*.5+uDip)-uDip:-v*v*(PI*.5-uDip)-uDip, az=vU.x*vU.x*PI; vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
      float r0=RE+uH, b=r0*d.y, c=uH*(2.*RE+uH), dg=b*b-c, top=90., dt=b*b-(uH-top)*(2.*RE+uH+top); if(dt<0.){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
      float a=max(-b-sqrt(dt),0.), e=-b+sqrt(dt); if(v<0.&&dg>0.) e=min(e,-b-sqrt(dg)); if(uH<top) a=0.; if(e<=a){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
      float mu=dot(d,uSun), pr=.0596831*(1.+mu*mu), g=.78, pm=.1193662*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5)); vec3 S=vec3(0.), od=vec3(0.);
      // steps crowd together where the path is lowest
      float tm=clamp(-b,a,e); const int N=36; float last=a; for(int i=0;i<N;i++){ float k=(float(i)+1.)/float(N), t; if(tm<=a+.01) t=mix(a,e,k*k); else if(tm>=e-.01) t=e-(e-a)*(1.-k)*(1.-k); else { float q=k*2.-1.; t=q<0.?tm-(tm-a)*q*q:tm+(e-tm)*q*q; }
        float m=(last+t)*.5, st=t-last; last=t; float r=sqrt(max(r0*r0+m*m+2.*m*b,1.)), h=max(((uH*(2.*RE+uH))+m*m+2.*m*b)/(r+RE),0.), dr=exp(-h/8.), dm=exp(-h/1.2), oz=max(0.,1.-abs(h-25.)/15.); vec3 ex=(BR*dr+BM*dm+BO*oz)*st; vec3 T=exp(-(od+ex*.5)); od+=ex;
        float ms=dot(uSun,d)*m+r0*uSun.y; S+=T*sunT(h,ms/r)*(BR*dr*pr+BM*.9*dm*pm)*st; }
      // a little of the light that has been scattered more than once: it keeps the twilight sky blue
      S+=vec3(.10,.20,.46)*(1.-exp(-od*vec3(2.)))*.00030*(.4+.6*max(mu*.5+.5,0.))*exp(-uH*.02);
      gl_FragColor=vec4(S*20.,dot(exp(-od),vec3(.33))); }`); lutM.name = 'sky table';

  /* ---------- everything outside the windows ---------- */
  const cU = { ...U, uPic: PIC, tL: { value: lut.texture }, tN: { value: noise3D() }, tNi: { value: night }, tDa: { value: day }, tCl: { value: cloud }, uInvP: { value: new T.Matrix4() }, uCamW: { value: new T.Matrix4() }, uT: { value: 0 }, uPix: { value: .001 }, uIn: { value: 0 }, uGain: { value: 1 }, uTown: { value: 1 }, uS: { value: 0 }, uOff: { value: V(0, 0, 0) }, uBl: { value: 0 }, uEven: { value: 0 }, uLit: { value: 0 }, uDoor: { value: 0 }, uFire: { value: 0 }, uSteam: { value: 0 }, uRed: { value: 0 }, uGeo: { value: new T.Matrix3() }, uSunC: { value: new T.Color(0, 0, 0) }, uDark: { value: 1 }, uSt: { value: V(0, 0, 0) } };
  const M = fsMat(cU, `precision highp float; precision highp sampler3D; uniform sampler3D tN; uniform sampler2D tL,tNi,tDa,tCl; uniform mat4 uInvP,uCamW; uniform mat3 uGeo; uniform vec3 uOff,uSunC,uSt; uniform float uPix,uIn,uT,uGain,uTown,uS,uBl,uEven,uLit,uDoor,uFire,uSteam,uRed,uDark; varying vec2 vU; ${AIR} ${LUTMAP}
    const float R=8.;
    // how much of a pixel (or of the way travelled while the shutter is open) a band of half width h covers
    float band(float x, float h, float w){ w=max(w,1e-4); return clamp((min(x+w*.5,h)-max(x-w*.5,-h))/w,0.,1.); }
    float lit(float i){ return clamp(uLit-i,0.,1.); }
    float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    vec3 dawn(vec3 d){ return textureLod(tL,lutUV(d),0.).rgb*uGain; }

    vec3 earth(vec3 d, float t){
      vec3 p=d*t+vec3(0.,uH,0.), n=(p+vec3(0.,RE,0.))/RE, e=uGeo*n; vec2 uv=vec2(atan(e.z,e.x)*.15915494+.5,asin(clamp(e.y,-1.,1.))*.31830989+.5); float fp=t*uPix/sqrt(max(-dot(d,n),.03)), lm=log2(max(fp/19.5,1.));      // fp: size of a pixel on the ground (km). No screen derivatives, so the chip may skip what is not needed
      vec4 w=textureLod(tN,e*46.,log2(max(fp/2.2,1.))), w2=textureLod(tN,e*170.,log2(max(fp/.6,1.))); vec2 wu=uv+(w.rg-.5)*.0016; float cl=textureLod(tCl,wu,lm).r; cl=clamp(cl*1.15+(w.r-.5)*.5*cl+(w2.r-.5)*.35*cl-.05,0.,1.);
      float m=dot(n,uSun); vec3 su=sunT(.5,m), dc=textureLod(tDa,uv,lm).rgb; vec3 amb=vec3(.10,.17,.32)*smoothstep(-.16,.08,m)*.045;
      vec3 c=dc*(su*max(m+.04,0.)*1.6+amb)+mix(vec3(0.),su*max(m+.09,0.)*1.7+amb*2.2,cl*.85);
      // towns: the map says how bright a region is, fine points of light make it up
      float L=dot(textureLod(tNi,uv,log2(max(fp/9.8,1.))).rgb,vec3(.4,.4,.2)); L=max(L-.035,0.); float pt=0.; { vec2 g=uv*vec2(9000.,4500.), id=floor(g), f=fract(g)-.5; vec2 q=vec2(h2(id),h2(id+7.7))-.5; float px=max(fp/4.4,.05), r=length(f-q*.6); pt=smoothstep(.22+px,.02,r)*pow(h2(id+3.1),3.)*4./(1.+px*px*3.); }
      float web=.35+1.5*w2.b*w2.b; return c*uGain+vec3(1.,.60,.26)*L*(L*3.5+.25)*(web*.7+pt*1.6)*(1.-cl*.8)*smoothstep(.06,-.05,m)*uTown;
    }
    // a space station far away, for scale: a few hundred pixels at most, really a hundred metres long
    vec4 station(vec3 d){ if(uSt.z<=0.) return vec4(0.); vec3 u=normalize(vec3(uSt.x,uSt.y,-1.)); if(dot(u,d)<.98) return vec4(0.); vec3 x=normalize(cross(vec3(.12,1.,0.),u)), y=cross(u,x); vec2 p=vec2(dot(d,x),dot(d,y))/uSt.z; p=mat2(.94,.34,-.34,.94)*p; float w=uPix/uSt.z*1.2+.01; vec4 c=vec4(0.); if(abs(p.x)>1.3||abs(p.y)>1.) return c;
      float tr=band(p.y,.022,w)*step(abs(p.x),1.), md=band(p.x,.055,w)*step(abs(p.y),.34)+band(p.y+.12,.045,w)*step(abs(p.x),.2); vec2 q=vec2(abs(p.x),abs(p.y)); float wg=0.; for(int i=0;i<4;i++){ float cx=.36+.19*float(i); wg+=band(q.x-cx,.062,w)*band(q.y-.33,.27,w); }
      float a=clamp(tr+md+wg,0.,1.); return vec4((wg*vec3(.95,.42,.10)*1.3+(md+tr)*vec3(1.,.86,.72)*1.1)*(uSunC*.9+.02),a); }
    vec3 clouds(vec3 d, vec3 bg, float nz){
      const float A=1.05, B=2.9; if(uH>7.||(uH>B&&d.y>0.)) return bg; float t0=0., t1=0.; if(d.y>.02){ t0=max((A-uH)/d.y,0.); t1=(B-uH)/d.y; } else return bg; if(t1<=t0) return bg; float tr=1.; vec3 c=vec3(0.); float far=min(t1-t0,3.2), last=0.;
      for(int i=0;i<11;i++){ float k=(float(i)+nz)/11., s=far*k*k, st=max(s-last,.01); last=s; vec3 p=d*(t0+s)+vec3(0.,uH,0.); float hy=(p.y-A)/(B-A); vec4 n=textureLod(tN,p*.31+vec3(.13,.0,.4),0.), m=textureLod(tN,p*1.13+n.rgb*.12,0.); float den=smoothstep(.45,.64,n.r*.66+m.r*.30+(m.b-.5)*.22+.06-abs(hy-.5)*.22+uIn*.16*(1.-k)); if(den<.01) continue;
        float a=1.-exp(-den*st*11.), up=smoothstep(.0,1.,hy); vec3 l=mix(vec3(.020,.030,.052),vec3(.11,.095,.115)+vec3(.22,.09,.045)*max(-p.z*.25+.3,0.),up*up); c+=tr*a*l*(.25+1.5*m.r*m.r+.5*m.b*n.g)*uGain*(.030+.05*uIn); tr*=1.-a; if(tr<.03) break; }
      c=bg*tr+c; if(uIn>.01){ vec3 q=transpose(mat3(uCamW))*d; float a=atan(q.y,q.x)*1.5915494, z=1./max(length(q.xy)/max(-q.z,.05),.03); float n=textureLod(tN,vec3(a*.9,z*.045+uT*2.3,.4),0.).b*.6+textureLod(tN,vec3(a*2.3,z*.03+uT*3.1,.7),0.).r*.7; c*=mix(1.,.35+1.35*n*n*1.6,uIn*smoothstep(.02,.25,length(q.xy))); } return c;
    }
#ifdef SHAFT
    vec3 outside(vec3 d, float nz){ return clouds(d,textureLod(tL,lutUV(d),0.).rgb*uGain,nz); }
#else
    vec3 outside(vec3 d, float nz){ float b=(RE+uH)*d.y, c=uH*(2.*RE+uH), q=b*b-c; vec4 L=textureLod(tL,lutUV(d),0.); vec3 col=L.rgb*uGain; bool gr=b<0.&&q>0.; if(gr) col+=earth(d,c/(-b+sqrt(q)))*L.a;
      if(!gr){ float s=acos(clamp(dot(d,uSun),-1.,1.)); col+=uSunC*(smoothstep(.0105,.0075,s)*70.+.55*exp(-s*42.)+.05*exp(-s*11.)); }
      vec4 st=station(d); col=mix(col,st.rgb,st.a); return uH<7.?clouds(d,col,nz):col; }
#endif
#ifdef SHAFT

    // the shaft: every line of sight meets a cylinder. y = height above the pad
    vec3 shaft(vec3 d, float nz, vec2 fc){
      vec3 o=uOff+vec3(0.,uS,0.); float a=dot(d.xz,d.xz), b=dot(o.xz,d.xz), c=dot(o.xz,o.xz)-R*R, t=a>1e-7?(-b+sqrt(max(b*b-a*c,0.)))/a:1e5, y=o.y+d.y*t; vec3 col=vec3(0.), lamp=vec3(.50,.78,1.18), red=vec3(1.,.075,.03);
      float tt=d.y>1e-4?(${SHAFT}.-o.y)/d.y:1e6; float wy=max(fwidth(y),.004), an=atan(o.z+d.z*t,o.x+d.x*t)*3.8197186, wa=max(min(fwidth(an),1.),.004), wd=max(fwidth(o.x+d.x*tt),.01); bool mouth=y>${SHAFT}.&&d.y>0.; vec2 dq=o.xz+d.xz*tt;
      if(mouth){ // the doors: two halves that slide apart
        float gap=uDoor*R*1.06, x=abs(dq.x), e=wd; float op=1.-smoothstep(gap-e,gap+e,x); vec3 out_=op>0.?outside(d,nz):vec3(0.); float rib=band(abs(mod(dq.y+1.,2.)-1.),.07,e)+band(x-gap-.35,.10,e); float edge=band(x-gap,.10,e*2.)*step(.001,uDoor); float hz=step(.5,fract((dq.y+x)*.8))*step(x-gap,.9)*step(gap+.18,x);
        vec3 dr=vec3(.045,.052,.062)*(1.-.6*rib)*(lit(8.)*lamp*1.0+uRed*red*.35+.02)*(.5+.7*textureLod(tN,vec3(dq*.13,.3),0.).r); dr+=vec3(.55,.36,.05)*hz*(lit(8.)*.30+.012)+edge*lamp*.9*lit(7.); col=mix(dr,out_,op); t=tt; }
      else { if(d.y<=0.&&y<-6.) y=-6.;
        float w=wy+uBl, fa=clamp(1.-w/7.,0.,1.), yi=floor(y/10.+.5), yy=y-yi*10., seg=floor(an), sf=fract(an)-.5;
        vec4 n1=textureLod(tN,vec3(an*.11,y*.05/(1.+uBl*.3),.2),clamp(log2(w*3.),0.,5.)), n2=textureLod(tN,vec3(an*.43,y*.21/(1.+uBl),.6),clamp(log2(w*14.),0.,6.));
        float pl=mix(.5,h2(vec2(seg,floor(y/2.5))),clamp(1.-w/3.,0.,1.)), al=.05+.055*n1.r+.035*pl-.030*smoothstep(.5,.8,n2.g*.6+n1.b*.5); float gv=max(band(abs(sf)-.5,.022,wa),band(mod(y+1.25,2.5)-1.25,.022,w)*fa), rib=band(yy-0.,.62,w), bolt=0.; al*=1.-.75*gv; al*=mix(1.,.55,rib);
        float cond=step(5.5,mod(seg,6.))*band(sf,.16,wa); al=mix(al,.17,cond*.8);      // cable ducts that run up the wall
        vec3 L=vec3(0.); for(float k=-2.;k<=2.;k+=1.){ float i=yi+k; if(i<0.||i>8.) continue; float dy=y-i*10.; L+=(lamp*lit(i)*1.0+red*uRed*.10*step(.5,1.-lit(i)))*3.4/(1.+dy*dy*.75+w*w*.12); }
        L=mix(L,lamp*.85*min(uLit,1.)*step(y,88.),uEven);      // at speed the eye no longer sees single rings, only an even light: no flicker
        float dy2=max(y-uS,0.); L+=vec3(1.,.42,.12)*uFire*(3.4*exp(-dy2*.16)+.16*exp(-dy2*.04)); L+=vec3(.25,.40,.75)*uDoor*1.0*exp(-(${SHAFT}.-y)*.10);
        float graz=pow(1.-min(abs(dot(d.xz,normalize(o.xz+d.xz*t))),1.),2.); col=vec3(.86,.94,1.06)*al*L*(1.+graz*.7);
        // the lamps: a ring of short tubes
        float tube=smoothstep(.47+wa,.47-wa,abs(sf)), on=lit(yi)*step(-.1,yi)*step(yi,8.); col+=(lamp*on*15.+red*uRed*(1.-on)*step(-.1,yi)*step(yi,8.)*step(abs(mod(seg,4.)-1.),.1)*2.6)*band(yy,.13,w)*tube*(1.-uEven); if(uEven>0.) col+=lamp*uEven*smoothstep(90.,78.,y)*tube*(.05+.95*pow(h2(vec2(seg,3.)),4.));
        col+=vec3(1.,.55,.18)*band(yy-3.6,.05,w)*step(abs(mod(seg,8.)-3.),.1)*tube*(.25+on)*1.4*(1.-uEven); }
      // glow in the damp air round each ring, and the first daylight that falls in
      float hz=0.; vec3 gw=vec3(0.); for(float i=0.;i<9.;i+=1.){ float ti=(i*10.-o.y)/max(d.y,1e-3); if(ti<.2||ti>t+1.) continue; vec2 q=o.xz+d.xz*ti; float r=abs(length(q)-R); gw+=lamp*lit(i)*exp(-r*(1.1/(1.+uBl*.12)))*(.20+1.4/(1.+ti*.25))*.16; } col+=mix(gw,lamp*.11*min(uLit,1.)*smoothstep(95.,70.,uS),uEven);
      { float ax=length(o.xz+d.xz*min(t*.45,40.)); col+=vec3(.16,.26,.50)*uDoor*exp(-ax*ax*.05)*.10; }
      // steam from the pad, lit by the engines from below
      if(uSteam>0.){ float f=0., sh=0.; for(int i=0;i<4;i++){ float s=(float(i)+nz)*2.1+1.2; vec3 p=o+d*s; p.y-=uS*.55; vec4 n=textureLod(tN,vec3(p.x*.10,p.y*.045-uT*.55,p.z*.10)+float(i)*.21,1.); float e=smoothstep(.46,.72,n.r*.8+n.g*.35)*uSteam*.42; f+=(1.-f)*e; sh+=n.b*.25; } col=mix(col,vec3(1.,.42,.14)*uFire*(.03+.30*sh*sh)+lamp*.05*min(uLit,1.)+.004,f); }
      return col;
    }
#endif
    void main(){ vec4 pp=uInvP*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(mat3(uCamW)*(pp.xyz/pp.w)); float nz=fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(uT*7.)*vec2(31.,17.),vec2(.06711056,.00583715))));

#ifdef SHAFT
      vec3 c=shaft(d,nz,gl_FragCoord.xy);
#else
      vec3 c=outside(d,nz);
#endif
      gl_FragColor=vec4(min(max(c,0.),vec3(80.))*uDark,0.); }`,
    { vertexShader: `uniform vec4 uPic; varying vec2 vU; void main(){ vec2 p=mix(uPic.xy,uPic.zw,uv); vU=p*.5+.5; gl_Position=vec4(p,1.,1.); }`, depthTest: true }); M.name = 'open sky'; const MS = new T.ShaderMaterial({ uniforms: cU, defines: { SHAFT: 1 }, vertexShader: M.vertexShader, fragmentShader: M.fragmentShader, depthWrite: false }); MS.name = 'shaft';
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), M); quad.frustumCulled = false; quad.renderOrder = 0;

  /* ---------- the same real stars as in the other scenes, dimmed by the air in front of them ---------- */
  const n = sb.byteLength / 8, dv = new DataView(sb), pos = new Float32Array(n * 3), col = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const l = (.5 - dv.getUint16(i * 8, true) / 65535) * 2 * PI, b = (dv.getUint16(i * 8 + 2, true) / 65535 - .5) * PI; pos.set([cos(b) * cos(l), sin(b), -cos(b) * sin(l)], i * 3); col.set([...[5, 6, 7].map(q => Math.pow(dv.getUint8(i * 8 + q) / 255, 1.6)), Math.pow(122, dv.getUint8(i * 8 + 4) / 255)], i * 4); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aC', new T.BufferAttribute(col, 4));
  const sU = { ...U, tL: cU.tL, uVPR: { value: new T.Matrix4() }, uPrev: { value: new T.Matrix4() }, uRot: { value: new T.Matrix3() }, uRes: { value: new T.Vector2(1, 1) }, uStar: { value: 0 }, uShut: { value: .5 } };
  const stars = new T.Points(g, new T.ShaderMaterial({ uniforms: sU, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: `precision highp float; ${LUTMAP} uniform mat4 uVPR,uPrev; uniform mat3 uRot; uniform vec2 uRes; uniform float uStar,uShut; uniform sampler2D tL; attribute vec4 aC; varying vec3 vC; varying vec4 vS; varying float vP;
      void main(){ vec3 d=uRot*position; vec4 q=uVPR*vec4(d,0.), p=uPrev*vec4(d,0.); if(q.w<=0.||asin(d.y)<-uDip){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
        vec2 m=p.w>0.?(q.xy/q.w-p.xy/p.w)*.5*uRes*uShut:vec2(0.); float l=min(length(m),50.), r=mix(.62,1.05,clamp(log(aC.w)/4.8,0.,1.))*uRes.y/1080.; vS=vec4(l>.01?normalize(m):vec2(1.,0.),l*.5,r); vP=2.*(r*2.6+l*.5)+1.; vC=mix(vec3(1.),aC.rgb,.85)*pow(aC.w,1.12)*.085*uStar*pow(textureLod(tL,lutUV(d),0.).a,1.5)/(1.+l*.5/max(r,.5));
        gl_Position=vec4(q.xy/q.w,.99999,1.); gl_PointSize=min(vP,120.); if(max(vC.r,max(vC.g,vC.b))<.0015){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; } }`,
    fragmentShader: `varying vec3 vC; varying vec4 vS; varying float vP; void main(){ vec2 p=(gl_PointCoord-.5)*vP*vec2(1.,-1.); float u=dot(p,vS.xy); vec2 q=p-vS.xy*clamp(u,-vS.z,vS.z); float r=length(q)/vS.w, a=exp(-r*r*1.1); if(a<.003) discard; gl_FragColor=vec4(vC*a,0.); }` })); stars.frustumCulled = false; stars.renderOrder = 1;

  // the ship is over the west coast of India and looks east
  { const la = 19.5 * PI / 180, lo = 71 * PI / 180, up = V(cos(la) * cos(lo), sin(la), cos(la) * sin(lo)), east = V(-sin(lo), 0, cos(lo)), south = V(0, 0, 0).crossVectors(east, up).normalize(); if (south.y > 0) south.negate(); cU.uGeo.value.set(south.x, up.x, -east.x, south.y, up.y, -east.y, south.z, up.z, -east.z); const a = new T.Matrix4().makeRotationFromEuler(new T.Euler(.5, 2.2, .3)); sU.uRot.value.setFromMatrix4(a); }
  const m4 = new T.Matrix4(), vp = new T.Matrix4(), prev = new T.Matrix4(); let fresh = 1;
  const api = { U: cU, star: sU, quad, stars, mir, lut, tN: cU.tN, pic: PIC.value, meshes: [quad, stars], materials: [lutM, MS, M],
    resize(W, H) { sU.uRes.value.set(W, H); fresh = 1; }, reset() { fresh = 1; },
    update(cam, h, inside, pix) { quad.material = inside ? MS : M; cU.uPix.value = pix; U.uH.value = h; U.uDip.value = acos(RE / (RE + h)); cU.uInvP.value.copy(cam.projectionMatrixInverse); cU.uCamW.value.copy(cam.matrixWorld); m4.extractRotation(cam.matrixWorldInverse); vp.multiplyMatrices(cam.projectionMatrix, m4); sU.uVPR.value.copy(vp); sU.uPrev.value.copy(fresh ? vp : prev); prev.copy(vp); fresh = 0; },
    render() { pass(R, lutM, lut); keep.copy(PIC.value); PIC.value.copy(FULL); pass(R, quad.material, mir); PIC.value.copy(keep); R.setRenderTarget(null); }
  };
  return api;
}
