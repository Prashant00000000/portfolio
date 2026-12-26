// World 1 of scene 4: Stayora, a place to find a stay. Islands in the evening sun, villages whose lamps go on one after the other, and a map pin over each of them.
// The height map is worked out once by the graphics chip, together with the long shadows of the evening. Every house, tree, lamp and boat finds its own place on it.
import * as T from '../vendor/three.module.min.js';

const { PI, sin, cos, max, min } = Math;
export const SEA = { X: 2048, Z: 4096 }, W1 = 2 * PI / SEA.Z;
export const pathSea = s => 24 * sin(s * W1 * 5 + .4) + 11 * sin(s * W1 * 11 + 2.1);

export async function makeIsles(C) {
  const { U, HEAD, GROUND, done, bake, inst, rng, rnd, small, step, f, v3, gg, ADD, SKY, sunDir, RE } = C, PATHSEA = `float path(float s){ return 24.*sin(s*${f(W1 * 5)}+.4)+11.*sin(s*${f(W1 * 11)}+2.1); }`;
  /* waves: slope, height and squared slope, so that the glitter of the sun stays right however far away the water is */
  const waves = (() => { const n = 44, r = rng(5), w = []; for (let i = 0; i < n; i++) { const k = 3 + 30 * Math.pow(r(), 1.4), a = (r() - .5) * 2.9; w.push([Math.round(cos(a) * k), Math.round(sin(a) * k), r() * 6.283, 0]); } for (const q of w) { const k = Math.hypot(q[0], q[1]); q[3] = 1 / (k * Math.pow(k, .22)) * .62; } return bake(`const vec4 W[${n}]=vec4[${n}](${w.map(q => `vec4(${q.map(x => f(+x.toFixed(4))).join(',')})`).join(',')}); void main(){ vec2 s=vec2(0.); float h=0.; for(int i=0;i<${n};i++){ float a=dot(vU,W[i].xy)*6.2831853+W[i].z, e=exp(sin(a)-1.); h+=W[i].w*e; s+=W[i].w*e*cos(a)*W[i].xy; } s*=.115; gl_FragColor=vec4(s,h*.15,dot(s,s)); }`, 512, 512, {}, 4); })();


  /* ---------- world 1: islands in the evening sun ---------- */
  const isle = [[-150, 455, 120, 1.05], [-120, 590, 70, .55], [172, 345, 92, .95], [205, 520, 80, .55], [70, 742, 100, .74], [-90, 800, 95, .62], [-430, 1080, 210, 1.1], [330, 1010, 170, 1.0], [40, 1500, 200, .95], [-640, 1700, 300, 1.2], [620, 1750, 300, 1.2], [-420, 250, 150, .9], [480, 180, 170, .9]];
  const seaH = bake(`${PATHSEA} void main(){ vec2 m=vec2((vU.x-.5)*${f(SEA.X)},vU.y*${f(SEA.Z)}), q=m/2048.; float d=abs(m.x-path(m.y));
      float c=.62*gn(q*4.+.37,vec2(4.,8.)).x+.42*gn(q*9.+1.7,vec2(9.,18.)).x+.20*gn(q*21.+4.1,vec2(21.,42.)).x+.09*gn(q*47.+2.3,vec2(47.,94.)).x-.16; c-=.55*smoothstep(210.,60.,d)*smoothstep(980.,820.,m.y)*step(m.y,2000.);
      ${isle.map(([x, z, r, a]) => `{ vec2 e=(m-vec2(${f(x)},${f(z)}))/${f(r)}; c+=${f(a)}*exp(-dot(e,e)*1.3); }`).join(' ')}
      c-=.62*smoothstep(74.,34.,d)*(1.-smoothstep(640.,690.,m.y)*(1.-smoothstep(860.,905.,m.y)));
      float w=worn(q*11.+3.3,vec2(11.,22.),8,.55), r=ridge(q*6.+7.7,vec2(6.,12.),6), r2=ridge(q*31.+2.1,vec2(31.,62.),5), l=max(c,0.), h; h=c<0.?-34.*pow(-c,.85)-1.2*smoothstep(0.,-.05,c):5.5*smoothstep(0.,.07,c)+l*l*150.*(.50+.80*r)+smoothstep(.04,.30,c)*(w*46.+8.)+smoothstep(.22,.70,c)*(r2-.55)*34.;
      h=c<0.?h:max(h,.25*smoothstep(0.,.02,c)); float town=smoothstep(-.02,.22,gn(q*17.+5.5,vec2(17.,34.)).x+.10)*smoothstep(1.,.3,abs(l-.20)/.26); gl_FragColor=vec4(h,town,c,d); }`, small ? 1024 : 2048, small ? 2048 : 4096, {});
  // slopes, the long shadows of the evening, and the light that hollows lose
  const relief = (h, sx, sz, sun, w, hh, reach = 700) => bake(`uniform sampler2D tH; const vec3 L=${v3(sun.toArray().map(x => +x.toFixed(5)))}; float H(vec2 u){ return max(textureLod(tH,u,0.).r,0.); }
    void main(){ vec2 e=1./vec2(textureSize(tH,0)), S=vec2(${f(sx)},${f(sz)}); float h=H(vU), a=H(vU-vec2(e.x,0.)), b=H(vU+vec2(e.x,0.)), c=H(vU-vec2(0.,e.y)), d=H(vU+vec2(0.,e.y)); vec3 n=normalize(vec3((a-b)/(2.*e.x*S.x),1.,(d-c)/(2.*e.y*S.y)));
      vec2 k=normalize(vec2(L.x,-L.z)); float up=L.y/length(L.xz), sh=1.; for(int i=1;i<=64;i++){ float t=${f(reach)}*pow(float(i)/64.,1.6)+2., y=h+.6+t*up-textureLod(tH,vU+k*t/S,clamp(log2(t*.02),0.,3.)).r; sh=min(sh,.5+y/(t*.030+1.2)); }
      float ao=0.; for(int i=0;i<12;i++){ float g=float(i)*.5236; vec2 v=vec2(cos(g),sin(g)); float m=0.; for(float j=1.;j<6.;j++){ float t=j*j*2.4; m=max(m,(H(vU+v*t/S)-h)/t); } ao+=1.-m/sqrt(1.+m*m); } gl_FragColor=vec4(n.x,n.z,clamp(sh,0.,1.),ao/12.); }`, w, hh, { tH: { value: h.texture } }, 4);
  const seaN = relief(seaH, SEA.X, SEA.Z, sunDir(SKY.sea.sun), small ? 1024 : 2048, small ? 2048 : 4096); await step(.35);

  const seaU = { ...U, tH: { value: seaH.texture }, tNm: { value: seaN.texture }, tW: { value: waves.texture }, uSize: { value: new T.Vector2(SEA.X, SEA.Z) }, uLamp: { value: 0 } };
  const seaM = new T.ShaderMaterial({ uniforms: seaU, vertexShader: `${HEAD} ${GROUND} void main(){ float r; vec2 x=fan(r); float l=max(log2(r*.0155/2.),0.), h=textureLod(tH,mapUV(x),l).r; if(h>.5) h+=(textureLod(tN,vec3(x*.021,.3),1.).r-.5)*3.*smoothstep(.5,6.,h)*smoothstep(900.,200.,r); vW=vec3(x.x,max(h,0.),x.y); vec3 p=vW; p.y-=r*r/(2.*${RE}e3); gl_Position=put(p); }`,
    fragmentShader: `${HEAD} uniform sampler2D tH,tNm,tW; uniform vec2 uSize; uniform float uLamp; varying vec3 vW; const float PI=3.14159265;
      void main(){ vec3 e=vW-uCam; float D=length(e); vec3 d=e/D; vec2 w=vW.xz, uv=vec2(w.x/uSize.x+.5,-w.y/uSize.y), gx=dFdx(w), gy=dFdy(w); vec4 H=textureLod(tH,uv,max(log2(D*uPix*.5),0.)), nm=texture2D(tNm,uv); float h=H.r, px=D*uPix; vec3 c;
        if(h>.06){ // land
          vec4 n1=textureLod(tN,vec3(w.x,vW.y,w.y)*.031,clamp(log2(px*2.2),0.,5.)), n2=textureLod(tN,vec3(w.x,vW.y,w.y)*.19+n1.gab*.2,clamp(log2(px*13.),0.,6.)); vec3 n=normalize(vec3(nm.x,sqrt(max(1.-dot(nm.xy,nm.xy),.02)),nm.y)); float up=n.y, rock=smoothstep(.82,.64,up+(n1.g-.5)*.25), sand=smoothstep(5.5,1.6,h+(n1.r-.5)*4.);
          n=normalize(n+(vec3(n1.r,n1.g,n1.a)-.5)*.42+(vec3(n2.r,n2.g,n2.a)-.5)*(.55+.55*rock)); float nl=max(dot(n,uSun),0.), sh=nm.b, ao=nm.a;
          vec3 al=mix(vec3(.075,.092,.034),vec3(.19,.165,.075),smoothstep(.38,.68,n1.r+.25*(n2.g-.5))); al=mix(al,vec3(.030,.046,.022),smoothstep(.50,.62,n1.b*.55+n2.r*.5)*.8);
          if(rock>.01){ vec4 q=textureLod(tN,vec3(w.x*.012,vW.y*.085,w.y*.012)+n1.rgb*.05,clamp(log2(px*5.),0.,5.)); float cr=smoothstep(.62,.90,n2.b*.6+n1.b*.45); al=mix(al,mix(vec3(.20,.155,.115),vec3(.36,.30,.235),smoothstep(.35,.65,q.r))*(.70+.55*n2.r)*(1.-.62*cr),rock); ao*=1.-.4*cr*rock; }
          al=mix(al,vec3(.40,.315,.215),sand*(1.-rock*.6)); al*=mix(1.,.42,smoothstep(.75,.15,h)*(1.-.5*rock));       // wet sand
          c=al*(uSunC*nl*sh+uAmb*ao*(.55+.45*n.y)+uSunC*.035*max(dot(n,vec3(-uSun.x,.2,-uSun.z)),0.)*ao); c+=al*uSunC*pow(1.-max(dot(n,-d),0.),4.)*max(dot(d,uSun),0.)*sh*1.4;
          c+=vec3(1.,.50,.17)*al*H.g*uLamp*smoothstep(75.,20.,h)*.55*ao*(.4+n1.g); }
        else { // water: Gaussian slopes, as measured on real seas
          const mat2 A=mat2(.94,.342,-.342,.94), B=mat2(.77,-.638,.638,.77), C=mat2(-.28,.96,-.96,-.28); vec4 a=textureGrad(tW,A*w*.0163+vec2(.009,.021)*uT,A*gx*.0163,A*gy*.0163), b=textureGrad(tW,B*w*.0411+vec2(-.024,.030)*uT,B*gx*.0411,B*gy*.0411), g=textureGrad(tW,C*w*.107+vec2(.05,-.06)*uT,C*gx*.107,C*gy*.107);
          vec2 s=a.xy*A*.50+b.xy*B*.52+g.xy*C*.42; float var=max(a.a-dot(a.xy,a.xy),0.)*.25+max(b.a-dot(b.xy,b.xy),0.)*.27+max(g.a-dot(g.xy,g.xy),0.)*.18+.0011, calm=smoothstep(0.,-7.,h), k=.32+.68*calm; s*=k; var*=k*k; vec3 n=normalize(vec3(-s.x,1.,-s.y)); float nv=max(dot(n,-d),.015), sg=sqrt(var);
          float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5)); vec3 r=reflect(d,n); r.y=abs(r.y)+.02+sg*.35; r=normalize(r); vec3 sky=textureLod(tL,lutUV(r),0.).rgb*uGain;
          { float t=14., hit=0.; vec2 v=vec2(r.x,-r.z); for(int i=0;i<3;i++){ vec2 q=uv+v*t/uSize; hit=max(hit,smoothstep(-2.,5.+t*.05,textureLod(tH,q,1.+float(i)).r-r.y*t)); t*=3.6; } sky=mix(sky,uAmb*.030+sky*.10,hit*.85); }      // islands mirrored in the water
          vec3 hv=normalize(uSun-d); vec2 z=-hv.xz/hv.y-s; float G=exp(-dot(z,z)/(2.*var))/(2.*PI*var), hy=hv.y*hv.y; vec3 sp=uSunC*(.02+.98*fres(dot(hv,-d)))*G/(4.*hy*hy*max(nv,.12))*smoothstep(.0,.5,nm.b);
          float dep=-h; vec3 tr=exp(-dep*vec3(.42,.105,.085)); vec3 body=mix(vec3(.0035,.030,.036),vec3(.36,.33,.24)*.55,tr*exp(-dep*.05)); c=body*(uSunC*uSun.y*.9*nm.b+uAmb*.9)*(1.-F)+sky*F+min(sp,vec3(40.)); c+=vec3(.01,.06,.055)*uSunC*max(a.b+b.b-.22,0.)*max(dot(d,uSun),0.)*.6*nm.b;      // light inside the crests
          if(h>-3.2){ vec4 n1=textureLod(tN,vec3(w.x,vW.y,w.y)*.031,clamp(log2(px*2.2),0.,5.)), n2=textureLod(tN,vec3(w.x,vW.y,w.y)*.19,clamp(log2(px*13.),0.,6.)); float edge=smoothstep(-1.5,-.02,h+(n1.b-.5)*1.6), lap=smoothstep(.35,.9,sin(h*3.6+uT*1.5+n1.r*6.)*.5+.5), fo=clamp(edge*(.35+.9*n2.b)+lap*smoothstep(-2.8,-.6,h)*n2.b*.8,0.,1.); c=mix(c,vec3(.78,.80,.80)*(uSunC*uSun.y*2.2*nm.b+uAmb*.8),fo*.75); }
        }
        c=air(c,d,D); ${done} }` });
  seaM.name = 'world 1';


  const ground = new T.Mesh(gg, seaM); ground.frustumCulled = false; ground.renderOrder = -6;

  /* ---------- the village: houses, trees, sails. Every one looks up its own place on the height map ---------- */
  const near = (n, wide, a, b) => { const p = new Float32Array(n * 4), q = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const s = mixr(a, b, Math.pow(rnd(), 1.15)), x = pathSea(s) + (rnd() < .5 ? -1 : 1) * (28 + wide * Math.pow(rnd(), 1.3)); p.set([x, -s, rnd(), rnd()], i * 4); q.set([rnd(), rnd(), rnd(), rnd()], i * 4); } return { aP: p, aR: q }; }, mixr = (a, b, k) => a + (b - a) * k;
  const LAND = `uniform sampler2D tH,tNm; uniform vec2 uSize; vec2 mapUV(vec2 x){ return vec2(x.x/uSize.x+.5,-x.y/uSize.y); }`;
  // a house: a box with a ridge. aF: 0 = front and back, 1 = sides, 2 = roof
  const hg = new T.BufferGeometry(); { const p = [], n = [], F = [], ix = [], quadF = (a, b, c, d, nn, k) => { const i = p.length / 3; for (const q of [a, b, c, d]) { p.push(...q); n.push(...nn); F.push(k); } ix.push(i, i + 1, i + 2, i + 2, i + 1, i + 3); }, x = .5, z = .5; quadF([-x, 0, z], [x, 0, z], [-x, 1, z], [x, 1, z], [0, 0, 1], 0); quadF([x, 0, -z], [-x, 0, -z], [x, 1, -z], [-x, 1, -z], [0, 0, -1], 0); quadF([x, 0, z], [x, 0, -z], [x, 1, z], [x, 1, -z], [1, 0, 0], 1); quadF([-x, 0, -z], [-x, 0, z], [-x, 1, -z], [-x, 1, z], [-1, 0, 0], 1); quadF([-x, 1, z], [x, 1, z], [-x, 2, 0], [x, 2, 0], [0, .8, .6], 2); quadF([x, 1, -z], [-x, 1, -z], [x, 2, 0], [-x, 2, 0], [0, .8, -.6], 2); { const i = p.length / 3; for (const [q, nn] of [[[x, 1, z], [1, 0, 0]], [[x, 1, -z], [1, 0, 0]], [[x, 2, 0], [1, 0, 0]], [[-x, 1, -z], [-1, 0, 0]], [[-x, 1, z], [-1, 0, 0]], [[-x, 2, 0], [-1, 0, 0]]]) { p.push(...q); n.push(...nn); F.push(3); } ix.push(i, i + 1, i + 2, i + 3, i + 4, i + 5); } hg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); hg.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); hg.setAttribute('aF', new T.Float32BufferAttribute(F, 1)); hg.setIndex(ix); }
  const NH = small ? 2200 : 5200, houseU = { ...seaU }, houseM = new T.ShaderMaterial({ uniforms: houseU, side: T.DoubleSide,
    vertexShader: `${HEAD} ${LAND} attribute vec4 aP,aR; attribute float aF; varying vec3 vW,vN,vS; varying vec4 vR; varying vec3 vQ;
      void main(){ vec2 uv=mapUV(aP.xy); vec4 H=textureLod(tH,uv,0.), nm=textureLod(tNm,uv,1.); float ny=sqrt(max(1.-dot(nm.xy,nm.xy),0.)); float far=length(aP.xy-uCam.xz); if(H.r<2.6||H.r>85.||ny<.72||H.g<aP.z*.9+.06||far>2600.){ gl_Position=vec4(2.,2.,2.,1.); return; }
        // the front looks down the hill, towards the sea
        float big=step(.86,aP.w); vec3 sz=vec3(mix(6.5,11.,aR.x)+big*5.,mix(3.4,6.6,aR.y*aR.y)+big*3.,mix(6.,9.,aR.z)); vec2 dn=normalize(nm.xy+vec2(aR.x-.5,aR.y-.5)*.12+1e-4); mat2 M=mat2(dn.y,-dn.x,dn.x,dn.y); float roof=aR.w<.62?.30*sz.z:.0; vec3 p=position; p.y=p.y>1.5?sz.y+roof:p.y*sz.y-(p.y<.5?4.:0.); p.xz*=sz.xz; if(aF>1.5&&roof>0.) p.xz*=1.07; p.xz=M*p.xz; vec3 n=normal; if(aF>1.5&&aF<2.5&&roof<=0.) n=vec3(0.,1.,0.); n.xz=M*n.xz;
        vW=vec3(aP.x,H.r,aP.y)+p; vN=n; vR=vec4(aP.zw,aR.zw); vQ=vec3(aF>.5&&aF<1.5?position.z*sz.z:position.x*sz.x,position.y*sz.y,roof>0.?aF:aF+10.); vS=vec3(nm.b,nm.a,sz.y); gl_Position=put(vW); }`,
    fragmentShader: `${HEAD} uniform float uLamp; varying vec3 vW,vN,vS; varying vec4 vR; varying vec3 vQ; float h1(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec3 e=vW-uCam; float D=length(e); vec3 d=e/D, n=normalize(vN); if(dot(n,d)>0.) n=-n; float px=D*uPix, k=mod(vQ.z,10.); vec3 al=mix(vec3(.78,.74,.68),vec3(.74,.60,.46),step(.72,vR.x)); if(k>1.5&&k<2.5) al=vQ.z<9.?mix(vec3(.42,.155,.075),vec3(.34,.13,.07),vR.y):vec3(.62,.58,.52); vec4 t=textureLod(tN,vW*.21,clamp(log2(px*13.),0.,6.)); al*=.80+.4*t.r;
        vec3 c=al*(uSunC*max(dot(n,uSun),0.)*vS.x+uAmb*vS.y*(.6+.4*n.y)); if(k<1.5){ // windows: every lamp is switched on at its own moment
          vec2 g=vec2(vQ.x/2.6+.5,(vQ.y-.5)/2.9), id=floor(g), q=(g-id-.5)*vec2(2.6,2.9); vec2 w=smoothstep(vec2(.46,.62)+px*.6,vec2(.46,.62)-px*.6,abs(q)); float in_=w.x*w.y*step(0.,vQ.y-.7)*step(vQ.y,vS.z-.7), r=h1(id+vR.zw*37.), on=smoothstep(r,r+.03,uLamp*1.25-.12); in_=mix(in_,.17,smoothstep(.5,2.2,px)); c=mix(c,vec3(.010,.014,.020)+textureLod(tL,lutUV(normalize(vec3(reflect(d,n)*vec3(1.,.4,1.)+vec3(0.,.12,0.)))),0.).rgb*uGain*.25,in_*.9); c=mix(c,vec3(1.,.40,.085)*(1.1+1.0*r),in_*on); c+=al*vec3(1.,.42,.12)*uLamp*.10; }
        c=air(c,d,D); ${done} }` }); houseM.name = 'houses';
  const houses = new T.Mesh(inst(hg, NH, near(NH, 330, 60, 1900)), houseM); houses.frustumCulled = false; houses.renderOrder = -5;

  const tg = new T.SphereGeometry(1, 7, 5), NT = small ? 2600 : 6500, treeM = new T.ShaderMaterial({ uniforms: seaU,
    vertexShader: `${HEAD} ${LAND} attribute vec4 aP,aR; varying vec3 vW,vN; varying vec3 vS;
      void main(){ vec2 uv=mapUV(aP.xy); vec4 H=textureLod(tH,uv,0.), nm=textureLod(tNm,uv,1.); float ny=sqrt(max(1.-dot(nm.xy,nm.xy),0.)), far=length(aP.xy-uCam.xz); if(H.r<3.2||ny<.70||far>1500.||textureLod(tN,vec3(aP.xy*.006,.7),1.).r<.40+.14*aP.z){ gl_Position=vec4(2.,2.,2.,1.); return; }
        float cy=step(aR.w,.42); vec3 sz=cy>.5?vec3(1.05,5.2,1.05)*(.7+.7*aR.x):vec3(2.7,2.0,2.7)*(.6+.9*aR.x); vec3 p=position; p*=1.+.35*(textureLod(tN,position*.31+aR.xyz*7.,0.).rgb-.5); p*=sz; p.y+=sz.y*(cy>.5?.85:1.15); vN=normalize(position/sz); vW=vec3(aP.x,H.r,aP.y)+p; vS=vec3(nm.b,nm.a*smoothstep(-1.,.6,position.y),aR.y); gl_Position=put(vW); }`,
    fragmentShader: `${HEAD} varying vec3 vW,vN,vS; void main(){ vec3 e=vW-uCam; float D=length(e); vec3 d=e/D; vec4 t=textureLod(tN,vW*.42,clamp(log2(D*uPix*27.),0.,6.)); vec3 n=normalize(normalize(vN)+(t.rga-.5)*1.5); vec3 al=mix(vec3(.030,.050,.018),vec3(.062,.074,.026),vS.z)*(.5+1.1*t.g); float th=pow(max(dot(d,uSun),0.),3.); vec3 c=al*(uSunC*(max(dot(n,uSun)*.8+.2,0.)+th*.9)*vS.x+uAmb*vS.y*(.5+.5*n.y)); c=air(c,d,D); ${done} }` }); treeM.name = 'trees';
  const trees = new T.Mesh(inst(tg, NT, near(NT, 260, 40, 1300)), treeM); trees.frustumCulled = false; trees.renderOrder = -5;

  // street lamps along the shore. Each candidate slides down (or up) the slope until it stands two metres above the water; the second half are their paths of light on the sea
  const LAMP = small ? 260 : 620, lampG = (() => { const a = near(LAMP, 300, 120, 1500), P = new Float32Array(LAMP * 8), K = new Float32Array(LAMP * 2); P.set(a.aP); P.set(a.aP, LAMP * 4); K.fill(1, LAMP); return inst(new T.PlaneGeometry(2, 2), LAMP * 2, { aP: P, aK: K }); })();
  const lampM = new T.ShaderMaterial({ ...ADD, side: T.DoubleSide, uniforms: seaU, vertexShader: `${HEAD} ${LAND} uniform float uLamp; uniform vec2 uRes; attribute vec4 aP; attribute float aK; varying vec3 vC; varying vec2 vQ; varying float vK;
      void main(){ vec2 x=aP.xy; vQ=position.xy; vK=aK; gl_Position=vec4(2.,2.,2.,1.); float on=smoothstep(aP.z,aP.z+.04,uLamp*1.3-.1); if(on<=0.) return; float h=0.; for(int i=0;i<4;i++){ vec2 uv=mapUV(x); h=textureLod(tH,uv,1.).r; vec2 n=textureLod(tNm,uv,2.).xy; vec2 g=-n/sqrt(max(1.-dot(n,n),.05)); float l=max(dot(g,g),.004); vec2 m=(h-2.)*g/l; x-=m*min(1.,16./max(length(m),.01)); } if(abs(h-2.)>1.1) return;
        vec3 p=vec3(x.x,h+4.2,x.y); vec4 q=put(p); float D=max(q.w,1.), px=.5*uRes.y*2./(uPix*uRes.y*D); if(q.w<3.) return; float f=exp(-D*uHaze*.8); vC=vec3(1.,.44,.11)*on*(.7+.6*aP.w)*f;
        if(aK<.5){ float r=max(.55*px,1.1)*5.; vC*=min(1.,.55*px/1.1)*2.4+.10; gl_Position=vec4(q.xy/q.w+position.xy*r/uRes*2.,q.z/q.w,1.); }
        else { // a flat ribbon on the water that points to the eye
          vec2 e=uCam.xz-x; float l=length(e); e/=l; float len=min(l*.42,110.); vec2 s=vec2(-e.y,e.x); float k=position.y*.5+.5; vec2 y=x+e*(3.+k*len)+s*position.x*(1.2+l*.0045); vC*=.55*(1.-exp(-l*.02)); gl_Position=put(vec3(y.x,.15,y.y)); vQ=vec2(position.x,k*len); } }`,
    fragmentShader: `precision highp float; precision highp sampler3D; uniform sampler3D tN; uniform float uT,uDark; varying vec3 vC; varying vec2 vQ; varying float vK; void main(){ float a; if(vK<.5){ float r=length(vQ); a=exp(-r*r*18.)*1.6+exp(-r*4.2)*.10*smoothstep(1.,.6,r); } else { float n=textureLod(tN,vec3(vQ.x*.10+vC.g*9.,vQ.y*.045-uT*.13,uT*.09),0.).r, w=textureLod(tN,vec3(vC.g*7.,vQ.y*.19,uT*.21),0.).g; a=smoothstep(1.,.1,abs(vQ.x+(w-.5)*1.6))*smoothstep(.36,.66,n*.6+w*.42)*exp(-vQ.y*.024)*smoothstep(0.,5.,vQ.y); } gl_FragColor=vec4(vC*a*uDark,0.); }` }); lampM.name = 'lamps';
  const lamps = new T.Mesh(lampG, lampM); lamps.frustumCulled = false; lamps.renderOrder = 3;

  // pins, as on a map: a drop of coloured glass over every village
  const PINS = [[158, 352, 16], [-128, 468, 17], [70, 738, 17], [-92, 806, 15], [318, 1000, 26], [-415, 1060, 30], [40, 1430, 34], [560, 1690, 44], [-560, 1640, 42]];
  const pinG = (() => { const p = [], A = 1.175; for (let i = 0; i <= 5; i++) p.push(new T.Vector2(i / 5 * .923, i / 5 * 2.215)); for (let i = 1; i <= 16; i++) { const a = -(PI / 2 - A) + i / 16 * (PI - A + .0); p.push(new T.Vector2(max(cos(a), 0), 2.6 + sin(a))); } const g = new T.LatheGeometry(p, 28), n = PINS.length; return inst(g, n, { aP: new Float32Array(PINS.flatMap(([x, s, z], i) => [x, -s, z, i])) }); })();
  const pinU = { ...seaU, uPin: { value: 9 } }, pinM = new T.ShaderMaterial({ uniforms: pinU, side: T.DoubleSide, vertexShader: `${HEAD} ${LAND} uniform float uPin; attribute vec4 aP; varying vec3 vW,vN,vO; varying float vA;
      void main(){ float k=clamp((uPin-aP.w*.55)/.6,0.,1.), b=1.-k, s=k<=0.?0.:1.+2.7*-b*b*b+1.7*b*b; vec4 H=textureLod(tH,mapUV(aP.xy),2.); if(s<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; } vec3 o=vec3(aP.x,max(H.r,0.)+13.+aP.z*.35+sin(uT*1.6+aP.w*2.)*.05*aP.z,aP.y); vO=position; vN=normal; vA=k; vW=o+position*aP.z*.52*s; gl_Position=put(vW); }`,
    fragmentShader: `${HEAD} varying vec3 vW,vN,vO; varying float vA; void main(){ vec3 e=vW-uCam; float D=length(e); vec3 d=e/D, n=normalize(vN); if(dot(n,d)>0.) n=-n; float nv=max(dot(n,-d),0.), fr=pow(1.-nv,3.); vec3 b=vec3(1.,.040,.105); vec3 q=vO-vec3(0.,2.6,0.); float head=dot(normalize(q),-d)*step(-1.3,q.y), w=fwidth(head)+.004, hole=smoothstep(.905-w,.905+w,head);
        vec3 r=reflect(d,n), s=textureLod(tL,lutUV(normalize(vec3(r.x,abs(r.y)+.02,r.z))),0.).rgb*uGain; vec3 c=b*(.62+.75*fr+.35*smoothstep(2.4,.2,vO.y))+s*(.04+.5*fr)+uSunC*pow(max(dot(r,uSun),0.),60.)*1.2; c=mix(c,vec3(1.,.90,.84)*1.25,hole); c=air(c,d,D*.6); ${done} }` }); pinM.name = 'pins';
  const pins = new T.Mesh(pinG, pinM); pins.frustumCulled = false; pins.renderOrder = -4;

  // sailing boats
  const sails = (() => { const p = [], k = [], tri = (a, b, c, m) => { p.push(...a, ...b, ...c); k.push(m, m, m); }, deck = [[0, .9, -4.6], [1.35, .8, -.6], [1.05, .8, 3.4], [-1.05, .8, 3.4], [-1.35, .8, -.6]], keel = [[0, -.4, -3.4], [.7, -.4, 0], [.7, -.4, 3.2], [-.7, -.4, 3.2], [-.7, -.4, 0]]; for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; tri(deck[i], deck[j], keel[i], 0); tri(keel[i], deck[j], keel[j], 0); if (i > 0 && i < 4) tri(deck[0], deck[i], deck[i + 1], 1); } tri([0, 1.5, -.5], [0, 12.4, -.4], [.8, 1.7, 3.6], 2); tri([0, 1.3, -4.3], [0, 10.6, -.6], [.7, 1.5, -.8], 2); tri([.06, .8, -.45], [-.06, .8, -.45], [0, 12.8, -.45], 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aF', new T.Float32BufferAttribute(k, 1)); g.computeVertexNormals(); g.setIndex(Array.from({ length: p.length / 3 }, (_, i) => i));
    const L = [[-26, 268, 1.0, .5], [44, 322, .9, 2.4], [-52, 372, 1.1, .2], [36, 470, 1, .9], [88, 432, .8, 5.6], [-40, 560, 1, 3.5], [30, 604, .9, .4], [-150, 700, 1, 1.2], [150, 640, 1.2, 5.2], [-30, 905, 1.2, .8], [70, 960, 1, 2.2], [-120, 1010, 1.2, 5.4], [160, 1180, 1.4, .3], [-60, 1230, 1.4, 4.2]]; return inst(g, L.length, { aP: new Float32Array(L.flatMap(([x, s, z, a]) => [x, -s, z, a])) }); })();
  const sailM = new T.ShaderMaterial({ uniforms: seaU, side: T.DoubleSide, vertexShader: `${HEAD} ${LAND} attribute vec4 aP; attribute float aF; varying vec3 vW,vN; varying float vF,vY; void main(){ float a=aP.w, ro=.10+.05*sin(uT*1.1+a*3.); vec3 p=position*aP.z; p.xy=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*p.xy; vec3 n=normal; mat2 M=mat2(cos(a),sin(a),-sin(a),cos(a)); p.xz=M*p.xz; n.xz=M*n.xz; vec2 x=aP.xy+M*vec2(0.,-1.)*uT*2.6; vW=vec3(x.x,.12*sin(uT*1.4+a*5.),x.y)+p; vN=n; vF=aF; vY=position.y; gl_Position=textureLod(tH,mapUV(x),1.).r>-1.?vec4(2.,2.,2.,1.):put(vW); }`,
    fragmentShader: `${HEAD} varying vec3 vW,vN; varying float vF,vY; void main(){ vec3 e=vW-uCam; float D=length(e); vec3 d=e/D, n=normalize(vN); if(dot(n,d)>0.) n=-n; float nl=dot(n,uSun); vec3 al=vF>2.5?vec3(.25,.18,.12):vF>1.5?vec3(.86,.80,.70):vF>.5?vec3(.42,.27,.15):vec3(.70,.68,.66); vec3 c=al*(uSunC*max(nl,0.)+uAmb*(.6+.4*n.y)); if(vF>1.5&&vF<2.5) c+=al*uSunC*vec3(1.,.72,.42)*max(-nl,0.)*.85*(.8+.2*step(.12,fract(vY*.45))); c=air(c,d,D); ${done} }` }); sailM.name = 'boats';
  const boats = new T.Mesh(sails, sailM); boats.frustumCulled = false; boats.renderOrder = -5;


  return { meshes: [ground, houses, trees, boats, pins, lamps], out: [pins], U: seaU, pin: pinU.uPin, maps: { seaH, seaN, waves } };
}
