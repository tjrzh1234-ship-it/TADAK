/* 숯 아바타의 몸과 걷기 동작 */

// 숯 아바타
const SCARF_COLORS = ['#6d9a5b', '#d0432f', '#e0a430', '#4c86c0', '#e08aa6'];
const GEO = {},
  dark = new T.MeshBasicMaterial({
    color: toColor('#100b0d'),
  }),
  eyeM = new T.MeshBasicMaterial({
    color: toColor('#ffd98a').multiplyScalar(1.5),
  }),
  ember = new T.MeshBasicMaterial({
    color: toColor('#ff7a2e').multiplyScalar(2.2),
  });
const lathe = (p, n = 24) =>
  new T.LatheGeometry(
    p.map(a => new T.Vector2(...a)),
    Math.round(n * 1.6)
  );

const part = (k, make, mat, parent, x = 0, y = 0, z = 0) => {
  const m = new T.Mesh((GEO[k] ??= make()), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};

const joint = (p, x, y, z) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  },
  limb = (r1, r2, l) => () =>
    lathe(
      [
        [0, r1],
        [r1 * 0.7, r1 * 0.7],
        [r1, 0],
        [r2, -l],
        [r2 * 0.7, -l - r2 * 0.7],
        [0, -l - r2],
      ].reverse(),
      12
    );
const THIGH = 0.27,
  SHIN = 0.25;

