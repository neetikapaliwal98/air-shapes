// Where characters come from. Each one has picture(t, dt), which returns a
// canvas showing it at its current angle (or null while it is still loading).
//
// 3D files in src/models are used first. If there are none, the drawn
// pictures in src/characters are used, turning like a card.

const SPIN = 1.2; // radians per second

const models = import.meta.glob("../models/*.{vrm,glb,gltf,VRM,GLB}", { eager: true, query: "?url", import: "default" });
const drawings = import.meta.glob("../characters/*.{png,webp,svg,jpg,jpeg,PNG,JPG,JPEG}", { eager: true, query: "?url", import: "default" });

const niceName = (path) => path.split("/").pop().replace(/^\d+-/, "").replace(/\.\w+$/, "");

// A dark copy of the picture's shape, stacked behind it to give it thickness
function silhouette(image) {
  const c = document.createElement("canvas");
  c.width = image.naturalWidth;
  c.height = image.naturalHeight;
  const g = c.getContext("2d");
  g.drawImage(image, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = "#2a2438";
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

function flat(path, url) {
  const image = new Image();
  image.src = url;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  let side = null;
  return {
    name: niceName(path),
    picture(t) {
      if (!image.complete || !image.naturalWidth) return null;
      side ??= silhouette(image);
      const { naturalWidth: w, naturalHeight: h } = image;
      const depth = w * 0.07;
      canvas.width = Math.ceil(w + depth);
      canvas.height = h;
      ctx.imageSmoothingQuality = "high";
      const turn = Math.cos(t * SPIN);
      const squash = Math.sign(turn || 1) * Math.max(0.03, Math.abs(turn));
      const shift = Math.sin(t * SPIN) * depth;
      const layer = (picture, offset) => {
        ctx.setTransform(squash, 0, 0, 1, canvas.width / 2 + offset, 0);
        ctx.drawImage(picture, -w / 2, 0);
      };
      for (let i = 0; i < 14; i++) layer(side, shift * (0.5 - i / 14));
      layer(image, shift * -0.5);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      return canvas;
    },
  };
}

// three.js is only downloaded to the page when there is a 3D model to show
let studio = null;
let renderer = null; // one WebGL canvas shared by all models
async function createStudio() {
  const THREE = await import("three");
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const vrmLib = await import("@pixiv/three-vrm");
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(900, 1350, false);
  const loader = new GLTFLoader();
  loader.register((parser) => new vrmLib.VRMLoaderPlugin(parser));
  return { THREE, loader, vrmLib };
}

function solid(path, url) {
  let view = null;
  let loading = false;

  async function load() {
    const { THREE, loader, vrmLib } = await (studio ??= createStudio());
    const gltf = await loader.loadAsync(url);
    const vrm = gltf.userData.vrm;
    const model = vrm ? vrm.scene : gltf.scene;

    if (vrm) {
      vrmLib.VRMUtils.rotateVRM0(vrm); // older files face backwards
      // Models arrive with arms straight out, so lower them
      const sign = vrm.meta?.metaVersion === "0" ? 1 : -1;
      const left = vrm.humanoid.getNormalizedBoneNode("leftUpperArm");
      const right = vrm.humanoid.getNormalizedBoneNode("rightUpperArm");
      if (left) left.rotation.z = 1.2 * sign;
      if (right) right.rotation.z = -1.2 * sign;
      vrm.update(0);
    }
    model.traverse((o) => (o.frustumCulled = false));

    const turntable = new THREE.Group();
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    const holder = new THREE.Group(); // centre the model on the turning axis
    holder.position.set(-centre.x, -centre.y, -centre.z);
    holder.add(model);
    turntable.add(holder);

    const scene = new THREE.Scene();
    scene.add(turntable, new THREE.AmbientLight(0xffffff, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(1, 2, 3);
    scene.add(sun);

    // Fit in the 2:3 picture. VRM people fit by height; other models also by width.
    const tall = (vrm ? size.y : Math.max(size.y, Math.hypot(size.x, size.z) * 1.5)) * 1.08;
    const camera = new THREE.PerspectiveCamera(24, 2 / 3, tall / 100, tall * 20);
    camera.position.set(0, 0, tall / 2 / Math.tan((12 * Math.PI) / 180));
    view = { scene, camera, turntable, vrm };
  }

  const item = {
    name: niceName(path),
    failed: false,
    picture(t, dt) {
      if (!loading) {
        loading = true;
        load().catch((err) => {
          console.error(`Could not load ${path}`, err);
          item.failed = true;
        });
      }
      if (!view) return null;
      view.turntable.rotation.y = t * SPIN;
      view.vrm?.update(dt);
      renderer.render(view.scene, view.camera);
      return renderer.domElement;
    },
  };
  return item;
}

const byName = ([a], [b]) => a.localeCompare(b, undefined, { numeric: true });
const solids = Object.entries(models).sort(byName);

export const is3D = solids.length > 0;
export const characters = is3D
  ? solids.map(([path, url]) => solid(path, url))
  : Object.entries(drawings).sort(byName).map(([path, url]) => flat(path, url));
