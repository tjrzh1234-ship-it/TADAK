/* 감정소각장 3D 마을. 좌표 단위는 미터: x 오른쪽, z 남쪽(대문 쪽), y 위.
   World.create()가 장면을 만들고, index.html의 본문 스크립트가 매 프레임 tick()을 부른다. */
const World = { create({canvas, art, calm, npcs, onTap}) {
const T = THREE, S = new T.Scene(), PI = Math.PI, coarse = matchMedia("(pointer: coarse)").matches;
let seed = 7; const R = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + (seed / 2147483647) * (a - b); }, rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
const lin = c => new T.Color(c).convertSRGBToLinear(), turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const V = (x, y, z) => new T.Vector3(x, y, z);

const gl = new T.WebGLRenderer({canvas, antialias: true, powerPreference: "high-performance"});
gl.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2)); gl.outputEncoding = T.sRGBEncoding;
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
const cam = new T.PerspectiveCamera(42, 1, .1, 420); S.fog = new T.Fog(lin("#59608f"), 42, 150);

/* ── 재질과 텍스처 ── */
const paint = (w, h, f, srgb = true) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; return t; };
const ramp = paint(64, 1, g => { const l = g.createLinearGradient(0, 0, 64, 0); [[0, 70], [.3, 78], [.4, 140], [.56, 150], [.66, 215], [.8, 224], [.9, 255], [1, 255]].forEach(([p, v]) => l.addColorStop(p, `rgb(${v},${v},${v})`)); g.fillStyle = l; g.fillRect(0, 0, 64, 1); }, false);
ramp.generateMipmaps = false; ramp.minFilter = ramp.magFilter = T.LinearFilter;
const toon = (o = {}) => new T.MeshToonMaterial({gradientMap: ramp, ...o});
const INK = lin("#2d1d22"), inkMat = new T.MeshBasicMaterial({color: INK, side: T.BackSide});
const dot = paint(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.35, "rgba(255,255,255,.42)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const orb = (color, size, opacity = 1, add = true) => { const s = new T.Sprite(new T.SpriteMaterial({map: dot, color: lin(color), transparent: true, opacity, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending})); s.scale.set(size, size, 1); S.add(s); return s; };
const cloud = (list, size, color, o = {}) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(list.flat(), 3)); const p = new T.Points(g, new T.PointsMaterial({map: dot, size, color: lin(color), transparent: true, depthWrite: false, blending: T.AdditiveBlending, ...o})); p.frustumCulled = false; S.add(p); return p; };

/* ── 정적인 물체는 전부 한 덩어리로 합친다 (그리기 호출 3번) ── */
const solid = {p: [], n: [], c: []}, lit = {p: [], n: [], c: []}, hull = {p: []};
let stack = [new T.Matrix4()];
const at = (x, y, z, ry, f, s = 1) => { const m = new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), V(s, s, s)); stack.unshift(stack[0].clone().multiply(m)); f(); stack.shift(); };
const prim = g => { const n = g.index ? g.toNonIndexed() : g, P = n.attributes.position.array, N = n.attributes.normal.array; let lo = 1e9, hi = -1e9; for (let i = 1; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); } return {P, N, lo, hi, sm: null}; };
const soften = q => { if (q.sm) return q.sm; const m = new Map(), {P, N} = q, key = i => Math.round(P[i] * 500) + "," + Math.round(P[i + 1] * 500) + "," + Math.round(P[i + 2] * 500), o = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { const k = key(i); let e = m.get(k); if (!e) m.set(k, e = [0, 0, 0]); e[0] += N[i]; e[1] += N[i + 1]; e[2] += N[i + 2]; } for (let i = 0; i < P.length; i += 3) { const e = m.get(key(i)), l = Math.hypot(...e) || 1; o[i] = e[0] / l; o[i + 1] = e[1] / l; o[i + 2] = e[2] / l; } return q.sm = o; };
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = V(0, 0, 0), _n = V(0, 0, 0), _nm = new T.Matrix3();
function add(q, color, x = 0, y = 0, z = 0, o = {}) {
  const {rx = 0, ry = 0, rz = 0, s = 1, line = .03, jit = .07, grad = .2, glow = false} = o, sc = Array.isArray(s) ? s : [s, s, s];
  _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, "YXZ")), _n.set(...sc)).premultiply(stack[0]); _nm.getNormalMatrix(_m);
  const B = glow ? lit : solid, fn = typeof color === "function", base = fn ? null : lin(color), k = 1 + R(jit, -jit), {P, N, lo, hi} = q, span = hi - lo || 1, sm = line ? soften(q) : null;
  for (let i = 0; i < P.length; i += 3) {
    _v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(_m); _n.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(_nm).normalize();
    B.p.push(_v.x, _v.y, _v.z); B.n.push(_n.x, _n.y, _n.z);
    const c = fn ? color(P[i], P[i + 1], P[i + 2]) : base, g = glow ? 1 : k * (1 - grad + grad * 1.35 * (P[i + 1] - lo) / span); B.c.push(c.r * g, c.g * g, c.b * g);
    if (line) { _n.set(sm[i], sm[i + 1], sm[i + 2]).applyMatrix3(_nm).normalize(); hull.p.push(_v.x + _n.x * line, _v.y + _n.y * line, _v.z + _n.z * line); }
  }
}
const grid = (nu, nv, f) => { const p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const memo = {}, once = (k, f) => memo[k] ??= prim(f());
const box = (w, h, d) => once(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d)), cyl = (a, b, h, n = 12) => once(`c${a},${b},${h},${n}`, () => new T.CylinderGeometry(a, b, h, n)), ball = (r, n = 12) => once(`s${r},${n}`, () => new T.SphereGeometry(r, n, Math.ceil(n * .7)));
const lathe = (pts, n = 24) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n), tube = (pts, r, n = 10, m = 7) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), n, r, m);
const rough = (n, a) => { const g = new T.SphereGeometry(1, n, Math.ceil(n * .7)), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + a * (Math.sin(x * 4.1 + a * 90) * Math.cos(z * 3.7) + .6 * Math.sin(y * 5.3 + x * 2)); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return prim(g); };
const PUFF = [rough(14, .07), rough(14, .1), rough(14, .13)], ROCK = [rough(8, .16), rough(8, .22)], STONE = rough(7, .1), pick = a => a[Math.floor(R(a.length * .9999))];

/* ── 충돌 ── */
const solids = [], tall = [], WX = 30.6, WZ = 26.6;
const block = (x, z, r) => solids.push({x, z, r}), blockBox = (x, z, hw, hd, ry) => solids.push({x, z, hw, hd, c: Math.cos(ry), s: Math.sin(ry)});
const inside = (o, x, z, pad) => { const dx = x - o.x, dz = z - o.z; if (o.r) return dx * dx + dz * dz < (o.r + pad) ** 2; return Math.abs(dx * o.c - dz * o.s) < o.hw + pad && Math.abs(dx * o.s + dz * o.c) < o.hd + pad; };
const free = (x, z) => Math.abs(x) < WX - .9 && Math.abs(z) < WZ - .9 && !solids.some(o => inside(o, x, z, .38));

/* ── 땅 ── */
const PATHS = [[[0, 25], [0, 14], [0, 3]], [[-4, 1], [-9, -3], [-14, -7.4]], [[4, 1], [9, -4], [14.5, -8]], [[5, 3], [10, 7], [15, 9.6]], [[-4, 4], [-7, 8], [-10, 11.4]], [[0, -9], [0, -16]]];
const rad = a => ((Math.abs(Math.cos(a)) / 38) ** 5 + (Math.abs(Math.sin(a)) / 34) ** 5) ** -.2 * (1 + .018 * Math.sin(a * 7) + .014 * Math.sin(a * 11 + 2));
const SPAN = 84, groundTex = paint(2048, 2048, (g, w) => {
  const k = w / SPAN, X = v => (v + SPAN / 2) * k; g.fillStyle = "#66803f"; g.fillRect(0, 0, w, w);
  const blot = (x, y, r, c, a) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, c); l.addColorStop(1, c + "00"); g.globalAlpha = a; g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
  for (let i = 0; i < 900; i++) blot(R(w), R(w), R(120, 30), pick(["#7d9648", "#506b38", "#8a9a4c", "#48633a", "#6f8b45"]), R(.5, .2));
  const dirt = (x, z, r) => { for (let i = 0; i < 7; i++) blot(X(x + R(r, -r) * .5), X(z + R(r, -r) * .5), r * k * R(1, .6), pick(["#a98e6e", "#b89d7a", "#96795c"]), .6); };
  for (const p of PATHS) for (let j = 1; j < p.length; j++) { const [a, b] = [p[j - 1], p[j]], n = Math.hypot(a[0] - b[0], a[1] - b[1]) / .5; for (let i = 0; i <= n; i++) dirt(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n), 1.7); }
  for (let i = 0; i < 260; i++) { const a = R(PI * 2), r = Math.sqrt(R()) * 8; dirt(Math.cos(a) * r, -3 + Math.sin(a) * r, 1.8); }
  for (const [x, z, r] of [[-10, 13, 3.4], [15.5, -9, 3], [16, 10, 3], [-14, -8, 3]]) for (let i = 0; i < 30; i++) dirt(x + R(r, -r) * .7, z + R(r, -r) * .7, 1.5);
  g.lineWidth = 1; for (let i = 0; i < 5200; i++) { const x = R(w), y = R(w); g.strokeStyle = pick(["#54703a66", "#8fa75766", "#46603566"]); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(3, -3), y - R(8, 3)); g.stroke(); }
  for (let i = 0; i < 2600; i++) { const a = R(PI * 2), r = Math.sqrt(R()) * 8.6; g.fillStyle = pick(["#cdb795", "#8b7660", "#b9a68c", "#746457"]); g.beginPath(); g.ellipse(X(Math.cos(a) * r), X(-3 + Math.sin(a) * r), R(3.4, 1.4), R(2.4, 1), 0, 0, 7); g.fill(); }
});
groundTex.anisotropy = gl.capabilities.getMaxAnisotropy();
{ const g = grid(96, 6, (u, v) => { const a = u * PI * 2, r = v * rad(a); return [Math.cos(a) * r, 0, Math.sin(a) * r]; }), p = g.attributes.position, uv = [];
  for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / SPAN + .5, .5 - p.getZ(i) / SPAN); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const nn = new Float32Array(p.count * 3); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute("normal", new T.BufferAttribute(nn, 3));
  const m = new T.Mesh(g, toon({map: groundTex, side: T.DoubleSide})); m.receiveShadow = true; S.add(m); }
{ const strata = ["#7c9148", "#5d6f39", "#7a5744", "#6b4a3c", "#5c4038", "#7d5b49", "#4d3633", "#3f2d30"].map(lin);
  const under = prim(grid(96, 14, (u, v) => { const a = u * PI * 2, w = Math.sin(a * 9) * .5 + Math.sin(a * 17 + 1) * .3, r = rad(a) * (1 - v ** 1.7) * (1 + (v > .1 ? .025 * w : 0)) + .15; return [Math.cos(a) * r, .04 - v * 17 - (v > .1 ? w * v * 1.6 : 0), Math.sin(a) * r]; }));
  add(under, (x, y) => strata[clamp(Math.floor(-y * .75 + .3), 0, 7)], 0, 0, 0, {line: 0, grad: 0});
  for (let i = 0; i < 90; i++) { const a = R(PI * 2), r = rad(a); add(pick(ROCK), pick(["#8d8580", "#756c69", "#9a8f86"]), Math.cos(a) * r * .985, R(-.6, -4), Math.sin(a) * r * .985, {s: [R(.8, .3), R(.6, .25), R(.8, .3)], ry: R(6)}); } }