function avatar(c, name, self) {
  const o = new T.Group();
  world3d.add(o);
  blobShadow(o, 0.5);
  const U = charUniforms(),
    coal = charMaterial(U, {
      color: '#4a4244',
      coal: 1,
      roughness: 0.92,
    }),
    gold = charMaterial(U, {
      color: '#d9a650',
      roughness: 0.35,
      metalness: 0.4,
    }),
    wool = SCARF_COLORS.map(c =>
      charMaterial(U, {
        color: c,
        roughness: 1,
      })
    );
  lightChar(U, 0, 1, 15, 0);
  const body = joint(o, 0, 0.53, 0),
    chest = joint(body, 0, 0, 0),
    head = joint(chest, 0, 0.54, 0);
  part(
    'body',
    () =>
      lathe(
        [
          [0, -0.2],
          [0.2, -0.18],
          [0.35, -0.06],
          [0.41, 0.1],
          [0.38, 0.28],
          [0.3, 0.44],
          [0.2, 0.56],
          [0, 0.58],
        ],
        22
      ),
    coal,
    chest
  );
  part(
    'head',
    () => {
      const g = lathe(
          [
            [0, -0.1],
            [0.2, -0.07],
            [0.36, 0.07],
            [0.43, 0.28],
            [0.41, 0.46],
            [0.31, 0.62],
            [0.17, 0.74],
            [0.08, 0.86],
            [0.025, 0.97],
            [0, 1],
          ],
          24
        ),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = Math.max(0, p.getY(i) - 0.55);
        p.setX(i, p.getX(i) - k * k * 0.5);
      }
      g.computeVertexNormals();
      return g;
    },
    coal,
    head
  );
  const tuft = part(
    'tuft',
    () =>
      lathe(
        [
          [0, 0],
          [0.1, 0],
          [0.08, 0.1],
          [0.03, 0.22],
          [0, 0.26],
        ],
        10
      ),
    coal,
    head,
    -0.22,
    0.56,
    0
  );
  tuft.rotation.z = 0.5;
  const eyes = [-0.155, 0.155].map(x => {
    const e = part(
      'eye',
      () => {
        const g = new T.SphereGeometry(0.07, 20, 14);
        g.scale(0.82, 1.25, 0.5);
        return g;
      },
      eyeM,
      head,
      x,
      0.3,
      0.385,
      0.012
    );
    e.rotation.y = x * 2.3;
    return e;
  });
  part(
    'smile',
    () => {
      const g = new T.TorusGeometry(0.065, 0.013, 6, 12, PI);
      g.rotateZ(PI);
      return g;
    },
    dark,
    head,
    0,
    0.2,
    0.432,
    0
  );
  for (const x of [-0.27, 0.27]) {
    const s = orb('#ff7a3a', 0.26, 0.32);
    world3d.remove(s);
    s.position.set(x, 0.19, 0.34);
    head.add(s);
  }
  for (const [x, y, z, q] of [
    [0.3, 0.52, 0.24, head],
    [-0.2, 0.62, 0.24, head],
    [-0.38, 0.4, 0.16, head],
    [0.22, 0.06, 0.345, chest],
    [-0.27, 0.16, 0.3, chest],
    [0.1, -0.08, 0.32, chest],
    [-0.1, 0.2, -0.37, chest],
    [0.2, 0.5, -0.33, head],
    [-0.18, 0.3, -0.4, head],
  ])
    part('ember', () => new T.SphereGeometry(0.018, 6, 5), ember, q, x, y, z, 0);
  const sc = [];
  for (const [y, r] of [
    [0.47, 0.29],
    [0.57, 0.27],
  ]) {
    const t = part(
      'ring' + r,
      () => {
        const g = new T.TorusGeometry(r, 0.095, 18, 120),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            y = p.getY(i),
            z = p.getZ(i),
            a = Math.atan2(y, x),
            q = Math.hypot(x, y),
            b = Math.atan2(z, q - r),
            k = 0.095 * (1 + 0.13 * Math.abs(Math.sin(a * 17 + b * 1.5)) - 0.05),
            c = r + Math.cos(b) * k;
          p.setXYZ(i, Math.cos(a) * c, Math.sin(a) * c, Math.sin(b) * k);
        }
        g.computeVertexNormals();
        g.rotateX(PI / 2);
        return g;
      },
      wool[c],
      chest,
      0,
      y,
      0
    );
    sc.push(t);
  }
  const tail = [];
  let tp = joint(chest, -0.24, 0.5, -0.16);
  tp.rotation.y = 0.5;
  for (let i = 0; i < 4; i++) {
    const t = joint(tp, 0, i ? -0.15 : 0, 0),
      m = part(
        'tail',
        () => new K.RoundedBoxGeometry(0.2, 0.17, 0.07, 3, 0.028),
        wool[c],
        t,
        0,
        -0.075,
        0,
        0.016
      );
    sc.push(m);
    tail.push(t);
    tp = t;
  }
  for (const x of [-0.07, 0, 0.07])
    sc.push(part('fringe', () => new T.BoxGeometry(0.035, 0.1, 0.035), wool[c], tp, x, -0.2, 0, 0.01));
  const legs = [-1, 1].map(q => {
    const hip = joint(body, q * 0.17, -0.03, 0);
    part('thigh', limb(0.13, 0.11, THIGH), coal, hip);
    const knee = joint(hip, 0, -THIGH, 0);
    part('shin', limb(0.11, 0.095, SHIN - 0.04), coal, knee);
    const foot = joint(knee, 0, -SHIN, 0);
    part(
      'foot',
      () => {
        const g = new T.SphereGeometry(0.13, 22, 16);
        g.scale(0.95, 0.62, 1.45);
        g.translate(0, 0.02, 0.06);
        return g;
      },
      coal,
      foot
    );
    return {
      hip,
      knee,
      foot,
      q,
      was: 0,
    };
  });
  const arms = [-1, 1].map(q => {
    const sh = joint(chest, q * 0.33, 0.36, 0);
    part('upper', limb(0.1, 0.085, 0.22), coal, sh);
    const el = joint(sh, 0, -0.22, 0);
    part('fore', limb(0.085, 0.095, 0.19), coal, el);
    return {
      sh,
      el,
      q,
    };
  });
  const tongs = joint(arms[1].el, 0, -0.24, 0.04);
  tongs.rotation.x = -1.35;
  for (const x of [-1, 1]) {
    const b = part(
      'tong',
      () => new T.CylinderGeometry(0.018, 0.018, 0.72, 12),
      gold,
      tongs,
      x * 0.05,
      -0.3,
      0,
      0.01
    );
    b.rotation.z = x * 0.1;
    part(
      'tip',
      () => {
        const g = new T.SphereGeometry(0.045, 8, 6);
        g.scale(0.6, 1.5, 1);
        return g;
      },
      gold,
      tongs,
      x * 0.085,
      -0.68,
      0,
      0.01
    );
  }
  part('loop', () => new T.TorusGeometry(0.05, 0.018, 6, 14), gold, tongs, 0, 0.08, 0, 0.01);
  let tag = null,
    bub = null,
    bt = 0;
  const label = t => {
    if (tag) scrap(tag);
    tag = pill(t, self ? '#c4552f' : '#1d2547');
    tag.position.y = 2.25;
    o.add(tag);
  };
  if (name) label(name);
  let ph = random(1),
    amp = 0,
    run = 0,
    lastV = 0,
    lean = 0,
    bank = 0,
    lastRy = 0,
    blow = 0,
    sitK = 0,
    onLog = 0,
    blink = random(4, 1),
    seen = random(9);
  const reach = (l, ty, tz, pitch) => {
    const d = clamp(Math.hypot(ty, tz), 0.06, THIGH + SHIN - 0.002),
      b = -Math.atan2(tz, -ty),
      al = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1)),
      be = PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1));
    l.hip.rotation.x = b - al;
    l.knee.rotation.x = be;
    l.foot.rotation.x = -(b - al + be) + pitch;
  };
  return {
    o,
    label,
    color(i) {
      sc.forEach(m => (m.material = wool[i]));
    },
    say(t) {
      if (bub) scrap(bub);
      bub = pill(t, '#faf4e6', '#43302a');
      bub.position.y = 2.75;
      o.add(bub);
      bt = 3;
    },
    remove() {
      world3d.remove(o);
      if (tag) scrap(tag);
      if (bub) scrap(bub);
    },
    /* speed: 실제 이동 속도(m/s). 위상은 이동 거리로만 나아가므로 디딘 발이 미끄러지지 않는다 */
    update(dt, s, { x, z, ry, speed, sit }, step) {
      lightChar(U, x, 1, z, dt);
      // sit: 1은 바닥, 2는 통나무
      if (sit) onLog = sit === 2 ? 1 : 0;
      o.rotation.y = ry;
      amp += ((speed > 0.15 ? clamp(speed / 1.6, 0.25, 1) : 0) - amp) * (1 - Math.exp(-10 * dt));
      run += (clamp((speed - 2.9) / 2, 0, 1) - run) * (1 - Math.exp(-6 * dt));
      sitK += ((sit ? 1 : 0) - sitK) * (1 - Math.exp(-6 * dt));
      o.position.set(x, 0.07 + 0.66 * onLog * sitK, z);
      const stride = mixValue(1.08, 2.15, run),
        duty = mixValue(0.62, 0.4, run),
        L = stride * duty * amp;
      ph = (ph + (speed * dt) / stride) % 1;
      const w = ph * PI * 2,
        acc = (speed - lastV) / Math.max(dt, 0.001),
        yawV = Math.atan2(Math.sin(ry - lastRy), Math.cos(ry - lastRy)) / Math.max(dt, 0.001);
      lastV = speed;
      lastRy = ry;
      lean += (clamp(acc * 0.018, -0.16, 0.16) + run * 0.2 + amp * 0.045 - lean) * (1 - Math.exp(-8 * dt));
      bank += (clamp(-yawV * speed * 0.012, -0.16, 0.16) - bank) * (1 - Math.exp(-7 * dt));
      const idle = 1 - amp,
        br = calm ? 0 : Math.sin(s * 1.9 + seen),
        shift = calm ? 0 : Math.sin(s * 0.55 + seen) * idle * (1 - sitK),
        bob = -Math.cos(w * 2 + 0.5) * mixValue(0.022, 0.055, run) * amp;
      const hipY = mixValue(0.545 - 0.05 * amp - 0.02 * run + bob, 0.2, sitK),
        swayX = Math.sin(w) * 0.04 * amp * (1 - run * 0.5) + shift * 0.025;
      body.position.set(swayX, hipY, 0);
      body.rotation.set(
        lean * (1 - sitK) - sitK * 0.06,
        Math.sin(w) * -0.13 * amp,
        Math.sin(w) * -0.05 * amp + bank + shift * -0.02
      );
      chest.rotation.set(sitK * 0.1, Math.sin(w) * 0.26 * amp, Math.sin(w) * 0.035 * amp);
      chest.scale.set(1 - br * 0.006, 1 + br * 0.012, 1 - br * 0.006);
      const look = calm
        ? 0
        : Math.sin(s * 0.37 + seen * 2) * Math.max(0, Math.sin(s * 0.21 + seen)) * 0.45 * idle;
      head.rotation.set(
        -lean * 0.7 + bob * 0.8 + sitK * 0.08 + br * 0.008,
        -Math.sin(w) * 0.12 * amp + look,
        -bank * 0.6 + Math.sin(w) * 0.02 * amp
      );
      legs.forEach((l, i) => {
        const f = (ph + i * 0.5) % 1;
        let fz,
          fy = 0,
          pt = 0;
        if (f < duty) {
          const u = f / duty;
          fz = L * (0.5 - u);
          pt = u < 0.16 ? -(1 - u / 0.16) * 0.38 : u > 0.62 ? ((u - 0.62) / 0.38) ** 1.4 * 0.7 : 0;
          fy = u > 0.62 ? ((u - 0.62) / 0.38) ** 1.6 * 0.07 : 0;
        } else {
          const u = (f - duty) / (1 - duty);
          fz = L * (-0.5 + smooth(u));
          fy = Math.sin(PI * Math.min(1, u * 1.08)) ** 1.1 * mixValue(0.13, 0.25, run) + (1 - u) ** 2 * 0.07;
          pt = mixValue(0.7, -0.38, smooth(u));
        }
        if (l.was > f && amp > 0.4 && step) step(l.q, run);
        l.was = f;
        reach(l, 0.075 + fy * amp - hipY + 0.03, fz, pt * amp);
        l.hip.rotation.y = l.hip.rotation.z = 0;
        if (sitK > 0.01) {
          l.hip.rotation.x = mixValue(l.hip.rotation.x, -1.42, sitK);
          l.knee.rotation.x = mixValue(l.knee.rotation.x, onLog ? 1.2 : 0.32, sitK);
          l.foot.rotation.x = mixValue(l.foot.rotation.x, -0.25, sitK);
          l.hip.rotation.y = l.q * 0.28 * sitK;
        }
      });
      arms.forEach(a => {
        const sw = Math.sin(w + (a.q > 0 ? 0 : PI)) * mixValue(0.55, 1.05, run) * amp;
        let rx = sw - 0.08 + br * 0.02,
          el = -mixValue(0.28, 1.35, run) * amp - 0.22 - Math.max(0, -sw) * 0.35;
        if (a.q > 0) {
          el -= 0.35 * (1 - run);
        }
        rx = mixValue(rx, a.q > 0 ? -0.75 + (calm ? 0 : Math.sin(s * 0.8) * 0.06) : -0.5, sitK);
        el = mixValue(el, -0.65, sitK);
        let rz = a.q * mixValue(0.3, 0.2, amp);
        if (bt > 1.4 && a.q < 0) {
          rx = -2.5;
          rz = -0.35 + Math.sin(s * 10) * 0.25;
          el = -0.35;
        }
        a.sh.rotation.set(rx, 0, rz);
        a.el.rotation.x = el;
      });
      blow += (clamp(speed * 0.2, 0, 1.15) - blow) * (1 - Math.exp(-4 * dt));
      tail.forEach((t, i) => {
        const fl = calm ? 0 : Math.sin(s * (3 + speed * 1.6) - i * 0.9 + seen) * (0.05 + speed * 0.035);
        t.rotation.x = (i ? 0.22 : 0.62) * blow + 0.06 + fl;
        t.rotation.z = fl * 0.7 - bank * 0.5;
      });
      if ((blink -= dt) < 0) blink = random(5, 2);
      const cl = blink < 0.13 ? 0.12 : sitK > 0.5 ? 0.72 : 1;
      eyes.forEach(e => (e.scale.y = cl));
      if (bub && (bt -= dt) < 0) {
        scrap(bub);
        bub = null;
      }
    },
  };
}
