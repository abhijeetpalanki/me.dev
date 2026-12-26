// Renders the still pictures (src/assets/stills) from the real 3D scene, without a browser.
// They are the opening image, and the whole story for anyone without WebGL or with reduced motion.
// Run it again after changing anything in src/scene.
//
//   npm install --no-save gl@10.0.0-rc.3 @napi-rs/canvas sharp
//   node scripts/render-stills.mjs          (on Linux without a display: xvfb-run -a node ...)
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const { createCanvas, loadImage } = await import("@napi-rs/canvas");
const { default: createGL } = await import("gl");
const { default: sharp } = await import("sharp");

// The scene only asks the page for canvases and timers.
globalThis.document = { createElement: () => createCanvas(1, 1) };
globalThis.window = globalThis;

const out = path.join(mkdtempSync(path.join(tmpdir(), "stills-")), "scene.mjs");
const bundle = await build({
  entryPoints: [path.join(root, "src/scene/CoreScene.ts")],
  bundle: true,
  format: "esm",
  write: false,
});
writeFileSync(out, bundle.outputFiles[0].contents);
const { CoreScene } = await import(pathToFileURL(out).href);

const reel = async (name, frames) => ({
  image: await loadImage(path.join(root, "src/assets/projects", `play-${name}.webp`)),
  frames,
});
const reels = await Promise.all([
  reel("sponsor-radar", 3),
  reel("sumday", 5),
  reel("2048", 5),
  reel("shirty", 1),
]);

// [file, width, height, story time, awake, leave room for text]
const SHOTS = [
  ["open-landscape", 1600, 1000, 0, false, true],
  ["open-portrait", 900, 1800, 0, false, true],
  ["awake-landscape", 1600, 1000, 0, true, true],
  ["awake-portrait", 900, 1800, 0, true, true],
  ["apart", 1200, 750, 1.6, true, false],
  ["merged", 1200, 750, 2.85, true, false],
  ["laptop", 1200, 750, 3.4, true, false],
  ["phone", 1200, 750, 4.4, true, false],
  ["kiosk", 1200, 750, 5.4, true, false],
  ["shirty", 1200, 750, 6.4, true, false],
];

for (const [name, width, height, t, awake, captions] of SHOTS) {
  const gl = createGL(width, height, { antialias: true, preserveDrawingBuffer: true }, { contextType: "webgl2" });
  const canvas = {
    width,
    height,
    style: {},
    addEventListener() {},
    removeEventListener() {},
    getContext: () => gl,
  };
  const scene = new CoreScene({ canvas, quality: "full", captions, renderer: { context: gl } });
  scene.setReels(reels);
  scene.resize(width, height, 1);
  if (awake) scene.wake(true);
  scene.scrollTo(t, true);
  // Let the project on screen play for a moment so the picture isn't its first frame.
  for (let i = 0; i < (t >= 3 && t < 4 ? 1 : 34); i += 1) scene.render(0.1);

  const pixels = new Uint8Array(width * height * 4);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  const file = path.join(root, "src/assets/stills", `${name}.webp`);
  const { size } = await sharp(pixels, { raw: { width, height, channels: 4 } })
    .flip()
    .removeAlpha()
    .webp({ quality: 80, effort: 6 })
    .toFile(file);
  console.log(`${name}.webp`, `${width}x${height}`, `${Math.round(size / 1024)} KB`);
  scene.dispose();
}