/* 디딤돌 */
const slab = Array.from({length: 5}, () => { const n = 9, k = Array.from({length: n}, () => R(1.08, .82)), g = new T.CylinderGeometry(1, 1.05, .12, n), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), j = ((Math.round(a / (PI * 2) * n) % n) + n) % n; p.setX(i, p.getX(i) * k[j]); p.setZ(i, p.getZ(i) * k[j]); } g.computeVertexNormals(); return prim(g); });
const GREY = ["#a39a90", "#8f8984", "#b0a698", "#99918a"];
for (const p of PATHS) for (let j = 1; j < p.length; j++) { const [a, b] = [p[j - 1], p[j]], d = Math.hypot(a[0] - b[0], a[1] - b[1]), n = Math.round(d / 1.05), nx = (b[1] - a[1]) / d, nz = -(b[0] - a[0]) / d; for (let i = 0; i < n; i++) for (const q of [-.62, .62]) { const o = q + R(.14, -.14), t = (i + (q > 0 ? .5 : 0)) / n; add(pick(slab), pick(GREY), mix(a[0], b[0], t) + nx * o, .03, mix(a[1], b[1], t) + nz * o, {s: [R(.56, .42), 1, R(.52, .4)], ry: R(6), line: .022}); } }
for (let r = 0; r < 2; r++) for (let i = 0; i < 22 + r * 8; i++) { const a = i / (22 + r * 8) * PI * 2, q = 4.4 + r * 1.25; add(pick(slab), pick(GREY), Math.cos(a) * q, .03, -4 + Math.sin(a) * q, {s: [.54, 1, .5], ry: -a, line: .022}); }
for (let i = 0; i < 5; i++) add(box(2.6, .14, .46), pick(["#9a6b45", "#8a5c3a", "#a87750"]), 0, .07, 3.4 + i * .72, {ry: R(.05, -.05)});

/* ── 기와지붕 ── */
const TILE = ["#4b5478", "#434c6e", "#525c82", "#474f73"];
function rib(f, r = .1, n = 6) { return prim(grid(4, n, (u, v) => { const [x, y, z, ax = 1, az = 0] = f(v), a = u * PI; return [x + Math.cos(a) * r * ax, y + Math.sin(a) * r * 1.15, z + Math.cos(a) * r * az]; })); }
function gable(W, D, h, lift = .5) {
  const y = (x, t) => h * (1 - t) ** 1.55 + lift * Math.abs(x / W) ** 3 * (.45 + .55 * t);
  for (const q of [1, -1]) {
    add(prim(grid(14, 7, (u, v) => { const x = (u * 2 - 1) * W; return [x, y(x, v), q * v * D]; })), "#39415f", 0, 0, 0, {line: 0, grad: .1});
    add(prim(grid(14, 7, (u, v) => { const x = (u * 2 - 1) * W * .985; return [x, y(x, v) - .2, q * v * D * .97]; })), "#6d4632", 0, 0, 0, {line: 0});
    const n = Math.round(W * 2 / .36); for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * W; add(rib(t => [x, y(x, t) + .02, q * t * (D + .06)]), pick(TILE), 0, 0, 0, {line: 0, grad: .1}); add(cyl(.12, .12, .07, 10), "#606b93", x, y(x, 1) + .02, q * (D + .08), {rx: PI / 2, line: .02}); }
    for (let i = 0; i <= n; i += 2) { const x = (i / n * 2 - 1) * W * .96; add(box(.13, .13, D * .5), "#80533a", x, y(x, 1) - .22, q * D * .74, {rx: q * .3, line: 0}); }
  }
  const ridge = k => prim(tube(Array.from({length: 9}, (_, i) => { const x = (i / 4 - 1) * W * 1.01; return [x, y(x, 0) + k, 0]; }), k > .2 ? .13 : .19, 16, 8)); add(ridge(.1), "#5a648c", 0, 0, 0); add(ridge(.32), "#4b5478", 0, 0, 0);
  for (const q of [1, -1]) { add(ball(.24), "#5f6a95", q * W * 1.01, y(W, 0) + .3, 0, {s: [.8, 1.25, .9]}); add(prim(new T.ShapeGeometry(new T.Shape([[-D * .72, 0], [0, h * .92], [D * .72, 0]].map(p => new T.Vector2(...p))))), "#d8c4a4", q * W * .82, -.02, 0, {ry: PI / 2, line: 0}); }
}
function hip(D, h, lift = .5) {
  for (let k = 0; k < 4; k++) at(0, 0, 0, k * PI / 2, () => {
    const y = (x, t) => h * (1 - t) ** 1.5 + lift * Math.abs(x / D) ** 4;
    add(prim(grid(12, 7, (u, v) => { const x = (u * 2 - 1) * v * D; return [x, y(x, v), v * D]; })), "#39415f", 0, 0, 0, {line: 0, grad: .1});
    add(prim(grid(12, 7, (u, v) => { const x = (u * 2 - 1) * v * D * .97; return [x, y(x, v) - .2, v * D * .97]; })), "#6d4632", 0, 0, 0, {line: 0});
    const n = Math.round(D * 2 / .36); for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * D, t0 = Math.abs(x) / D; if (t0 < .985) add(rib(v => { const t = mix(t0, 1, v); return [x, y(x, t) + .02, t * (D + .06)]; }), pick(TILE), 0, 0, 0, {line: 0, grad: .1}); add(cyl(.12, .12, .07, 10), "#606b93", x, y(x, 1) + .02, D + .08, {rx: PI / 2, line: .02}); }
    add(prim(tube(Array.from({length: 7}, (_, i) => { const t = i / 6; return [t * D, h * (1 - t) ** 1.5 + lift * t ** 4 + .1, t * D]; }), .15, 12, 7)), "#5a648c");
  });
  add(ball(.34), "#5f6a95", 0, h + .3, 0, {s: [1, 1.3, 1]}); add(ball(.16), "#d9a24f", 0, h + .82, 0);
}

/* ── 돌담 ── */
const capRib = prim(grid(4, 2, (u, v) => { const a = u * PI; return [Math.cos(a) * .1, 2.86 - v * .5 + Math.sin(a) * .11, v * .82]; }));
function wall(len) {
  add(box(1, 2.3, .7), "#d5c0a0", 0, 1.15, 0, {s: [len, 1, 1], grad: .35}); add(box(1, .5, .9), "#8b827c", 0, .22, 0, {s: [len, 1, 1]});
  for (const q of [1, -1]) { add(box(1, .08, .95), "#39415f", 0, 2.6, q * .4, {s: [len, 1, 1], rx: q * .55, line: .02}); for (let x = -len / 2 + .18; x < len / 2; x += .36) add(capRib, pick(TILE), x, 0, 0, {ry: q > 0 ? 0 : PI, line: 0, grad: .1}); }
  add(cyl(.15, .15, 1, 8), "#5a648c", 0, 2.96, 0, {rz: PI / 2, s: [1, len, 1]});
  for (const q of [1, -1]) for (let r = 0; r < 3; r++) for (let x = -len / 2 + .5; x < len / 2 - .3; x += R(1.1, .7)) if (R() < .86) add(STONE, pick(["#9c948d", "#847d7a", "#aea397", "#8f8681"]), x, .66 + r * .56 + R(.08, -.08), q * .35, {s: [R(.4, .26), R(.25, .18), .09], rz: R(.2, -.2), line: .02});
}
for (const [x, z, l, ry] of [[-17.2, 26.6, 26.6, 0], [17.2, 26.6, 26.6, 0], [0, -26.6, 61, 0], [-30.6, 0, 53, PI / 2], [30.6, 0, 53, PI / 2]]) at(x, 0, z, ry, () => wall(l));
for (const x of [-30.6, 30.6]) for (const z of [-26.6, 26.6]) at(x, 0, z, 0, () => { add(box(1.3, 2.9, 1.3), "#a1978d", 0, 1.45, 0); at(0, 2.9, 0, 0, () => hip(1.15, .8, .2)); });

/* ── 등불 ── */
const glowS = [], glowL = [], lanternBody = prim(lathe([[0, -.42], [.17, -.4], [.3, -.24], [.34, 0], [.3, .24], [.17, .4], [0, .42]], 14));
function lantern(x, y, z, s = 1, c = "#ffdf9e") { add(lanternBody, c, x, y, z, {s, glow: true, line: .03}); for (const q of [-.2, 0, .2]) add(cyl(1, 1, .025, 14), "#c98a4a", x, y + q * s, z, {s: [(.355 - Math.abs(q) * .16) * s, s, (.355 - Math.abs(q) * .16) * s], line: 0}); add(cyl(.19, .19, .09), "#5a3528", x, y + .43 * s, z, {s}); add(cyl(.19, .19, .09), "#5a3528", x, y - .43 * s, z, {s}); add(cyl(.03, .05, .32, 6), "#c4482f", x, y - .64 * s, z, {s, line: 0}); const w = V(x, y, z).applyMatrix4(stack[0]); glowL.push([w.x, w.y, w.z]); }
const bulb = (x, y, z) => { add(ball(.085, 7), "#ffe6b0", x, y, z, {glow: true, line: 0}); glowS.push([x, y, z]); };
function wire(a, b, sag = .9) { const n = Math.max(4, Math.round(a.distanceTo(b) / .85)), p = t => [mix(a.x, b.x, t), mix(a.y, b.y, t) - sag * 4 * t * (1 - t), mix(a.z, b.z, t)]; add(prim(tube(Array.from({length: 7}, (_, i) => p(i / 6)), .018, 12, 4)), "#3b2a28", 0, 0, 0, {line: 0}); for (let i = 1; i < n; i++) { const q = p(i / n); bulb(q[0], q[1] - .09, q[2]); } }
const pole = (x, z, h = 4.6) => { add(cyl(.12, .15, h, 8), "#7d5238", x, h / 2, z); add(cyl(.18, .18, .16, 8), "#5f3c2b", x, h, z); block(x, z, .2); };
for (const z of [22, 16.6, 11.2]) for (const q of [-1, 1]) { pole(q * 2.9, z, 3.5); add(box(.9, .09, .09), "#6b432f", q * 2.55, 3.3, z); lantern(q * 2.2, 2.75, z, .8); }
{ const ring = [[-5.2, 7], [-10.3, 1.5], [-10.6, -6.5], [-6, -13], [6, -13], [10.6, -6.5], [10.3, 1.5], [5.2, 7]]; ring.forEach(([x, z]) => pole(x, z)); for (let i = 0; i < 8; i++) { const a = ring[i], b = ring[(i + 1) % 8]; if (i === 7) continue; wire(V(a[0], 4.5, a[1]), V(b[0], 4.5, b[1])); } wire(V(-5.2, 4.5, 7), V(-2.9, 3.4, 11.2), .3); wire(V(5.2, 4.5, 7), V(2.9, 3.4, 11.2), .3); }

/* ── 한가운데 모닥불 ── */
const KZ = -4;
for (let i = 0; i < 17; i++) { const a = i / 17 * PI * 2; add(pick(ROCK), pick(GREY), Math.cos(a) * 1.75, .16, KZ + Math.sin(a) * 1.75, {s: [R(.46, .36), R(.4, .3), R(.44, .34)], ry: R(6), line: .035}); }
add(cyl(1.5, 1.6, .1, 24), "#3a2624", 0, .06, KZ, {line: 0}); for (let i = 0; i < 40; i++) { const a = R(PI * 2), r = R(1.3); add(pick(ROCK), pick(["#ff7a2a", "#ffb04a", "#d8481c"]), Math.cos(a) * r, .13, KZ + Math.sin(a) * r, {s: R(.16, .07), line: 0, glow: true}); }
for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; at(0, 0, KZ, a, () => { add(cyl(.12, .17, 2.5, 9), pick(["#6b3d29", "#5a3222", "#7a4a31"]), 0, .98, .62, {rx: -.52, line: .035}); add(cyl(.1, .1, .03, 9), "#ffae5a", 0, 2.07, -.01, {rx: -.52, line: 0, glow: true}); }); }
for (let i = 0; i < 6; i++) add(cyl(.15, .17, 1.9, 9), "#6b3d29", Math.cos(i * 1.05) * .7, .24, KZ + Math.sin(i * 1.05) * .7, {rx: PI / 2, ry: i * 1.05 + 1.2});
block(0, KZ, 2.05);
for (const deg of [2, 178, -52, -128, 47, 133]) { const a = deg / 180 * PI, x = Math.cos(a) * 4.5, z = KZ + Math.sin(a) * 4.5, ry = PI / 2 - a; at(x, 0, z, ry, () => { add(cyl(.34, .36, 2.3, 14), pick(["#8a5c3f", "#7d5138"]), 0, .42, 0, {rz: PI / 2, line: .04}); for (const q of [-1, 1]) { add(cyl(.28, .28, .03, 14), "#dcb98a", q * 1.17, .42, 0, {rz: PI / 2, line: 0}); add(cyl(.16, .16, .035, 12), "#c39a68", q * 1.175, .42, 0, {rz: PI / 2, line: 0}); add(pick(ROCK), "#8f8984", q * .7, .1, 0, {s: [.2, .16, .36]}); } if (R() < .6) { add(box(.95, .05, .78), pick(["#c96a5a", "#6f93b5", "#d0a24e"]), .3, .77, 0); for (const q of [-1, 1]) add(box(.95, .4, .05), "#ead9b8", .3, .57, q * .38, {line: .015}); } }); blockBox(x, z, 1.2, .38, ry); }

