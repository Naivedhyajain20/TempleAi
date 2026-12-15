// Metres. The sea is at -Z and the public approach is on +X.
import * as T from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { writeFileSync } from "node:fs";
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const scene = new T.Scene(),
  pi = Math.PI,
  tau = pi * 2,
  batches = new Map(),
  mat = {},
  shapes = {};
scene.name = "SomnathDigitalTwin";
let part = "plinth",
  seed = 242;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const palette = {
  stone: 0xd5a573,
  light: 0xf2cd95,
  shade: 0xad7448,
  cut: 0x774429,
  wood: 0x522e1d,
  gold: 0xe8aa40,
  slate: 0x343537,
  flower: 0xea6821,
  leaf: 0x467240,
  grass: 0x77954e,
  paving: 0xdacaba,
  road: 0x716e67,
  white: 0xeee5d7,
  glass: 0x385159,
  rock: 0x74675c,
  flame: 0xffbb4d,
};
for (const [name, color] of Object.entries(palette))
  mat[name] = new T.MeshStandardMaterial({
    name,
    color,
    roughness: name === "gold" ? 0.34 : 0.84,
    metalness: name === "gold" ? 0.55 : 0,
    emissive: name === "flame" ? color : 0,
  });
shapes.box = new T.BoxGeometry();
shapes.orb = new T.SphereGeometry(1, 10, 7);
shapes.rock = new T.DodecahedronGeometry(1);
shapes.band = new T.TorusGeometry(1, 0.09, 5, 24);
shapes.petal = new T.OctahedronGeometry();
function put(shape, c, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0) {
  const key = [part, shape, c].join("/");
  if (!batches.has(key)) batches.set(key, []);
  const q = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ"));
  batches
    .get(key)
    .push(
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        q,
        new T.Vector3(w, h, d),
      ),
    );
}
const box = (...v) => put("box", ...v),
  orb = (...v) => put("orb", ...v);
