// Hologram text and lines inside the cockpit. Every letter is one instanced quad with a distance field, so it stays sharp and can go out of focus.
import * as T from '../vendor/three.module.min.js';
import { sdfTexture } from './sdf.js';

const CW = 60, CH = 88, COLS = 16, ROWS = 7, EXTRA = '×·°→∞–';
export const ADV = .6;                                       // width of one letter, as a part of its size

export function makeHud(o) {
  const MAX = o.max || 460;
  const c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * ROWS; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `700 64px ${o.mono}`;
  const idx = {}; let k = 0; for (let i = 33; i < 127; i++) idx[String.fromCharCode(i)] = k++; for (const e of EXTRA) idx[e] = k++; const solid = k;
  for (const e in idx) { const i = idx[e]; x.fillText(e, (i % COLS + .5) * CW, (Math.floor(i / COLS) + 1) * CH - 24); } x.fillRect((solid % COLS) * CW + 12, Math.floor(solid / COLS) * CH + 12, CW - 24, CH - 24);
  const tex = sdfTexture(x, c.width, c.height, 11);
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
  const A = new Float32Array(MAX * 4), B = new Float32Array(MAX * 4), C = new Float32Array(MAX * 4), D = new Float32Array(MAX * 4), at = ['aA', 'aB', 'aC', 'aD'].map((n, i) => { const b = new T.InstancedBufferAttribute([A, B, C, D][i], 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return b; });
  const U = { tF: { value: tex }, uM: { value: Array.from({ length: 5 }, () => new T.Matrix4()) }, uT: { value: 0 }, uBlur: { value: 0 }, uOn: { value: 1 }, uGl: { value: 0 } };
  const mk = (bars) => new T.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    // aA: x, y, width, height · aB: place in the sheet · aC: colour · aD: panel, turn, stretch, kind
    vertexShader: `uniform mat4 uM[5]; uniform float uT,uGl; attribute vec4 aA,aB,aC,aD; varying vec2 vF,vQ; varying vec4 vC; varying float vK;
      float h(float n){ return fract(sin(n*91.7)*43758.5); }
      void main(){ int p=int(aD.x+.5); ${bars ? 'if(p!=4){' : 'if(p==4){'} gl_Position=vec4(2.,2.,2.,1.); return; } vec2 q=position.xy, s=aA.zw; vec2 r=(q-.5)*s; if(aD.w>.5&&aD.w<1.5) r=(q-vec2(0.,.5))*s; float a=aD.y; r=mat2(cos(a),sin(a),-sin(a),cos(a))*r; vec2 w=aA.xy+r;
        if(uGl>0.&&p!=4){ float t=floor(uT*24.), b=floor(w.y*46.); w.x+=(h(b+t*3.1)-.5)*.10*uGl*step(.72,h(b*1.7+t)); }
        vF=aB.xy+q*aB.zw; vQ=q; vC=aC; vK=aD.w; gl_Position=${bars ? 'vec4(w,1.,1.)' : 'projectionMatrix*viewMatrix*uM[p]*vec4(w,0.,1.)'}; }`,
    fragmentShader: `precision highp float; uniform sampler2D tF; uniform float uT,uBlur,uOn,uGl; varying vec2 vF,vQ; varying vec4 vC; varying float vK;
      void main(){ float a; if(vK<-.5){ gl_FragColor=vec4(0.,0.,0.,smoothstep(.02,.46,texture2D(tF,vF).r)*vC.a); return; } if(vK>2.5){ vec2 e=min(vQ,1.-vQ)/max(fwidth(vQ),1e-5); float s=smoothstep(0.,5.,min(e.x,e.y)); gl_FragColor=vec4(vC.rgb*s,vC.a*s); return; } if(vK>1.5){ vec2 e=vQ*2.-1.; float r=max(1.-dot(e,e),0.); gl_FragColor=vec4(0.,0.,0.,r*r*(3.-2.*r)*vC.a); return; } if(vK>.5){ vec2 e=min(vQ,1.-vQ)/max(fwidth(vQ),1e-5); a=min(clamp(e.y*1.2,0.,1.),1.); } else { float d=texture2D(tF,vF).r, w=max(fwidth(d)*.75,.012)+uBlur*.42; a=smoothstep(.5-w,.5+w,d-uBlur*.06)+smoothstep(.12,.55,d)*.20*(1.-uBlur); }
        float line=${bars ? '1.' : '.94+.06*sin(gl_FragCoord.y*1.6-uT*9.)'}, fl=${bars ? '1.' : '(.94+.06*sin(uT*47.)*sin(uT*31.))'}; a*=vC.a*line*fl${bars ? '' : '*uOn'}*(1.-uBlur*.45); if(a<.002) discard; gl_FragColor=vec4(vC.rgb*a,0.); }`
  });
  const holo = new T.Mesh(g, mk(false)), cap = new T.Mesh(g, mk(true)); holo.renderOrder = 20; cap.renderOrder = 41; holo.frustumCulled = cap.frustumCulled = false;

  /* a circle in the sky, given by its angle from an axis: used for the computed edge of the shadow */
  const N = 200, rg = new T.BufferGeometry(), rp = new Float32Array((N + 1) * 6), ri = []; for (let i = 0; i <= N; i++) { rp.set([i / N, 0, 0, i / N, 1, 0], i * 6); if (i < N) ri.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); } rg.setAttribute('position', new T.BufferAttribute(rp, 3)); rg.setIndex(ri);
  const rU = { uVPS: { value: new T.Matrix4() }, uAx: { value: new T.Vector3(0, 0, -1) }, uTh: { value: .3 }, uW: { value: .0016 }, uA: { value: 0 }, uCol: { value: new T.Color(1, .7, .4) }, uT: U.uT, uBlur: U.uBlur };
  const ring = new T.Mesh(rg, new T.ShaderMaterial({ uniforms: rU, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: `uniform mat4 uVPS; uniform vec3 uAx; uniform float uTh,uW,uBlur; varying vec2 vQ; void main(){ vec3 u=normalize(cross(vec3(0.,1.,0.),uAx)), v=cross(uAx,u); float f=position.x*6.2831853, w=uW*(1.+uBlur*4.)*3., t=uTh+(position.y-.5)*w; vec3 d=cos(t)*uAx+sin(t)*(cos(f)*u+sin(f)*v); vQ=position.xy; vec4 q=uVPS*vec4(d,0.); gl_Position=vec4(q.xy,q.w*.9995,q.w); }`,
    fragmentShader: `precision highp float; uniform float uA,uT,uBlur; uniform vec3 uCol; varying vec2 vQ; void main(){ float y=abs(vQ.y-.5)*2., d=smoothstep(1.,.15,y)*(.55+.45*smoothstep(.40,.30,y)), k=fract(vQ.x*72.), dash=smoothstep(.0,.06,k)*smoothstep(.62,.56,k), big=step(.94,fract(vQ.x*4.+.03)); gl_FragColor=vec4(uCol*d*max(dash,big)*uA*(1.-uBlur*.6),0.); }` }));
  ring.renderOrder = 19; ring.frustumCulled = false;

  let n = 0; const put = (p, x, y, w, h, u, v, du, dv, col, a, ang, kind) => { if (n >= MAX) return; const i = n++ * 4; A[i] = x; A[i + 1] = y; A[i + 2] = w; A[i + 3] = h; B[i] = u; B[i + 1] = v; B[i + 2] = du; B[i + 3] = dv; C[i] = col[0]; C[i + 1] = col[1]; C[i + 2] = col[2]; C[i + 3] = a; D[i] = p; D[i + 1] = ang; D[i + 2] = 0; D[i + 3] = kind; };
  return {
    holo, cap, ring, U, rU,
    begin() { n = 0; },
    // text on panel p; x, y = left end and middle line; s = letter size; without a colour: only the dark edge that goes under a text
    text(p, str, x, y, s, col, a = 1, al = 0, asp = 1) { const st = s * ADV * asp; let px = x - (al === 1 ? str.length * st : al === .5 ? str.length * st / 2 : 0) + st / 2; for (const e of str) { const i = idx[e]; if (i !== undefined) put(p, px, y, s * CW / 64 * asp, s * CH / 64, (i % COLS) / COLS, (Math.floor(i / COLS) + 1) / ROWS, 1 / COLS, -1 / ROWS, col || [0, 0, 0], a, 0, col ? 0 : -1); px += st; } return px - st / 2; },
    line(p, x0, y0, x1, y1, w, col, a = 1) { put(p, x0, y0, Math.hypot(x1 - x0, y1 - y0), w, 0, 0, 0, 0, col, a, Math.atan2(y1 - y0, x1 - x0), 1); },
    // a soft dark patch behind the text
    shade(p, x, y, w, h, a) { if (a > .004) put(p, x, y, w, h, 0, 0, 0, 0, [0, 0, 0], a, 0, 2); },
    // a flat panel of dark glass
    panel(p, x, y, w, h, col, a) { if (a > .004) put(p, x, y, w, h, 0, 0, 0, 0, col, a, 0, 3); },
    end() { g.instanceCount = n; for (const b of at) { b.clearUpdateRanges && b.clearUpdateRanges(); b.addUpdateRange ? b.addUpdateRange(0, n * 4) : 0; b.needsUpdate = true; } }
  };
}