/* ── 뒤뜰의 옛 가마 (시안) ── */
at(7.4, 0, -18.5, -.35, () => {
  const clay = "#c96a3d", brick = ["#d88554", "#c97444", "#e09462", "#cf7c4c"];
  add(cyl(3.1, 3.3, .3, 30), "#8d847c", 0, .15, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + .52; add(cyl(.36, .26, .8, 10), "#a34f2e", Math.cos(a) * 1.9, .62, Math.sin(a) * 1.9); }
  add(prim(lathe([[0, .75], [1.75, .78], [2.25, 1.15], [2.55, 1.75], [2.66, 2.5], [2.5, 3.35], [2.1, 4.1], [1.6, 4.55], [1.35, 4.7]], 40)), clay, 0, 0, 0, {line: .05, grad: .3});
  add(prim(new T.TorusGeometry(2.56, .13, 8, 44)), "#b65a34", 0, 1.55, 0, {rx: PI / 2});
  for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, c = Math.cos(a), s = Math.sin(a); add(rib(t => [s * (1.3 + t * .85), 4.98 - t * .62, c * (1.3 + t * .85), c, -s], .19, 3), pick(["#b9603a", "#a9532f", "#c46c42"]), 0, 0, 0, {line: 0}); add(cyl(.19, .19, .08, 10), "#e08a58", s * 2.17, 4.4, c * 2.17, {ry: a, rx: PI / 2 - .5}); }
  add(cyl(1.35, 1.45, .7, 28), clay, 0, 5.12, 0); add(prim(new T.TorusGeometry(1.32, .2, 9, 32)), "#d97e4e", 0, 5.5, 0, {rx: PI / 2}); add(cyl(1.15, 1.15, .05, 28), "#ff9a3d", 0, 5.46, 0, {glow: true, line: 0});
  /* 아궁이 */
  const mouth = (w, h) => { const s = new T.Shape(); s.moveTo(-w, 0); s.lineTo(-w, h); s.absarc(0, h, w, PI, 0, true); s.lineTo(w, 0); return s; }, f = new T.Shape(); f.moveTo(-1.3, 0); f.lineTo(-1.3, 1); f.absarc(0, 1, 1.3, PI, 0, true); f.lineTo(1.3, 0); f.lineTo(-1.3, 0); f.holes.push(new T.Path(mouth(.98, 1).getPoints(16)));
  add(prim(new T.ExtrudeGeometry(f, {depth: .7, bevelEnabled: false, curveSegments: 16})), "#a34f2e", 0, 1.35, 2.05, {line: .04});
  add(prim(new T.ShapeGeometry(mouth(1, 1))), (x, y) => lin(y < .5 ? "#a83a10" : y < 1.1 ? "#6e230d" : "#35120c"), 0, 1.35, 2.62, {glow: true, line: 0});
  for (let i = 0; i < 13; i++) { const v = i / 12, a = PI * v; add(box(.34, .22, .3), pick(brick), Math.cos(a) * 1.16, 2.35 + Math.sin(a) * 1.16, 2.75, {rz: a}); } for (const q of [-1, 1]) for (let i = 0; i < 4; i++) add(box(.34, .24, .3), pick(brick), q * 1.16, 1.5 + i * .26, 2.75);
  add(box(2.7, .16, .6), "#d88554", 0, 1.33, 2.65); for (let i = 0; i < 4; i++) add(cyl(.11, .13, 1.3, 8), "#5a3222", (i - 1.5) * .3, 1.52 + (i % 2) * .13, 2.72, {rz: PI / 2 - .35 + i * .22});
  add(box(1, .5, .14), "#8f452b", 0, .98, 2.2); add(ball(.07), "#e2b15c", 0, .98, 2.32);
  for (const q of [-1, 1]) at(0, 0, 0, q * 1.35, () => { add(cyl(.5, .5, .16, 18), "#a34f2e", 0, 2.8, 2.56, {rx: PI / 2}); add(cyl(.36, .36, .06, 18), "#ffa348", 0, 2.8, 2.66, {rx: PI / 2, glow: true, line: 0}); for (const k of [-.14, .14]) add(box(.05, .7, .06), "#6e3421", k, 2.8, 2.71, {line: 0}); });
}, .62); block(7.4, -18.5, 2.1); tall.push([7.4, -18.5, 1.9, 3.7]);
/* 장작더미, 물통, 양동이 */
at(-6.9, 0, -8.8, .5, () => { for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) { add(cyl(.2, .2, 1.6, 9), pick(["#8a5c3f", "#77492f", "#99694a"]), -1.1 + i * .43 + r * .21, .2 + r * .37, 0, {rx: PI / 2}); add(cyl(.15, .15, .03, 9), "#d9b384", -1.1 + i * .43 + r * .21, .2 + r * .37, .81, {rx: PI / 2, line: 0}); } }); block(-6.9, -8.8, 1.5);
const pail = (x, z, s = 1) => { add(prim(lathe([[0, 0], [.38, 0], [.48, .72], [.42, .72], [.4, .6]], 16)), "#8a5a3b", x, 0, z, {s}); for (const y of [.14, .54]) add(cyl(.44, .42, .06, 16), "#4d3a36", x, y * s, z, {s: [s, s, s], line: 0}); add(cyl(.4, .4, .02, 16), "#7fa9c4", x, .6 * s, z, {s, line: 0}); block(x, z, .5 * s); }; pail(6.4, -7.4, 1.15); pail(-3.6, 3.4, .9);

