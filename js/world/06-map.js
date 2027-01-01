/* 충돌 영역, 길, 땅 */

// 기본 도구
const paint = (w, h, f) => canvasTexture(canvas(w, h, f));
const world3d = scene,
  renderer = glRenderer,
  PI = Math.PI,
  vec3 = (x, y, z) => new T.Vector3(x, y, z),
  mixValue = lerp,
  smooth = t => t * t * (3 - 2 * t),
  toColor = c => new T.Color(c);
const rand = (a = 1, b = 0) => b + random() * (a - b),
  live = (a = 1, b = 0) => b + Math.random() * (a - b),
  pick = a => a[Math.floor(random() * a.length * 0.9999)];

// 향 세 자루가 꽂힌 자리와 기울기 [좌우, 앞뒤, 기울기]
const INCENSE = [
  [-0.035, 0.01, 0.1],
  [0, -0.02, 0],
  [0.035, 0.012, -0.1],
];
const orb = (color, size, opacity = 1, addv = true) => {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: haloT,
      color: toColor(color),
      transparent: true,
      opacity,
      depthWrite: false,
      fog: false,
      blending: addv ? T.AdditiveBlending : T.NormalBlending,
    })
  );
  s.scale.set(size, size, 1);
  world3d.add(s);
  return s;
};

const cloud = (list, size, color, o = {}) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(list.flat(), 3));
  const p = new T.Points(
    g,
    new T.PointsMaterial({
      map: haloT,
      size,
      color: toColor(color),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      ...o,
    })
  );
  p.frustumCulled = false;
  world3d.add(p);
  return p;
};

// 충돌과 길
const solids = [],
  WALL_X = 30.6,
  WALL_Z = 26.6;
const block = (x, z, r) =>
    solids.push({
      x,
      z,
      r,
    }),
  blockBox = (x, z, hw, hd, ry) =>
    solids.push({
      x,
      z,
      hw,
      hd,
      c: Math.cos(ry),
      s: Math.sin(ry),
    });
const hitBox = (o, x, z, pad) => {
  const dx = x - o.x,
    dz = z - o.z;
  if (o.r) return dx * dx + dz * dz < (o.r + pad) ** 2;
  return Math.abs(dx * o.c - dz * o.s) < o.hw + pad && Math.abs(dx * o.s + dz * o.c) < o.hd + pad;
};

const free = (x, z) =>
  Math.abs(x) < WALL_X - 0.9 && Math.abs(z) < WALL_Z - 0.9 && !solids.some(o => hitBox(o, x, z, 0.38));
const PATHS = [
  [
    [0, 25],
    [0, 14],
    [0, 3],
  ],
  [
    [-4, 1],
    [-9, -3],
    [-14, -7.4],
  ],
  [
    [4, 1],
    [9, -4],
    [14.5, -8],
  ],
  [
    [5, 3],
    [10, 7],
    [15, 9.6],
  ],
  [
    [-4, 4],
    [-7, 8],
    [-10, 11.4],
  ],
  [
    [0, -9],
    [0, -16],
  ],
];
const FIRE_Z = -4,
  CAMP_FIRE = [-9.6, 14],
  POND = [-21.6, 12.4],
  pondR = a => 7.1 + 0.5 * Math.sin(a * 3) + 0.3 * Math.sin(a * 5 + 1);

const distanceToPath = (x, z) => {
  let m = 1e9;
  for (const p of PATHS)
    for (let j = 1; j < p.length; j++) {
      const a = p[j - 1],
        b = p[j],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
      m = Math.min(m, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z));
    }
  return m;
};

const dirtAmount = (x, z) => {
  let k = 1 - smoothStep(1.1, 2.7, distanceToPath(x, z));
  k = Math.max(k, 1 - smoothStep(7.4, 10.6, Math.hypot(x, z + 3.6)));
  for (const [a, b, r] of [
    [-10, 13, 3.6],
    [15.5, -9.6, 4],
    [16, 9.6, 4],
    [-14.4, -8.6, 3.8],
  ])
    k = Math.max(k, 1 - smoothStep(r * 0.55, r * 1.2, Math.hypot(x - a, z - b)));
  return k;
};

const islandRadius = a =>
  ((Math.abs(Math.cos(a)) / 38) ** 5 + (Math.abs(Math.sin(a)) / 34) ** 5) ** -0.2 *
  (1 + 0.018 * Math.sin(a * 7) + 0.014 * Math.sin(a * 11 + 2));

