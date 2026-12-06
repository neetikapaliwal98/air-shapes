// Camera + MediaPipe Hand Landmarker -> up to two pointers {id, x, y, pinching, points}.

const VERSION = "1.3.0"; // keep in step with package.json
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

const PINCH_ON = 0.32; // thumb-index gap, as a share of hand size
const PINCH_OFF = 0.5; // higher than ON, so a pinch doesn't flicker
const KEEP_MS = 250; // survive a few missed frames

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Turns per-frame landmarks (canvas pixels) into steady pointers. */
export function createPointerTracker() {
  let tracks = [];
  let nextId = 1;
  return (hands, now) => {
    const free = new Set(tracks);
    for (const points of hands) {
      const size = Math.max(1, dist(points[0], points[9]));
      const raw = { x: (points[4].x + points[8].x) / 2, y: (points[4].y + points[8].y) / 2 };
      // Same hand as before = the nearest one from the last frame
      let track = [...free].sort((a, b) => dist(a, raw) - dist(b, raw))[0];
      if (track && dist(track, raw) < size * 3) free.delete(track);
      else tracks.push((track = { id: `hand${nextId++}`, ...raw, pinching: false }));
      // Smooth a lot when still, hardly at all when moving fast
      const k = Math.min(1, 0.25 + dist(track, raw) / 80);
      track.x += (raw.x - track.x) * k;
      track.y += (raw.y - track.y) * k;
      const gap = dist(points[4], points[8]) / size;
      track.pinching = track.pinching ? gap < PINCH_OFF : gap < PINCH_ON;
      track.points = points;
      track.seen = now;
    }
    tracks = tracks.filter((t) => now - t.seen < KEEP_MS);
    return tracks;
  };
}

export async function openCamera() {
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 } } });
  } catch (err) {
    const why = { NotAllowedError: "Camera permission was denied", NotFoundError: "No camera found", NotReadableError: "Camera is in use by another app" };
    throw new Error(why[err.name] ?? `Camera unavailable (${err.name})`);
  }
  const video = document.createElement("video");
  video.srcObject = stream;
  video.muted = true;
  await video.play();
  return video;
}

export async function loadHandModel() {
  try {
    const { FilesetResolver, HandLandmarker } = await import("@mediapipe/tasks-vision");
    const files = await FilesetResolver.forVisionTasks(WASM);
    const create = (delegate) =>
      HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: "VIDEO", numHands: 2 });
    return await create("GPU").catch(() => create("CPU"));
  } catch (err) {
    console.error(err);
    throw new Error("Hand model could not load. Check your internet connection");
  }
}