/* ── 한옥 ── */
function hanok(w, d, {h = 2.8, open = false, door = 3} = {}) {
  add(box(1, .55, 1), "#a59b90", 0, .27, 0, {s: [w + 1.8, 1, d + 1.8], line: .045}); add(box(2.4, .26, .7), "#b5aa9c", 0, .13, d / 2 + 1.2);
  const n = 3, y0 = .55, wood = "#7f4f36"; for (let i = 0; i <= n; i++) for (const q of [-1, 1]) { const x = (i / n - .5) * w; add(cyl(.15, .17, h, 10), wood, x, y0 + h / 2, q * d / 2); add(box(.42, .2, .42), "#8f8780", x, y0 + .06, q * d / 2); }
  for (const q of [-1, 1]) { add(box(1, .3, .24), "#6d432f", 0, y0 + h, q * d / 2, {s: [w + .5, 1, 1]}); add(box(.24, .3, 1), "#6d432f", q * w / 2, y0 + h, 0, {s: [1, 1, d]}); add(box(.16, 1, 1), "#dcc8a8", q * w / 2, y0 + h / 2, 0, {s: [1, h, d - .2], line: 0}); add(box(.2, .16, 1), wood, q * w / 2, y0 + 1, 0, {s: [1, 1, d]}); }
  add(box(1, 1, .16), "#dcc8a8", 0, y0 + h / 2, -d / 2, {s: [w - .2, h, 1], line: 0}); add(box(1, .08, 1), "#a87750", 0, y0 + .06, 0, {s: [w, 1, d], line: 0});
  if (!open) for (let i = 0; i < n; i++) { const x = ((i + .5) / n - .5) * w, W = w / n - .4, z = d / 2; add(box(1, 1, .06), "#ffdf9f", x, y0 + 1.35, z, {s: [W, 2.05, 1], glow: true, line: 0}); add(box(1, .5, .1), "#8a5a3e", x, y0 + .3, z, {s: [W, 1, 1]}); for (let k = 0; k <= 6; k++) add(box(.045, 2.1, .1), "#6d432f", x + (k / 6 - .5) * W, y0 + 1.35, z + .03, {line: 0, s: [k % 3 ? 1 : 2.4, 1, 1]}); for (let k = 0; k <= 5; k++) add(box(1, .045, .1), "#6d432f", x, y0 + .6 + k * .37, z + .03, {s: [W, 1, 1], line: 0}); add(box(1, .3, .12), "#dcc8a8", x, y0 + h - .28, z, {s: [W, 1, 1], line: 0}); }
  at(0, y0 + h + .12, 0, 0, () => gable(w / 2 + 1.25, d / 2 + 1.25, 1.9, .55));
}
const signs = [];
const sign = (t, x, y, z, ry, w = 2.2) => { const m = new T.Mesh(new T.BoxGeometry(w, .72, .1), [0, 1, 2, 3, 4, 5].map(i => i === 4 ? toon({map: paint(384, 126, (g, W, H) => { g.fillStyle = "#4a2d24"; g.fillRect(0, 0, W, H); g.strokeStyle = "#d9a65c"; g.lineWidth = 6; g.strokeRect(9, 9, W - 18, H - 18); g.fillStyle = "#ffe9c2"; g.font = '70px "Yeon Sung","Malgun Gothic",serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, W / 2, H / 2 + 4); })}) : toon({color: lin("#4a2d24")}))); m.position.set(x, y, z).applyMatrix4(stack[0]); _q.setFromRotationMatrix(stack[0]); m.quaternion.copy(_q).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0))); S.add(m); signs.push(m); };
const place = (x, z, ry, hw, hd, h, f) => { at(x, 0, z, ry, f); blockBox(x, z, hw, hd, ry); tall.push([x, z, Math.hypot(hw, hd) * .85, h]); };
const scroll = (x, y, z, ry) => { add(cyl(.07, .07, .62, 8), "#f1e4c6", x, y, z, {rx: PI / 2, ry}); };

/* 서고: 부엉이 */
place(-20.5, -15.5, .78, 5.2, 3.6, 6, () => {
  hanok(8.4, 4.6, {open: true}); sign("서고", 0, 3, 2.62, 0);
  for (const x of [-2.6, 0, 2.6]) { add(box(2.3, .1, .7), "#6d432f", x, .9, -1.8); for (let r = 0; r < 4; r++) { add(box(2.3, .08, .7), "#6d432f", x, 1.35 + r * .52, -1.8); for (let i = 0; i < 9; i++) R() < .5 ? add(box(.17, .36, .4), pick(["#8a4438", "#3f5f7d", "#5e7540", "#b38544", "#6a4a72"]), x - .95 + i * .24, 1.12 + r * .52, -1.72, {rz: R(.08, -.08), line: .015}) : scroll(x - .95 + i * .24, 1.03 + r * .52, -1.72, 0); } for (const q of [-1.15, 1.15]) add(box(.1, 2.3, .72), "#5f3a29", x + q, 1.95, -1.8); }
  lantern(-3, 2.6, 2.1); lantern(3, 2.6, 2.1);
});
at(-16.4, 0, -9.6, .78, () => { add(box(3, .16, 1.4), "#a46d46", 0, 1.02, 0, {line: .04}); for (const a of [-1.3, 1.3]) for (const b of [-.52, .52]) add(box(.17, 1, .17), "#7d4f35", a, .5, b); add(box(2.6, .3, 1.1), "#8f5d3d", 0, .82, 0); add(box(.9, .02, .62), "#fbf1da", .1, 1.12, .1, {ry: .2, line: .012}); scroll(-.7, 1.18, .2, .5); scroll(-1, 1.18, -.2, .8); add(cyl(.17, .13, .36, 12), "#cdbfa9", -1.2, 1.28, -.35); for (let i = 0; i < 6; i++) add(cyl(.02, .02, .5, 5), "#6d432f", -1.2 + R(.09, -.09), 1.55, -.35 + R(.09, -.09), {rz: R(.3, -.3), line: 0}); add(box(.4, .06, .26), "#2e2a35", .85, 1.13, .1); lantern(1.15, 1.6, -.35, .7); });
blockBox(-16.4, -9.6, 1.6, .8, .78);

/* 만물상: 나방 */
place(19.8, -14.6, -.82, 4.4, 2.2, 4.4, () => {
  for (const x of [-3.6, 0, 3.6]) { add(cyl(.12, .14, 3.9, 8), "#7d4f35", x, 1.95, -1.5); add(cyl(.12, .14, 3.1, 8), "#7d4f35", x, 1.55, 1.5); }
  const st = ["#8d78b8", "#f1e3c8"].map(lin); for (let i = 0; i < 12; i++) add(prim(grid(1, 8, (u, v) => { const x = (i + u) / 12 * 8.4 - 4.2, z = v * 4.4 - 2; return [x, 4.05 - v * 1.05 - Math.sin(v * PI) * .22 + (v > .95 ? -.3 : 0), z]; })), () => st[i % 2], 0, 0, 0, {line: 0, grad: 0});
  for (let i = 0; i < 12; i++) add(cyl(.35, .35, .03, 14), i % 2 ? "#f1e3c8" : "#8d78b8", -3.85 + i * .7, 2.72, 2.4, {rx: PI / 2, line: .02});
  add(box(7.4, 1, 1), "#9a6440", 0, .5, 1, {line: .04}); add(box(7.8, .12, 1.3), "#c08a58", 0, 1.06, 1); for (let i = 0; i < 9; i++) add(box(.06, .9, .04), "#75472f", -3.3 + i * .82, .5, 1.52, {line: 0});
  add(box(7.2, 2.4, .1), "#6a4a72", 0, 1.9, -1.5, {line: 0}); for (let r = 0; r < 2; r++) { add(box(7, .08, .6), "#75472f", 0, 1.5 + r * .8, -1.2); for (let i = 0; i < 13; i++) add(pick([cyl(.13, .16, .34, 9), ball(.17, 9), cyl(.09, .15, .42, 9)]), pick(["#7f9ec2", "#c98aa0", "#a58fd0", "#d9a65c", "#7fae95"]), -3.2 + i * .53, 1.72 + r * .8, -1.15, {line: .018}); }
  for (const x of [-3.2, -1.1, 1.1, 3.2]) lantern(x, 2.35, 1.7, .72, pick(["#ffdf9e", "#ffc9a0", "#e9ccff"])); sign("만물상", 0, 3.35, 2.2, 0, 2.4);
});
/* 향을 피우는 작은 제단 */
at(11.6, 0, -14.6, -.5, () => { add(box(2.2, .9, 1.2), "#a0978d", 0, .45, 0, {line: .04}); for (const x of [-.9, .9]) add(cyl(.1, .1, 1.9, 8), "#7d4f35", x, 1.8, -.3); at(0, 2.7, 0, 0, () => gable(1.7, 1.1, .85, .25)); for (const x of [-.7, .7]) { add(cyl(.07, .08, .3, 8), "#fff1d6", x, 1.05, .3); add(ball(.06, 7), "#ffd27a", x, 1.27, .3, {glow: true, line: 0, s: [1, 1.7, 1]}); } }); blockBox(11.6, -14.6, 1.2, .7, -.5);

/* 우체국: 고양이 */
place(21.6, 8.6, -1.45, 4.1, 3.2, 5.8, () => { hanok(6.2, 4, {}); sign("우체국", 0, 3, 2.32, 0, 2.4); lantern(-2.6, 2.7, 2.7); lantern(2.6, 2.7, 2.7); });
at(16.6, 0, 6.4, -1.2, () => { const red = "#cf3a2c"; add(box(1, .16, .9), "#8a2119", 0, .08, 0); add(box(.42, 1, .42), red, 0, .6, 0); add(box(1.2, 1.25, .95), red, 0, 1.7, 0, {line: .045}); add(cyl(.6, .6, .95, 20), "#dc4a38", 0, 2.32, 0, {rx: PI / 2, line: .045}); add(box(1.32, .1, 1.05), "#a92b20", 0, 2.32, 0); add(box(.8, .12, .06), "#2d1214", 0, 2.12, .49, {line: 0}); add(box(.56, .42, .05), "#f6ead0", 0, 1.62, .49, {line: .018}); for (const y of [1.7, 1.6]) add(box(.36, .03, .02), "#9c8468", 0, y, .53, {line: 0}); }); block(16.6, 6.4, .75);
for (const [x, z] of [[17.4, 13.2], [18.3, 13.6]]) { add(box(.8, .6, .7), "#b98753", x, .3, z, {ry: R(1)}); add(box(.1, .62, .72), "#e7d6b0", x, .3, z, {line: 0}); } add(box(.6, .5, .6), "#c79860", 17.8, .85, 13.4, {ry: .4}); block(17.9, 13.4, .95);

/* 연못과 정자: 거북이 */
const POND = [-21.6, 12.4], pondR = a => 7.1 + .5 * Math.sin(a * 3) + .3 * Math.sin(a * 5 + 1);
const water = new T.Mesh(grid(48, 8, (u, v) => { const a = u * PI * 2; return [Math.cos(a) * pondR(a) * v, 0, Math.sin(a) * pondR(a) * v * .88]; }), toon({color: lin("#4c86a4"), side: T.DoubleSide, emissive: lin("#1c3a5c")})); water.position.set(POND[0], .06, POND[1]); S.add(water);
for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2; add(pick(ROCK), pick(GREY), POND[0] + Math.cos(a) * pondR(a), .08, POND[1] + Math.sin(a) * pondR(a) * .88, {s: [R(.75, .45), R(.42, .24), R(.7, .45)], ry: R(6)}); }
for (let i = 0; i < 5; i++) solids.push({x: POND[0] + (i - 2) * 1.7, z: POND[1], r: 6.4 - Math.abs(i - 2) * .9});
for (let i = 0; i < 20; i++) { const a = R(PI * 2), r = R(6, 3.6), x = POND[0] + Math.cos(a) * r, z = POND[1] + Math.sin(a) * r * .84; add(cyl(R(.48, .28), .3, .03, 12), pick(["#5d8a52", "#6f9c5c"]), x, .1, z, {line: .015}); if (R() < .4) for (let k = 0; k < 6; k++) add(ball(.13, 7), "#f0a9bd", x + Math.cos(k) * .1, .24, z + Math.sin(k) * .1, {s: [.7, 1.4, .7], rz: Math.cos(k) * -.5, rx: Math.sin(k) * .5, line: .012}); }
at(-22, 0, 12.2, 1.45, () => {
  for (const x of [-2.1, 2.1]) for (const z of [-2.1, 2.1]) { add(cyl(.2, .24, 1.2, 10), "#8d857d", x, .4, z); add(cyl(.15, .15, 3.1, 10), "#8a4a35", x, 2.6, z); }
  add(box(5.2, .2, 5.2), "#a87750", 0, 1.05, 0, {line: .045}); for (const q of [-1, 1]) { for (const [y, h] of [[1.7, .1], [1.35, .07]]) { add(box(.1, h, 5), "#8a4a35", q * 2.45, y, 0); add(box(5, h, .1), "#8a4a35", 0, y, -2.45); } add(box(1.7, .1, .1), "#8a4a35", q * 1.65, 1.7, 2.45); for (let i = -4; i <= 4; i++) add(box(.07, .7, .07), "#8a4a35", q * 2.45, 1.4, i * .58, {line: 0}); add(box(4.4, .26, .22), "#4f7a68", 0, 4.05, q * 2.1); add(box(.22, .26, 4.4), "#4f7a68", q * 2.1, 4.05, 0); }
  at(0, 4.2, 0, 0, () => hip(3.5, 1.9, .65)); lantern(0, 3.1, 2.1, .9); lantern(-2.1, 3.1, 2.1, .7); lantern(2.1, 3.1, 2.1, .7); add(cyl(.75, .75, .1, 20), "#7d4f35", 0, 1.5, 0); add(cyl(.1, .2, .35, 8), "#6d432f", 0, 1.3, 0); add(ball(.24), "#7fae9a", 0, 1.72, 0, {s: [1, .8, 1]}); for (const q of [-.42, .42]) add(cyl(.1, .07, .12, 10), "#a9d0bd", q, 1.6, .2);
  for (let i = 0; i < 9; i++) { const t = i / 8, y = 1.06 + Math.sin(t * PI) * .35 - t * .85; add(box(1.7, .12, .5), pick(["#9a6b45", "#8a5c3a"]), 0, y, 2.85 + i * .5); if (i % 2 === 0) for (const q of [-.8, .8]) add(box(.09, .8, .09), "#7d4f35", q, y + .4, 2.85 + i * .5); } sign("찻집", 0, 3.72, 2.32, 0, 1.6);
}); tall.push([-22, 12.2, 3.2, 6.2]);
/* 모닥불 자리 */
const FIRE = [-9.6, 14];
for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; add(pick(ROCK), pick(GREY), FIRE[0] + Math.cos(a) * .72, .1, FIRE[1] + Math.sin(a) * .72, {s: [.24, .2, .22], ry: R(6)}); } for (let i = 0; i < 5; i++) add(cyl(.07, .09, 1, 7), "#5a3222", FIRE[0], .24, FIRE[1], {ry: i * 1.26, rx: 1.15}); block(...FIRE, .72);
const SEATS = [.15, .85, 1.55, 2.25, 2.95, -.6].map(a => ({x: FIRE[0] + Math.cos(a) * 1.95, z: FIRE[1] + Math.sin(a) * 1.95, ry: Math.atan2(-Math.cos(a), -Math.sin(a))}));
SEATS.forEach(s => add(cyl(.46, .48, .13, 16), pick(["#b8604e", "#5f7f9e", "#c49a4a", "#7d9463"]), s.x, .065, s.z));

/* 대문 */
at(0, 0, 26.6, PI, () => { for (const x of [-3.2, 3.2]) { add(box(.6, 3.9, .6), "#7d4f35", x, 1.95, 0, {line: .045}); add(box(.95, .4, .95), "#8f8780", x, .2, 0); } add(box(7.4, .5, .5), "#6d432f", 0, 3.75, 0); for (const q of [-1, 1]) { add(box(2.8, 3.3, .2), "#8a5538", q * 1.45, 1.75, 0); for (const y of [.7, 1.75, 2.8]) add(box(2.7, .16, .1), "#4d3a36", q * 1.45, y, .14); add(prim(new T.TorusGeometry(.18, .035, 6, 16)), "#e2b15c", q * .35, 1.75, .22); lantern(q * 3.9, 2.7, .7, .9); } at(0, 4, 0, 0, () => gable(5, 2, 1.7, .6)); sign("감정소각장", 0, 3.3, .42, 0, 3.2); }); tall.push([0, 26.6, 3.5, 6]);

/* 뒤뜰 당산나무 */
at(0, 0, -20, 0, () => {
  add(prim(tube([[0, -.3, 0], [.25, 1.6, .1], [-.2, 3.4, 0], [.2, 5.2, 0]], .72, 14, 11)), "#6a4637", 0, 0, 0, {line: .05}); for (const [x, y, z] of [[3.2, 6.4, .6], [-3.4, 6, .4], [.7, 7.4, -1.8], [-.8, 6.6, 2.2]]) add(prim(tube([[0, 3.6, 0], [x * .5, y * .72, z * .5], [x, y, z]], .28, 9, 8)), "#6a4637"); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; add(prim(tube([[0, .7, 0], [Math.cos(a) * .9, .25, Math.sin(a) * .9], [Math.cos(a) * 1.9, -.1, Math.sin(a) * 1.9]], .24, 7, 7)), "#6a4637"); }
  for (let i = 0; i < 74; i++) { const a = R(PI * 2), r = Math.sqrt(R()) * 4.7; add(pick(PUFF), pick(["#d9793f", "#c9592f", "#e29a4a", "#b84a34", "#e0b05a"]), Math.cos(a) * r, 6.6 + R(1.8, -.6) + (4.4 - r) * .5, Math.sin(a) * r * .9, {s: [R(1.15, .7), R(.85, .55), R(1.1, .7)], ry: R(6), line: .04, grad: .45}); }
  add(prim(new T.TorusGeometry(.86, .08, 7, 22)), "#e7d6b0", .1, 1.9, .06, {rx: PI / 2}); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; add(box(.2, .75, .03), pick(["#cf4a3a", "#3f6f9c", "#f3e6cd", "#d9a63f", "#5f8a55"]), .1 + Math.cos(a) * .95, 1.5, .06 + Math.sin(a) * .95, {ry: PI / 2 - a, line: .014}); }
}); block(0, -20, 1.5); tall.push([0, -20, 1.2, 5]);

/* 장독대 */
const JAR = prim(lathe([[0, 0], [.3, 0], [.48, .3], [.52, .58], [.42, .9], [.3, 1], [.34, 1.06]], 18));
for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const x = -10.5 + i * 1.12 + R(.12, -.12), z = -23.6 + r * 1.1, s = 1.25 - r * .22 + R(.08, -.08); add(JAR, pick(["#7a4a35", "#69402f", "#8a563c", "#5b3a30"]), x, .2, z, {s}); add(cyl(.4, .46, .14, 16), "#8a5a40", x, .2 + 1.1 * s, z, {s}); add(ball(.09, 8), "#8a5a40", x, .3 + 1.12 * s, z); } add(box(6.6, .24, 4), "#a0978d", -8.3, .1, -22.5, {line: .04}); blockBox(-8.3, -22.5, 3.4, 2.1, 0);

/* ── 나무와 풀 ── */
function pine(x, z, s) { at(x, 0, z, R(6), () => { const b = R(.6, -.6); add(prim(tube([[0, -.2, 0], [b * .8, 1.3, .1], [-b * .5, 2.6, 0], [b, 3.9, 0]], .2, 10, 7)), "#6f4a39"); for (const [px, py, pz, r] of [[b, 4.3, 0, 1.25], [-.95, 3.1, .3, 1], [1.15, 2.75, -.2, .95], [.1, 3.3, -.9, .9]]) { const c = pick(["#4f7446", "#5c8049", "#456b4a"]); for (let k = 0; k < 3; k++) add(pick(PUFF), c, px + (k - 1) * r * .55, py + (k === 1 ? .16 : 0), pz + R(.3, -.3), {s: [r * .72, r * .4, r * .7], ry: R(6), grad: .45, line: .035}); } }, s); }
function bush(x, z, s, flower) { for (let k = 0; k < 4; k++) add(pick(PUFF), pick(["#5a7c45", "#6b8b4c", "#4c6e42"]), x + R(.5, -.5) * s, .35 * s, z + R(.5, -.5) * s, {s: [.6 * s, .5 * s, .6 * s], ry: R(6), grad: .4}); if (flower) for (let k = 0; k < 9; k++) add(ball(.1, 7), flower, x + R(.75, -.75) * s, R(.95, .5) * s, z + R(.75, -.75) * s, {line: .014}); }
function bamboo(x, z) { for (let i = 0; i < 13; i++) { const X = x + R(1.7, -1.7), Z = z + R(1.1, -1.1), h = R(6.6, 4.4), t = R(.07, -.07); add(cyl(.07, .09, 1, 7), pick(["#7f9c52", "#6c8d4a", "#92a95c"]), X, h / 2, Z, {s: [1, h, 1], rz: t, line: .02}); for (let k = 0; k < 6; k++) add(PUFF[0], pick(["#6f9450", "#5d8449"]), X - t * h + R(.6, -.6), h * R(1.02, .6), Z + R(.6, -.6), {s: [.42, .1, .2], ry: R(6), rz: R(.6, -.6), line: 0}); } }
const avoid = (x, z, pd = 2.5, nd = 3) => !solids.some(o => inside(o, x, z, 1.5)) && !PATHS.some(p => p.some((b, j) => { if (!j) return false; const a = p[j - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < pd; })) && Math.hypot(x, z + 4) > 13.5 && !npcs.some(n => Math.hypot(n.x - x, n.z - z) < nd) && Math.hypot(FIRE[0] - x, FIRE[1] - z) > 5;
let guard = 0, planted = 0; while (planted < 15 && guard++ < 900) { const x = R(28, -28), z = R(24, -24); if (!avoid(x, z, 4.6, 7.5) || (Math.abs(x) < 9 && z > 0)) continue; pine(x, z, R(1.25, .85)); block(x, z, .55); tall.push([x, z, 1.2, 5]); planted++; }
for (let i = 0; i < 34; i++) { const a = i / 34 * PI * 2 + R(.08, -.08), r = rad(a), k = r - R(3.6, 2.2), x = Math.cos(a) * k, z = Math.sin(a) * k; if (Math.abs(x) < WX + .9 && Math.abs(z) < WZ + .9) continue; pine(x, z, R(1.5, .9)); }
bamboo(27.4, -23); bamboo(23.5, -24); bamboo(-27.6, -4); bamboo(-28, 0); block(27.4, -23, 1.7); block(23.5, -24, 1.7); block(-27.8, -2, 2);
guard = planted = 0; while (planted < 26 && guard++ < 900) { const x = R(28, -28), z = R(24.4, -24.4); if (!avoid(x, z)) continue; const s = R(1.15, .7); bush(x, z, s, pick([null, "#f0c84f", "#ef9db4", "#fff0d8", "#b79ae0"])); block(x, z, .55 * s); planted++; }
{ const n = 2600, m = new T.InstancedMesh(new T.ConeGeometry(.045, .42, 3), toon({color: lin("#ffffff")}), n), M = new T.Matrix4(); let i = 0, g = 0; while (i < n && g++ < 20000) { const x = R(36, -36), z = R(32, -32); if (Math.hypot(x, z) > rad(Math.atan2(z, x)) - .6 || Math.hypot(x, z + 3) < 9 || PATHS.some(p => p.some((b, j) => { if (!j) return false; const a = p[j - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < 1.5; })) || Math.hypot(x - POND[0], z - POND[1]) < 7.6) continue; M.compose(V(x, .16, z), new T.Quaternion().setFromEuler(new T.Euler(R(.5, -.5), R(6), R(.5, -.5))), V(1, R(1.5, .6), 1)); m.setMatrixAt(i, M); m.setColorAt(i++, lin(pick(["#7d9a4c", "#5f7f42", "#93aa58"]))); } m.count = i; m.receiveShadow = true; S.add(m); }

/* 합치기 */
const geo = (o, n) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(o.p, 3)); if (n) { g.setAttribute("normal", new T.Float32BufferAttribute(o.n, 3)); g.setAttribute("color", new T.Float32BufferAttribute(o.c, 3)); } return g; };
const town = new T.Mesh(geo(solid, true), toon({vertexColors: true, side: T.DoubleSide})); town.castShadow = town.receiveShadow = true; S.add(town);
S.add(new T.Mesh(geo(lit, true), new T.MeshBasicMaterial({vertexColors: true}))); S.add(new T.Mesh(geo(hull), inkMat));
const triangles = (solid.p.length + lit.p.length + hull.p.length) / 9; solid.p = solid.n = solid.c = lit.p = lit.n = lit.c = hull.p = null;
const bulbs = cloud(glowS, .95, "#ffc472", {opacity: .8}), lamps = cloud(glowL, 3.4, "#ff9f4d", {opacity: .5});

/* ── 하늘 ── */
S.add(new T.Mesh(new T.SphereGeometry(300, 32, 24), new T.MeshBasicMaterial({side: T.BackSide, fog: false, map: paint(4, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); [[0, "#141d42"], [.28, "#24305f"], [.44, "#444a7c"], [.52, "#7a6a94"], [.6, "#5a5684"], [1, "#2a2c55"]].forEach(a => l.addColorStop(...a)); g.fillStyle = l; g.fillRect(0, 0, w, h); })})));
const skyAt = (a, h, r = 270) => { const q = Math.sqrt(1 - h * h); return [Math.cos(a) * q * r, h * r, Math.sin(a) * q * r]; };
cloud(Array.from({length: 620}, () => skyAt(R(PI * 2), R(.98, .03))), 2.6, "#fff4df", {fog: false}); cloud(Array.from({length: 60}, () => skyAt(R(PI * 2), R(.9, .1))), 6, "#ffe9c4", {fog: false});
const moon = new T.Sprite(new T.SpriteMaterial({fog: false, depthWrite: false, map: paint(256, 256, g => { g.fillStyle = "#fbefd3"; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.fill(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(92, 104, 92, 0, 7); g.fill(); })})); moon.scale.set(34, 34, 1); moon.position.set(...skyAt(-1.05, .36, 255)); S.add(moon); const halo = orb("#ffe2b0", 95, .22); halo.material.fog = false; halo.position.copy(moon.position);
const mist = Array.from({length: 26}, (_, i) => { const a = i / 26 * PI * 2 + R(.3), r = R(80, 46), s = orb(pick(["#8f86b8", "#a693bb", "#7a7bb0"]), R(56, 34), R(.34, .16), false); s.scale.y *= .42; s.position.set(Math.cos(a) * r, R(-6, -17), Math.sin(a) * r); s.userData = {a, r}; return s; });
const MAXSTAR = 160, starAt = i => skyAt(-PI / 2 + Math.sin(i * 12.99) * 1.5, .2 + .5 * Math.abs(Math.sin(i * 7.23)), 250), burnStars = cloud(Array.from({length: MAXSTAR}, (_, i) => starAt(i + 1)), 11, "#ffd694", {fog: false}); burnStars.geometry.setDrawRange(0, 0);

/* ── 빛 ── */
S.add(new T.HemisphereLight(lin("#c3c9ea"), lin("#7d6d62"), 1.12));
const sun = new T.DirectionalLight(lin("#d5dcff"), .7); sun.position.set(24, 38, -14); sun.castShadow = true; sun.shadow.mapSize.set(coarse ? 2048 : 4096, coarse ? 2048 : 4096); Object.assign(sun.shadow.camera, {left: -44, right: 44, top: 40, bottom: -40, near: 1, far: 110}); sun.shadow.bias = -.0008; sun.shadow.normalBias = .06; S.add(sun);
const lamp = (c, i, d, x, y, z) => { const l = new T.PointLight(lin(c), i, d, 1.4); l.position.set(x, y, z); S.add(l); return l; };
const kilnLight = lamp("#ff8436", 2.6, 30, 0, 2.7, KZ), campLight = lamp("#ff8a3c", 1.5, 11, FIRE[0], 1.2, FIRE[1]); lamp("#ffb566", 1.5, 14, -17, 3, -11.4); lamp("#ffb27a", 1.5, 14, 16.6, 3, -11.6); lamp("#ffb566", 1.4, 13, 17.4, 3, 9.2); lamp("#ffb566", 1, 12, 0, 3.4, 18);
gl.shadowMap.needsUpdate = true;

/* ── 이름표 ── */
function pill(t, bg = "#1d2547", fg = "#fdf3df") { const f = '40px "Gowun Dodum","Malgun Gothic",sans-serif', m = document.createElement("canvas").getContext("2d"); m.font = f; const w = Math.max(92, Math.ceil(m.measureText(t).width) + 48), s = new T.Sprite(new T.SpriteMaterial({map: paint(w, 64, g => { g.fillStyle = bg; g.beginPath(); g.arc(32, 32, 32, PI / 2, PI * 1.5); g.arc(w - 32, 32, 32, -PI / 2, PI / 2); g.fill(); g.fillStyle = fg; g.font = f; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, w / 2, 35); }), transparent: true, depthWrite: false, fog: false})); s.scale.set(w * .0068, 64 * .0068, 1); s.renderOrder = 5; return s; }
const scrap = s => { s.parent?.remove(s); s.material.map.dispose(); s.material.dispose(); };
const blobMat = new T.MeshBasicMaterial({map: dot, color: 0x120c1c, transparent: true, opacity: .62, depthWrite: false}), blobGeo = new T.PlaneGeometry(1, 1); blobGeo.rotateX(-PI / 2);
const blobShadow = (p, r) => { const m = new T.Mesh(blobGeo, blobMat); m.scale.set(r * 2.6, 1, r * 2.2); m.position.y = .11; p.add(m); return m; };

