import { copyFileSync, mkdirSync } from "node:fs";

mkdirSync("public/ort", { recursive: true });
for (const ext of ["mjs", "wasm"]) {
  const file = "ort-wasm-simd-threaded." + ext;
  copyFileSync("node_modules/onnxruntime-web/dist/" + file, "public/ort/" + file);
}
