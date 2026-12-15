export type Detection = {
  bbox: [number, number, number, number];
  score: number;
};
export const presets = {
  Standard: {
    size: 600,
    threshold: 0.45,
    label: "Standard",
    description: "Faster scan for smaller groups with clearly visible heads.",
  },
  Dense: {
    size: 256,
    threshold: 0.25,
    label: "Dense crowd",
    description:
      "Scans overlapping sections for distant heads. Use the original full-resolution image.",
  },
  Tiny: {
    size: 140,
    threshold: 0.15,
    label: "Tiny heads",
    description:
      "For tightly packed crowds seen from far away. Slower and more prone to false detections. Zoom in to review.",
  },
};
export type Mode = keyof typeof presets;

export type Tile = {
  x: number;
  y: number;
  w: number;
  h: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
};

// Each core owns its center points. Padding gives heads near seams full context.
export function tiles(width: number, height: number, mode: Mode): Tile[] {
  const size = presets[mode].size;
  const scale = Math.max(size, width / 8, height / 8);
  const cols = Math.ceil(width / scale),
    rows = Math.ceil(height / scale);
  return Array.from({ length: cols * rows }, (_, i) => {
    const col = i % cols,
      row = Math.floor(i / cols);
    const cw = width / cols,
      ch = height / rows;
    const left = col * cw,
      top = row * ch,
      right = (col + 1) * cw,
      bottom = (row + 1) * ch;
    const x = Math.max(0, left - cw * 0.15),
      y = Math.max(0, top - ch * 0.15);
    return {
      x,
      y,
      w: Math.min(width, right + cw * 0.15) - x,
      h: Math.min(height, bottom + ch * 0.15) - y,
      left,
      right,
      top,
      bottom,
    };
  });
}

export function project(
  tile: Tile,
  boxes: Float32Array,
  scores: Float32Array,
): Detection[] {
  const result: Detection[] = [];
  for (let i = 0; i < scores.length; i++) {
    const score = scores[i];
    if (!(score >= 0.15 && score <= 1)) continue;
    const cx = tile.x + boxes[i * 4] * tile.w,
      cy = tile.y + boxes[i * 4 + 1] * tile.h;
    if (
      cx < tile.left ||
      cx >= tile.right ||
      cy < tile.top ||
      cy >= tile.bottom
    )
      continue;
    const hw = (boxes[i * 4 + 2] * tile.w) / 2,
      hh = (boxes[i * 4 + 3] * tile.h) / 2;
    const x = Math.max(tile.x, cx - hw),
      y = Math.max(tile.y, cy - hh);
    const w = Math.min(tile.x + tile.w, cx + hw) - x,
      h = Math.min(tile.y + tile.h, cy + hh) - y;
    if (w >= 2 && h >= 2) result.push({ bbox: [x, y, w, h], score });
  }
  return result;
}

function duplicate(a: Detection, b: Detection) {
  const [x, y, w, h] = a.bbox,
    [u, v, s, t] = b.bbox;
  const overlap =
    Math.max(0, Math.min(x + w, u + s) - Math.max(x, u)) *
    Math.max(0, Math.min(y + h, v + t) - Math.max(y, v));
  return overlap > 0.45 * (w * h + s * t - overlap);
}

export function mergeHeads(raw: Detection[]) {
  const kept: Detection[] = [];
  const cells = new Map<string, Detection[]>();
  for (const candidate of [...raw].sort((a, b) => b.score - a.score)) {
    const [x, y, w, h] = candidate.bbox;
    const keys: string[] = [];
    for (let i = Math.floor(x / 64); i <= Math.floor((x + w) / 64); i++) {
      for (let j = Math.floor(y / 64); j <= Math.floor((y + h) / 64); j++)
        keys.push(i + ":" + j);
    }
    if (keys.some((k) => cells.get(k)?.some((d) => duplicate(candidate, d))))
      continue;
    kept.push(candidate);
    for (const k of keys) {
      const bucket = cells.get(k);
      if (bucket) bucket.push(candidate);
      else cells.set(k, [candidate]);
    }
  }
  return kept;
}
