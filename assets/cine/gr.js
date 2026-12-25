// Black hole physics, shared by the shaders (GLSL) and the HUD (JS). Units: r_s = 1 and c = 1.
//
// Light: every path is ray-marched with  acceleration = -1.5 * h^2 * pos / r^5,  h = |cross(pos, vel)|.
// That is the exact shape of a light path around a non-rotating black hole, inside the horizon too.
//
// The ship: the start velocity of a backwards-traced ray is  v0 = d + beta * er  for an observer in free fall
// (beta = sqrt(1/r), er = outward), so the view stays correct right through the horizon. `w` is the speed of the ship
// relative to that free-falling frame: w = beta means hovering, w = 0 means falling.

export const B_CRIT = Math.sqrt(27) / 2;   // 2.598 r_s: light aimed closer than this never comes back
export const R_ISCO = 3;                   // the last stable orbit: the inner edge of the disk
const { sqrt, cos, sin, acos, PI, max, min } = Math;

// one view direction (angle psi from "straight away from the hole", as seen in the ship) -> its light path
export function ray(r, w, psi) {
  const be = sqrt(1 / r), c = cos(psi), s = sin(psi), k = 1 - w * c;
  const dr = (c - w) / k, dt = s * sqrt(1 - w * w) / k, E = 1 + be * dr;       // energy at infinity / energy in the falling frame
  return { vr: dr + be, vt: dt, E, h: r * dt, b: E > 0 ? r * dt / E : 1e9, g: sqrt(1 - w * w) / (k * max(E, 1e-6)) };
}
export function captured(r, w, psi) {
  const q = ray(r, w, psi); if (q.E <= 0) return true;
  return r > 1.5 ? q.vr < 0 && q.b < B_CRIT : !(q.vr > 0 && q.b < B_CRIT);
}
// where the black disc starts, as an angle from "straight away from the hole"
export function shadowPsi(r, w) {
  let a = 0, b = PI; for (let i = 0; i < 46; i++) { const m = (a + b) / 2; if (captured(r, w, m)) b = m; else a = m; } return (a + b) / 2;
}
// the same light path on the CPU (used by the tests): returns the total angle swept, or null if the light falls in
export function deflect(r, w, psi, K = .02) {
  const q = ray(r, w, psi); let x = r, y = 0, vx = q.vr, vy = q.vt, phi = 0; const h2 = q.h * q.h;
  const ac = (x, y) => { const r2 = x * x + y * y, f = -1.5 * h2 / (r2 * r2 * sqrt(r2)); return [f * x, f * y]; };
  for (let i = 0; i < 60000; i++) {
    const rr = sqrt(x * x + y * y), dt = K * rr / max(1, sqrt(vx * vx + vy * vy)); let [ax, ay] = ac(x, y);
    vx += ax * dt / 2; vy += ay * dt / 2; const nx = x + vx * dt, ny = y + vy * dt; [ax, ay] = ac(nx, ny); vx += ax * dt / 2; vy += ay * dt / 2;
    phi += Math.atan2(x * ny - y * nx, x * nx + y * ny); x = nx; y = ny; const r2 = sqrt(x * x + y * y), out = x * vx + y * vy;
    if (r2 < 1 && out < 0) return null; if (r2 > 4000 && out > 0) return phi + Math.atan2(x * vy - y * vx, out);
  }
  return null;
}
// clocks: how fast time runs in the ship compared with far away, hovering or falling (bs = speed seen by a hovering observer)
export function shipSpeed(r, w) { const be = sqrt(1 / r); return (be - w) / (1 - be * w); }
export function timeRate(r, w) { const be = sqrt(1 / r), g = 1 / sqrt(1 - w * w), ut = g * (1 - be * w) / (1 - be * be); return r > 1.0005 && ut > 0 ? min(1, 1 / ut) : 0; }

