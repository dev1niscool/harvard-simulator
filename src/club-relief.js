import { clubhouses } from './club-places.js';
import { createElevationBatch, elevationFrame } from './house-upgrades.js';

// Opening positions come from the registered street photograph. Coordinates run
// left to right and top to bottom in the photo; depth and trim are in metres.
const white = 0xe0d9c6,
  stone = 0xc5b79e,
  muted = 0xb4a795,
  bronze = 0x393a37;
const darkWood = 0x453d37,
  redBrick = 0x8b5447,
  slate = 0x585a60;
const crops = new URL('../assets/clubhouses/', import.meta.url);
const opening = (x, top, bottom, width, options = {}) => ({ x, top, bottom, width, ...options });
const row = (centers, top, bottom, width, options) => centers.map((x) => opening(x, top, bottom, width, options));
const molding = { tint: white },
  limestone = { tint: stone };
const registers = {
  owl: [
    ...row([0.155, 0.298, 0.758, 0.883], 0.134, 0.289, 0.055, molding),
    ...row([0.136, 0.285, 0.759, 0.898], 0.501, 0.724, 0.051, { ...molding, keys: true }),
    opening(0.526, 0.137, 0.306, 0.114, molding),
    opening(0.499, 0.566, 0.997, 0.147, { ...molding, entry: true })
  ],
  fox: [
    ...row([0.145, 0.324, 0.72, 0.913], 0.18, 0.395, 0.065, { ...molding, shutters: true }),
    ...row([0.145, 0.325, 0.719, 0.913], 0.57, 0.913, 0.063, { ...molding, shutters: true }),
    opening(0.528, 0.177, 0.393, 0.128, molding),
    opening(0.533, 0.587, 0.989, 0.074, { ...molding, entry: true })
  ],
  delphic: [
    ...row([0.145, 0.855], 0.16, 0.364, 0.118, limestone),
    ...row([0.145, 0.855], 0.615, 0.804, 0.118, limestone),
    opening(0.5, 0.17, 0.307, 0.147, limestone),
    opening(0.5, 0.586, 0.967, 0.115, { ...limestone, entry: true })
  ],
  ad: [
    ...row([0.197, 0.52, 0.839], 0.206, 0.341, 0.105, limestone),
    ...row([0.199, 0.837], 0.504, 0.637, 0.108, limestone),
    opening(0.52, 0.516, 0.641, 0.196, limestone),
    ...row([0.193, 0.514, 0.858], 0.78, 0.989, 0.146, { tint: muted, store: true })
  ],
  porcellian: [
    ...row([0.096, 0.253, 0.412, 0.565, 0.715], 0.165, 0.294, 0.059, { tint: muted }),
    ...row([0.093, 0.253, 0.412, 0.565, 0.715], 0.469, 0.6, 0.062, { tint: muted }),
    opening(0.911, 0.199, 0.301, 0.082, { tint: muted }),
    opening(0.92, 0.405, 0.609, 0.1, { tint: stone, arch: 0.22 }),
    opening(0.925, 0.73, 0.997, 0.073, { tint: stone, arch: 0.24, entry: true }),
    opening(0.388, 0.762, 0.99, 0.108, { tint: stone, entry: true }),
    ...row([0.156, 0.649], 0.753, 0.975, 0.212, { tint: darkWood, store: true })
  ],
  phoenix: [
    ...row([0.149, 0.382, 0.613, 0.847], 0.101, 0.494, 0.081, { tint: stone, arch: 0.25 }),
    opening(0.14, 0.614, 0.917, 0.07, { ...molding, entry: true }),
    ...row([0.372, 0.603, 0.848], 0.653, 0.926, 0.06, { tint: muted })
  ],
  spee: [
    ...row([0.158, 0.364, 0.575, 0.806], 0.265, 0.484, 0.063, { ...molding }),
    ...row([0.157, 0.806], 0.699, 0.874, 0.066, { tint: stone }),
    ...row([0.373, 0.584], 0.694, 0.955, 0.062, { tint: white, entry: true })
  ],
  hasty: [
    ...row([0.161, 0.33, 0.503, 0.69, 0.861], 0.087, 0.331, 0.05, { tint: stone, shutters: true }),
    ...row([0.136, 0.309], 0.57, 0.818, 0.052, { tint: stone, shutters: true }),
    opening(0.492, 0.548, 0.939, 0.063, { tint: stone, entry: true }),
    opening(0.766, 0.554, 0.895, 0.105, { tint: stone, store: true })
  ],
  bee: [
    ...row([0.179, 0.462, 0.754], 0.084, 0.295, 0.064, { ...molding, shutters: true }),
    ...row([0.167, 0.756], 0.575, 0.872, 0.067, { ...molding, shutters: true }),
    opening(0.461, 0.58, 0.86, 0.091, { ...molding, entry: true })
  ],
  sab: [
    opening(0.816, 0.633, 0.997, 0.116, { tint: darkWood, entry: true }),
    opening(0.803, 0.088, 0.366, 0.097, { tint: darkWood })
  ]
};

