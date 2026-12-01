import { createElevationBatch, elevationFrame } from './house-upgrades.js';

const textures = new URL('../assets/food-storefronts/', import.meta.url);
const granite = 0xc1baad,
  iron = 0x323431,
  black = 0x282726,
  burgundy = 0x772b36;
const cream = 0xe4d8b6,
  ochre = 0xc6bdac,
  green = 0x36584a,
  menuGreen = 0x415840;
const gold = 0xb9a15b,
  red = 0xa23638;

// u increases from left to right looking from the public sidewalk. The two
// buildings have different street normals and meet at a discernible turn.
export const bartleyFrame = [69.55, -166.55, 0.50526, -0.862967];
export const hongFrame = [85.15, -155, 0.7341, -0.67904];

function rim(B, f, u, bottom, v, width, height, depth, color) {
  for (const s of [-1, 1]) B.block(f, u + (s * width) / 2, bottom, v, 0.055, height, depth, color);
  for (const y of [bottom, bottom + height]) B.block(f, u, y, v, width + 0.07, 0.055, depth, color);
}

function bladeSign(B, f, u, bottom, near, width, height, texture, color) {
  const far = near + width;
  B.block(f, u, bottom, (near + far) / 2, 0.12, height, width, color);
  for (const sign of [-1, 1]) {
    const a = sign < 0 ? near : far,
      b = sign < 0 ? far : near;
    B.quad(
      texture,
      0xffffff,
      f.at(u + sign * 0.068, bottom, a),
      f.at(u + sign * 0.068, bottom, b),
      f.at(u + sign * 0.068, bottom + height, b),
      f.at(u + sign * 0.068, bottom + height, a)
    );
  }
  for (const y of [bottom + 0.08, bottom + height - 0.12]) B.block(f, u, y, near * 0.5, 0.075, 0.065, near, iron);
}
function textureColumn(B, f, u, top) {
  const width = 0.47,
    depth = 0.49;
  B.block(f, u, 0.01, 0.32, width, top - 0.01, depth, granite);
  B.panel(f, 'bartley-granite', u, 0.22, 0.575, width, top - 0.57, 0xffffff, [1, 7]);
  for (const [y, w, h] of [
    [0.035, 0.61, 0.1],
    [0.14, 0.55, 0.08],
    [top - 0.46, 0.52, 0.14],
    [top - 0.32, 0.58, 0.12],
    [top - 0.2, 0.67, 0.17]
  ]) {
    B.block(f, u, y, 0.31, w, h, depth + (w - width), granite);
  }
}

function sandwichBoard(B, f, u, v) {
  const left = u - 0.29,
    right = u + 0.29,
    base = 0.09,
    tip = 1.05;
  for (const side of [-1, 1]) {
    const bottom = v + side * 0.25;
    B.quad(
      side === 1 ? 'bartley-menu' : 'solid',
      side === 1 ? 0xffffff : menuGreen,
      f.at(left, base, bottom),
      f.at(right, base, bottom),
      f.at(right, tip, v),
      f.at(left, tip, v)
    );
  }
  for (const side of [-1, 1]) B.block(f, u + side * 0.268, 0.025, v - 0.1, 0.045, 0.99, 0.04, menuGreen);
}

function cafeChair(B, f, u, d, facing) {
  const enamel = 0x446555;
  B.block(f, u, 0.43, d, 0.39, 0.055, 0.37, enamel);
  for (const side of [-1, 1]) {
    B.block(f, u + side * 0.16, 0.025, d - facing * 0.14, 0.032, 0.42, 0.032, enamel);
    B.block(f, u + side * 0.16, 0.025, d + facing * 0.14, 0.032, 0.79, 0.032, enamel);
  }
  const back = d + facing * 0.16;
  for (const slat of [-0.105, 0, 0.105]) B.block(f, u + slat, 0.48, back, 0.034, 0.31, 0.026, enamel);
  B.block(f, u, 0.79, back, 0.355, 0.043, 0.035, enamel);
}

