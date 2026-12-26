// The photo check's two open-source image models, run inside the edge function with no outside account:
// - NSFWJS MobileNetV2 (MIT): nudity. Files served from this site (ml/nsfw/).
// - Google's MobileNet V2 ImageNet classifier (Apache-2.0), from TF Hub: what's in the photo (we use its "football helmet" and
//   "jersey" classes to spot a football uniform).
// Every file is checked against a pinned SHA-256. tf.js is tfjs-core, -layers, -converter, -backend-wasm 4.22.0 and jpeg-js 0.4.4 in
// one file (build.sh), bundled into the function at deploy time from this repo at a pinned commit (Supabase only bundles known hosts).
// deno-lint-ignore no-explicit-any
import { decodeJpeg, loadGraphModel, loadLayersModel, setWasmPaths, tf } from "https://cdn.jsdelivr.net/gh/varsityfantasy/varsityfantasy.github.io@95df6f2a454817274edaf3936e48e6d7b2e156a2/ml/nsfw/tf.js";

export const NSFW = ["Drawing", "Hentai", "Neutral", "Porn", "Sexy"] as const;
const SITE = "https://varsityfantasy.com/ml/nsfw/";
const HUB = "https://tfhub.dev/google/tfjs-model/imagenet/mobilenet_v2_100_224/classification/3/default/1/";
const FILES: [string, string][] = [
  [SITE + "model.json", "feffc6868d61e412a4e7a22657a3d07a8a48df6e11688a9e25b77c23cb7b45c9"],
  [SITE + "group1-shard1of1", "8e7dddbb16acacc1bf1601b1b8a761e730ff934b7f2d7771312b2f000e5f5f13"],
  [SITE + "tfjs-backend-wasm.wasm", "70a5d516060464e5269f01c74bac1772d6b8ab6cb612acf16b5cdaf61f78d892"],
  [SITE + "tfjs-backend-wasm-simd.wasm", "77ebb28a6d34f371dbbf2086b7f2de8994acd8ea5a3cf1fa24d2c26c840cac7b"],
  [HUB + "model.json?tfjs-format=file", "7cb5a27543cbaa9f579bb47d1dfbb5a8c7c614e07a2f3f3e3c358a35fec9c67e"],
  [HUB + "group1-shard1of4.bin?tfjs-format=file", "a37058241ca33e2427683001d5cc00a2164a41c07d7373b435594c0e7319dd68"],
  [HUB + "group1-shard2of4.bin?tfjs-format=file", "8da74e0230284f5028a979d2bd652ec569943bcb19e45ff027a923e718e75d11"],
  [HUB + "group1-shard3of4.bin?tfjs-format=file", "b7c206e89fb85fec5fe18a1bf5e0b4aa5d9c502636b60930bf1f1dae58ca9bd1"],
  [HUB + "group1-shard4of4.bin?tfjs-format=file", "109deb891cb50db7dea8c70bfd2e37e0db38de9891f63a8d5f40633645f4017d"],
];
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function get([url, sha]: [string, string]): Promise<Uint8Array> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`model file ${url.slice(-40)}: ${r.status}`);
  const b = new Uint8Array(await r.arrayBuffer());
  if (hex(await crypto.subtle.digest("SHA-256", b)) !== sha) throw new Error(`model file ${url.slice(-40)}: wrong hash`);
  return b;
}
const join = (parts: Uint8Array[]) => { const o = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o.buffer; };

// deno-lint-ignore no-explicit-any
let nsfw: any = null, net: any = null;
export async function load() {
  if (nsfw && net) return;
  const f = await Promise.all(FILES.map(get));
  await Deno.writeFile("/tmp/tfw-tfjs-backend-wasm.wasm", f[2]);
  await Deno.writeFile("/tmp/tfw-tfjs-backend-wasm-simd.wasm", f[3]);
  tf.env().set("WASM_HAS_MULTITHREAD_SUPPORT", false); // edge functions have no workers
  setWasmPaths("/tmp/tfw-");
  if (!(await tf.setBackend("wasm"))) throw new Error("wasm backend did not start");
  const m = JSON.parse(new TextDecoder().decode(f[0]));
  nsfw = await loadLayersModel(tf.io.fromMemory({ modelTopology: m.modelTopology, weightSpecs: m.weightsManifest[0].weights, weightData: f[1].slice().buffer }));
  const g = JSON.parse(new TextDecoder().decode(f[4]));
  net = await loadGraphModel(tf.io.fromMemory({ modelTopology: g.modelTopology, format: g.format, generatedBy: g.generatedBy, convertedBy: g.convertedBy,
    weightSpecs: g.weightsManifest.flatMap((x: { weights: unknown[] }) => x.weights), weightData: join(f.slice(5)) }));
}

// both models on one JPEG data URL: NSFW probabilities (NSFW order) and the 1000 ImageNet class probabilities
export function classify(dataUrl: string): { nsfw: number[]; imagenet: number[] } {
  if (!nsfw || !net) throw new Error("models not loaded");
  const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(",") + 1)), (c) => c.charCodeAt(0));
  const im = decodeJpeg(bytes, { useTArray: true, formatAsRGBA: false, maxResolutionInMP: 30, maxMemoryUsageInMB: 64 });
  return tf.tidy(() => {
    const x = tf.div(tf.cast(tf.tensor3d(im.data, [im.height, im.width, 3], "int32"), "float32"), 255);
    const r = tf.reshape(tf.image.resizeBilinear(x, [224, 224], true), [1, 224, 224, 3]);
    const a = Array.from(nsfw.predict(r).dataSync()) as number[];
    const logits = net.predict(r);
    const b = Array.from(tf.softmax(tf.slice(logits, [0, 1], [-1, 1000])).dataSync()) as number[];
    return { nsfw: a, imagenet: b };
  });
}
