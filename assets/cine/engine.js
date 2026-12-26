// Renderer, post effects, film frame, head tracking and automatic quality. Scenes plug into this.
import * as T from '../vendor/three.module.min.js';
import { EffectComposer, RenderPass, EffectPass, Effect, BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction, EffectAttribute } from '../vendor/postprocessing.min.js';

const { exp, min, max, tan, PI, round, abs, sign } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// critically damped spring, solved exactly: smooth, never overshoots, the same at every frame rate
export class Spring {
  constructor(x = 0, w = 6) { this.x = x; this.v = 0; this.w = w; }
  step(to, dt) { const w = this.w, e = exp(-w * dt), d = this.x - to, j = (this.v + w * d) * dt; this.x = to + (d + j) * e; this.v = (this.v - w * j) * e; return this.x; }
  snap(x) { this.x = x; this.v = 0; return x; }
}
// smooth noise for shake: -1..1
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
export const wob = (t, k) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return mix(hash(i + k * 57.3), hash(i + 1 + k * 57.3), u) * 2 - 1; };

/* ---------- quality steps, lightest first ---------- */
export const TIERS = [
  { n: 'mobile low', px: 640 * 360, march: .34, steps: 58, sub: 2, stars: .45, bloom: 5, aa: 0 },
  { n: 'mobile', px: 860 * 484, march: .36, steps: 66, sub: 3, stars: .6, bloom: 6, aa: 1 },
  { n: 'light', px: 1100 * 619, march: .38, steps: 74, sub: 3, stars: .75, bloom: 6, aa: 1 },
  { n: 'medium', px: 1280 * 720, march: .40, steps: 80, sub: 4, stars: 1, bloom: 6, aa: 1 },
  { n: 'medium high', px: 1440 * 810, march: .40, steps: 84, sub: 4, stars: 1, bloom: 6, aa: 1 },
  { n: 'high', px: 1600 * 900, march: .41, steps: 86, sub: 4, stars: 1, bloom: 7, aa: 1 },
  { n: 'higher', px: 1760 * 990, march: .42, steps: 88, sub: 4, stars: 1, bloom: 7, aa: 1 },
  { n: 'full HD', px: 1920 * 1080, march: .42, steps: 90, sub: 4, stars: 1, bloom: 7, aa: 1 },
  { n: 'full HD fine', px: 1920 * 1080, march: .60, steps: 110, sub: 5, stars: 1, bloom: 7, aa: 1 },
  { n: 'ultra', px: 2560 * 1440, march: .75, steps: 130, sub: 6, stars: 1, bloom: 8, aa: 1 }
];