function drum(c, x, y, z, r, h, n = 12, t = 1, a = 0) {
  const key = "drum" + n + "-" + t;
  shapes[key] ??= new T.CylinderGeometry(t, 1, 1, n);
  put(key, c, x, y, z, r, h, r, a);
}
function crown(x, y, z, k) {
  for (const [i, s] of [1, 0.75, 0.48, 0.34, 0.52, 0.36, 0.18].entries())
    drum(
      i < 3 ? "light" : "gold",
      x,
      y + k * i * 0.31,
      z,
      k * s,
      k * 0.34,
      16,
      0.86,
    );
  drum("gold", x, y + 2.42 * k, z, 0.17 * k, k, 10, 0.04);
}
function pillar(x, y, z, h, r) {
  drum("stone", x, y + h / 2, z, r, h, 12, 0.83);
  for (const [u, w, t] of [
    [0.05, 1.5, 0.1],
    [0.13, 1.26, 0.05],
    [0.25, 1.08, 0.12],
    [0.34, 1.3, 0.048],
    [0.38, 1.06, 0.03],
    [0.64, 1, 0.035],
    [0.71, 1.23, 0.065],
    [0.8, 1.1, 0.09],
    [0.88, 1.48, 0.06],
    [0.95, 1.9, 0.1],
  ])
    drum(
      u === 0.38 || u === 0.8 ? "shade" : "light",
      x,
      y + u * h,
      z,
      w * r,
      h * t,
      u < 0.2 || u > 0.9 ? 4 : 12,
      1,
      pi / 4,
    );
  for (let i = 0; i < 6; i++)
    put(
      "petal",
      "shade",
      x + r * 0.91 * Math.cos((i * pi) / 3),
      y + h * 0.52,
      z + r * 0.91 * Math.sin((i * pi) / 3),
      r * 0.17,
      h * 0.12,
      r * 0.17,
    );
}
function bell(x, y, z, k) {
  drum("gold", x, y, z, k, k * 1.25, 12, 0.44);
  drum("gold", x, y - 0.62 * k, z, 1.12 * k, 0.15 * k);
  orb("gold", x, y - 0.83 * k, z, k * 0.24, k * 0.32, k * 0.24);
  drum("wood", x, y + 1.2 * k, z, k * 0.06, k * 1.4);
}
// Fluted curvilinear rekha profile with articulated vertical offsets (rathas).
function spire(x, y, z, r, h, main = false) {
  const count = main ? 128 : 32,
    levels = main ? 36 : 10;
  const pos = [],
    ix = [];
  const width = (u) => r * (1 - 0.34 * u - 0.45 * u * u);
  for (let j = 0; j <= levels; j++) {
    let u = j / levels;
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count,
        rad =
          width(u) *
          (1 +
            0.084 * Math.cos(8 * a) +
            0.026 * Math.cos(16 * a) +
            0.016 * Math.cos(32 * a));
      pos.push(Math.cos(a) * rad, h * u, Math.sin(a) * rad);
      let v = j * count + i,
        b = j * count + ((i + 1) % count);
      if (j) ix.push(v - count, v, b, b, b - count, v - count);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  let key = "spire" + r;
  shapes[key] = geo;
  put(key, "stone", x, y, z, 1, 1, 1);
  for (let j = 0; j < levels; j++) {
    const u = j / levels,
      w = width(u),
      Y = y + u * h;
    drum("shade", x, Y, z, w * 1.008, (h / levels) * 0.19, 24);
    for (let i = 0; i < (main ? 16 : 8); i++) {
      const a = (tau * i) / (main ? 16 : 8),
        R = w * (i % 2 && main ? 0.942 : 1.08);
      put(
        "box",
        j % 4 ? "light" : "stone",
        x + Math.sin(a) * R,
        Y + (h / levels) * 0.36,
        z + Math.cos(a) * R,
        w * 0.18,
        (h / levels) * 0.66,
        w * 0.074,
        a,
      );
      if (main)
        put(
          "petal",
          "shade",
          x + Math.sin(a) * (R + w * 0.04),
          Y + (h / levels) * 0.38,
          z + Math.cos(a) * (R + w * 0.04),
          w * 0.075,
          0.29,
          0.08,
          a,
        );
    }
  }
  drum("shade", x, y + h, z, r * 0.29, r * 0.22, 24);
  for (let i = 0; i < 24; i++)
    orb(
      "light",
      x + r * 0.27 * Math.cos((i * pi) / 12),
      y + h + r * 0.12,
      z + r * 0.27 * Math.sin((i * pi) / 12),
      r * 0.067,
      r * 0.11,
      r * 0.067,
    );
  crown(x, y + h + r * 0.2, z, r * 0.195);
}
for (const [x, w, d] of [
  [-20, 24, 24],
  [1, 24, 32],
  [22, 20, 26],
  [35, 8, 12],
]) {
  for (const [i, pad] of [1.2, 0.75, 0.32, 0.62, 0.22, 0.5].entries())
    box(
      i % 2 ? "light" : "stone",
      x,
      0.24 + i * 0.46,
      0,
      w + pad,
      0.48,
      d + pad,
    );
}
for (let i = 0; i < 16; i++)
  box(
    "light",
    39 + (0.5 + i) * 0.43,
    (16 - i) * 0.087,
    0,
    0.46,
    (16 - i) * 0.174,
    9,
  );
part = "sanctum";
for (let i = 0; i < 8; i++) {
  const a = (i * pi) / 4,
    X = -20 + 8.5 * Math.sin(a),
    Z = 8.5 * Math.cos(a);
  if (i !== 2) box("stone", X, 7.9, Z, 7.25, 10.4, 1.65, a);
  for (let j = -2; j <= 2; j++) {
    if (i === 2 && Math.abs(j) < 2) continue;
    let x = X + j * 1.45 * Math.cos(a) + Math.sin(a),
      z = Z - j * 1.45 * Math.sin(a) + Math.cos(a);
    pillar(x, 2.74, z, 10.4, 0.38);
    box("shade", x, 7.3, z, 1.1, 4.6, 0.75, a);
    orb(
      "light",
      x + 0.45 * Math.sin(a),
      8.65,
      z + 0.45 * Math.cos(a),
      0.27,
      0.34,
      0.27,
    );
    put(
      "petal",
      "light",
      x + 0.45 * Math.sin(a),
      7.29,
      z + 0.45 * Math.cos(a),
      0.42,
      1.17,
      0.35,
      a,
    );
  }
}
for (let i = 0; i < 10; i++)
  drum(
    i % 2 ? "light" : "shade",
    -20,
    11 + i * 0.34,
    0,
    10.9 + 0.38 * Math.cos(i * 2),
    0.37,
    16,
  );
part = "MainShikhara";
spire(-20, 14, 0, 9.2, 26);
for (let row = 0; row < 3; row++) {
  part = "SecondaryShikharas";
  for (let i = 0; i < 8; i++) {
    let a = (pi * i) / 4 + (row * pi) / 8,
      r = 9 - row * 1.52;
    spire(
      -20 + r * Math.cos(a),
      13 + row * 5.2,
      r * Math.sin(a),
      2.15 - row * 0.31,
      10 - row * 0.7,
    );
  }
}
part = "TempleFlag";
drum("gold", -20, 48.8, 0, 0.092, 6.5);

for (const [x, r, h, name] of [
  [1, 12, 14, "sabha"],
  [22, 9.5, 12, "nritya"],
  [35, 5, 10, "porch"],
]) {
  part = name;
  for (let i = 0; i < 8; i++) {
    const a = (pi * i) / 4,
      sin = Math.sin(a),
      cos = Math.cos(a);
    for (let j = -1; j <= 1; j++) {
      let X = x + sin * r + cos * j * r * 0.26,
        Z = cos * r - sin * j * r * 0.26;
      if (i % 4 !== 2 || j !== 0) pillar(X, 2.76, Z, h - 2.76, r * 0.034);
      if (j < 1) {
        const midX = X + cos * r * 0.13,
          midZ = Z - sin * r * 0.13;
        for (let side of [-1, 1])
          for (let t = 0; t < 4; t++) {
            const dx = side * r * (0.118 - 0.033 * t);
            box(
              "light",
              midX + dx * cos,
              h - 1.5 + r * 0.052 * Math.sqrt(t),
              midZ - dx * sin,
              r * 0.052,
              0.29,
              0.42,
              a,
              -side * (0.72 - t * 0.18),
            );
          }
        if (i % 2 === 0 && j === 0) bell(midX, h - 2.24, midZ, 0.32);
        if (i % 4 !== 2)
          for (let b = 0; b < 7; b++) {
            const dx = (b - 3) * r * 0.035;
            drum(
              "light",
              midX + dx * cos,
              3.37,
              midZ - dx * sin,
              0.105,
              1.14,
              6,
            );
            if (b === 0) box("stone", midX, 4, midZ, r * 0.26, 0.2, 0.34, a);
          }
      }
    }
    if (name !== "porch" && i % 4 !== 2)
      pillar(x + sin * r * 0.61, 2.75, cos * r * 0.61, h - 2.72, 0.35);
  }
  part = name + "Roof";
  for (let j = 0; j < 7; j++)
    drum(
      j % 2 ? "light" : "shade",
      x,
      h - 0.64 + j * 0.24,
      0,
      r * 1.2 + j * 0.095,
      0.26,
      8,
      1,
      pi / 8,
    );
  const tiers = Math.round(r * 1.48);
  for (let j = 0; j < tiers; j++) {
    const R = r * 1.22 * (1 - (0.9 * j) / tiers),
      Y = h + 1.08 + j * 0.52;
    drum("stone", x, Y, 0, R, 0.59, 8, 0.96, pi / 8);
    drum("light", x, Y - 0.18, 0, R * 1.032, 0.15, 8, 1, pi / 8);
    for (let i = 0; i < 8; i++) {
      let a = (i * pi) / 4,
        steps = Math.ceil(R * 0.82);
      for (let u = 0; u < steps; u++) {
        const v = R * 0.755 * ((u + 0.5) / steps - 0.5);
        put(
          "petal",
          "light",
          x + R * 0.93 * Math.sin(a) + v * Math.cos(a),
          Y + 0.04,
          R * 0.93 * Math.cos(a) - v * Math.sin(a),
          0.42,
          0.42,
          0.29,
          a,
        );
      }
    }
  }
  crown(x, h + 1.3 + tiers * 0.52, 0, 1.18);
  for (let j = 0; j < 6; j++)
    drum(
      j % 2 ? "light" : "shade",
      x,
      h - 0.71 - j * 0.12,
      0,
      r * (0.55 - j * 0.08),
      0.19,
      24,
    );
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4;
    crown(x + Math.sin(a) * r * 1.08, h + 1.08, Math.cos(a) * r * 1.08, 0.69);
  }
}
part = "jyoti";
drum("slate", -20, 3.3, 0, 2.2, 1.2, 32);
orb("slate", -20, 4, 0, 2, 0.31, 1.6);
box("slate", -20, 4, 1.9, 0.72, 0.32, 1.88);
drum("slate", -20, 4.85, 0, 0.84, 1.67, 32);
orb("slate", -20, 5.62, 0, 0.84, 0.67, 0.84);
for (let i = 0; i < 50; i++)
  orb(
    i % 3 ? "flower" : "white",
    -20 + 1.5 * Math.cos(i),
    4.25,
    1.18 * Math.sin(i),
    0.16,
    0.13,
    0.18,
  );