function bartley(B) {
  const f = elevationFrame(...bartleyFrame);
  // Survey segment u -9.8 to +12.5 is the long southeast elevation of Hampden Hall.
  // The bookstore's independent corner photograph remains on the next wall plane.
  B.setHouse('Hampden Hall and Mr. Bartley’s');
  B.panel(f, 'hampden-upper', 1.35, 5.07, 0.015, 22.3, 17.72);
  for (const [y, h, d, t] of [
    [5.02, 0.2, 0.39, ochre],
    [8.53, 0.15, 0.24, granite],
    [8.76, 0.09, 0.2, granite],
    [20.88, 0.11, 0.15, granite],
    [22.65, 0.18, 0.32, ochre]
  ]) {
    B.block(f, 1.35, y, 0.03, 22.34, h, d, t);
  }

  // The shop continues around the corner. This is its long-wall frontage,
  // between the burger restaurant and the independently photographed corner.
  B.panel(f, 'hampden-bookstore', 6.02, 0.025, 0.11, 12.96, 5.015);
  for (const u of [2.83, 6.1, 9.35, 12.43]) textureColumn(B, f, u, 4.95);
  const left = -9.73,
    right = -0.44;
  B.block(f, (left + right) / 2, 0.01, -0.09, right - left, 4.98, 0.15, black);
  for (const [name, u, w] of [
    ['bartley-display-left', -8.02, 2.8],
    ['bartley-display-right', -4.85, 2.84]
  ]) {
    B.panel(f, name, u, 0.54, 0.13, w, 2.5);
    rim(B, f, u, 0.53, 0.15, w, 2.51, 0.12, iron);
    B.block(f, u, 0.14, 0.12, w, 0.33, 0.21, black);
    B.block(f, u, 0.46, 0.18, w + 0.06, 0.1, 0.26, iron);
  }
  B.panel(f, 'bartley-door', -1.61, 0.13, 0.04, 1.29, 2.86);
  rim(B, f, -1.61, 0.13, 0.09, 1.31, 2.87, 0.125, iron);
  B.block(f, -1.61, 0.015, 0.19, 2.3, 0.09, 0.72, granite);
  for (const u of [left, -6.43, -3.25, right]) textureColumn(B, f, u, 4.95);
  // The hat panel and the white Gourmet Burgers panel form one sign inside the first two bays.
  B.block(f, -6.46, 3.03, 0.42, 6.42, 1.16, 0.36, iron);
  B.panel(f, 'bartley-sign', -6.46, 3.07, 0.612, 6.33, 1.065);
  B.block(f, -6.46, 4.13, 0.42, 6.51, 0.085, 0.46, black);
  bladeSign(B, f, -3.07, 3.16, 0.7, 1.12, 1.49, 'bartley-blade', red);
  sandwichBoard(B, f, -2.89, 1.26);
  for (const u of [-8.28, -5.58]) {
    B.block(f, u, 0.73, 1.17, 0.72, 0.045, 0.65, 0x49443b);
    B.block(f, u, 0.06, 1.17, 0.09, 0.67, 0.09, iron);
    B.block(f, u, 0.04, 1.17, 0.44, 0.045, 0.36, iron);
    cafeChair(B, f, u, 0.71, -1);
    cafeChair(B, f, u, 1.67, 1);
  }
}

