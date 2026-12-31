/* 도형을 재질별로 모아 한 덩어리로 합치는 조립 도구.
   합칠 때 등불 밝기를 꼭짓점에 미리 계산해 두므로 등불을 늘려도 느려지지 않는다 */

// 조립
let LAMPS = [],
  currentMatrix = new T.Matrix4(),
  bucket = null,
  lamps = [],
  extras = [],
  buildGroup = null;

function placeAt(x, y, z, ry, fn, rx = 0, rz = 0, s = 1) {
  const o = currentMatrix;
  currentMatrix = o
    .clone()
    .multiply(
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')),
        new T.Vector3(s, s, s)
      )
    );
  fn();
  currentMatrix = o;
}

const tmpColor = new T.Color();

function addShape(mat, geo, x = 0, y = 0, z = 0, o = {}) {
  if (o.ember) mat = 'ember';
  const g = geo.index ? geo.clone() : geo.clone().setIndex([...Array(geo.attributes.position.count).keys()]);
  for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  if (o.s) g.scale(...(Array.isArray(o.s) ? o.s : [o.s, o.s, o.s]));
  const p = g.attributes.position,
    n = g.attributes.normal,
    N = p.count,
    sc = (materials[mat].o || {}).scale;
  if (sc && !o.uv) {
    g.computeBoundingBox();
    const b = g.boundingBox,
      dx = b.max.x - b.min.x,
      dy = b.max.y - b.min.y,
      dz = b.max.z - b.min.z,
      L = o.grain || (mat === 'wood' ? (dx > dy && dx >= dz ? 'x' : dz > dy && dz > dx ? 'z' : 'y') : 'y'),
      ox = random() * 7,
      oy = random() * 7,
      uv = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const X = p.getX(i),
        Y = p.getY(i),
        Z = p.getZ(i),
        ax = Math.abs(n.getX(i)),
        ay = Math.abs(n.getY(i)),
        az = Math.abs(n.getZ(i));
      let u, v;
      if (ax > ay && ax > az) {
        u = Z;
        v = Y;
        if (L === 'z') {
          u = Y;
          v = Z;
        }
      } else if (ay > az) {
        u = X;
        v = Z;
        if (L === 'x') {
          u = Z;
          v = X;
        }
      } else {
        u = X;
        v = Y;
        if (L === 'x') {
          u = Y;
          v = X;
        }
      }
      uv[i * 2] = u / sc + ox;
      uv[i * 2 + 1] = v / sc + oy;
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  } else if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(N * 2), 2));
  if (o.cell) {
    const [cx, cy, nx, ny] = o.cell,
      uv = g.attributes.uv;
    for (let i = 0; i < N; i++)
      uv.setXY(i, (cx + 0.03 + uv.getX(i) * 0.94) / nx, 1 - (cy + 1 - 0.03 - uv.getY(i) * 0.94) / ny);
  }
  tmpColor.set(o.c || '#fff');
  const k = o.k || 1,
    col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    col[i * 3] = tmpColor.r * k;
    col[i * 3 + 1] = tmpColor.g * k;
    col[i * 3 + 2] = tmpColor.b * k;
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  const m = currentMatrix
    .clone()
    .multiply(
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')),
        new T.Vector3(1, 1, 1)
      )
    );
  g.applyMatrix4(m);
  if (o.fix) o.fix(g);
  if (o.dbl) {
    const f = g.clone(),
      ix = f.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix[i];
      ix[i] = ix[i + 1];
      ix[i + 1] = t;
    }
    const nn = f.attributes.normal;
    for (let i = 0; i < nn.count; i++) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
    (bucket[mat] || (bucket[mat] = [])).push(f);
  }
  (bucket[mat + (o.ns ? '|' : '')] || (bucket[mat + (o.ns ? '|' : '')] = [])).push(g);
}

const segments = v => clamp(Math.ceil(v / 0.7), 1, 14);
const addBox = (m, w, h, d, x, y, z, o) =>
  addShape(m, new T.BoxGeometry(w, h, d, segments(w), segments(h), segments(d)), x, y, z, o);
const addRoundBox = (m, w, h, d, x, y, z, o = {}) =>
  addShape(m, new RoundedBoxGeometry(w, h, d, 2, o.r || Math.min(w, h, d) * 0.22), x, y, z, o);
const addCylinder = (m, a, b, h, x, y, z, o = {}) =>
  addShape(m, new T.CylinderGeometry(a, b, h, o.g || 14, segments(h), !!o.open), x, y, z, o);
const addSphere = (m, r, x, y, z, o = {}) =>
  addShape(m, new T.SphereGeometry(r, o.g || 16, o.g2 || 12), x, y, z, o);
const addLathe = (m, p, x, y, z, o = {}) =>
  addShape(
    m,
    new T.LatheGeometry(
      p.map(a => new T.Vector2(a[0], a[1])),
      o.g || 22
    ),
    x,
    y,
    z,
    o
  );
const worldPoint = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(currentMatrix);
const haloT = canvasTexture(
  canvas(128, 128, g => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.12, 'rgba(255,255,255,.5)');
    r.addColorStop(0.4, 'rgba(255,255,255,.13)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  })
);

function lamp(x, y, z, c = '#ffb45e', i = 1, r = 2.2, halo = 1, f = 0) {
  const p = worldPoint(x, y, z);
  lamps.push({
    p,
    c: new T.Color(c),
    i,
    r,
    f,
  });
  if (halo) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: haloT,
        color: c,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: T.AdditiveBlending,
        fog: false,
      })
    );
    s.scale.setScalar(2.1 * halo);
    s.position.copy(p);
    buildGroup.add(s);
  }
}