/* ---------- blackbody colour: Planck's law through the eye's response (CIE 1931, Wyman et al. 2013) to linear sRGB ---------- */
function cie(l) {
  const G = (x, m, a, b) => { const t = (x - m) * (x < m ? a : b); return Math.exp(-.5 * t * t); };
  return [1.056 * G(l, 599.8, .0264, .0323) + .362 * G(l, 442, .0624, .0374) - .065 * G(l, 501.1, .0490, .0382),
    .821 * G(l, 568.8, .0213, .0247) + .286 * G(l, 530.9, .0613, .0322), 1.217 * G(l, 437, .0845, .0278) + .681 * G(l, 459, .0385, .0725)];
}
export function blackbody(T) {
  let X = 0, Y = 0, Z = 0;
  for (let l = 380; l <= 780; l += 5) { const m = l * 1e-9, B = 1 / (Math.pow(m, 5) * (Math.exp(.014387769 / (m * T)) - 1)), c = cie(l); X += B * c[0]; Y += B * c[1]; Z += B * c[2]; }
  const rgb = [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .2040 * Y + 1.0570 * Z].map(v => max(v, 0));
  return { rgb: rgb.map(v => v / Y), Y };
}
export const BB_T0 = 900, BB_T1 = 40000;
// 256 colours from 900 K to 40 000 K (log scale): rgb at brightness 1, and ln(brightness) relative to 6500 K
export function blackbodyTable(n = 256) {
  const d = new Float32Array(n * 4), y0 = blackbody(6500).Y;
  for (let i = 0; i < n; i++) { const q = blackbody(BB_T0 * Math.pow(BB_T1 / BB_T0, i / (n - 1))); d.set([q.rgb[0], q.rgb[1], q.rgb[2], Math.log(q.Y / y0)], i * 4); }
  return d;
}

/* ---------- GLSL ---------- */
export const GR = `
const float PI=3.14159265;
uniform vec3 uCam;            // ship position, hole at 0, r_s = 1
uniform vec4 uObs;            // r, beta = sqrt(1/r), w (speed relative to free fall), psiC (where the black disc starts)
uniform sampler2D tBB;
// ship view direction -> light path start velocity; e = photon energy far away / energy seen in the ship ( = 1 / g )
vec3 gRay(vec3 d, vec3 er, out float e){
  float c=dot(d,er), k=1.-uObs.z*c, dr=(c-uObs.z)/k, sw=sqrt(1.-uObs.z*uObs.z);
  e=(1.+uObs.y*dr)*k/sw;
  return (d-c*er)*sw/k+er*(dr+uObs.y);
}
// colour of a blackbody at T kelvin. pw compresses its (huge) brightness range for the screen
vec3 bbody(float T, float pw){ vec4 q=textureLod(tBB,vec2(clamp(log(T/${BB_T0}.)/${Math.log(BB_T1 / BB_T0).toFixed(6)},.002,.998),.5),0.); return q.rgb*exp(q.a*pw); }
// starlight seen with frequency shift g: treat it as a 6500 K blackbody that becomes g * 6500 K
vec3 shiftCol(vec3 c, float g){ vec4 q=textureLod(tBB,vec2(clamp(log(6500.*g/${BB_T0}.)/${Math.log(BB_T1 / BB_T0).toFixed(6)},.002,.998),.5),0.); return c*q.rgb*exp(q.a*.8); }
`;

// one texel per view angle: how far its light path bends on the way to infinity. Marched once a frame, used at full resolution.
export const DEFLECT_FS = `precision highp float; precision highp sampler2D; ` + GR + `
varying vec2 vU;
void main(){
  float x=vU.x*vU.x; x*=x; float cc=cos(uObs.w), c=clamp(cc+(1.-cc)*x,-1.,1.), psi=acos(c), s=sin(psi), k=1.-uObs.z*c;
  vec2 p=vec2(uObs.x,0.), v=vec2((c-uObs.z)/k+uObs.y, s*sqrt(1.-uObs.z*uObs.z)/k); float h=p.x*v.y, h2=h*h, phi=0.;
  float r2=dot(p,p), r=sqrt(r2); vec2 a=-1.5*h2*p/(r2*r2*r);
  for(int i=0;i<420;i++){
    float dt=r*(r<4.?.035:.06)/max(1.,length(v));
    v+=a*dt*.5; vec2 n=p+v*dt; r2=dot(n,n); r=sqrt(r2); a=-1.5*h2*n/(r2*r2*r); v+=a*dt*.5;
    phi+=atan(p.x*n.y-p.y*n.x,dot(p,n)); p=n;
    if(r<.98&&dot(p,v)<0.) break;
    if(r>600.&&dot(p,v)>0.) break;
  }
  phi+=atan(p.x*v.y-p.y*v.x,dot(p,v));
  phi-=psi; gl_FragColor=vec4(cos(phi),sin(phi),phi,1.);
}`;

// the bend for a view direction (c = cosine of its angle from "straight away from the hole"): cos, sin and angle
export const LENS = `
uniform sampler2D tDef;
vec3 bendAt(float c, float cc){ return textureLod(tDef,vec2(sqrt(sqrt(clamp((c-cc)/(1.-cc),0.,1.))),.5),0.).rgb; }
`;
