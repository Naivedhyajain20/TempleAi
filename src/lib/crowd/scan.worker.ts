import { env, InferenceSession, Tensor } from "onnxruntime-web/wasm";
import mjs from "../../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url";
import wasm from "../../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url";
import { tiles, project, mergeHeads, type Detection, type Mode } from "./count";

env.wasm.numThreads = 1;
env.wasm.wasmPaths = {
  mjs: new URL(mjs, self.location.origin).href,
  wasm: new URL(wasm, self.location.origin).href,
};
let model: InferenceSession;
const side = 640;
async function scan(bitmap: ImageBitmap, mode: Mode) {
  const { width, height } = bitmap;
  const regions = tiles(width, height, mode);
  const canvas = new OffscreenCanvas(side, side);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw Error("Canvas unavailable");
  const plane = side * side;
  const rgb = new Float32Array(plane * 3);
  const input = new Tensor("float32", rgb, [1, 3, side, side]);
  const raw: Detection[] = [];
  for (const [i, tile] of regions.entries()) {
    self.postMessage({
      type: "progress",
      current: i + 1,
      total: regions.length,
    });
    ctx.drawImage(bitmap, tile.x, tile.y, tile.w, tile.h, 0, 0, side, side);
    const { data } = ctx.getImageData(0, 0, side, side);
    for (let j = 0; j < plane; j++) {
      rgb[j] = data[4 * j] / 255;
      rgb[plane + j] = data[4 * j + 1] / 255;
      rgb[2 * plane + j] = data[4 * j + 2] / 255;
    }
    const out = await model.run({ [model.inputNames[0]]: input });
    const boxes = out.boxes.data as Float32Array,
      scores = out.scores.data as Float32Array;
    raw.push(...project(tile, boxes, scores));
    Object.values(out).forEach((o) => o.dispose());
  }
  input.dispose();
  self.postMessage({
    type: "done",
    width,
    height,
    raw,
    merged: mergeHeads(raw),
    mode,
    passes: regions.length,
  });
}
self.onmessage = async ({
  data,
}: {
  data: { bitmap?: ImageBitmap; mode: Mode; url: string };
}) => {
  try {
    if (data.bitmap) await scan(data.bitmap, data.mode);
    else {
      model = await InferenceSession.create(data.url, {
        executionProviders: ["wasm"],
      });
      self.postMessage({ type: "ready" });
    }
  } catch (e) {
    console.error(e);
    self.postMessage({ type: "error" });
  } finally {
    data.bitmap?.close();
  }
};