function box(B, f, x, bottom, v, width, height, depth, tint) {
  B.block(f, x, bottom, v, width, height, depth, tint);
}
function rim(B, f, pts, near, far, color) {
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i],
      [x2, y2] = pts[(i + 1) % pts.length];
    B.quad('solid', color, f.at(x, y, near), f.at(x2, y2, near), f.at(x2, y2, far), f.at(x, y, far));
  }
}
function trimArch(B, f, u, spring, r, rise, thickness, front, back, color) {
  const count = 18;
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * i) / count,
      b = (Math.PI * (i + 1)) / count;
    const point = (ang, ex, v) => f.at(u + (r + ex) * Math.cos(ang), spring + (rise + ex) * Math.sin(ang), v);
    B.quad(
      'solid',
      color,
      point(a, 0, front),
      point(a, thickness, front),
      point(b, thickness, front),
      point(b, 0, front)
    );
    B.quad(
      'solid',
      color,
      point(a, thickness, back),
      point(b, thickness, back),
      point(b, thickness, front),
      point(a, thickness, front)
    );
    B.quad('solid', color, point(b, 0, back), point(a, 0, back), point(a, 0, front), point(b, 0, front));
  }
}
function beam(B, f, a, b, width, v, depth, color) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]),
    xx = ((a[1] - b[1]) * width) / (length * 2),
    yy = ((b[0] - a[0]) * width) / (length * 2);
  const pts = [
    [a[0] - xx, a[1] - yy],
    [b[0] - xx, b[1] - yy],
    [b[0] + xx, b[1] + yy],
    [a[0] + xx, a[1] + yy]
  ];
  B.quad('solid', color, ...pts.map(([x, y]) => f.at(x, y, v)));
  rim(B, f, pts, v, v - depth, color);
}
function railLine(B, f, a, b, y, height) {
  const dx = b[0] - a[0],
    dd = b[1] - a[1],
    length = Math.hypot(dx, dd);
  if (length < 0.05) return;
  const start = f.at(a[0], 0, a[1]),
    nx = (f.nx * dx) / length + f.nz * (-dd / length),
    nz = (f.nz * dx) / length - f.nx * (-dd / length);
  const rail = elevationFrame(start[0], start[2], nx, nz);
  for (const v of [0.1, height]) box(B, rail, length / 2, y + v, 0, length, 0.055, 0.07, bronze);
  const count = Math.max(2, Math.round(length / 0.17));
  for (let i = 0; i <= count; i++)
    box(B, rail, (length * i) / count, y, 0, i === 0 || i === count ? 0.068 : 0.029, height + 0.055, 0.05, bronze);
}
function photoTri(B, f, key, w, h, points, tint = 0xffffff) {
  B.tri(
    key,
    tint,
    points.map(([x, y, d]) => f.at(x, y, d)),
    points.map(([x, y]) => [x / w + 0.5, y / h])
  );
}
function photoQuad(B, f, key, w, h, pts, tint = 0xffffff) {
  photoTri(B, f, key, w, h, [pts[0], pts[1], pts[3]], tint);
  photoTri(B, f, key, w, h, [pts[1], pts[2], pts[3]], tint);
}
function rectPhoto(B, f, key, w, h, l, r, b, t, depth) {
  photoQuad(B, f, key, w, h, [
    [l, b, depth],
    [r, b, depth],
    [r, t, depth],
    [l, t, depth]
  ]);
}

