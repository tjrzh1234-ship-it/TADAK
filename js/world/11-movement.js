/* 길찾기와 카메라 조작 */

// 길찾기
const CELL = 0.5,
  GRID_W = Math.ceil((WALL_X * 2) / CELL),
  GRID_H = Math.ceil((WALL_Z * 2) / CELL),
  walk = new Uint8Array(GRID_W * GRID_H),
  cellX = i => (i + 0.5) * CELL - WALL_X,
  cellZ = j => (j + 0.5) * CELL - WALL_Z;
for (let j = 0; j < GRID_H; j++)
  for (let i = 0; i < GRID_W; i++) walk[j * GRID_W + i] = free(cellX(i), cellZ(j)) ? 1 : 0;
{
  /* 갇힌 칸은 목적지에서 뺀다 */ const q = [],
    ok = new Uint8Array(GRID_W * GRID_H),
    s = Math.floor((17 + WALL_Z) / CELL) * GRID_W + Math.floor(WALL_X / CELL);
  q.push(s);
  ok[s] = 1;
  for (let h = 0; h < q.length; h++)
    for (const d of [1, -1, GRID_W, -GRID_W]) {
      const n = q[h] + d;
      if (walk[n] && !ok[n]) {
        ok[n] = 1;
        q.push(n);
      }
    }
  walk.set(ok);
}

const clear = (a, b) => {
  const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.2);
  for (let i = 0; i <= n; i++)
    if (!free(mixValue(a[0], b[0], i / n), mixValue(a[1], b[1], i / n))) return false;
  return true;
};

const cell = (x, z) => {
  let b = -1,
    bd = 1e9;
  for (let k = 0; k < walk.length; k++)
    if (walk[k]) {
      const d = (cellX(k % GRID_W) - x) ** 2 + (cellZ((k / GRID_W) | 0) - z) ** 2;
      if (d < bd) {
        bd = d;
        b = k;
      }
    }
  return b;
};

function route(x0, z0, x, z) {
  const s = cell(x0, z0),
    e = cell(x, z),
    from = new Int32Array(GRID_W * GRID_H).fill(-1),
    q = [s];
  from[s] = s;
  for (let h = 0; h < q.length && from[e] < 0; h++)
    for (const d of [1, -1, GRID_W, -GRID_W, GRID_W + 1, GRID_W - 1, 1 - GRID_W, -1 - GRID_W]) {
      const n = q[h] + d;
      if (walk[n] && from[n] < 0) {
        from[n] = q[h];
        q.push(n);
      }
    }
  if (from[e] < 0) return [];
  const r = [free(x, z) ? [x, z] : [cellX(e % GRID_W), cellZ((e / GRID_W) | 0)]];
  for (let k = e; k !== s; k = from[k]) r.push([cellX(k % GRID_W), cellZ((k / GRID_W) | 0)]);
  r.reverse();
  const o = [];
  let p = [x0, z0];
  for (let i = 0; i < r.length;) {
    let j = r.length - 1;
    while (j > i && !clear(p, r[j])) j--;
    o.push((p = r[j]));
    i = j + 1;
  }
  return o;
}

// 카메라와 조작
const view = {
    yaw: 0,
    pitch: 0.26,
    dist: 8.5,
  },
  eye = vec3(26, 17, 34),
  look = vec3(0, 2, 0),
  want = vec3(0, 0, 0),
  aim = vec3(0, 0, 0);
let first = true,
  near = 9.5,
  touched = 0;
const ray = new T.Raycaster(),
  ptr = new Map();
let moved = 0,
  pinch = 0;
canvasEl.addEventListener('pointerdown', e => {
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 1) moved = 0;
  pinch = 0;
  try {
    canvasEl.setPointerCapture(e.pointerId);
  } catch {}
});
canvasEl.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p[0],
    dy = e.clientY - p[1];
  p[0] = e.clientX;
  p[1] = e.clientY;
  moved += Math.abs(dx) + Math.abs(dy);
  if (ptr.size > 1) {
    const [a, b] = [...ptr.values()],
      d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) view.dist = clamp((view.dist * pinch) / d, 4.5, 20);
    pinch = d;
    return;
  }
  if (moved > 8) {
    view.yaw -= dx * 0.0055;
    view.pitch = clamp(view.pitch + dy * 0.004, 0.14, 1.15);
    touched = performance.now();
  }
});

const up = e => {
  const had = ptr.delete(e.pointerId);
  if (had && !ptr.size && moved <= 8 && e.type === 'pointerup') {
    const r = canvasEl.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2),
      cam
    );
    // 다른 방문자를 눌렀는지. 가장 가까운 사람부터 본다
    const who = World.people()
      .filter(p => ray.ray.distanceSqToPoint(vec3(p.x, p.sit === 1 ? 0.8 : 1.15, p.z)) < 0.3)
      .sort((a, b) => Math.hypot(a.x - eye.x, a.z - eye.z) - Math.hypot(b.x - eye.x, b.z - eye.z))[0];
    if (who) return World.onTap('person', who.id);
    const h = ray.intersectObjects(targets, false)[0];
    if (h) return World.onTap(h.object.userData.k);
    const p = ray.ray.intersectPlane(new T.Plane(vec3(0, 1, 0), 0), vec3(0, 0, 0));
    if (p && Math.abs(p.x) < WALL_X && Math.abs(p.z) < WALL_Z) World.onTap('ground', p.x, p.z);
  }
};

canvasEl.addEventListener('pointerup', up);
canvasEl.addEventListener('pointercancel', up);
canvasEl.addEventListener(
  'wheel',
  e => {
    view.dist = clamp(view.dist + e.deltaY * 0.008, 4.5, 20);
  },
  {
    passive: true,
  }
);
const mark = new T.Mesh(
  new T.RingGeometry(0.24, 0.3, 36),
  new T.MeshBasicMaterial({
    color: toColor('#ffe2ae'),
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  })
);
mark.rotation.x = -PI / 2;
mark.position.y = 0.16;
world3d.add(mark);

function size() {
  const w = innerWidth,
    h = innerHeight,
    // 큰 모니터에서도 그리는 점의 수를 일정하게 묶어 둔다
    budget = [0.9e6, 1.1e6, 1.7e6, 2.1e6][quality],
    pr = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(budget / (w * h)));
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  if (quality) {
    comp.setPixelRatio(pr);
    comp.setSize(w, h);
  }
  cam.aspect = w / h;
  cam.fov = w < h ? 56 : 42;
  cam.updateProjectionMatrix();
}

if (quality) setupPostProcess();
addEventListener('resize', size);
size();