/* ── NPC: 시안 그림을 실루엣대로 부풀린 입체 그림 ── */
const targets = [], actors = npcs.map(n => {
  const img = art[n.k], N = 44, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"); g.drawImage(img, 0, 0, N, N); const a = g.getImageData(0, 0, N, N).data, asp = img.width / img.height, W = n.h * asp, dist = new Float32Array((N + 1) ** 2);
  const on = (i, j) => i >= 0 && j >= 0 && i < N && j < N && a[(j * N + i) * 4 + 3] > 120;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { let d = 9; for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (!on(i + x, j + y)) d = Math.min(d, Math.hypot(x * asp, y)); dist[j * (N + 1) + i] = d; }
  const geo = new T.PlaneGeometry(W, n.h, N, N), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { p.setZ(i, Math.sqrt(dist[i] / 9) * n.h * .17); p.setY(i, p.getY(i) + n.h / 2); } const rest = p.array.slice();
  const t = new T.Texture(img); t.encoding = T.sRGBEncoding; t.anisotropy = 8; t.needsUpdate = true;
  const m = new T.Mesh(geo, new T.MeshBasicMaterial({map: t, transparent: true, alphaTest: .35, color: lin("#f3e6e2"), side: T.DoubleSide})), o = new T.Group(); o.position.set(n.x, 0, n.z); o.add(m); blobShadow(o, W * .42); const l = pill(n.label); l.position.y = n.h + .38 + (n.fly ? .4 : 0); o.add(l); S.add(o); m.userData.k = n.k; targets.push(m); block(n.x, n.z, n.k === "turtle" ? 1.05 : .62);
  return {...n, o, m, l, rest, W, p, face: 0}; });