for (let i of [-1, 1]) {
  box("wood", -10.1, 5.3, i * 2.34, 1.9, 5.2, 0.28, 0);
  for (let j = 0; j < 6; j++)
    for (let k = -1; k <= 1; k++)
      orb(
        "gold",
        -10.1 + k * 0.62,
        3.35 + j * 0.79,
        i * 2.18,
        0.12,
        0.12,
        0.12,
      );
}
part = "aarti";
for (let z of [-2, 2]) {
  drum("gold", -16, 3.55, z, 0.16, 1.7);
  drum("gold", -16, 4.43, z, 0.25, 0.3, 16, 2);
  for (let i = 0; i < 7; i++)
    orb(
      "flame",
      -16 + 0.38 * Math.cos(i),
      4.72,
      z + 0.38 * Math.sin(i),
      0.08,
      0.22,
      0.08,
    );
}
part = "nandi";
box("stone", 7, 3.1, 0, 4, 0.7, 2.8);
orb("white", 7, 4.48, 0, 1.59, 0.96, 0.86);
orb("white", 6.4, 5.11, 0, 0.76, 0.82, 0.79);
orb("white", 5.58, 5.45, 0, 0.72, 0.75, 0.67);
orb("white", 5, 5.12, 0, 0.51, 0.37, 0.49);
for (const i of [-1, 1]) {
  orb("white", 6.88, 3.86, i * 0.69, 1.59, 0.32, 0.28);
  drum("gold", 5.69, 6.15, i * 0.42, 0.18, 0.74, 8, 0.03);
  orb("wood", 5.09, 5.61, i * 0.42, 0.09, 0.09, 0.09);
  orb("white", 5.86, 5.64, i * 0.72, 0.27, 0.14, 0.36);
}
bell(5.65, 4.32, 0, 0.22);
part = "court";
box("paving", 0, -0.62, 0, 150, 1.2, 110);
box("paving", 0, -0.82, 80, 246, 1.55, 50);
for (let z of [-53, 53])
  for (let i = -74; i <= 74; i += 2) {
    if (z > 0 && i > 40 && i < 58) continue;
    box("stone", i, 1, z, 2, 2, 0.65);
    box("light", i, 2.1, z, 2, 0.23, 0.9);
  }