/* ---------- lens: edge smoothing, colour fringe at the borders, zoom blur, and a picture that breaks (scene 5) ---------- */
class LensEffect extends Effect {
  constructor() {
    super('LensEffect', `uniform float uZoom,uFringe,uAA,uGlt,uGSd; uniform vec2 uCtr,uPicY;
      vec3 tm(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); } vec3 it(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),.004); } vec3 tx(vec2 u){ return tm(texture2D(inputBuffer,u).rgb); } vec4 ta(vec2 u){ vec4 c=texture2D(inputBuffer,u); return vec4(tm(c.rgb),c.a); }
      float lu(vec3 c){ return dot(c,vec3(.299,.587,.114)); } float rn(float n){ return fract(sin(n*91.7)*43758.5453); }
      // strips and blocks of the picture slip sideways, and its three colours come apart
      vec3 broken(vec2 u){ float a=rn(floor(u.y*9.+uGSd*1.7)+uGSd*3.1), b=rn(floor(u.y*43.)+uGSd*7.7), p=step(1.-.55*uGlt,a), q=step(1.-.40*uGlt,b); vec2 g=u, k=floor(u*vec2(8.*aspect,8.)); g.x+=((rn(a*57.)-.5)*.17*p+(rn(b*91.)-.5)*.07*q)*uGlt; float c=rn(dot(k,vec2(17.3,91.7))+uGSd*2.3); if(c>1.-.15*uGlt) g+=(vec2(rn(c*71.),rn(c*131.))-.5)*vec2(.24,.18)*uGlt; float o=(.0012+.009*p+.011*q)*uGlt; return vec3(tx(vec2(g.x+o,g.y)).r,tx(g).g,tx(vec2(g.x-o,g.y)).b); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
        vec3 c=tm(inputColor.rgb);
        if(uGlt>.004) c=broken(uv);
        else if(uZoom>.001){ vec2 d=(uv-uCtr); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 s=c; for(int i=1;i<9;i++) s+=tx(uv-d*uZoom*(float(i)-j)/8.); c=s/9.; }
        else if(uAA>.5){
          // only the ship's own edges need this: alpha jumps where one surface ends. Letters, stars and sky are drawn smooth already
          vec4 A=ta(uv+vec2(-1.,1.)*texelSize), B=ta(uv+vec2(1.,1.)*texelSize), C=ta(uv+vec2(-1.,-1.)*texelSize), D=ta(uv+vec2(1.,-1.)*texelSize); float jump=max(inputColor.a,max(max(A.a,B.a),max(C.a,D.a)))-min(inputColor.a,min(min(A.a,B.a),min(C.a,D.a))), m=lu(c), a=lu(A.rgb), b=lu(B.rgb), e=lu(C.rgb), f=lu(D.rgb), mn=min(m,min(min(a,b),min(e,f))), mx=max(m,max(max(a,b),max(e,f)));
          if(jump>.035&&mx-mn>max(.025,mx*.11)){ vec2 d=vec2((e+f)-(a+b),(a+e)-(b+f)); float k=1./(min(abs(d.x),abs(d.y))+max((a+b+e+f)*.03125,.0078)); d=clamp(d*k,-8.,8.)*texelSize; vec3 p=.5*(tx(uv-d*.16667)+tx(uv+d*.16667)), q=p*.5+.25*(tx(uv-d*.5)+tx(uv+d*.5)); float l=lu(q); c=l<mn||l>mx?p:q; }
        }
        if(uFringe>0.){ vec2 d=(uv-.5)*vec2(aspect,1.); float r=dot(d,d); if(r>.16&&uv.y>uPicY.x&&uv.y<uPicY.y){ vec2 o=(uv-.5)*(r-.16)*uFringe; c.r=mix(c.r,tx(uv+o).r,.85); c.b=mix(c.b,tx(uv-o).b,.85); } }
        outputColor=vec4(it(c),inputColor.a);
      }`, { blendFunction: BlendFunction.SRC, attributes: EffectAttribute.CONVOLUTION, uniforms: new Map([['uZoom', new T.Uniform(0)], ['uGlt', new T.Uniform(0)], ['uGSd', new T.Uniform(0)], ['uFringe', new T.Uniform(0)], ['uPicY', new T.Uniform(new T.Vector2(0, 1))], ['uAA', new T.Uniform(1)], ['uCtr', new T.Uniform(new T.Vector2(.5, .5))]]) });
  }
}
/* ---------- grade: after tone mapping. Contrast, vignette, film grain, white flash, fade ---------- */
class GradeEffect extends Effect {
  constructor() {
    super('GradeEffect', `uniform float uGrain,uFlash,uFade,uSat,uVig,uTime; uniform vec4 uPic; uniform vec3 uTint;
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
        vec3 c=inputColor.rgb; float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,uSat),0.); c=mix(c,c*c*(3.-2.*c),.22)*uTint;
        vec2 q=(uv-uPic.xy)/(uPic.zw-uPic.xy)-.5; float v=dot(q*vec2(1.02,.92),q*vec2(1.02,.92)); c*=1.-uVig*smoothstep(.10,.62,v);
        float g=h(gl_FragCoord.xy+fract(uTime*7.13)*vec2(311.,173.))+h(gl_FragCoord.xy*1.31+fract(uTime*5.71)*vec2(97.,419.))-1.; c+=g*uGrain*(.10+sqrt(max(l,0.))*(1.-.55*l))*smoothstep(0.,.0008,l);
        float wh=clamp(uFlash*(1.+3.2*max(c.r,max(c.g,c.b)))-(1.-uFlash)*1.25,0.,1.); c=mix(c,vec3(1.),wh)*uFade; outputColor=vec4(max(c,0.),1.);
      }`, { blendFunction: BlendFunction.SRC, uniforms: new Map([['uGrain', new T.Uniform(.030)], ['uFlash', new T.Uniform(0)], ['uFade', new T.Uniform(1)], ['uSat', new T.Uniform(1.10)], ['uVig', new T.Uniform(.55)], ['uTime', new T.Uniform(0)], ['uPic', new T.Uniform(new T.Vector4(0, 0, 1, 1))], ['uTint', new T.Uniform(new T.Vector3(1, 1, 1))]]) });
  }
}