const hot = new T.Mesh(new T.CylinderGeometry(1.2, 2, 3.8, 12), new T.MeshBasicMaterial()); hot.position.set(0, 1.9, KZ); hot.userData.k = "kiln"; hot.updateMatrixWorld(); targets.push(hot);
const mothGlow = orb("#ffab55", 2, .6), steam = Array.from({length: 5}, () => orb("#ffffff", .3, .2, false));
/* 만물상 진열품 */
const goods = ["match", "potion", "stardust", "shredder", "letters", "incense"].map((k, i) => { const img = art[k], t = new T.Texture(img); t.encoding = T.sRGBEncoding; t.needsUpdate = true; const s = new T.Sprite(new T.SpriteMaterial({map: t, transparent: true, alphaTest: .3})), h = .78; s.scale.set(h * img.width / img.height, h, 1); const a = -.82, lx = -2.9 + i * 1.16, lz = 1.05; s.position.set(19.8 + lx * Math.cos(a) + lz * Math.sin(a), 1.12 + h / 2, -14.6 - lx * Math.sin(a) + lz * Math.cos(a)); S.add(s); return s; });

/* ── 숯 아바타 ── */
const SCOL = ["#6d9a5b", "#d0432f", "#e0a430", "#4c86c0", "#e08aa6"], coal = toon({color: lin("#3f383a"), emissive: lin("#171214")}), dark = new T.MeshBasicMaterial({color: lin("#100b0d")}), gold = toon({color: lin("#d9a650")}), eyeM = new T.MeshBasicMaterial({color: lin("#ffd98a")}), ember = new T.MeshBasicMaterial({color: lin("#ff7a2e")}), knit = paint(64, 32, g => { g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 32); g.strokeStyle = "#9d9d9d"; g.lineWidth = 4; for (let x = -8; x < 72; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 8, 16); g.lineTo(x, 32); g.stroke(); } }); knit.wrapS = knit.wrapT = T.RepeatWrapping; knit.repeat.set(10, 3);
const wool = SCOL.map(c => toon({color: lin(c), map: knit})), GEO = {}, hullOf = (g, w) => { const q = prim(g), n = soften(q), p = new Float32Array(q.P.length); for (let i = 0; i < p.length; i++) p[i] = q.P[i] + n[i] * w; const o = new T.BufferGeometry(); o.setAttribute("position", new T.BufferAttribute(p, 3)); return o; };
const part = (k, make, mat, parent, x = 0, y = 0, z = 0, line = .02) => { const g = GEO[k] ??= (() => { const a = make(); return [a, line ? hullOf(a, line) : null]; })(), m = new T.Mesh(g[0], mat); m.position.set(x, y, z); if (g[1]) m.add(new T.Mesh(g[1], inkMat)); parent.add(m); return m; };
const joint = (p, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; }, limb = (r1, r2, l) => () => lathe([[0, r1], [r1 * .7, r1 * .7], [r1, 0], [r2, -l], [r2 * .7, -l - r2 * .7], [0, -l - r2]].reverse(), 12);
const L1 = .27, L2 = .25;
function avatar(c, name, self) {
  const o = new T.Group(); S.add(o); blobShadow(o, .5); const body = joint(o, 0, .53, 0), chest = joint(body, 0, 0, 0), head = joint(chest, 0, .54, 0);
  part("body", () => lathe([[0, -.2], [.2, -.18], [.35, -.06], [.41, .1], [.38, .28], [.3, .44], [.2, .56], [0, .58]], 22), coal, chest);
  part("head", () => { const g = lathe([[0, -.1], [.2, -.07], [.36, .07], [.43, .28], [.41, .46], [.31, .62], [.17, .74], [.08, .86], [.025, .97], [0, 1]], 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.max(0, p.getY(i) - .55); p.setX(i, p.getX(i) - k * k * .5); } g.computeVertexNormals(); return g; }, coal, head);
  const tuft = part("tuft", () => lathe([[0, 0], [.1, 0], [.08, .1], [.03, .22], [0, .26]], 10), coal, head, -.22, .56, 0); tuft.rotation.z = .5;
  const eyes = [-.155, .155].map(x => { const e = part("eye", () => { const g = new T.SphereGeometry(.07, 12, 9); g.scale(.82, 1.25, .5); return g; }, eyeM, head, x, .3, .385, .012); e.rotation.y = x * 2.3; return e; });
  part("smile", () => { const g = new T.TorusGeometry(.065, .013, 6, 12, PI); g.rotateZ(PI); return g; }, dark, head, 0, .2, .432, 0); for (const x of [-.27, .27]) { const s = orb("#ff7a3a", .26, .32); S.remove(s); s.position.set(x, .19, .34); head.add(s); }
  for (const [x, y, z, q] of [[.3, .52, .24, head], [-.2, .62, .24, head], [-.38, .4, .16, head], [.22, .06, .345, chest], [-.27, .16, .3, chest], [.1, -.08, .32, chest], [-.1, .2, -.37, chest], [.2, .5, -.33, head], [-.18, .3, -.4, head]]) part("ember", () => new T.SphereGeometry(.018, 6, 5), ember, q, x, y, z, 0);
  const sc = []; for (const [y, r] of [[.47, .29], [.57, .27]]) { const t = part("ring" + r, () => { const g = new T.TorusGeometry(r, .095, 9, 26); g.rotateX(PI / 2); return g; }, wool[c], chest, 0, y, 0); sc.push(t); }
  const tail = []; let tp = joint(chest, -.24, .5, -.16); tp.rotation.y = .5; for (let i = 0; i < 4; i++) { const t = joint(tp, 0, i ? -.15 : 0, 0), m = part("tail", () => new T.BoxGeometry(.2, .17, .07), wool[c], t, 0, -.075, 0, .016); sc.push(m); tail.push(t); tp = t; } for (const x of [-.07, 0, .07]) sc.push(part("fringe", () => new T.BoxGeometry(.035, .1, .035), wool[c], tp, x, -.2, 0, .01));
  const legs = [-1, 1].map(q => { const hip = joint(body, q * .17, -.03, 0); part("thigh", limb(.13, .11, L1), coal, hip); const knee = joint(hip, 0, -L1, 0); part("shin", limb(.11, .095, L2 - .04), coal, knee); const foot = joint(knee, 0, -L2, 0); part("foot", () => { const g = new T.SphereGeometry(.13, 12, 9); g.scale(.95, .62, 1.45); g.translate(0, .02, .06); return g; }, coal, foot); return {hip, knee, foot, q, was: 0}; });
  const arms = [-1, 1].map(q => { const sh = joint(chest, q * .33, .36, 0); part("upper", limb(.1, .085, .22), coal, sh); const el = joint(sh, 0, -.22, 0); part("fore", limb(.085, .095, .19), coal, el); return {sh, el, q}; });
  const tongs = joint(arms[1].el, 0, -.24, .04); tongs.rotation.x = -1.35; for (const x of [-1, 1]) { const b = part("tong", () => new T.CylinderGeometry(.018, .018, .72, 6), gold, tongs, x * .05, -.3, 0, .01); b.rotation.z = x * .1; part("tip", () => { const g = new T.SphereGeometry(.045, 8, 6); g.scale(.6, 1.5, 1); return g; }, gold, tongs, x * .085, -.68, 0, .01); } part("loop", () => new T.TorusGeometry(.05, .018, 6, 14), gold, tongs, 0, .08, 0, .01);
  let tag = null, bub = null, bt = 0; const label = t => { if (tag) scrap(tag); tag = pill(t, self ? "#c4552f" : "#1d2547"); tag.position.y = 2.25; o.add(tag); }; if (name) label(name);
  let ph = rnd(1), amp = 0, run = 0, lastV = 0, lean = 0, bank = 0, lastRy = 0, blow = 0, sitK = 0, blink = rnd(4, 1), seen = rnd(9);
  const reach = (l, ty, tz, pitch) => { const d = clamp(Math.hypot(ty, tz), .06, L1 + L2 - .002), b = -Math.atan2(tz, -ty), al = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), be = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)); l.hip.rotation.x = b - al; l.knee.rotation.x = be; l.foot.rotation.x = -(b - al + be) + pitch; };
  return {o, label,
    color(i) { sc.forEach(m => m.material = wool[i]); }, say(t) { if (bub) scrap(bub); bub = pill(t, "#faf4e6", "#43302a"); bub.position.y = 2.75; o.add(bub); bt = 3; }, remove() { S.remove(o); if (tag) scrap(tag); if (bub) scrap(bub); },
    /* speed: 실제 이동 속도(m/s). 위상은 이동 거리로만 나아가므로 디딘 발이 미끄러지지 않는다 */
    update(dt, s, {x, z, ry, speed, sit}, step) {
      o.position.set(x, 0, z); o.rotation.y = ry; amp += ((speed > .15 ? clamp(speed / 1.6, .25, 1) : 0) - amp) * (1 - Math.exp(-10 * dt)); run += (clamp((speed - 2.9) / 2, 0, 1) - run) * (1 - Math.exp(-6 * dt)); sitK += ((sit ? 1 : 0) - sitK) * (1 - Math.exp(-6 * dt));
      const stride = mix(1.08, 2.15, run), duty = mix(.62, .4, run), L = stride * duty * amp; ph = (ph + speed * dt / stride) % 1;
      const w = ph * PI * 2, acc = (speed - lastV) / Math.max(dt, .001), yawV = Math.atan2(Math.sin(ry - lastRy), Math.cos(ry - lastRy)) / Math.max(dt, .001); lastV = speed; lastRy = ry; lean += (clamp(acc * .018, -.16, .16) + run * .2 + amp * .045 - lean) * (1 - Math.exp(-8 * dt)); bank += (clamp(-yawV * speed * .012, -.16, .16) - bank) * (1 - Math.exp(-7 * dt));
      const idle = 1 - amp, br = calm ? 0 : Math.sin(s * 1.9 + seen), shift = calm ? 0 : Math.sin(s * .55 + seen) * idle * (1 - sitK), bob = -Math.cos(w * 2 + .5) * mix(.022, .055, run) * amp;
      const hipY = mix(.545 - .05 * amp - .02 * run + bob, .2, sitK), swayX = Math.sin(w) * .04 * amp * (1 - run * .5) + shift * .025;
      body.position.set(swayX, hipY, 0); body.rotation.set(lean * (1 - sitK) - sitK * .06, Math.sin(w) * -.13 * amp, Math.sin(w) * -.05 * amp + bank + shift * -.02);
      chest.rotation.set(sitK * .1, Math.sin(w) * .26 * amp, Math.sin(w) * .035 * amp); chest.scale.set(1 - br * .006, 1 + br * .012, 1 - br * .006);
      const look = calm ? 0 : Math.sin(s * .37 + seen * 2) * Math.max(0, Math.sin(s * .21 + seen)) * .45 * idle; head.rotation.set(-lean * .7 + bob * .8 + sitK * .08 + br * .008, -Math.sin(w) * .12 * amp + look, -bank * .6 + Math.sin(w) * .02 * amp);
      legs.forEach((l, i) => { const f = (ph + i * .5) % 1; let fz, fy = 0, pt = 0; if (f < duty) { const u = f / duty; fz = L * (.5 - u); pt = u < .16 ? -(1 - u / .16) * .38 : u > .62 ? ((u - .62) / .38) ** 1.4 * .7 : 0; fy = u > .62 ? ((u - .62) / .38) ** 1.6 * .07 : 0; } else { const u = (f - duty) / (1 - duty); fz = L * (-.5 + smooth(u)); fy = Math.sin(PI * Math.min(1, u * 1.08)) ** 1.1 * mix(.13, .25, run) + (1 - u) ** 2 * .07; pt = mix(.7, -.38, smooth(u)); }
        if (l.was > f && amp > .4 && step) step(l.q, run); l.was = f; reach(l, .075 + fy * amp - hipY + .03, fz, pt * amp); l.hip.rotation.y = l.hip.rotation.z = 0;
        if (sitK > .01) { l.hip.rotation.x = mix(l.hip.rotation.x, -1.42, sitK); l.knee.rotation.x = mix(l.knee.rotation.x, .32, sitK); l.foot.rotation.x = mix(l.foot.rotation.x, -.25, sitK); l.hip.rotation.y = l.q * .28 * sitK; } });
      arms.forEach(a => { const sw = Math.sin(w + (a.q > 0 ? 0 : PI)) * mix(.55, 1.05, run) * amp; let rx = sw - .08 + br * .02, el = -mix(.28, 1.35, run) * amp - .22 - Math.max(0, -sw) * .35; if (a.q > 0) { el -= .35 * (1 - run); } rx = mix(rx, a.q > 0 ? -.75 + (calm ? 0 : Math.sin(s * .8) * .06) : -.5, sitK); el = mix(el, -.65, sitK); let rz = a.q * mix(.3, .2, amp); if (bt > 1.4 && a.q < 0) { rx = -2.5; rz = -.35 + Math.sin(s * 10) * .25; el = -.35; } a.sh.rotation.set(rx, 0, rz); a.el.rotation.x = el; });
      blow += ((clamp(speed * .2, 0, 1.15)) - blow) * (1 - Math.exp(-4 * dt)); tail.forEach((t, i) => { const fl = calm ? 0 : Math.sin(s * (3 + speed * 1.6) - i * .9 + seen) * (.05 + speed * .035); t.rotation.x = (i ? .22 : .62) * blow + .06 + fl; t.rotation.z = fl * .7 - bank * .5; });
      if ((blink -= dt) < 0) blink = rnd(5, 2); const cl = blink < .13 ? .12 : sitK > .5 ? .72 : 1; eyes.forEach(e => e.scale.y = cl); if (bub && (bt -= dt) < 0) { scrap(bub); bub = null; } } };
}