for (let x of [-74, 74])
  for (let z = -53; z < 53; z += 2) {
    if (x > 0 && Math.abs(z) < 7) continue;
    box("stone", x, 1, z, 0.65, 2, 2);
    box("light", x, 2.1, z, 0.9, 0.23, 2);
  }
for (let x = -65; x <= 55; x += 20)
  for (let z of [-35, -21, 21, 35]) {
    if (z > 0 && x >= 35) continue;
    part = "garden";
    box("light", x, 0.09, z, 18, 0.2, 12);
    box("grass", x, 0.2, z, 17.5, 0.14, 11.5);
    for (let k = 0; k < 8; k++) {
      let X = x + rand() * 15 - 7.5,
        Z = z + rand() * 9 - 4.5;
      orb("leaf", X, 0.49, Z, 0.68, 0.51, 0.68);
    }
    let X = x - 6,
      h = 4 + rand() * 4;
    drum("wood", X, h / 2, z, 0.22, h, 8, 0.63);
    for (let j = 0; j < 13; j++) {
      let a = j * 2.4;
      put(
        "orb",
        j % 3 ? "leaf" : "grass",
        X + Math.cos(a) * 1.25,
        h - 0.1,
        z - Math.sin(a) * 1.25,
        2.25,
        0.19,
        0.58,
        a,
        ((j % 4) - 2) * 0.24,
      );
    }
  }