// A single continuous wall with real cutouts. Each sill, jamb and arch returns
// to a photograph-matched sash set behind the masonry plane.
function registeredFront(B, f, key, w, h) {
  const wallAt = (x) => (key === 'delphic' && Math.abs(x) > w * 0.198 ? 0.79 : 0.42);
  const open = registers[key].map((s) => ({
    ...s,
    l: (s.x - s.width / 2 - 0.5) * w,
    r: (s.x + s.width / 2 - 0.5) * w,
    b: (1 - s.bottom) * h,
    t: (1 - s.top) * h
  }));
  const unique = (values) => [...new Set(values)].sort((a, b) => a - b);
  const seams = key === 'delphic' ? [-0.198 * w, 0.198 * w] : [];
  const xs = unique([-w / 2, w / 2, ...seams, ...open.flatMap((o) => [o.l, o.r])]),
    ys = unique([0, h, ...open.flatMap((o) => [o.b, o.t])]);
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < ys.length; j++) {
      const l = xs[i - 1],
        r = xs[i],
        b = ys[j - 1],
        t = ys[j],
        x = (l + r) / 2,
        y = (b + t) / 2;
      if (!open.some((o) => o.l < x && x < o.r && o.b < y && y < o.t))
        rectPhoto(B, f, key, w, h, l, r, b, t, wallAt(x));
    }
  rim(
    B,
    f,
    [
      [-w / 2, 0],
      [w / 2, 0],
      [w / 2, h],
      [-w / 2, h]
    ],
    wallAt(w / 2),
    0.015,
    key === 'fox' ? white : key === 'bee' ? 0x834448 : redBrick
  );
  for (const o of open) {
    const { l, r, b, t, tint } = o,
      mid = (l + r) / 2,
      ww = r - l,
      hh = t - b,
      base = wallAt(mid),
      depth = base - (o.entry ? 0.372 : o.store ? 0.311 : 0.257);
    const arch = o.arch ? Math.min(hh * 0.46, hh * o.arch) : 0,
      spring = t - arch;
    const outline = [
      [l, b],
      [r, b],
      [r, spring]
    ];
    if (arch) {
      for (let i = 1; i <= 18; i++) {
        const angle = (Math.PI * i) / 18;
        outline.push([mid + (ww / 2) * Math.cos(angle), spring + arch * Math.sin(angle)]);
      }
      for (let i = 2; i < outline.length - 1; i++) {
        const a = outline[i],
          e = outline[i + 1];
        photoQuad(B, f, key, w, h, [
          [a[0], a[1], base],
          [a[0], t, base],
          [e[0], t, base],
          [e[0], e[1], base]
        ]);
      }
      trimArch(B, f, mid, spring, ww / 2, arch, 0.09, base + 0.067, depth, tint);
    } else outline.push([l, t]);
    rim(B, f, outline, base, depth, o.entry ? 0x746a59 : tint);
    const center = [mid, (b + spring) * 0.5, depth];
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i],
        e = outline[(i + 1) % outline.length];
      photoTri(B, f, key, w, h, [center, [...a, depth], [...e, depth]]);
    }
    if (!o.entry) box(B, f, mid, b - 0.07, base + 0.035, ww + 0.15, 0.096, 0.27, tint);
    for (const s of [-1, 1]) box(B, f, mid + s * (ww / 2 + 0.025), b, base - 0.005, 0.046, spring - b, 0.1, tint);
    if (o.keys)
      for (const s of [-1, 0, 1]) {
        const x = mid + ww * 0.47 * s;
        beam(B, f, [x, t], [x + s * 0.1, t + 0.26], 0.12, base + 0.108, 0.17, white);
      }
    if (o.shutters)
      for (const s of [-1, 1]) {
        const sw = ww * (key === 'hasty' ? 0.43 : 0.4),
          x = mid + s * (ww / 2 + sw / 2 + 0.06),
          color = key === 'bee' ? 0xd5ccba : 0x3f423b;
        // Each shutter carries its own photo sample and solid louver edges.
        rectPhoto(B, f, key, w, h, x - sw / 2, x + sw / 2, b, t, base + 0.088);
        rim(
          B,
          f,
          [
            [x - sw / 2, b],
            [x + sw / 2, b],
            [x + sw / 2, t],
            [x - sw / 2, t]
          ],
          base + 0.088,
          base,
          color
        );
        for (const xx of [x - sw / 2, x + sw / 2]) box(B, f, xx, b, base + 0.094, 0.038, hh, 0.06, color);
        for (let y = b + 0.14; y < t - 0.1; y += 0.145) box(B, f, x, y, base + 0.105, sw - 0.045, 0.022, 0.046, color);
      }
  }
}