/* ── 불꽃과 입자 ── */
const flame = (n, w, h, size) => Array.from({length: n}, () => { const s = orb("#ff7a2a", size, 0); s.userData = {t: rnd(1), v: rnd(1.5, .85), x: rnd(w, -w), z: rnd(.12, -.12), w, h, size}; return s; });
const kilnFire = flame(16, .7, 3, 1.5), campFire = flame(8, .2, 1, .6), topGlow = orb("#ff8a3a", 7, .4), mouthGlow = orb("#ff7a2e", 12, .4), campGlow = orb("#ff8436", 4.4, .4); topGlow.position.set(0, 1.9, KZ); mouthGlow.position.set(0, 1.4, KZ);
/* 만화풍 불길: 노이즈로 일렁이는 세 겹 불꽃 */
const blazeMat = () => new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {t: {value: 0}, k: {value: 0}, o: {value: rnd(50)}}, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec2 v;uniform float t,k,o;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float y=v.y,x=(v.x-.5)*2.;float a=n(vec2(x*1.6+o,y*2.6-t*2.1)),b=n(vec2(x*4.+o,y*5.-t*3.4));float m=a*.68+b*.32;x+=(a-.5)*1.15*y+sin(t*1.7+o+y*3.)*.09*y;
float w=pow(1.-y,.72)*smoothstep(-.14,.2,y)*.92;float d=w*(.42+1.05*m)-abs(x)-y*y*.12;if(d<0.)discard;
vec3 c=mix(vec3(.88,.24,.07),vec3(.42,.16,.88),k),e=mix(vec3(1.,.53,.13),vec3(.66,.36,1.),k),g=mix(vec3(1.,.82,.36),vec3(.88,.7,1.),k),i=mix(vec3(1.,.96,.76),vec3(.98,.93,1.),k);
vec3 q=mix(c,e,smoothstep(.09,.14,d));q=mix(q,g,smoothstep(.25,.31,d+(1.-y)*.05));q=mix(q,i,smoothstep(.44,.52,d+(1.-y)*.08));gl_FragColor=vec4(q,smoothstep(0.,.035,d)*(.95-.25*y));}`});
const tongue = (w, h, x, y, z) => { const g = new T.PlaneGeometry(w, h); g.translate(0, h / 2, 0); const m = new T.Mesh(g, blazeMat()); m.position.set(x, y, z); m.renderOrder = 2; S.add(m); return m; };
const bigFire = [tongue(3, 4.3, 0, .15, KZ), tongue(1.9, 2.9, -.55, .15, KZ + .35), tongue(1.8, 2.6, .6, .15, KZ + .45)], smallFire = [tongue(1.15, 1.6, FIRE[0], .12, FIRE[1])]; campGlow.position.set(FIRE[0], .7, FIRE[1]);
const smoke = Array.from({length: 12}, (_, i) => { const s = orb("#bdb6cf", 2, 0, false); s.userData.t = i / 12; return s; }), wisps = Array.from({length: 7}, (_, i) => { const s = orb("#e6e9ff", .4, 0, false); s.userData.t = i / 7; return s; });
const EM = 90, ePos = new Float32Array(EM * 3).fill(-99), embers = Array.from({length: EM}, () => ({t: 9, l: 1})), eGeo = new T.BufferGeometry(); eGeo.setAttribute("position", new T.BufferAttribute(ePos, 3)); const ePts = new T.Points(eGeo, new T.PointsMaterial({map: dot, size: .3, color: lin("#ffb04a"), transparent: true, depthWrite: false, blending: T.AdditiveBlending})); ePts.frustumCulled = false; S.add(ePts);
const spit = (x, y, z, k) => { const e = embers.find(e => e.t > e.l); if (e) Object.assign(e, {x, y, z, vx: rnd(k, -k), vy: rnd(3.2, 1.2), vz: rnd(k, -k), t: 0, l: rnd(3, 1.2)}); };
const flies = cloud(Array.from({length: 46}, () => [R(28, -28), R(2.4, .5), R(24, -24)]), .42, "#e6f59a"), flyBase = flies.geometry.attributes.position.array.slice();
const puffs = Array.from({length: 14}, () => { const s = orb("#c9b08e", .3, 0, false); s.userData.t = 9; return s; }); let puffI = 0; const puff = (x, z) => { const p = puffs[puffI++ % 14]; p.position.set(x, .12, z); p.userData.t = 0; };
const risers = [], glitter = [];
function star(n, own, sparkle, count) { for (let i = 0; i < n; i++) { const s = orb("#ffe6b0", 1.5, 1); s.material.fog = false; risers.push({s, t: -i * .35, to: V(...starAt(count + 1 + i))}); } for (let i = 0; i < 26; i++) spit(rnd(1, -1), 2.6, KZ + rnd(1, -1), 1.1); if (sparkle) for (let i = 0; i < 44; i++) { const s = orb(["#ffd9f2", "#cfe3ff", "#fff1b8", "#d9ffe9"][i % 4], rnd(.5, .22), 1); s.position.set(rnd(7, -7), rnd(8.5, 4), KZ + rnd(8, -3)); glitter.push({s, t: 0, l: rnd(7, 3.5), vx: rnd(.4, -.4), p: rnd(6)}); } }

/* ── 길찾기 ── */
const C = .5, GW = Math.ceil(WX * 2 / C), GH = Math.ceil(WZ * 2 / C), walk = new Uint8Array(GW * GH), cx = i => (i + .5) * C - WX, cz = j => (j + .5) * C - WZ; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) walk[j * GW + i] = free(cx(i), cz(j)) ? 1 : 0;
{ /* 갇힌 칸은 목적지에서 뺀다 */ const q = [], ok = new Uint8Array(GW * GH), s = Math.floor((17 + WZ) / C) * GW + Math.floor(WX / C); q.push(s); ok[s] = 1; for (let h = 0; h < q.length; h++) for (const d of [1, -1, GW, -GW]) { const n = q[h] + d; if (walk[n] && !ok[n]) { ok[n] = 1; q.push(n); } } walk.set(ok); }
const clear = (a, b) => { const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / .2); for (let i = 0; i <= n; i++) if (!free(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n))) return false; return true; };
const cell = (x, z) => { let b = -1, bd = 1e9; for (let k = 0; k < walk.length; k++) if (walk[k]) { const d = (cx(k % GW) - x) ** 2 + (cz(k / GW | 0) - z) ** 2; if (d < bd) { bd = d; b = k; } } return b; };
function route(x0, z0, x, z) { const s = cell(x0, z0), e = cell(x, z), from = new Int32Array(GW * GH).fill(-1), q = [s]; from[s] = s; for (let h = 0; h < q.length && from[e] < 0; h++) for (const d of [1, -1, GW, -GW, GW + 1, GW - 1, 1 - GW, -1 - GW]) { const n = q[h] + d; if (walk[n] && from[n] < 0) { from[n] = q[h]; q.push(n); } } if (from[e] < 0) return []; const r = [free(x, z) ? [x, z] : [cx(e % GW), cz(e / GW | 0)]]; for (let k = e; k !== s; k = from[k]) r.push([cx(k % GW), cz(k / GW | 0)]); r.reverse(); const o = []; let p = [x0, z0]; for (let i = 0; i < r.length;) { let j = r.length - 1; while (j > i && !clear(p, r[j])) j--; o.push(p = r[j]); i = j + 1; } return o; }

/* ── 카메라와 조작 ── */
const view = {yaw: 0, pitch: .26, dist: 8.5}, eye = V(26, 17, 34), look = V(0, 2, 0), want = V(0, 0, 0), aim = V(0, 0, 0); let first = true, near = 9.5, touched = 0; const ray = new T.Raycaster(), ptr = new Map(); let moved = 0, pinch = 0;
canvas.addEventListener("pointerdown", e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; pinch = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} });
canvas.addEventListener("pointermove", e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (ptr.size > 1) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.dist = clamp(view.dist * pinch / d, 4.5, 20); pinch = d; return; } if (moved > 8) { view.yaw -= dx * .0055; view.pitch = clamp(view.pitch + dy * .004, .14, 1.15); touched = performance.now(); } });
const up = e => { const had = ptr.delete(e.pointerId); if (had && !ptr.size && moved <= 8 && e.type === "pointerup") { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const h = ray.intersectObjects(targets, false)[0]; if (h) return onTap(h.object.userData.k); const p = ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), 0), V(0, 0, 0)); if (p && Math.abs(p.x) < WX && Math.abs(p.z) < WZ) onTap("ground", p.x, p.z); } };
canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); canvas.addEventListener("wheel", e => { view.dist = clamp(view.dist + e.deltaY * .008, 4.5, 20); }, {passive: true});
const mark = new T.Mesh(new T.RingGeometry(.26, .34, 28), new T.MeshBasicMaterial({color: lin("#ffe2ae"), transparent: true, opacity: .8, depthWrite: false})); mark.rotation.x = -PI / 2; mark.position.y = .13; S.add(mark);
function size() { const w = innerWidth, h = innerHeight; gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 56 : 42; cam.updateProjectionMatrix(); } addEventListener("resize", size); size();

const fire = (list, x, y, z, dt, heat, a, b) => { for (const f of list) { const u = f.userData; u.t += dt * u.v * (calm ? .35 : 1.1) * (1 + heat * .3); if (u.t > 1) { u.t = 0; u.x = rnd(u.w, -u.w); } const q = 1 - u.t; f.position.set(x + u.x * (1 - u.t * .7), y + u.t * u.h * (1 + heat * .25), z + u.z); const k = u.size * (.35 + q * .75) * (1 + heat * .2); f.scale.set(k * .75, k * 1.25, 1); f.material.opacity = Math.min(1, u.t * 7) * q * .32; f.material.color.copy(q > .55 ? b : a); } };
const FA = lin("#ff5a1c"), FB = lin("#ffb545"), PA = lin("#7a35ff"), PB = lin("#d59cff"); let heat = 0;

function tick(dt, s, st) {
  const pw = st.purple, a = pw ? PA : FA, b = pw ? PB : FB, fl = calm ? 1 : .88 + .08 * Math.sin(s * 11) + .06 * Math.sin(s * 17.3); heat += ((st.match ? .4 : 0) + st.blaze + st.breath * .5 - heat) * Math.min(1, dt * 2);
  for (const m of bigFire.concat(smallFire)) { m.material.uniforms.t.value = s * (calm ? .3 : 1); m.material.uniforms.k.value += ((pw ? 1 : 0) - m.material.uniforms.k.value) * Math.min(1, dt * 3); m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z); } bigFire.forEach(m => m.scale.set(1 + heat * .1, 1 + heat * .22, 1)); smallFire[0].scale.y = 1 + st.breath * .35;
  fire(kilnFire, 0, .7, KZ, dt, heat, a, b); fire(campFire, FIRE[0], .3, FIRE[1], dt, st.breath, a, b); kilnLight.intensity = (2.7 + heat) * fl; kilnLight.color.copy(pw ? lin("#a566ff") : lin("#ff8436")); campLight.intensity = (1.4 + st.breath * .6) * fl; campLight.color.copy(kilnLight.color);
  for (const [g, o] of [[topGlow, .34], [mouthGlow, .34], [campGlow, .36]]) { g.material.opacity = (o + heat * .1) * fl; g.material.color.copy(a); }
  if (!calm) { bulbs.material.opacity = .72 + .12 * Math.sin(s * 1.7); lamps.material.opacity = .46 + .05 * Math.sin(s * 2.3); if (Math.random() < dt * (7 + heat * 16)) spit(rnd(.7, -.7), rnd(3.2, 1.6), KZ + rnd(.7, -.7), .6); if (Math.random() < dt * 2.5) spit(FIRE[0], .8, FIRE[1], .3); }
  embers.forEach((e, i) => { if (e.t > e.l) { ePos[i * 3 + 1] = -99; return; } e.t += dt; e.x += (e.vx + Math.sin(e.t * 4 + i) * .4) * dt; e.y += e.vy * dt; e.z += e.vz * dt; ePos.set([e.x, e.y, e.z], i * 3); }); eGeo.attributes.position.needsUpdate = true; ePts.material.color.copy(b);
  if (!calm) for (const m of smoke) { const u = m.userData; u.t = (u.t + dt * .09) % 1; m.position.set(Math.sin(u.t * 6 + s * .1) * (.3 + u.t * 1.6) + u.t * 1.6, 4.4 + u.t * 11, KZ - u.t * 1.5); m.scale.setScalar(1.6 + u.t * 5); m.material.opacity = .13 * Math.sin(u.t * PI); }
  for (const m of wisps) { const u = m.userData; u.t = (u.t + dt * .15) % 1; m.visible = st.incense; m.position.set(11.6 + Math.sin(u.t * 7 + s) * u.t * .35, 1.3 + u.t * 2.6, -14.1); m.scale.setScalar(.2 + u.t * .7); m.material.opacity = .4 * Math.sin(u.t * PI); }
  if (!calm) { const p = flies.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, flyBase[i * 3] + Math.sin(s * .4 + i) * 1.6, flyBase[i * 3 + 1] + Math.sin(s * .7 + i * 2) * .5, flyBase[i * 3 + 2] + Math.cos(s * .35 + i * 1.3) * 1.6); p.needsUpdate = true; flies.material.opacity = .65 + .3 * Math.sin(s * 1.8); for (const m of mist) { const u = m.userData; u.a += dt * .004; m.position.x = Math.cos(u.a) * u.r; m.position.z = Math.sin(u.a) * u.r; } water.position.y = .06 + Math.sin(s * .9) * .012; }
  for (const p of puffs) { const u = p.userData; if (u.t > 1) { p.material.opacity = 0; continue; } u.t += dt * 2.2; p.position.y = .12 + u.t * .16; p.scale.setScalar(.22 + u.t * .5); p.material.opacity = Math.max(0, .34 * (1 - u.t)); }
  for (let i = risers.length; i--;) { const r = risers[i]; r.t += dt / 3.4; if (r.t < 0) { r.s.position.y = -50; continue; } if (r.t >= 1) { S.remove(r.s); r.s.material.dispose(); risers.splice(i, 1); continue; } const k = r.t ** 2.4; r.s.position.set(mix(0, r.to.x, k) + Math.sin(r.t * 9) * (1 - r.t) * .8, mix(3.2, r.to.y, k) + r.t * (1 - r.t) * 22, mix(KZ, r.to.z, k)); r.s.scale.setScalar(1.5 + k * 9); }
  for (let i = glitter.length; i--;) { const g = glitter[i]; g.t += dt; if (g.t > g.l) { S.remove(g.s); g.s.material.dispose(); glitter.splice(i, 1); continue; } g.s.position.y -= dt * .7; g.s.position.x += (g.vx + Math.sin(g.t * 2 + g.p) * .3) * dt; g.s.material.opacity = (1 - g.t / g.l) * (.6 + .4 * Math.sin(g.t * 9 + g.p)); }
  burnStars.geometry.setDrawRange(0, Math.min(st.stars, MAXSTAR)); burnStars.material.opacity = calm ? .95 : .85 + .12 * Math.sin(s * 1.6);
  /* NPC */
  for (const n of actors) { const toCam = Math.atan2(cam.position.x - n.x, cam.position.z - n.z), d = Math.hypot(st.x - n.x, st.z - n.z), toMe = Math.atan2(st.x - n.x, st.z - n.z); let off = st.mode === "play" && d < 6 ? clamp(Math.atan2(Math.sin(toMe - toCam), Math.cos(toMe - toCam)), -.42, .42) : Math.sin(s * .3 + n.x) * .1; n.face += (off - n.face) * (1 - Math.exp(-4 * dt)); n.o.rotation.y = toCam + n.face; n.l.visible = st.mode !== "rest"; const fly = n.fly ? .3 + (calm ? 0 : Math.sin(s * 2.1) * .09) : 0; n.m.position.y = fly;
    if (!calm) { const P = n.p.array, B = n.rest, flap = n.fly ? .55 + .5 * Math.sin(s * 9) : 0; for (let i = 0; i < P.length; i += 3) { const x = B[i], y = B[i + 1], v = y / n.h; let X = x + Math.sin(s * .9 + n.x) * .035 * v * v * (n.k === "turtle" ? .3 : 1), Y = y * (1 + Math.sin(s * 1.7 + n.x) * .012), Z = B[i + 2] + Math.sin(s * .7 + n.z) * .03 * v * v; if (n.fly) { const c = .055 * n.W, w = x > c + .17 * n.W ? x - c - .17 * n.W : x < c - .2 * n.W && v > .5 ? x - c + .2 * n.W : 0; if (w) { X -= w * (1 - Math.cos(flap)); Z -= Math.abs(w) * Math.sin(flap); } } P[i] = X; P[i + 1] = Y; P[i + 2] = Z; } n.p.needsUpdate = true; }
    if (n.fly) { mothGlow.position.set(-.37 * n.W, fly + n.h * .28, .3).applyMatrix4(n.o.matrixWorld); mothGlow.material.opacity = .5 * fl; }
    if (n.k === "turtle") steam.forEach((m, i) => { const t = (s * .22 + i / 5) % 1; m.position.set(.02 * n.W + Math.sin(t * 6 + i) * .08, n.h * .99 + t * .8, .25).applyMatrix4(n.o.matrixWorld); m.scale.setScalar(.18 + t * .35); m.material.opacity = calm ? 0 : .32 * Math.sin(t * PI); }); }
  /* 카메라 */
  mark.visible = !!st.goal; if (st.goal) { mark.position.x = st.goal[0]; mark.position.z = st.goal[1]; mark.scale.setScalar(calm ? 1 : 1 + Math.sin(s * 5) * .1); }
  const tallScreen = innerWidth < innerHeight;
  if (st.mode === "intro") { const o = .2 + (calm ? 0 : Math.sin(s * .06) * .22), r = tallScreen ? 47 : 36; want.set(Math.sin(o) * r, tallScreen ? 21 : 15, Math.cos(o) * r - 2); aim.set(tallScreen ? 0 : -Math.cos(o) * 7, tallScreen ? -7 : 1.4, tallScreen ? -2 : -2 + Math.sin(o) * 7); }
  else if (st.mode === "rest") { const o = .35 + (calm ? 0 : Math.sin(s * .05) * .35), r = tallScreen ? 11.5 : 8.6; want.set(FIRE[0] + Math.sin(o) * r, 3.7, FIRE[1] + Math.cos(o) * r); aim.set(FIRE[0] - .9, 1.7, FIRE[1] - 1.6); }
  else if (st.mode === "burn") { const o = .72 + (calm ? 0 : Math.sin(s * .11) * .12), r = tallScreen ? 8 : 6; want.set(Math.sin(o) * r, 1.9, KZ + Math.cos(o) * r); aim.set(0, tallScreen ? 1.3 : 1.75, KZ); }
  else { if (st.speed > .5 && performance.now() - touched > 1600 && !st.goal) { const back = st.ry + PI, d = Math.atan2(Math.sin(back - view.yaw), Math.cos(back - view.yaw)); view.yaw += d * (1 - Math.min(1, Math.abs(d) / PI)) * dt * .9; }
    let d = view.dist; const c = Math.cos(view.pitch), dir = [Math.sin(view.yaw) * c, Math.sin(view.pitch), Math.cos(view.yaw) * c]; for (let k = 1.2; k < d; k += .3) { const x = st.x + dir[0] * k, y = 1.5 + dir[1] * k, z = st.z + dir[2] * k; if (tall.some(t => y < t[3] && Math.hypot(x - t[0], z - t[1]) < t[2]) || (y < 3.3 && (Math.abs(x) > WX - .6 || Math.abs(z) > WZ - .6))) { d = Math.max(2.4, k - .3); break; } } near += (d - near) * (1 - Math.exp(-(d < near ? 14 : 3) * dt)); want.set(st.x + dir[0] * near, 1.5 + dir[1] * near, st.z + dir[2] * near); aim.set(st.x, mix(2.5, 1.4, clamp((view.pitch - .2) / .6, 0, 1)), st.z); }
  const e = first ? 1 : 1 - Math.exp(-(st.mode === "play" ? st.settle : st.mode === "burn" ? 2.6 : 1.6) * dt); first = false; eye.lerp(want, e); look.lerp(aim, e); cam.position.copy(eye); cam.lookAt(look); gl.render(S, cam);
}
return {tick, avatar, route, free, star, puff, view, seats: SEATS, fire: FIRE, SCOL, triangles, info: gl.info};
} };