/* 한 지점이 등불들에게서 받는 빛. 점이 수십만 개라서, 가까운 등불만 골라 보도록 칸을 나눠 둔다 */
const LIGHT_CELL = 5;
let lightCells = null;
const NO_LAMPS = [];
function sortLamps() {
  lightCells = new Map();
  for (const l of lamps) {
    const reach = l.r * 6;
    l.reach2 = reach * reach;
    for (let x = Math.floor((l.p.x - reach) / LIGHT_CELL); x <= Math.floor((l.p.x + reach) / LIGHT_CELL); x++)
      for (let z = Math.floor((l.p.z - reach) / LIGHT_CELL); z <= Math.floor((l.p.z + reach) / LIGHT_CELL); z++) {
        const key = x * 1000 + z;
        lightCells.has(key) ? lightCells.get(key).push(l) : lightCells.set(key, [l]);
      }
  }
}
function lightAt(P, N, out, wrap = 0.3) {
  let r = 0,
    g = 0,
    b = 0,
    fire = 0;
  const close = lightCells.get(Math.floor(P.x / LIGHT_CELL) * 1000 + Math.floor(P.z / LIGHT_CELL)) || NO_LAMPS;
  for (let i = 0; i < close.length; i++) {
    const l = close[i];
    const dx = l.p.x - P.x,
      dy = l.p.y - P.y,
      dz = l.p.z - P.z,
      d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > l.reach2) continue;
    const d = Math.sqrt(d2);
    const facing = N ? ((N.x * dx + N.y * dy + N.z * dz) / (d + 0.001)) * (1 - wrap) + wrap : 1;
    if (facing <= 0) continue;
    let far = (d - l.r * 3.6) / (l.r * 2.4);
    far = far <= 0 ? 0 : far >= 1 ? 1 : far * far * (3 - 2 * far);
    const f = ((l.i * facing) / (1 + (d2 / (l.r * l.r)) * 2.2)) * (1 - far);
    if (l.f) fire += f;
    else {
      r += l.c.r * f;
      g += l.c.g * f;
      b += l.c.b * f;
    }
  }
  out.r = r;
  out.g = g;
  out.b = b;
  out.f = fire;
  return out;
}

function begin() {
  buildGroup = new T.Group();
  bucket = {};
  lamps = [];
  currentMatrix = new T.Matrix4();
}

function finish() {
  sortLamps();
  const P = new T.Vector3(),
    N = new T.Vector3(),
    C = new T.Color();
  for (const key in bucket) {
    const ns = key.endsWith('|'),
      k = ns ? key.slice(0, -1) : key,
      g = mergeGeometries(bucket[key]),
      n = g.attributes.position.count;
    if (k !== 'glow' && k !== 'ember') {
      const a = new Float32Array(n * 4),
        p = g.attributes.position,
        q = g.attributes.normal,
        wr = k === 'leaf' || k === 'grass' || k === 'needle' ? 0.6 : 0.22;
      for (let i = 0; i < n; i++) {
        P.fromBufferAttribute(p, i);
        N.fromBufferAttribute(q, i);
        lightAt(P, N, C, wr);
        a[i * 4] = C.r;
        a[i * 4 + 1] = C.g;
        a[i * 4 + 2] = C.b;
        a[i * 4 + 3] = C.f;
      }
      g.setAttribute('lit', new T.BufferAttribute(a, 4));
    }
    const m = new T.Mesh(g, materials[k].o ? getMaterial(k) : materials[k].m);
    m.castShadow = !ns && !['glow', 'ember', 'glass', 'land', 'water'].includes(k);
    m.receiveShadow = k !== 'glow';
    m.frustumCulled = false;
    if (k === 'glass') m.renderOrder = 3;
    buildGroup.add(m);
  }
  extras.forEach(f => f());
  extras = [];
  const g = buildGroup;
  LAMPS = lamps;
  scene.add(g);
  bucket = null;
  return g;
}

/* 글자 간판 */

function decal(c, w, h, x, y, z, o = {}) {
  const t = canvasTexture(c),
    m = new T.MeshStandardMaterial({
      map: t,
      roughness: o.rough ?? 0.7,
      transparent: !!o.tr,
      emissive: '#fff',
      emissiveMap: t,
      emissiveIntensity: o.e ?? 0.25,
      alphaTest: o.tr ? 0.02 : 0,
      side: o.side || T.FrontSide,
    }),
    q = new T.Mesh(new T.PlaneGeometry(w, h), m);
  q.matrixAutoUpdate = false;
  q.matrix
    .copy(currentMatrix)
    .multiply(
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')),
        new T.Vector3(1, 1, 1)
      )
    );
  q.matrixWorldNeedsUpdate = true;
  q.receiveShadow = true;
  if (o.lamp !== false && o.e === undefined) {
    const P = new T.Vector3().setFromMatrixPosition(q.matrix);
    extras.push(() => {
      const c = lightAt(P, null, new T.Color());
      m.emissive.setRGB(
        0.06 + Math.min(1, c.r) * 0.6,
        0.06 + Math.min(1, c.g) * 0.6,
        0.07 + Math.min(1, c.b) * 0.6
      );
      m.emissiveIntensity = 1;
    });
  }
  buildGroup.add(q);
  return q;
}

function fitText(g, t, x, y, w, size, font, wt = '') {
  let s = size;
  do {
    g.font = `${wt} ${s}px ${font}`;
    s -= 2;
  } while (g.measureText(t).width > w && s > 8);
  g.fillText(t, x, y);
}