function curvedHood(B, f, u, bottom, width, rise, near, back, color) {
  const r = width / 2,
    spring = bottom + 0.12;
  for (let i = 0; i < 18; i++) {
    const a = (Math.PI * i) / 18,
      b = (Math.PI * (i + 1)) / 18;
    const pa = [u + r * Math.cos(a), spring + rise * Math.sin(a)],
      pb = [u + r * Math.cos(b), spring + rise * Math.sin(b)];
    B.tri('solid', color, [f.at(u, spring, near), f.at(...pa, near), f.at(...pb, near)]);
    B.quad('solid', color, f.at(...pa, near), f.at(...pa, back), f.at(...pb, back), f.at(...pb, near));
  }
  trimArch(B, f, u, spring, r, rise, 0.1, near + 0.055, back, color);
  box(B, f, u, bottom - 0.03, (near + back) / 2, width + 0.22, 0.18, near - back + 0.12, color);
}
function crestedDoor(B, f, u, top, width, side) {
  const radius = width * 0.53;
  // The Phoenix doorway has a split, scroll-shaped crest and central dark cartouche.
  for (const s of [-1, 1]) {
    const a = u + s * radius * 0.87,
      b = u + s * 0.25;
    beam(B, f, [a, top], [b, top + 0.35], 0.13, 0.75, 0.29, white);
    trimArch(B, f, b, top + 0.33, 0.19, 0.16, 0.1, 0.84, 0.52, white);
  }
  box(B, f, u, top + 0.01, 0.59, 0.24, 0.42, 0.3, side);
}
function panelOnRail(B, f, key, w, h, l, r, b, t, dl, dr) {
  photoQuad(B, f, key, w, h, [
    [l, b, dl],
    [r, b, dr],
    [r, t, dr],
    [l, t, dl]
  ]);
}
function fitSab(B, f, w, h) {
  const xs = [-0.366, -0.269, 0.008, 0.102].map((x) => x * w),
    ds = [0.44, 1.12, 1.12, 0.44];
  for (let j = 0; j < 3; j++) {
    const x1 = xs[j],
      x2 = xs[j + 1],
      d1 = ds[j],
      d2 = ds[j + 1];
    for (const [low, top] of [
      [0.13, 3.98],
      [4.17, 7.9]
    ])
      panelOnRail(B, f, 'sab', w, h, x1, x2, low, top, d1, d2);
    for (const y of [0.18, 3.96, 4.08, 7.87]) {
      const below = y === 0.18 ? 0.12 : 0.17;
      B.quad(
        'solid',
        darkWood,
        f.at(x1, y - below, d1 + 0.09),
        f.at(x2, y - below, d2 + 0.09),
        f.at(x2, y, d2 + 0.17),
        f.at(x1, y, d1 + 0.17)
      );
      B.quad(
        'solid',
        darkWood,
        f.at(x1, y, d1 + 0.17),
        f.at(x2, y, d2 + 0.17),
        f.at(x2, y + 0.09, d2),
        f.at(x1, y + 0.09, d1)
      );
    }
  }
  for (let i = 0; i < xs.length; i++) box(B, f, xs[i], 0.23, ds[i] + 0.035, 0.1, 7.59, 0.11, darkWood);
  for (const u of [-w * 0.217, w * 0.25]) {
    const y = h - 0.08;
    box(B, f, u, y + 0.15, -0.04, 0.92, 1.64, 0.44, darkWood);
    for (const s of [-1, 1]) box(B, f, u + s * 0.475, y + 0.1, 0.22, 0.1, 1.73, 0.48, darkWood);
    for (const s of [-1, 1]) beam(B, f, [u + s * 0.66, y + 1.8], [u, y + 2.14], 0.16, 0.31, 0.68, darkWood);
    box(B, f, u, y + 0.13, 0.26, 1.11, 0.13, 0.46, darkWood);
  }
  for (const u of [w * 0.163, w * 0.415]) railLine(B, f, [u, 0.43], [u, 1.44], 0.21, 0.75);
}
function addFly(B, f) {
  const low = 0.65,
    deep = -2.28,
    high = 6.72;
  B.panel(f, 'fly-door-wall', 0, low, deep, 2.65, 5.89);
  for (const side of [-1, 1]) {
    B.panel(f, 'club-brick', side * 2.01, low, deep, 1.38, high - low, 0xd4b6a5, [2, 8.75]);
    box(B, f, side * 1.37, low, deep + 0.03, 0.14, 5.9, 0.15, white);
    box(B, f, side * 2.7, 6.49, -0.85, 0.28, 0.32, 3.06, white);
    railLine(B, f, [side * 2.66, -1.85], [side * 2.66, 0.5], low, 0.87);
    railLine(B, f, [side * 2.6, 0.58], [side * 1.43, 0.58], low, 0.87);
    box(B, f, side * 2.54, 0.07, -0.79, 0.24, 0.51, 2.8, white);
    for (const x of [side * 0.92, side * 2.39]) {
      for (const y of [low + 0.03, low + 0.12, high - 0.51, high - 0.33])
        box(B, f, x, y, 0.54, 0.66, 0.06, 0.66, white);
    }
  }
  box(B, f, 0, 0.04, -0.83, 5.42, low - 0.03, 2.94, stone);
  box(B, f, 0, high - 0.19, -0.8, 5.52, 0.21, 3.03, white);
  for (const sign of [-1, 1]) {
    for (let x = 0.48; x < 3.2; x += 0.31)
      box(B, f, sign * x, 7.95 - Math.abs(x) * 0.37, 0.75, 0.099, 0.105, 0.14, stone);
  }
}
function addOwl(B, f, w, h) {
  const cornice = [
    [-0.107 * w, 4.34],
    [-0.107 * w, 8.7],
    [0.108 * w, 8.7],
    [0.108 * w, 4.34]
  ];
  const face = 0.75;
  photoQuad(
    B,
    f,
    'owl',
    w,
    h,
    cornice.map(([x, y]) => [x, y, face])
  );
  rim(B, f, cornice, face, 0.42, white);
  trimArch(B, f, 0.025 * w, 7.4, 0.78, 0.8, 0.15, 0.87, 0.55, white);
  for (const x of [-0.057 * w, 0.08 * w]) box(B, f, x, 5.34, 0.86, 0.14, 2.37, 0.17, white);
  box(B, f, 0.013 * w, 5.36, 0.85, 3.4, 0.15, 0.31, white);
  for (const x of [-0.159, -0.12, 0.105, 0.146])
    for (let y = 0.42; y < h - 0.6; y += 0.59) box(B, f, x * w, y, 0.46, 0.35, 0.17, 0.18, redBrick);
  // Recessed light-painted doorway behind the paired shafts. The full facade
  // photograph sees two of the columns diagonally across this area.
  box(B, f, -0.09, 0.17, 0.49, 4.78, 4.03, 0.16, 0xc5c0b0);
  box(B, f, -0.09, 0.27, 0.594, 1.96, 3.28, 0.1, 0x999d96);
  for (const s of [-1, 1]) {
    box(B, f, -0.09 + s * 1.05, 0.26, 0.65, 0.15, 3.43, 0.18, white);
    for (const y of [0.49, 1.87]) box(B, f, -0.09 + s * 0.46, y, 0.663, 0.67, 1.1, 0.037, 0x96998e);
  }
  box(B, f, -0.09, 3.62, 0.69, 2.29, 0.14, 0.25, white);
  box(B, f, -0.15, 4.14, 0.66, 5.18, 0.2, 1.08, white);
  for (const sign of [-1, 1])
    for (const u of [sign * 1.82, sign * 2.27]) {
      box(B, f, u, 0.22, 1.01, 0.68, 0.15, 0.68, white);
      box(B, f, u, 3.99, 1.01, 0.71, 0.14, 0.7, white);
    }
}
function addFox(B, f, w, h) {
  const door = 0.033 * w;
  for (const side of [-1, 1]) {
    const x = door + side * 0.95;
    box(B, f, x, 0.14, 0.51, 0.22, 3.56, 0.38, white);
    for (let i = 0; i < 3; i++) box(B, f, x + 0.065 * (i - 1), 0.42, 0.72, 0.018, 2.89, 0.042, muted);
    for (let y = 3.81; y < 4.16; y += 0.12) box(B, f, x, y, 0.53, 0.32, 0.067, 0.48, white);
  }
  for (const u of [-w * 0.49, w * 0.49])
    for (let y = 0.44; y < h - 0.65; y += 0.53) box(B, f, u, y, 0.39, 0.38, 0.5, 0.18, white);
}
function addDelphic(B, f, w, h) {
  for (const side of [-1, 1]) {
    const l = side < 0 ? -w / 2 : w * 0.198,
      r = side < 0 ? -w * 0.198 : w / 2;
    // The flanking masonry pavilions advance from the dressed-stone center.
    const edge = side < 0 ? r : l;
    B.quad('solid', redBrick, f.at(edge, 0, 0.42), f.at(edge, 0, 0.79), f.at(edge, h, 0.79), f.at(edge, h, 0.42));
    for (const y of [3.24, 4.45, 7.49]) box(B, f, (l + r) / 2, y, 0.79, r - l + 0.06, 0.12, 0.32, stone);
    for (const center of [(l + r) / 2]) {
      for (const [base, top] of [
        [1.52, 3.01],
        [4.97, 6.79]
      ]) {
        for (const s of [-1, 1]) box(B, f, center + s * 1.21, base, 0.85, 0.08, top - base, 0.22, stone);
        box(B, f, center, base - 0.07, 0.89, 2.62, 0.12, 0.37, stone);
      }
    }
    for (const y of [4.28, 4.5]) box(B, f, side * 2.6, y, 1.1, 1.12, 0.095, 0.51, stone);
    railLine(B, f, [side * 3.18, 0.38], [side * 3.18, 1.05], 4.2, 0.72);
  }
}
function addAd(B, f, w, h) {
  for (const u of [-0.466, -0.188, 0.18, 0.472])
    for (let y = 0.19; y < 5.78; y += 0.67) box(B, f, u * w, y, 0.505, 0.86, 0.53, 0.28, stone);
  const u = 0.016 * w;
  trimArch(B, f, u, 9.94, 1.08, 0.66, 0.18, 0.61, 0.21, stone);
  for (const s of [-1, 1]) {
    box(B, f, u + s * 1.77, 6.2, 0.63, 0.32, 2.9, 0.43, stone);
    for (let y = 6.19; y < 9.1; y += 0.58) box(B, f, u + s * 1.77, y, 0.66, 0.39, 0.15, 0.41, stone);
  }
  const p = f.at(-w / 2 - 0.09, 0, -14.9),
    side = elevationFrame(p[0], p[2], -f.nz, f.nx);
  for (const s of [-1, 1]) {
    box(B, side, s * 0.99, 0.1, 0.17, 0.24, 3.77, 0.39, stone);
    beam(B, side, [s * 1.36, 4.01], [0, 4.71], 0.17, 0.34, 0.56, stone);
  }
  box(B, side, 0, 3.79, 0.22, 2.66, 0.21, 0.6, stone);
}
function addPorcellian(B, f, w, h) {
  const door = 0.425 * w;
  curvedHood(B, f, door, 3.0, 1.76, 0.39, 0.64, 0.38, muted);
  // Boar-head keystone pictured above the separate club door, independent of the shop bay.
  B.panel(f, 'porcellian-keystone', door, 3.17, 0.77, 0.57, 0.45);
  for (const s of [-1, 1]) box(B, f, door + s * 0.77, 0.07, 0.51, 0.21, 2.99, 0.3, stone);
  for (const u of [-0.46, -0.24, -0.02, 0.203, 0.286]) box(B, f, u * w, 0.17, 0.51, 0.13, 3.74, 0.36, stone);
  for (const frac of [-0.397, -0.242, -0.087, 0.068, 0.221])
    for (const y of [h * 0.39, h * 0.691]) box(B, f, frac * w, y - 0.1, 0.48, 1.37, 0.12, 0.29, muted);
  for (const x of [-0.493, 0.493]) box(B, f, x * w, 4.7, 0.45, 0.11, 8.6, 0.17, 0x6d584c);
}
function addPhoenix(B, f, w, h) {
  const door = -0.353 * w;
  crestedDoor(B, f, door, 4.02, 2.77, darkWood);
  for (const frac of [-0.12, 0.108, 0.343]) {
    const x = frac * w;
    for (const s of [-1, 1]) {
      railLine(B, f, [x + s * 0.99, 0.43], [x + s * 0.99, 0.91], 4.5, 0.54);
      beam(B, f, [x + s * 0.78, 3.95], [x + s * 0.78, 4.37], 0.08, 0.57, 0.42, bronze);
    }
    for (let i = -4; i <= 4; i++) box(B, f, x + i * 0.2, 4.53, 0.89, 0.037, 0.54, 0.055, bronze);
  }
  for (const s of [-1, 1]) {
    const x = 0.45 * w * s;
    box(B, f, x, h + 0.29, -2.12, 0.82, 2.8, 1.18, redBrick);
    box(B, f, x, h + 3.04, -2.12, 0.95, 0.18, 1.3, redBrick);
  }
}
function addSpee(B, f, w, h) {
  const c1 = -0.127 * w,
    c2 = 0.084 * w;
  for (const x of [c1, c2])
    for (const s of [-1, 1]) {
      box(B, f, x + s * 0.64, 0.43, 0.55, 0.13, 2.52, 0.27, white);
      beam(B, f, [x + s * 0.91, 3.17], [x, 3.58], 0.14, 0.78, 0.38, white);
      box(B, f, x + s * 0.64, 2.97, 0.63, 0.245, 0.18, 0.33, white);
    }
  for (const x of [-0.32, -0.099, 0.125, 0.35]) {
    const u = x * w;
    trimArch(B, f, u, 5.57, 0.19, 0.19, 0.067, 0.52, 0.39, stone);
    trimArch(B, f, u, 5.57, 0.19, -0.19, 0.052, 0.52, 0.39, stone);
  }
  for (const x of [-0.42 * w, 0.42 * w]) railLine(B, f, [x, 0.34], [x, 1.43], 0.4, 0.72);
}
function awning(B, f, u, y, width, near, color) {
  const back = 0.44,
    rise = 0.52;
  B.quad(
    'solid',
    color,
    f.at(u - width / 2, y + rise, back),
    f.at(u + width / 2, y + rise, back),
    f.at(u + width / 2, y, near),
    f.at(u - width / 2, y, near)
  );
  for (const s of [-1, 1])
    B.tri('solid', color, [
      f.at(u + (s * width) / 2, y, near),
      f.at(u + (s * width) / 2, y, back),
      f.at(u + (s * width) / 2, y + rise, back)
    ]);
  box(B, f, u, y - 0.12, near, width, 0.15, 0.058, color);
}
function addHasty(B, f, w, h) {
  // The assessor mesh resolves five dormers and two chimney stacks. The
  // photographs establish slate cheeks and painted window fronts on the dormers.
  B.quad(
    'solid',
    0x6b6c70,
    f.at(-w / 2, 7.77, 0.08),
    f.at(w / 2, 7.77, 0.08),
    f.at(w / 2, 13.06, -4.56),
    f.at(-w / 2, 13.06, -4.56)
  );
  for (const [u, v] of [
    [-6.17, -0.64],
    [-3.15, -0.55],
    [-0.09, -0.54],
    [2.96, -0.57],
    [6.08, -0.68]
  ]) {
    const bottom = 8.69,
      eave = 10.69,
      peak = 11.1,
      back = -2.22,
      front = v + 0.11;
    B.panel(f, 'hasty-dormer', u, bottom, front, 1.26, eave - bottom);
    for (const side of [-1, 1]) {
      const x = u + side * 0.7;
      B.quad('solid', slate, f.at(x, bottom, front), f.at(x, eave, front), f.at(x, eave, back), f.at(x, 10.23, back));
      B.quad(
        'solid',
        0x6b6d72,
        f.at(x, eave, front + 0.09),
        f.at(x, eave, back),
        f.at(u, peak, back),
        f.at(u, peak, front + 0.09)
      );
      beam(B, f, [x, eave], [u, peak], 0.13, front + 0.16, 0.34, white);
      box(B, f, x, bottom, front + 0.04, 0.076, 2.02, 0.19, white);
    }
    B.tri('solid', white, [f.at(u - 0.71, eave, front), f.at(u + 0.71, eave, front), f.at(u, peak, front)]);
    box(B, f, u, bottom, front + 0.06, 1.46, 0.1, 0.25, white);
  }
  const x = -0.008 * w;
  curvedHood(B, f, x, 3.5, 2.42, 0.6, 0.89, 0.42, white);
  for (const sign of [-1, 1]) {
    box(B, f, x + sign * 0.81, 0.23, 0.48, 0.22, 3.24, 0.34, white);
    for (let i = -1; i <= 1; i++) box(B, f, x + sign * 0.81 + i * 0.052, 0.36, 0.66, 0.023, 2.85, 0.035, stone);
  }
  awning(B, f, 0.266 * w, 3.59, 2.68, 1.3, 0x7a353b);
  const p = f.at(w / 2, 0, -5.375),
    side = elevationFrame(p[0], p[2], f.nz, -f.nx);
  for (const x of [-2.84, 3.37]) awning(B, side, x, 3.03, 2.85, 1.0, 0x74353a);
  for (const x of [-2.84, 3.37]) box(B, side, x, 0.32, 0.33, 2.69, 0.16, 0.52, stone);
}
function addBee(B, f, w, h) {
  const door = -0.039 * w;
  for (const s of [-1, 1]) {
    const x = door + s * 0.79;
    box(B, f, x, 0.53, 0.49, 0.16, 2.02, 0.24, white);
    box(B, f, x, 2.52, 0.57, 0.24, 0.16, 0.32, white);
    railLine(B, f, [x, 0.46], [x, 1.4], 0.52, 0.79);
  }
  box(B, f, door, 2.66, 0.56, 2.17, 0.18, 0.56, white);
  for (const x of [-0.33 * w, 0.263 * w]) box(B, f, x, 2.56, 0.57, 1.6, 0.12, 0.51, white);
  for (const s of [-1, 1]) beam(B, f, [s * w * 0.513, h - 0.05], [0, h + 3.21], 0.19, 0.46, 0.38, white);
}
const details = {
  owl: addOwl,
  fox: addFox,
  delphic: addDelphic,
  ad: addAd,
  porcellian: addPorcellian,
  phoenix: addPhoenix,
  spee: addSpee,
  hasty: addHasty,
  bee: addBee,
  sab: fitSab
};
export function addClubRelief(THREE, parent) {
  const B = createElevationBatch(THREE, parent, crops, 'Documented clubhouse windows and projecting entrances');
  for (const {
    key,
    front: [x, z, nx, nz, w, h]
  } of clubhouses) {
    const f = elevationFrame(x, z, nx, nz);
    B.setHouse(key);
    if (key === 'fly') {
      addFly(B, f);
      continue;
    }
    registeredFront(B, f, key, w, h);
    details[key](B, f, w, h);
  }
  B.finish();
}