export class Engine {
  constructor(canvas, o = {}) {
    this.cv = canvas; const R = this.R = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' });
    R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.SRGBColorSpace; R.setPixelRatio(1); R.info.autoReset = false; R.debug.checkShaderErrors = !!o.debug;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(50, 1.78, .05, 400); this.cam.matrixAutoUpdate = true; this.wcam = new T.PerspectiveCamera(); this.wcam.matrixAutoUpdate = false;
    this.fov = 50; this.eye = { x: new Spring(0, 5), y: new Spring(0, 5) }; this.want = { x: 0, y: 0 }; this.shakeQ = new T.Quaternion(); this.eyeOff = new T.Vector3(); this.seat = new T.Vector3(); this.D = .82; this.pic = { x: 1, y: 1 };
    const c = this.comp = new EffectComposer(R, { frameBufferType: T.HalfFloatType, multisampling: 0, depthBuffer: true, stencilBuffer: false }); this.rp = new RenderPass(this.scene, this.cam); c.addPass(this.rp);
    this.lens = new LensEffect(); this.bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 1, luminanceSmoothing: .3, intensity: 1, radius: .74, levels: 7 }); this.tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }); this.grade = new GradeEffect();
    this.fx = new EffectPass(this.cam, this.lens, this.bloom, this.tone, this.grade); c.addPass(this.fx);
    this.bars(); this.tier = o.tier ?? 3; this.scale = 1; this.sizeCb = null; this.auto = o.auto !== false; this.meter = { t: 0, n: 0, sum: 0, bad: 0, good: 0, odd: 0, wait: 1.5, cap: TIERS.length - 1, hist: [] };
    const gl = R.getContext(); this.small = !!gl.getExtension('EXT_color_buffer_float'); this.tq = o.timer === false ? null : gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.q = { wait: [], ms: 0, last: 0 };
  }
  u(e, k) { return e.uniforms.get(k); }

  /* the film frame: black bars that lie at the back of the depth buffer, so what is drawn afterwards can fly over them */
  bars() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(16 * 3), 3)); g.setIndex(Array.from({ length: 4 }, (_, i) => [0, 1, 2, 2, 1, 3].map(k => k + i * 4)).flat());
    const m = this.barMesh = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'void main(){ gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }', depthFunc: T.AlwaysDepth, depthWrite: true, transparent: true, blending: T.NoBlending })); m.frustumCulled = false; m.renderOrder = 40; this.scene.add(m);
  }
  setBars(x, y) { // half width and half height of the picture, 0..1 of the screen
    this.pic.x = x; this.pic.y = y; const a = this.barMesh.geometry.attributes.position, r = (i, x0, y0, x1, y1) => { a.setXYZ(i * 4, x0, y0, 0); a.setXYZ(i * 4 + 1, x1, y0, 0); a.setXYZ(i * 4 + 2, x0, y1, 0); a.setXYZ(i * 4 + 3, x1, y1, 0); };
    r(0, -1, y, 1, 1); r(1, -1, -1, 1, -y); r(2, -1, -1, -x, 1); r(3, x, -1, 1, 1); a.needsUpdate = true; this.u(this.grade, 'uPic').value.set(.5 - x / 2, .5 - y / 2, .5 + x / 2, .5 + y / 2); this.u(this.lens, 'uPicY').value.set(.5 - y / 2, .5 + y / 2);
  }

  /* ---------- size and quality ---------- */
  resize() {
    const w = max(1, this.cv.clientWidth), h = max(1, this.cv.clientHeight), q = TIERS[this.tier], dpr = min(window.devicePixelRatio || 1, 2.5), k = min(dpr, Math.sqrt(q.px / (w * h))); this.asp = w / h;
    const W = max(2, round(w * k)), H = max(2, round(h * k)); if (W === this.W && H === this.H && this.done === this.tier) return; this.W = W; this.H = H; this.done = this.tier;
    this.R.setSize(W, H, false); this.cv.style.width = '100%'; this.cv.style.height = '100%'; this.comp.setSize(W, H, false); this.u(this.lens, 'uAA').value = q.aa; const mb = this.bloom.mipmapBlurPass; if (mb) { if (mb.levels !== q.bloom) mb.levels = q.bloom; this.bloom.luminancePass.setSize(W >> 1, H >> 1); mb.setSize(W >> 1, H >> 1); if (this.small) for (const t of [this.bloom.luminancePass.renderTarget, mb.renderTarget, ...(mb.downsamplingMipmaps || []), ...(mb.upsamplingMipmaps || [])]) if (t && t.texture.internalFormat !== 'R11F_G11F_B10F') { t.dispose(); t.texture.format = T.RGBFormat; t.texture.type = T.HalfFloatType; t.texture.internalFormat = 'R11F_G11F_B10F'; } }
    if (this.sizeCb) this.sizeCb(W, H, q);
  }
  setTier(i) { i = clamp(i, 0, TIERS.length - 1); if (i === this.tier && this.W) return; this.tier = i; this.resize(); this.meter.wait = 1.1; this.meter.hist.length = 0; }
  // watch the real frame time. Slow: go to the step that the measured load of the graphics chip asks for. Room to spare: up again, as far as the heaviest
  // moment of the scene allows. A laptop on battery keeps its graphics chip half asleep and wakes it only under load, so the speed test while loading can be
  // far too careful: the fastest pace seen so far decides. heavy = how much longer than the start screen the heaviest moment takes, aim = the time a frame may take
  watch(dt) {
    const m = this.meter; if (dt > .25) return; if (m.wait > 0) { m.wait -= dt; return; } m.hist.push(dt * 1000); if (m.hist.length < 40) return;
    const s = m.hist.slice().sort((a, b) => a - b), med = s[20], hi = s[34], gpu = this.q.ms, goal = this.goal || 17.6; m.hist.length = 0; this.med = med; if (!this.auto) return; let up = this.tier; if (gpu > 0 && this.climb) { this.learn(gpu * (this.heavy || 1.4)); up = this.best(this.aim || goal * .83); }
    if (med > goal * 1.16 || (hi > goal * 1.5 && gpu > goal * .84)) {
      m.good = 0; let to = this.tier - 1; if (gpu > 0) { if (gpu < goal * .60) { if (++m.odd < 4) return; } else to = min(to, this.pick(gpu, goal * .80, this.tier)); } else if (med > goal * 1.9) to--;      // odd: slow, but not because of the picture
      m.odd = 0; m.cap = max(to, 0); this.pace = 0; this.setTier(max(to, 0));
    } else if (up > this.tier && hi < goal * 1.15) { if (++m.good >= (this.tier >= m.cap ? 8 : 2)) { m.good = 0; this.setTier(min(this.tier + 2, up)); m.cap = max(m.cap, this.tier); } } else m.good = 0;
  }
  gpuBegin() { const q = this.q, gl = this.R.getContext(); if (!this.tq) return; while (q.wait.length && gl.getQueryParameter(q.wait[0], gl.QUERY_RESULT_AVAILABLE)) { const a = q.wait.shift(); if (!gl.getParameter(this.tq.GPU_DISJOINT_EXT)) q.ms = mix(q.ms || gl.getQueryParameter(a, gl.QUERY_RESULT) / 1e6, gl.getQueryParameter(a, gl.QUERY_RESULT) / 1e6, .12); gl.deleteQuery(a); } if (q.wait.length < 5) { q.on = gl.createQuery(); gl.beginQuery(this.tq.TIME_ELAPSED_EXT, q.on); } }
  gpuEnd() { const q = this.q, gl = this.R.getContext(); if (q.on) { gl.endQuery(this.tq.TIME_ELAPSED_EXT); q.wait.push(q.on); q.on = null; } }

  /* ---------- the screen is a window ----------
     The window is a fixed rectangle at distance D in front of the resting eye. When the head (mouse, finger, phone tilt) moves,
     the frustum is rebuilt so that it still passes through the same rectangle: an off-axis projection.
     seat moves the pilot together with that window, so the picture keeps its shape. */
  view(dt, fov, look, shake) {
    const e = this.eye, k = this.headK ?? 1, ex = e.x.step(this.want.x * .115 * k, dt) + this.eyeOff.x, ey = e.y.step(this.want.y * .060 * k, dt) + this.eyeOff.y, ez = this.eyeOff.z, D = this.D, hh = D * tan(fov * PI / 360), hw = hh * this.asp, n = .05, f = 400, s = n / (D + ez), c = this.cam;
    c.position.set(ex, ey, ez).add(this.seat); c.quaternion.copy(look); if (shake) c.quaternion.multiply(shake); c.projectionMatrix.makePerspective((-hw - ex) * s, (hw - ex) * s, (hh - ey) * s, (-hh - ey) * s, n, f); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(true); this.fov = fov;
  }
  // the same view, but outside: ship position p (in r_s) and heading q
  world(p, q) { const w = this.wcam, c = this.cam; this._q = this._q || new T.Quaternion(); this._s = this._s || new T.Vector3(1, 1, 1); this._q.copy(q).multiply(c.quaternion); w.matrixWorld.compose(p, this._q, this._s); w.matrixWorldInverse.copy(w.matrixWorld).invert(); w.projectionMatrix.copy(c.projectionMatrix); w.projectionMatrixInverse.copy(c.projectionMatrixInverse); return w; }
  // build every shader at the same time, off the main thread where the browser can; mats = materials of single passes, scenes = [scene, camera]
  async prepare(mats, scenes, onStep = () => {}) {
    const R = this.R, wait = new Set(), tmp = new T.Scene(), g = new T.PlaneGeometry(2, 2), b = this.bloom, mb = b.mipmapBlurPass, add = s => { for (const m of s) wait.add(m); };
    for (const m of [...mats, b.luminancePass && b.luminancePass.fullscreenMaterial, mb && mb.downsamplingMaterial, mb && mb.upsamplingMaterial]) if (m) tmp.add(new T.Mesh(g, m));
    R.setRenderTarget(this.comp.inputBuffer); add(R.compile(tmp, this.cam)); for (const [s, c] of scenes) add(R.compile(s, c)); R.setRenderTarget(null); if (this.fx.scene) add(R.compile(this.fx.scene, this.fx.camera || this.cam));
    const all = wait.size, end = performance.now() + 30000; while (wait.size && performance.now() < end) { for (const m of [...wait]) { const p = R.properties.get(m).currentProgram; if (!p || p.isReady()) wait.delete(m); } onStep((all - wait.size) / all); if (wait.size) await new Promise(r => setTimeout(r, 25)); }
  }
  // time of one frame with the graphics chip fully awaited (ms)
  measure(draw, n = 4) { const gl = this.R.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); draw(); sync(); const t = performance.now(); for (let i = 0; i < n; i++) draw(); sync(); return (performance.now() - t) / n; }
  // the best quality step that this chip can draw in "goal" ms, judged from one measurement at the present step, or from the fastest pace seen so far
  work(i) { const f = q => q.px * (.62 + 1.9 * q.march * q.march * q.steps / 90); return .12 * f(TIERS[5]) + .88 * f(TIERS[i]); }
  learn(ms) { const p = ms / this.work(this.tier); this.pace = this.pace ? min(this.pace, p) : p; }
  best(goal, p = this.pace, top = this.top ?? TIERS.length - 1) { let k = 0; for (let i = 0; i <= top; i++) if (p * this.work(i) <= goal) k = i; return k; }
  pick(ms, goal, top) { return this.best(goal, ms / this.work(this.tier), top); }
  render(dt) { this.R.info.reset(); this.comp.render(dt); }
  dispose() { this.comp.dispose(); this.R.dispose(); this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { for (const k in m.uniforms || {}) { const v = m.uniforms[k].value; if (v && v.isTexture) v.dispose(); } m.dispose(); }); }); this.R.forceContextLoss && this.R.forceContextLoss(); }
}
