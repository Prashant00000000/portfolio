// World 2 of scene 4: NexaAI, a workspace for talking to two AI models. A night storm over a canyon of basalt columns. Two rivers of light run through it, one for each
// model; they are made of words that stream past one after the other, and they join into a single river. Speech bubbles stand over the banks and fill up word by word.
// The canyon is built from about 9 000 six-sided columns; the ship flies along x = pathStorm(s), s = the way flown in metres.
import * as T from '../vendor/three.module.min.js';

const { PI, sin, cos, exp, sqrt, max, min, abs, floor, hypot } = Math, K = 2 * PI / 2048, HEX = 8, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const pathStorm = s => 42 * sin(s * K * 3 + .5) + 12 * sin(s * K * 7 + 1.2), JOIN = 330, WALL = 890;      // where the two rivers become one, and where the canyon ends
const PATH = `float path(float s){ return 42.*sin(s*${K * 3}+.5)+12.*sin(s*${K * 7}+1.2); }`;
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const vn = (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(h2(i, j), h2(i + 1, j), a), mix(h2(i, j + 1), h2(i + 1, j + 1), a), b); };
export const apart = s => 18 * smooth(JOIN + 45, JOIN - 70, s), half = s => 25 + 7 * vn(s / 70, 3.3) + apart(s) * .85;                       // how far each river is from the middle, and half the width of the floor
// top of the column that stands at x, s; 0 = no column
export function column(x, s) {
  const r = h2(floor(x * 7 + 1e4), floor(s * 7 + 1e4)), c = pathStorm(s), sl = (pathStorm(s + 2) - pathStorm(s - 2)) / 4, d = abs(x - c) / sqrt(1 + sl * sl), e = d - half(s) + 17 * (vn(x / 38 + 9, s / 38) - .5) + 7 * (vn(x / 13, s / 13) - .5);
  if (s > WALL) return (90 + 210 * smooth(WALL, WALL + 34, s)) * (.88 + .24 * r); if (e < 0) return s < JOIN - 40 && d < 5 && vn(s / 23, 7.7) > .36 ? 1.5 + 6 * r : 0;
  return (2.5 + 62 * (1 - exp(-e / 34)) + 62 * smooth(46, 130, e) + 95 * max(0, vn(x / 52 + 40, s / 52) - .56) / .44 * smooth(14, 60, e)) * (.80 + .40 * r);
}