part = "court";
for (let x = -65; x <= 65; x += 10)
  for (let z of [-48, 45]) {
    drum("slate", x, 2.2, z, 0.09, 4.4);
    orb("flame", x, 4.47, z, 0.28, 0.4, 0.28);
    drum("slate", x, 4.94, z, 0.46, 0.31, 8, 0.16);
    box("wood", x + 2, 0.54, z, 2.9, 0.21, 0.64);
    for (let s of [-1, 1]) box("slate", x + 2 + s, 0.25, z, 0.18, 0.5, 0.6);
  }
for (const [id, x, z] of [
  ["entry-gate", 71, 0],
  ["exit-gate", 49, 51],
]) {
  part = id;
  for (let s of [-1, 1])
    for (let t of [-1, 1]) pillar(x + 2.6 * s, 0, z + 4 * t, 8, 0.62);
  for (let j = 0; j < 9; j++)
    box(
      j % 2 ? "light" : "stone",
      x,
      8 + j * 0.43,
      z,
      9 - j * 0.95,
      0.51,
      12 - j * 0.99,
    );
  crown(x, 11.8, z, 1);
}
part = "baan";
drum("stone", -36, 2, -48, 1.05, 4, 12, 0.52);
drum("gold", -36, 4.23, -48, 0.84, 0.52);
put("box", "gold", -36, 4.93, -48, 0.17, 0.17, 4);
put("petal", "gold", -36, 4.93, -50, 0.46, 0.42, 0.88);
part = "parvati";
drum("stone", -47, 3.3, 5, 6, 6.6, 8);
spire(-47, 6.6, 5, 5, 11);
part = "waiting";
for (let z = 10; z <= 18; z += 2) {
  box("slate", 54, 0.94, z, 14, 0.09, 0.09);
  for (let x = 47; x <= 61; x += 2) drum("slate", x, 0.48, z, 0.06, 0.96);
}
part = "ocean";
for (let i = 0; i < 620; i++)
  put(
    "rock",
    i % 3 ? "rock" : "slate",
    rand() * 151 - 75,
    -1.25,
    -55 - rand() * 5,
    1 + rand(),
    0.48 + rand(),
    1.6,
    rand() * 6,
    rand(),
  );
