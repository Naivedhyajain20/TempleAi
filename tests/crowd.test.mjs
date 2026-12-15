import test from "node:test";
import assert from "node:assert/strict";
import { tiles, project, mergeHeads } from "../src/lib/crowd/count.ts";

test("dense scan covers landscape, portrait and odd dimensions with bounded work", () => {
  for (const [w, h] of [
    [241, 107],
    [1080, 1920],
    [4033, 3011],
    [10000, 5000],
  ]) {
    const regions = tiles(w, h, "Dense");
    assert.ok(regions.length <= 64);
    for (const t of regions) {
      assert.ok(
        t.x >= 0 &&
          t.y >= 0 &&
          t.x + t.w <= w + 0.00001 &&
          t.y + t.h <= h + 0.00001,
      );
    }
    assert.ok(
      Math.abs(
        regions.reduce(
          (n, t) => n + (t.right - t.left) * (t.bottom - t.top),
          0,
        ) -
          w * h,
      ) < 0.001,
    );
  }
});
test("one owner per head in the overlap between two scans", () => {
  const regions = tiles(512, 256, "Dense");
  const raw = regions.flatMap((t) =>
    project(
      t,
      new Float32Array([
        (250 - t.x) / t.w,
        (100 - t.y) / t.h,
        18 / t.w,
        20 / t.h,
      ]),
      new Float32Array([0.7]),
    ),
  );
  assert.equal(raw.length, 1);
  assert.ok(Math.abs(raw[0].bbox[0] - 241) < 0.001);
});
test("seam jitter is deduplicated without suppressing a neighbouring head", () => {
  const head = (x, score) => ({ score, bbox: [x, 4, 20, 20] });
  assert.deepEqual(mergeHeads([head(53, 0.6), head(55, 0.9), head(67, 0.65)]), [
    head(55, 0.9),
    head(67, 0.65),
  ]);
});
test("more than 1,000 separate detections retain their exact count", () => {
  const heads = Array.from({ length: 1200 }, (_, i) => ({
    score: 0.7,
    bbox: [(i % 40) * 12, Math.floor(i / 40) * 12, 10, 10],
  }));
  assert.equal(mergeHeads([...heads, ...heads]).length, 1200);
  assert.equal(mergeHeads([]).length, 0);
});