export function makeStorm(C, o) {      // o: two = names of the providers, say = the words of a sentence, talk = [[question, answer], ...]
  const { U, HEAD, SKYV, done, inst, rng, small, ADD, fsMat } = C, V = (x, y, z) => new T.Vector3(x, y, z), rnd = rng(23);
  const W = { ...U, uFogC: { value: new T.Color(.0165, .037, .058) }, uFogK: { value: 1 / 330 }, uFl: { value: [0, 0, 0] }, uFlP: { value: [V(-90, 260, -330), V(120, 260, -640), V(20, 280, -900)] }, uFlow: { value: 0 }, uType: { value: 0 }, uRiver: { value: 1 } };
  const MIST = `uniform vec3 uFogC,uFlP[3]; uniform float uFogK,uFl[3],uFlow,uRiver; ${PATH}
    const vec3 ICE=vec3(.16,.72,1.), AMB=vec3(1.,.45,.095); float h1(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float apart(float s){ return 18.*smoothstep(${JOIN + 45}.,${JOIN - 70}.,s); }
    // the storm between the eye and a place at distance D: thinner high up, lit by the rivers from below and by the lightning
    vec3 mist(vec3 c, vec3 p, vec3 d, float D){ float f=exp(-D*uFogK); float h=max(min(p.y,uCam.y+d.y*70.),0.); vec3 g=uFogC*(1.+1.2*exp(-h*.018))+(ICE*.030+AMB*.012)*exp(-h*.035)*uRiver; for(int i=0;i<3;i++){ vec3 q=uFlP[i]-uCam; float l=length(q); g+=vec3(.30,.40,.66)*uFl[i]*.16*pow(max(dot(q/l,d),0.),5.); } return c*f+g*(1.-f); }`;

  /* ---------- the columns ---------- */
  const R3 = 1 / sqrt(3), geo = new T.BufferGeometry(); { const p = [], n = [], ix = [], c = Array.from({ length: 6 }, (_, i) => { const a = (i + .5) * PI / 3; return [cos(a), sin(a)]; }); for (let i = 0; i < 6; i++) { const a = c[i], b = c[(i + 1) % 6], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = hypot(...m), k = p.length / 3; p.push(a[0], 0, a[1], b[0], 0, b[1], a[0], 1, a[1], b[0], 1, b[1]); for (let j = 0; j < 4; j++) n.push(m[0] / l, 0, m[1] / l); ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } const k = p.length / 3; for (const q of c) { p.push(q[0], 1, q[1]); n.push(0, 1, 0); } for (let i = 1; i < 5; i++) ix.push(k, k + i + 1, k + i); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); geo.setIndex(ix); }
  const colM = new T.ShaderMaterial({ uniforms: W, side: T.DoubleSide, vertexShader: `${HEAD} attribute vec4 aP,aR; varying vec3 vW,vN,vQ; varying vec4 vR; void main(){ vec3 p=vec3(aP.x+position.x*aR.x,mix(aR.y,aP.y,position.y),aP.z+position.z*aR.x); vW=p; vN=normal; vR=vec4(aP.w,aR.zw,aP.y); vQ=vec3(position.x*normal.z-position.z*normal.x,position.xz.x,position.z); gl_Position=put(p); }`,
    fragmentShader: `${HEAD} ${MIST} varying vec3 vW,vN,vQ; varying vec4 vR;
      void main(){ vec3 e=vW-uCam; float D=length(e), px=D*uPix; vec3 d=e/D, n=normalize(vN); bool top=n.y>.5; vec4 a=textureLod(tN,vec3(vW.x*.075,vW.y*.031,vW.z*.075)+vR.x*3.,clamp(log2(px*4.5),0.,5.)), b=textureLod(tN,vW*vec3(.27,.19,.27)+vR.x+a.rgb*.06,clamp(log2(px*16.),0.,6.));
        float al=.022+.060*a.r*a.r+.055*b.r*b.g, crack=smoothstep(.70,.95,a.b*.50+b.b*.54); al*=1.-.45*crack;
        // basalt breaks across: every column is a stack of blocks, each with its own shade and a dark joint above it
        float jy=vW.y*(.24+.17*h1(vec2(vR.x*91.,4.)))+vR.x*37.+(a.g-.5)*.55, jb=h1(vec2(floor(jy),floor(vR.x*997.))), jf=abs(fract(jy)-.5)*2., jw=clamp(px*.9,.03,.6), jt=top?0.:smoothstep(1.-jw-.05,1.-.02,jf)*min(1.,.06/jw)*step(.22,jb); al*=(top?1.:.66+.68*jb)*(1.-.72*jt);
        vec3 n2=normalize(n+(vec3(a.r,a.g*.5+.25,a.a)-.5)*.34+(vec3(b.r,b.g*.5+.25,b.a)-.5)*.42+(top?vec3(0.):vec3(jb-.5,(fract(jy)-.5)*.16,.5-jb)*.16));
        // light of the rivers: two long lamps on the floor of the canyon
        float s=-vW.z, m=path(s), w=apart(s), up=clamp(vW.y/14.,0.,1.); vec3 c=vec3(0.), r=reflect(d,n2); vec3 stone=vec3(.80,.90,1.)*al;
        for(int i=0;i<2;i++){ float side=i==0?-1.:1.; vec3 l=vec3(m+side*w-vW.x,-max(vW.y,.4),0.); float dl=length(l); l/=dl; float run=textureLod(tN,vec3(s*.0060-uFlow*.55,side*.21+.3,.37),0.).r; vec3 k=(i==0?ICE*1.35:AMB*.62)*uRiver*(.35+2.4*smoothstep(.38,.72,run))/(1.+dl*.045+dl*dl*.0009); c+=stone*k*max(dot(n2,l)+.12,0.)*3.4+k*pow(max(dot(r,normalize(l+vec3(0.,0.,r.z)*.8)),0.),11.)*(.05+.6*pow(1.-max(dot(n2,-d),0.),4.))*2.0; }
        for(int i=0;i<3;i++) if(uFl[i]>.002){ vec3 l=uFlP[i]-vW; float dl=length(l); l/=dl; c+=vec3(.62,.76,1.)*uFl[i]*(stone*(max(dot(n2,l),0.)*5.+.25)+pow(max(dot(r,l),0.),24.)*.7)/(1.+dl*dl*2.5e-5); }
        c+=stone*uAmb*(.4+.6*max(n2.y,0.)); c*=mix(1.,.55+.45*up,float(!top)); if(top){ float ed=max(abs(vQ.y*.866+vQ.z*.5),max(abs(vQ.z),abs(vQ.y*.866-vQ.z*.5)))/.866; c+=stone*.35*smoothstep(.86,.97,ed)*uAmb*3.; }
        // chats that were saved run down the walls and feed the rivers
        if(!top&&vR.y>.5){ float g=vQ.x*3.6, id=floor(g*2.)+vR.x*57., x=fract(g*2.)-.5, v=16.+15.*h1(vec2(id,2.)), y=vW.y+uFlow*v*2.2, q=floor(y/11.), f=fract(y/11.), len=.30+.65*h1(vec2(q,id)); vec3 k=mix(ICE,AMB,step(0.,vW.x-m)); float on=step(f,len)*smoothstep(.17,.05,abs(x))*step(.30,h1(vec2(id,q+9.))); on=mix(on,.075,smoothstep(.12,.9,px)); c+=k*on*(.5+3.6*smoothstep(.30,.0,f))*smoothstep(vR.w,vR.w-6.,vW.y)*uRiver; }
        c=mist(c,vW,d,D); ${done} }` }); colM.name = 'columns';
  const cols = [], CH = 120, S0 = -70, S1 = WALL + 110; { const bins = Array.from({ length: Math.ceil((S1 - S0) / CH) }, () => [[], []]), add = (x, s, y1, y0, r, k) => { const b = bins[clamp(floor((s - S0) / CH), 0, bins.length - 1)]; b[0].push(x, y1, -s, h2(floor(x * 3), floor(s * 3))); b[1].push(r, y0, k, 0); };
    const rows = floor((S1 - S0) / (HEX * .8660254)), wide = small ? 105 : 170; for (let j = 0; j < rows; j++) { const s = S0 + j * HEX * .8660254, c = pathStorm(clamp(s, 0, WALL)), n0 = Math.ceil((c - wide) / HEX), n1 = floor((c + wide) / HEX); for (let i = n0; i <= n1; i++) { const x = (i + (j & 1) / 2) * HEX, y = column(x, s); if (y > 0) { const dc = abs(x - pathStorm(s)) - half(s), k = y > 14 && dc < 30 && y < 95 && h2(i + 900, j) < .17 && s < WALL ? 1 : 0; add(x, s, y, -3, HEX * R3 * .972, k); } } }
    // bridges of hanging columns, low enough to duck
    for (const [s0, y0, th] of [[455, 47, 26], [668, 42, 34]]) for (let j = -1; j < 3; j++) { const jj = Math.round((s0 - S0) / (HEX * .8660254)) + j, s = S0 + jj * HEX * .8660254, c = pathStorm(s); for (let i = Math.ceil((c - 62) / HEX); i <= (c + 62) / HEX; i++) { const x = (i + (jj & 1) / 2) * HEX, u = (x - c) / 58, r = h2(i, jj + 77), lo = y0 + 20 * (1 - u * u) + 9 * r - 6; add(x, s, lo + th * (.7 + .5 * r), lo, HEX * R3 * .972, 0); } }
    // farther away larger columns are enough
    const B = 26; for (let j = 0; j < (S1 + 260 - S0) / (B * .866); j++) for (let i = -22; i <= 22; i++) { const s = S0 + j * B * .866, x = (i + (j & 1) / 2) * B, dc = abs(x - pathStorm(clamp(s, 0, WALL))); if (dc < wide + 8 && s < S1) continue; add(x, min(s, S1 - 1), 105 + 110 * vn(x / 90 + 5, s / 90) * (.6 + .8 * h2(i, j)), -3, B * R3 * .98, 0); }
    for (const [p, r] of bins) { const n = p.length / 4, m = new T.Mesh(inst(geo, n, { aP: new Float32Array(p), aR: new Float32Array(r) }), colM); m.frustumCulled = false; m.renderOrder = -6; cols.push(m); } }

  /* ---------- the rivers: words on dark water ---------- */
  const NS = 220, rg = new T.BufferGeometry(); { const p = new Float32Array((NS + 1) * 2 * 3), ix = []; for (let i = 0; i <= NS; i++) { const s = S0 + (WALL + 8 - S0) * i / NS; for (let j = 0; j < 2; j++) p.set([j ? 1 : -1, 0, s], (i * 2 + j) * 3); if (i < NS) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); } rg.setAttribute('position', new T.BufferAttribute(p, 3)); rg.setIndex(ix); }
  // big words lie on the water, long like letters painted on a road: left and right the names of the two providers, and after the rivers have met the sentence about them, word by word
  const NW = 11, rows = [...(o.two || []), ...(o.say || [])].slice(0, 16).map(t => t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, NW)), wt = new Uint8Array(NW * 16), wl = new Uint8Array(16); rows.forEach((t, r) => { wl[r] = t.length; for (let i = 0; i < t.length; i++) wt[r * NW + i] = t.charCodeAt(i) - 32; }); const wordT = new T.DataTexture(wt, NW, 16, T.RedFormat, T.UnsignedByteType); wordT.minFilter = wordT.magFilter = T.NearestFilter; wordT.unpackAlignment = 1; wordT.needsUpdate = true;
  Object.assign(W, { tWord: { value: wordT }, uLen: { value: Array.from(wl) }, uSay: { value: max(rows.length - 2, 1) }, tF: { value: null } });
  const rivM = new T.ShaderMaterial({ uniforms: W, side: T.DoubleSide, vertexShader: `${HEAD} ${PATH} varying vec3 vW; varying float vX; void main(){ float s=position.z; vX=position.x*62.; vW=vec3(path(s)+vX,0.,-s); gl_Position=put(vW); }`,
    fragmentShader: `${HEAD} ${MIST} uniform sampler2D tWord,tF; uniform float uLen[16],uSay; varying vec3 vW; varying float vX;
      // one line of tokens: s along the river, d from the middle of the line
      float tokens(float s, float d, float id, float px){ float a=s-uFlow*(96.+34.*h1(vec2(id,3.7))), c=floor(a/15.), q=a-c*15., n=2.+11.*h1(vec2(c,id)), w=px*1.1+.02; return smoothstep(.34+w,.34-w,abs(d))*min(1.,.8/(w+.5))*smoothstep(0.,w,q)*smoothstep(n+w,n,q)*step(.2,h1(vec2(c,id+31.)))*(.5+.9*h1(vec2(c+3.,id))); }
      // a word that lies across the river. x across, f 0..1 along the letters, adv = width of one letter (m)
      float word(float x, float f, int row, float adv, float px){ float n=uLen[row], k=x/adv+n*.5, i=floor(k); if(i<0.||i>=n||f<0.||f>1.) return 0.; float ch=floor(texelFetch(tWord,ivec2(int(i),row),0).r*255.+.5)-1.; if(ch<0.) return 0.; vec2 u=vec2(.5+(k-i-.5)*.64,.215+f*.66), g=vec2(mod(ch,16.),floor(ch/16.)); float D=textureLod(tF,vec2((g.x+u.x)/16.,(g.y+1.-u.y)/7.),0.).r, w=clamp(px/adv*.36,.03,.42); return smoothstep(.5-w,.5+w,D+.03); }
      void main(){ vec3 e=vW-uCam; float D=length(e), gz=max(-e.y/D,.04), px=D*uPix*.6+D*uPix/gz*.30; vec3 d=e/D; float s=-vW.z, w=apart(s), jn=1.-w/18.; vec4 n=textureLod(tN,vec3(vW.x*.05,uT*.10,vW.z*.05),clamp(log2(px*3.),0.,5.)); vec3 c=vec3(.0015,.0030,.0042);
        float u=mod(s-uFlow*235.,150.), wave=.55+1.9*exp(-u*.035)*smoothstep(0.,9.,u);      // brightness runs ahead along the river
        float a=s-uFlow*104., r=floor(a/34.), f=(a-r*34.)/23.; float say=smoothstep(${JOIN + 8}.,${JOIN + 34}.,(r+.5)*34.+uFlow*104.), txt=0.; vec3 tc=vec3(0.);
        if(say>0.) { txt=word(vX,f,2+int(mod(r,uSay)),4.7,px)*say; tc=vec3(.80,.95,1.)*txt*2.3; }
        for(int i=0;i<2;i++){ float side=i==0?-1.:1., x=vX-side*w-side*1.35*jn, id=floor(x/2.7+.5), q=x-id*2.7; vec3 k=i==0?ICE:AMB; float big=(1.-say)*smoothstep(${JOIN}.,${JOIN - 60}.,s)*word(vX-side*(w+2.),f,i,3.6,px), l=tokens(s,q,id+side*40.,px)*smoothstep(17.,14.,abs(x)); txt=max(txt,big); tc+=k*big*2.7;
          float room=smoothstep(-.10,.02,f)*smoothstep(1.10,.98,f)*smoothstep(uLen[say>.5?2+int(mod(r,uSay)):i]*2.35+3.,uLen[say>.5?2+int(mod(r,uSay)):i]*2.35,abs(say>.5?vX:x)); c+=k*(l*wave*2.1*(1.-.93*room)+.10*exp(-x*x*.0075)*(.6+.8*n.r)*wave)*uRiver; }
        c+=tc*(.75+.35*wave)*uRiver; float fr=.03+.97*pow(1.-max(-d.y,.0),5.); for(int i=0;i<3;i++) c+=vec3(.5,.64,1.)*uFl[i]*fr*.35*(.5+n.g); c+=vec3(.020,.045,.066)*fr*(.6+.8*n.r);
        c=mist(c,vW,d,D); ${done} }` }); rivM.name = 'rivers';
  const river = new T.Mesh(rg, rivM); river.frustumCulled = false; river.renderOrder = -5;

  /* ---------- a conversation: the question is the name of a feature, the answer is what the page says about it, written word by word ---------- */
  const lines = (t, n) => { const a = ['']; for (const w of t.split(' ')) { const l = a[a.length - 1]; if ((l + ' ' + w).trim().length > n && l) a.push(w); else a[a.length - 1] = (l + ' ' + w).trim(); } return a; };
  const BW = 900, BH = 330, PX = 54, talk = (o.talk || []).slice(0, 3), can = document.createElement('canvas'); can.width = BW * 2; can.height = BH * max(talk.length, 1); const cx = can.getContext('2d'); cx.fillStyle = '#000'; cx.fillRect(0, 0, can.width, can.height); cx.fillStyle = '#fff'; cx.font = `700 ${PX}px ${o.mono || 'monospace'}`; cx.textBaseline = 'middle';
  // where a sign has to hang so that it can be read from the place s of the ship: distance, metres to the right of the way, height
  const from = (s, dist, off, y) => { const x = pathStorm(s + dist) + off; return [x, y, -s - dist, Math.atan2(x - pathStorm(s + dist * .35), dist * .65)]; };
  const SIGN = [[[108, 125, -13, 57], [108, 195, 12, 42]], [[305, 125, -2, 52], [305, 195, -14, 47]], [[590, 110, -13, 53], [590, 165, 11, 43]]], aP = [], aB = [], aT = [];
  talk.forEach((qa, i) => qa.forEach((t, k) => { const L = lines(t.toUpperCase(), k ? 24 : 20), g = k ? 2.75 : 2.0, wd = max(...L.map(l => l.length)); L.forEach((l, r) => cx.fillText(l, k * BW + 8, i * BH + (r + .5) * PX * 1.36)); const p = from(...SIGN[i][k]); aP.push(...p); aB.push(wd * g / 2 + 4.2, L.length * g * 1.36 / .6 / 2 + 3.6, k, g); aT.push(i, L.length, SIGN[i][k][0] - (k ? 26 : 78), wd); }));
  const tex = new T.CanvasTexture(can); tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter; tex.anisotropy = 4; tex.colorSpace = T.NoColorSpace; tex.flipY = false;
  const bubM = new T.ShaderMaterial({ uniforms: { ...W, uShip: { value: 0 }, tT: { value: tex } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: `${HEAD} uniform float uShip; attribute vec4 aP,aB,aT; varying vec3 vW; varying vec2 vQ; varying vec4 vB,vT; varying float vK; void main(){ float k=clamp((uShip-aT.z)/26.,0.,1.), b=1.-k, z=k<=0.?0.:1.+2.2*-b*b*b+1.2*b*b; vK=smoothstep(0.,.5,k); vec2 q=position.xy*(aB.xy+vec2(5.,8.)); vQ=q; vB=aB; vT=aT; vec3 p=aP.xyz+vec3(cos(aP.w)*q.x,q.y+sin(uT*1.3+aP.z)*.5,sin(aP.w)*q.x)*z; vW=p; gl_Position=k<=0.?vec4(2.,2.,2.,1.):put(p); }`,
    fragmentShader: `${HEAD} ${MIST} uniform float uShip; uniform sampler2D tT; varying vec3 vW; varying vec2 vQ; varying vec4 vB,vT; varying float vK; float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      void main(){ float ans=vB.z, side=ans>.5?-1.:1.; vec2 p=vQ, b=vB.xy; float g=box(p,b,3.); vec2 q=(p-vec2(side*(b.x-7.),-b.y))*vec2(-side,1.); float tail=max(max(-q.y-6.,q.y-2.5),max(-q.x,q.x-(q.y+6.)*.95)); g=min(g,tail); float w=fwidth(g)*1.1; vec3 k=ans>.5?ICE:AMB; float in_=smoothstep(w,-w,g), line=smoothstep(w+.48,w*.4+.22,abs(g+.35)), glow=exp(-max(g,0.)*.5)*.13*step(0.,g);
        float em=vB.w/.6, lh=em*1.36, n=vT.y, y=n*lh*.5-p.y, r=floor(y/lh), x=p.x+vT.w*vB.w*.5; vec2 u=vec2((ans*${BW}.+8.+x/em*${PX}.)/${2 * BW}.,(vT.x*${BH}.+y/em*${PX}.)/${can.height}.); float t=texture2D(tT,u).r*step(0.,x)*step(x,vT.w*vB.w+1.)*step(0.,y)*step(y,n*lh);
        float now=(uShip-vT.z-22.)/(ans>.5?62.:16.)*n-r, xw=clamp(now,0.,1.)*vT.w*vB.w; t*=step(x,xw)*(1.+2.4*exp(-(xw-x)*.45)*step(now,1.)*ans); float cur=ans*step(0.,now)*step(now,1.)*step(abs(x-xw-.9),.7)*step(abs(y-(r+.5)*lh),em*.42);
        vec3 c=k*(line*1.5+glow+in_*.016)+mix(vec3(1.,.80,.52),vec3(.72,.94,1.),ans)*(t*1.7+cur*1.6); float D=length(vW-uCam), fo=(.35+.65*exp(-D*uFogK*.55))*vK*smoothstep(12.,45.,D); gl_FragColor=vec4(c*fo*uDark,in_*.74*fo*uDark); }` }); bubM.name = 'bubbles';
  const bubbles = new T.Mesh(inst(new T.PlaneGeometry(2, 2), aP.length / 4, { aP: new Float32Array(aP), aB: new Float32Array(aB), aT: new Float32Array(aT) }), bubM); bubbles.frustumCulled = false; bubbles.renderOrder = 4;

  /* ---------- lightning ---------- */
  const BOLT = [[-86, 262, 330, -62, 96, 352], [118, 262, 640, 74, 110, 655], [12, 285, 905, 2, 180, 930]]; const boltG = (() => { const A = [], B = [], Q = [], ix = []; const seg = (a, b, w, id) => { const k = A.length / 3; for (let i = 0; i < 4; i++) { A.push(...a); B.push(...b); Q.push(i & 1 ? 1 : -1, i >> 1, w, id); } ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); };
    const run = (a, b, w, id, dep) => { const n = 26 >> dep, L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let p = a; const off = [0, 0, 0]; for (let i = 1; i <= n; i++) { const k = i / n; for (let c = 0; c < 3; c++) off[c] = off[c] * .82 + (rnd() - .5) * L * (c === 1 ? .03 : .085); const e = 1 - k * k * k, q = [0, 1, 2].map(c => mix(a[c], b[c], k) + off[c] * e); seg(p, q, w * (1 - .55 * k), id); if (dep < 2 && i > 3 && i < n - 3 && rnd() < .20) run(q, [q[0] + (rnd() - .5) * L * .55, q[1] - L * (.10 + .22 * rnd()), q[2] + (rnd() - .5) * L * .4], w * .45, id, dep + 1); p = q; } };
    BOLT.forEach(([x0, y0, s0, x1, y1, s1], i) => run([pathStorm(s0) + x0, y0, -s0], [pathStorm(s1) + x1, y1, -s1], 1, i, 0)); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(A, 3)); g.setAttribute('aB', new T.Float32BufferAttribute(B, 3)); g.setAttribute('aQ', new T.Float32BufferAttribute(Q, 4)); g.setIndex(ix); return g; })(); BOLT.forEach(([x0, y0, s0], i) => W.uFlP.value[i].set(pathStorm(s0) + x0, y0 - 40, -s0));
  const boltM = new T.ShaderMaterial({ ...ADD, side: T.DoubleSide, uniforms: W, vertexShader: `${HEAD} uniform float uFl[3]; uniform vec2 uRes; attribute vec3 aB; attribute vec4 aQ; varying float vX,vA; void main(){ int i=int(aQ.w+.5); float f=i==0?uFl[0]:i==1?uFl[1]:uFl[2]; vec4 a=put(position), b=put(aB); if(f<.01||a.w<1.||b.w<1.){ gl_Position=vec4(2.,2.,2.,1.); return; } vec2 u=a.xy/a.w*uRes, v=b.xy/b.w*uRes, d=normalize(v-u+1e-4), n=vec2(-d.y,d.x); vec4 q=aQ.y>.5?b:a; float w=(1.+aQ.z*3.4)*uRes.y/720.*3.; vX=aQ.x; vA=f*aQ.z; gl_Position=vec4(q.xy/q.w+(n*aQ.x*w+d*(aQ.y*2.-1.)*w*.3)/uRes,q.z/q.w-.002,1.); }`,
    fragmentShader: `precision highp float; uniform float uDark; varying float vX,vA; void main(){ float x=abs(vX), a=exp(-x*x*22.)*7.+exp(-x*x*3.4)*.7*(1.-x); gl_FragColor=vec4(vec3(.62,.76,1.)*a*vA*uDark,0.); }` }); boltM.name = 'lightning';
  const bolts = new T.Mesh(boltG, boltM); bolts.frustumCulled = false; bolts.renderOrder = 3;

  /* ---------- the ceiling of clouds ---------- */
  const sky = fsMat(W, `${HEAD} ${MIST} uniform mat4 uInvP,uCamW; varying vec2 vU;
    void main(){ vec4 pp=uInvP*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(mat3(uCamW)*(pp.xyz/pp.w)), c=uFogC*1.2; float y=d.y;
      if(y>.0){ vec2 p=d.xz/(y+.10)*max(290.-uCam.y,30.)*.004+uCam.xz*.0011; vec4 a=textureLod(tN,vec3(p*.21+uT*.012,uT*.011),0.), b=textureLod(tN,vec3(p*.63+a.rg*.35-uT*.03,.4+uT*.017),0.); float n=a.r*.66+b.r*.42, k=smoothstep(.36,.74,n); c=mix(vec3(.0050,.0100,.0175),vec3(.070,.115,.160),k*k)+ICE*.016*k+AMB*.006*b.g; for(int i=0;i<3;i++){ vec3 q=uFlP[i]-uCam; vec2 z=q.xz/max(q.y,20.)-d.xz/(y+.02); c+=vec3(.50,.62,1.)*uFl[i]*exp(-dot(z,z)*.55)*(.10+1.5*k*k)*.9; } }
      else c+=(ICE*.55+AMB*.35)*uRiver*.10*exp(-abs(y+.35)*5.);
      vec3 g=mist(vec3(0.),uCam+d*200.,d,1e5); c=mix(c,g,exp(-abs(y)*5.5)); ${done.replace('1.);', '0.);')} }`, SKYV); sky.name = 'storm sky';

  return { meshes: [...cols, river, bubbles, bolts], flat: [river, bubbles, bolts], out: [bubbles], sky, U: W, ship: bubM.uniforms.uShip, bolts: BOLT,
    // only the part of the canyon that can be seen is drawn
    near(s) { cols.forEach((m, i) => { const a = S0 + i * CH; m.visible = a + CH > s - 25 && a < s + 860; }); } };
}