part = "street";
box("road", 0, 0.01, 62, 246, 0.08, 10);
for (let x = -118; x <= 118; x += 6) box("white", x, 0.06, 62, 3, 0.02, 0.14);
for (const [name, x, z, h, w] of [
  ["sagar", -65, 80, 11, 23],
  ["lilavati", -34, 80, 15, 23],
  ["maheshwari", -4, 80, 14, 22],
  ["hotel", 24, 80, 17, 20],
  ["dharam", 48, 80, 10, 16],
  ["shops", 68, 79, 5, 14],
  ["food", 86, 80, 6, 14],
  ["tea", 100, 80, 4, 9],
  ["medical", 31, 46, 4, 8],
  ["prasad", 16, 46, 4, 8],
  ["water", 0, 46, 3, 5],
  ["facilities", -16, 46, 4, 8],
  ["accessible", -26, 46, 4, 6],
  ["shoes", 65, 27, 4, 9],
  ["locker", 65, 38, 4, 9],
  ["help", 64, -19, 5, 10],
  ["wheelchair", 65, -31, 4, 7],
  ["lift", -8, 12, 4, 4],
  ["bus", 56, 68, 3, 8],
]) {
  part = name;
  box("stone", x, h / 2, z, w, h, w * 0.6);
  box("light", x, h, z, w + 1, 0.34, w * 0.6 + 1);
  const side = z < 0 ? 1 : -1;
  for (let y = 1.6; y < h; y += 3)
    for (let i = -w / 2 + 1.5; i < w / 2; i += 2.7) {
      box("glass", x + i, y, z + side * (w * 0.3 + 0.03), 1.55, 2, 0.08);
      box("light", x + i, y + 1, z + side * (w * 0.3 + 0.18), 1.87, 0.12, 0.5);
    }
  for (let y = 1.5; y < h; y += 3) {
    for (let dx = -w * 0.38; dx < w * 0.42; dx += 2.5)
      box("glass", x + dx, y, z - side * (w * 0.3 + 0.03), 1.48, 1.68, 0.08);
    for (const dir of [-1, 1]) {
      box(
        "light",
        x,
        y + 1.08,
        z + dir * (w * 0.3 + 0.16),
        w + 0.45,
        0.18,
        0.7,
      );
      box("glass", x + dir * (w * 0.5 + 0.03), y, z, 0.08, 1.7, w * 0.36);
    }
  }
  box("wood", x, 1.3, z + side * (w * 0.3 + 0.11), 1.78, 2.6, 0.14);
}
part = "parking";
box("road", -96, 0.01, 77, 30, 0.11, 24);
for (let i = 0; i < 10; i++) {
  box("white", -109 + i * 2.8, 0.08, 75, 0.08, 0.04, 6);
  if (i % 3) box("slate", -110.4 + i * 2.8, 0.85, 75, 2, 1.5, 4.6);
}
part = "taxi";
for (let i = 0; i < 4; i++) box("gold", 80 + i * 3, 0.81, 68, 2, 1.6, 4);

// Distant town and continuous coastal shelf, deliberately outside the POI layer.
part = "street";
box("paving", 0, -2.2, 303, 1400, 3.65, 714);
for (let j = 0; j < 13; j++)
  for (let i = 0; i < 34; i++) {
    const x = i * 16 - 265,
      z = j * 17 - 39;
    if (Math.abs(x) < 135 && z < 115) continue;
    const h = 3 + rand() * 10;
    box(
      ["paving", "white", "stone", "shade"][Math.floor(rand() * 4)],
      x,
      h / 2 - 0.4,
      z,
      9 + rand() * 5,
      h,
      10 + rand() * 4,
    );
    box("white", x, h - 0.34, z, 14, 0.26, 14);
    if (rand() < 0.55) orb("leaf", x + 6, h * 0.24, z + 6, 4, 5, 4);
  }
