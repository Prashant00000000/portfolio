// The lamp in your hand: the webcam finds your palm, the light follows it. Everything runs on the device.
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
let lm = null, stop = null;
export async function start({ on, move }) {
  if (stop) return; const box = document.createElement('div'); box.id = 'cam'; box.innerHTML = '<video playsinline muted></video><div><span role="status">Asking for your camera…</span><br><button type="button">Close</button></div>'; document.body.append(box);
  const v = box.querySelector('video'), say = t => { box.querySelector('span').textContent = t; }; let live = true, stream = null, zero = null;
  stop = () => { live = false; stop = null; stream && stream.getTracks().forEach(t => t.stop()); box.remove(); on(false); }; box.querySelector('button').onclick = () => stop && stop(); addEventListener('pagehide', () => stop && stop(), { once: true }); on(true);
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false }); } catch (e) { say(e.name === 'NotAllowedError' ? 'Camera is blocked. Allow it in the address bar and try again.' : 'No camera found.'); return; }
  if (!live) return stream.getTracks().forEach(t => t.stop()); v.srcObject = stream; await v.play().catch(() => {});
  try { if (!lm) { say('Loading, a few seconds the first time…'); const m = await import(MP + '/vision_bundle.mjs'), fs = await m.FilesetResolver.forVisionTasks(MP + '/wasm'), o = d => ({ baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numHands: 1 }); try { lm = await m.HandLandmarker.createFromOptions(fs, o('GPU')); } catch (e) { lm = await m.HandLandmarker.createFromOptions(fs, o('CPU')); } } } catch (e) { say('This needs the internet and could not load.'); return; }
  let seen = -1, x = 0, y = 0; const tick = () => { if (!live) return; requestAnimationFrame(tick); if (v.readyState < 2 || v.currentTime === seen) return; seen = v.currentTime; let r; try { r = lm.detectForVideo(v, performance.now()); } catch (e) { return; } const h = r.landmarks && r.landmarks[0];
    if (!h) { zero = null; x *= .85; y *= .85; move(x, y); say('Show your palm to the camera'); return; } const px = (1 - h[9].x) * 2 - 1, py = h[9].y * 2 - 1; zero = zero || [px, py]; x += ((px - zero[0]) * 1.3 - x) * .35; y += ((py - zero[1]) * 1.3 - y) * .35; move(x, y); say('Move your hand. Take it away and the picture comes back.'); }; tick();
}
