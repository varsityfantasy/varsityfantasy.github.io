// Open-source nudity check (NSFWJS MobileNetV2 model, MIT; TensorFlow.js wasm backend, Apache-2.0), run inside the edge function.
// No outside account or key: the model and wasm files are served from this site (ml/nsfw/) and checked against pinned hashes.
import * as tf from "npm:@tensorflow/tfjs-core@4.22.0";
import { loadLayersModel } from "npm:@tensorflow/tfjs-layers@4.22.0";
import { setWasmPaths } from "npm:@tensorflow/tfjs-backend-wasm@4.22.0";
import jpeg from "npm:jpeg-js@0.4.4";

export const CLASSES = ["Drawing", "Hentai", "Neutral", "Porn", "Sexy"] as const;
const FILES: Record<string, string> = {
  "model.json": "feffc6868d61e412a4e7a22657a3d07a8a48df6e11688a9e25b77c23cb7b45c9",
  "group1-shard1of1": "8e7dddbb16acacc1bf1601b1b8a761e730ff934b7f2d7771312b2f000e5f5f13",
  "tfjs-backend-wasm.wasm": "70a5d516060464e5269f01c74bac1772d6b8ab6cb612acf16b5cdaf61f78d892",
  "tfjs-backend-wasm-simd.wasm": "77ebb28a6d34f371dbbf2086b7f2de8994acd8ea5a3cf1fa24d2c26c840cac7b",
};
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function get(base: string, name: string): Promise<Uint8Array> {
  const r = await fetch(base + name);
  if (!r.ok) throw new Error(`model file ${name}: ${r.status}`);
  const b = new Uint8Array(await r.arrayBuffer());
  if (hex(await crypto.subtle.digest("SHA-256", b)) !== FILES[name]) throw new Error(`model file ${name}: wrong hash`);
  return b;
}

let model: { predict: (x: tf.Tensor) => tf.Tensor | tf.Tensor[] } | null = null;
export async function load(base: string) {
  if (model) return;
  const [mj, w, wa, ws] = await Promise.all(["model.json", "group1-shard1of1", "tfjs-backend-wasm.wasm", "tfjs-backend-wasm-simd.wasm"].map((n) => get(base, n)));
  await Deno.writeFile("/tmp/tfw-tfjs-backend-wasm.wasm", wa);
  await Deno.writeFile("/tmp/tfw-tfjs-backend-wasm-simd.wasm", ws);
  tf.env().set("WASM_HAS_MULTITHREAD_SUPPORT", false); // edge functions have no workers
  setWasmPaths("/tmp/tfw-");
  if (!(await tf.setBackend("wasm"))) throw new Error("wasm backend did not start");
  const m = JSON.parse(new TextDecoder().decode(mj));
  model = await loadLayersModel(tf.io.fromMemory({ modelTopology: m.modelTopology, weightSpecs: m.weightsManifest[0].weights, weightData: w.slice().buffer }));
}

// probabilities for CLASSES, from a JPEG data URL
export function classify(dataUrl: string): number[] {
  if (!model) throw new Error("model not loaded");
  const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(",") + 1)), (c) => c.charCodeAt(0));
  const im = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: false, maxResolutionInMP: 30, maxMemoryUsageInMB: 64 });
  return Array.from(tf.tidy(() => {
    const x = tf.div(tf.cast(tf.tensor3d(im.data, [im.height, im.width, 3], "int32"), "float32"), 255) as tf.Tensor3D;
    const r = tf.reshape(tf.image.resizeBilinear(x, [224, 224], true), [1, 224, 224, 3]);
    return (model!.predict(r) as tf.Tensor).dataSync();
  }));
}