// 땅: 흙과 풀을 섞는다
begin();
getMaterial('leaf').map = cellTex(true);
getMaterial('grass').map = cellTex(false);
getMaterial('needle').map = needleTex();
getMaterial('rings').map = ringTex();
{
  const st = 0.55,
    W = 80,
    D = 72,
    g = new T.PlaneGeometry(W, D, W / st, D / st);
  g.rotateX(-PI / 2);
  const p = g.attributes.position,
    idx = g.index.array,
    keep = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      r = Math.hypot(x, z),
      a = Math.atan2(z, x),
      m = islandRadius(a);
    if (r > m) {
      p.setX(i, Math.cos(a) * m);
      p.setZ(i, Math.sin(a) * m);
    }
    p.setY(i, 0.1 * (valueNoise(x * 0.3 + 60, z * 0.3 + 90, 512) - 0.5) * (1 - dirtAmount(x, z)));
  }
  for (let i = 0; i < idx.length; i += 3) {
    const q = [idx[i], idx[i + 1], idx[i + 2]],
      c = q.map(k => [p.getX(k), p.getZ(k)]),
      ar = (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[1][1] - c[0][1]) * (c[2][0] - c[0][0]);
    if (Math.abs(ar) > 1e-4) keep.push(...q);
  }
  g.setIndex(keep);
  g.computeVertexNormals();
  addShape('land', g, 0, 0, 0, {
    fix: q => {
      const C = q.attributes.color,
        P = q.attributes.position;
      for (let i = 0; i < C.count; i++) {
        const x = P.getX(i),
          z = P.getZ(i),
          k = 0.8 + 0.4 * valueNoise(x * 0.22 + 30, z * 0.22 + 30, 512);
        C.setXYZ(i, k, dirtAmount(x, z), 1);
      }
    },
  });
}

{
  /* 떠 있는 섬의 바위 밑동 */ const n = 128,
    m = 22,
    g = new T.PlaneGeometry(1, 1, n, m),
    p = g.attributes.position;
  for (let j = 0, i = 0; j <= m; j++)
    for (let k = 0; k <= n; k++, i++) {
      const a = (k / n) * PI * 2,
        v = j / m,
        w = 1.6 * (valueNoise(Math.cos(a) * 5 + 20, Math.sin(a) * 5 + v * 7 + 20, 512) - 0.5),
        r = islandRadius(a) * (1 - v ** 1.8) * (1 + (v ? 0.1 * w : 0)) + 0.1;
      p.setXYZ(i, Math.cos(a) * r, 0.02 - v * 19 - (v ? w * v * 5 : 0), Math.sin(a) * r);
    }
  g.computeVertexNormals();
  addShape('stone', g, 0, 0, 0, {
    c: '#8a7a78',
    dbl: 1,
  });
}

const slabGeometries = [0, 1, 2, 3, 4].map(() => {
  const g = new T.LatheGeometry(
      [
        [0, 0.085],
        [0.8, 0.085],
        [0.93, 0.065],
        [1, 0.02],
        [1, -0.05],
      ]
        .map(a => new T.Vector2(...a))
        .reverse(),
      16
    ),
    p = g.attributes.position,
    o = rand(40);
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      k = 0.8 + 0.42 * valueNoise(Math.cos(a) * 1.4 + o + 3, Math.sin(a) * 1.4 + o + 3, 256);
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
    p.setY(i, p.getY(i) + 0.015 * valueNoise(p.getX(i) * 3 + 9, p.getZ(i) * 3 + 9, 256));
  }
  g.computeVertexNormals();
  return g;
});
const GREY = ['#b8afa4', '#a59d95', '#c2b7a8', '#aca39b'],
  slabs = [],
  slabAt = (x, z, s, sy = 1) => {
    slabs.push([x, z, s * 0.93]);
    addShape('plaster', pick(slabGeometries), x, 0.02, z, {
      s: [s * rand(1.1, 0.85), sy, s * rand(1.05, 0.8)],
      ry: rand(6),
      c: pick(GREY),
    });
  };
for (const p of PATHS)
  for (let j = 1; j < p.length; j++) {
    const [a, b] = [p[j - 1], p[j]],
      d = Math.hypot(a[0] - b[0], a[1] - b[1]),
      n = Math.round(d / 1.02),
      nx = (b[1] - a[1]) / d,
      nz = -(b[0] - a[0]) / d;
    for (let i = 0; i < n; i++)
      for (const q of [-0.62, 0.62]) {
        const o = q + rand(0.16, -0.16),
          t = (i + (q > 0 ? 0.5 : 0)) / n;
        slabAt(mixValue(a[0], b[0], t) + nx * o, mixValue(a[1], b[1], t) + nz * o, 0.54);
      }
  }
for (let r = 0; r < 3; r++)
  for (let i = 0; i < 20 + r * 7; i++)
    if (rand() < 0.86) {
      const a = (i / (20 + r * 7)) * PI * 2 + rand(0.06, -0.06),
        q = 5.3 + r * 1.2;
      slabAt(Math.cos(a) * q, FIRE_Z + Math.sin(a) * q, 0.54);
    }