part = "court";
for (let x = -69; x < 70; x += 3) {
  pillar(x, 0, -51, 4.25, 0.17);
  box("shade", x, 4.2, -51, 3.04, 0.26, 3.5);
  box("light", x, 4.4, -51, 3.05, 0.19, 3.65);
}
for (let i = -5; i <= 5; i++) {
  const y = 1.42 + i * 0.2;
  box("light", 36 - i * 1.8, y, 7.8, 1.86, 0.23, 3.1, 0, -0.11);
}
for (let x = -63; x < 65; x += 16) {
  box("wood", x, 1.24, 32, 0.12, 2.4, 0.14);
  box("glass", x, 2, 32, 1.9, 0.85, 0.2);
  for (let i = 0; i < 3; i++)
    box("white", x, 1.85 + i * 0.16, 32.12, 1.35, 0.053, 0.03);
}
for (let i = 0; i < 40; i++) {
  const x = 47 + i * 0.34;
  box("slate", x, 0.45, 18, 0.055, 0.9, 0.06);
}
part = "sanctum";
for (let i = 0; i < 8; i++) {
  const a = (i * pi) / 4;
  if (i === 2) continue;
  for (let j = 0; j < 18; j++) {
    const y = 3.16 + j * 0.46;
    const offset = 9.5 + 0.26 * Math.sin(j * 2.4);
    if (j < 4 || j > 14)
      box(
        j % 2 ? "light" : "shade",
        -20 + Math.sin(a) * offset,
        y,
        Math.cos(a) * offset,
        7.72,
        0.32,
        0.58,
        a,
      );
  }
}
for (const [x, r, h, name] of [
  [1, 12, 14, "sabha"],
  [22, 9.5, 12, "nritya"],
  [35, 5, 10, "porch"],
]) {
  part = name;
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4,
      si = Math.sin(a),
      co = Math.cos(a);
    for (let j = 0; j < 12; j++) {
      const u = (j - 5.5) * r * 0.067;
      const X = x + si * r + co * u,
        Z = co * r - si * u;
      box("shade", X, h - 1.5, Z, r * 0.062, 1.68, 0.34, a);
      put(
        "petal",
        "light",
        X + si * 0.21,
        h - 1.5,
        Z + co * 0.21,
        r * 0.032,
        0.77,
        0.17,
        a,
      );
      if (i % 2 && r > 6) {
        box("stone", X, 5.2, Z, r * 0.069, 4.9, 0.62, a);
        box("light", X, 7.61, Z, r * 0.072, 0.25, 1.03, a);
        box("shade", X, 8.95, Z, 0.12, 2.5, 0.18, a);
        for (let v = 0; v < 5; v++)
          box("light", X, 7.98 + v * 0.48, Z, r * 0.07, 0.095, 0.12, a);
      }
    }
    if (r > 6)
      for (const sign of [-1, 1]) {
        const dx = sign * r * 0.385;
        const X = x + si * r + co * dx,
          Z = co * r - si * dx;
        pillar(X, 2.8, Z, h - 2.8, 0.48);
        for (let v = 0; v < 5; v++)
          box(
            v % 2 ? "shade" : "light",
            X,
            h - 3.2 + v * 0.22,
            Z,
            1.2 + v * 0.42,
            0.24,
            1.2 + v * 0.32,
            a,
          );
      }
  }
}
for (const [key, ms] of batches) {
  const [part, shape, color] = key.split("/");
  let group = scene.getObjectByName(part);
  if (!group) {
    group = new T.Group();
    group.name = part;
    scene.add(group);
  }
  let m = new T.InstancedMesh(shapes[shape], mat[color], ms.length);
  ms.forEach((a, i) => m.setMatrixAt(i, a));
  m.name = key.replaceAll("/", "_");
  group.add(m);
}
const data = await new GLTFExporter().parseAsync(scene, { binary: true });
writeFileSync("public/somnath.glb", new Uint8Array(data));
console.log(
  scene.children.length,
  "groups",
  batches.size,
  "batches",
  data.byteLength,
  "bytes",
);