function canopy(B, f, u, width, y, mainDoor) {
  const left = u - width / 2,
    right = u + width / 2;
  // The awning rises into a half-round hood immediately over the numbered entrance.
  const points = [left, mainDoor - 0.91];
  for (let i = 1; i <= 20; i++) points.push(mainDoor - 0.91 * Math.cos((Math.PI * i) / 20));
  points.push(right);
  const curve = (x) =>
    Math.abs(x - mainDoor) < 0.91 ? 0.63 * Math.sqrt(Math.max(0, 1 - ((x - mainDoor) / 0.91) ** 2)) : 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      ha = y + curve(a),
      hb = y + curve(b);
    B.quad('solid', green, f.at(a, y + 0.6, 0.28), f.at(b, y + 0.6, 0.28), f.at(b, hb, 1.14), f.at(a, ha, 1.14));
    B.quad('solid', green, f.at(a, ha, 1.14), f.at(b, hb, 1.14), f.at(b, hb - 0.075, 1.14), f.at(a, ha - 0.075, 1.14));
  }
  for (const x of [left, right]) B.tri('solid', green, [f.at(x, y, 0.29), f.at(x, y + 0.6, 0.29), f.at(x, y, 1.14)]);
}

function hongKong(B) {
  const f = elevationFrame(...hongFrame),
    left = -7.1,
    right = 8.51,
    center = (left + right) / 2,
    width = right - left,
    door = -2.43;
  B.setHouse('Hong Kong Restaurant');
  B.panel(f, 'hong-upper', center, 4.84, 0.253, width, 8.55);
  for (const [y, h, d, color] of [
    [13.26, 0.11, 0.39, burgundy],
    [12.99, 0.14, 0.3, burgundy],
    [12.8, 0.07, 0.24, burgundy],
    [8.8, 0.095, 0.18, cream]
  ]) {
    B.block(f, center, y, 0.23, width + 0.1, h, d, color);
  }
  B.block(f, center, 0.01, 0.143, width, 3.9, 0.1, cream);
  B.block(f, center, 0.04, 0.199, width, 1.11, 0.12, green);
  B.block(f, center, 0.015, 0.215, width, 0.08, 0.17, ochre);
  // The published October 2026 frame puts one menu case on either side of the glass entry.
  B.panel(f, 'hong-door', door, 0.08, 0.275, 1.84, 2.15);
  rim(B, f, door, 0.08, 0.3, 1.84, 2.15, 0.16, ochre);
  B.block(f, door, 0.015, 0.33, 2.18, 0.055, 0.45, ochre);
  B.panel(f, 'hong-script', door, 2.38, 0.34, 1.7, 0.55);
  B.panel(f, 'hong-address', door, 2.23, 0.334, 0.55, 0.16);
  for (const offset of [-1.78, 1.68]) {
    B.block(f, door + offset, 0.7, 0.34, 1.22, 0.98, 0.13, ochre);
    B.panel(f, 'hong-menu', door + offset, 0.72, 0.418, 1.15, 0.93);
  }
  for (const u of [0.12, 2.04, 4.02]) {
    B.panel(f, 'hong-window', u, 1.22, 0.271, 1.69, 1.79);
    rim(B, f, u, 1.22, 0.32, 1.71, 1.8, 0.16, green);
    B.block(f, u, 1.16, 0.34, 1.81, 0.09, 0.24, green);
  }
  B.block(f, 7.22, 0.03, 0.279, 1.13, 2.83, 0.14, iron);
  for (const s of [-1, 1]) B.block(f, 7.22 + s * 0.54, 0.03, 0.37, 0.09, 2.83, 0.13, green);
  B.block(f, center, 3.78, 0.42, width + 0.02, 1.06, 0.32, red);
  B.panel(f, 'hong-sign', center, 3.8, 0.594, width, 1.02);
  B.block(f, center, 4.84, 0.43, width + 0.14, 0.055, 0.4, burgundy);
  canopy(B, f, center, width, 3.24, door);
  bladeSign(B, f, right - 0.25, 5.03, 0.62, 1.18, 2.3, 'hong-blade', burgundy);
}
export function addFoodStorefronts(THREE, scene) {
  const B = createElevationBatch(THREE, scene, textures, 'Massachusetts Avenue restaurant fronts');
  bartley(B);
  hongKong(B);
  B.finish();
}
