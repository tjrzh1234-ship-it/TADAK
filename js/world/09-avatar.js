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

const ROAST_TIME = 30,
  SNACK_TIME = ROAST_TIME + 10.4;
const MARSH_WHITE = toColor('#fff6e8'),
  MARSH_GOLD = toColor('#f3d9ae'),
  MARSH_BROWN = toColor('#b9793f');

let heartTexture = null;
const heartMap = () =>
  (heartTexture ??= canvasTexture(
    canvas(96, 96, g => {
      g.fillStyle = '#ff8fa8';
      g.beginPath();
      g.moveTo(48, 84);
      g.bezierCurveTo(8, 56, 6, 20, 28, 16);
      g.bezierCurveTo(40, 14, 47, 24, 48, 32);
      g.bezierCurveTo(49, 24, 56, 14, 68, 16);
      g.bezierCurveTo(90, 20, 88, 56, 48, 84);
      g.fill();
    })
  ));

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
  const smile = part(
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
    bt = 0,
    waving = true;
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
  /* 마시멜로 굽기. t는 굽기 시작한 뒤 지난 시간(초)
     30초 굽기 → 한 입 물었다가 '앗 뜨거!' → 후후 불기 → 두 입에 먹기 → 만족 */
  let snackAt = -1,
    snackT = -1,
    snackOn = 0,
    said = 0,
    handOn = 0;
  let stick = null,
    marsh = null,
    steamPuffs = [];
  const mouth = part('mouth', () => new T.SphereGeometry(0.045, 14, 10), dark, head, 0, 0.17, 0.425);
  mouth.castShadow = false;
  mouth.visible = false;
  function makeStick() {
    stick = joint(chest, 0, 0, 0);
    part(
      'stick',
      () => {
        const g = new T.CylinderGeometry(0.013, 0.018, 1, 8);
        g.translate(0, 0.5, 0);
        return g;
      },
      charMaterial(U, { color: '#8a5c3f', roughness: 0.9 }),
      stick
    );
    marsh = part(
      'marsh',
      () => lathe([[0, -0.085], [0.06, -0.085], [0.084, -0.066], [0.09, 0], [0.084, 0.066], [0.06, 0.085], [0, 0.085]], 14),
      charMaterial(U, { color: '#fff6e8', roughness: 0.8 }),
      chest
    );
    steamPuffs = [0, 1, 2, 3].map(() => {
      const m = new T.Sprite(
        new T.SpriteMaterial({ map: puff, color: '#fff8ee', transparent: true, opacity: 0, depthWrite: false })
      );
      chest.add(m);
      return m;
    });
  }
  const DOWN = new T.Vector3(0, -1, 0),
    UP = new T.Vector3(0, 1, 0),
    hold = new T.Vector3(),
    tip = new T.Vector3(),
    aimDir = new T.Vector3(),
    bend = new T.Vector3(),
    upper = new T.Vector3(),
    qa = new T.Quaternion(),
    qb = new T.Quaternion();
  // 손이 target에 닿게 어깨와 팔꿈치를 굽힌다
  function reachHand(arm, target, weight) {
    aimDir.copy(target).sub(arm.sh.position);
    const far = clamp(aimDir.length(), 0.08, 0.455);
    aimDir.normalize();
    bend.set(arm.q * 0.7, -1, -0.2).addScaledVector(aimDir, -bend.dot(aimDir)).normalize();
    const cos = clamp((0.22 * 0.22 + far * far - 0.24 * 0.24) / (2 * 0.22 * far), -1, 1);
    upper.copy(aimDir).multiplyScalar(cos).addScaledVector(bend, Math.sqrt(1 - cos * cos));
    qa.setFromUnitVectors(DOWN, upper);
    aimDir.multiplyScalar(far).addScaledVector(upper, -0.22).normalize();
    qb.setFromUnitVectors(DOWN, aimDir).premultiply(qa.clone().invert());
    arm.sh.quaternion.slerp(qa, weight);
    arm.el.quaternion.slerp(qb, weight);
  }
  const within = (t, a, b) => t >= a && t < b;
  function snackPose(t, dt, s) {
    const u = t - ROAST_TIME;
    const hot = within(u, 1.35, 3) ? 1 - (u - 1.35) / 1.65 : 0;
    const blowing = within(u, 3.1, 4.6);
    const chewing = within(u, 5.7, 7.9);
    const happy = smoothStep(7.6, 8, u) * (1 - smoothStep(9.8, 10.3, u));

    // 0: 불 쪽으로 내밀기, 1: 입에 대기
    let near = smoothStep(0.1, 1.2, u);
    if (u > 1.35) near = 1 - 0.55 * smoothStep(1.35, 1.6, u) + 0.55 * smoothStep(4.7, 5.5, u);
    if (u > 5.7) near -= 0.12 * Math.sin(PI * clamp((u - 5.7) / 0.9, 0, 1));
    const away = smoothStep(7, 7.6, u);
    const sway = calm ? 0 : Math.sin(s * 1.3 + seen) * 0.03;
    const length = mixValue(1.15, 0.6, near);
    tip.set(mixValue(0.2 + sway, 0.02, near), mixValue(0.42 + sway, 0.73, near), mixValue(1.5, 0.5, near));
    aimDir.set(mixValue(0.12, 0.86, near), mixValue(-0.16, -0.5, near), mixValue(-1, -0.1, near)).normalize();
    hold.copy(tip).addScaledVector(aimDir, length);
    if (hot) hold.y += Math.sin(u * 34) * 0.03 * hot;
    hold.y -= away * 0.3;
    stick.position.copy(hold);
    stick.quaternion.setFromUnitVectors(UP, aimDir.multiplyScalar(-1));
    stick.scale.y = length + 0.06;
    stick.visible = away < 0.95;
    marsh.position.copy(hold).addScaledVector(aimDir, length);
    marsh.quaternion.copy(stick.quaternion);
    if (u < 0) marsh.rotateY(s * 0.9);

    // 하얀색에서 노릇하게, 조금씩 부풀면서 익는다
    const done = clamp(t / ROAST_TIME, 0, 1);
    marsh.material.color
      .copy(MARSH_WHITE)
      .lerp(MARSH_GOLD, smoothStep(0.25, 0.75, done))
      .lerp(MARSH_BROWN, smoothStep(0.7, 1, done) * 0.6);
    const size = 1.15 + 0.22 * done;
    marsh.scale.set(size, size * (u > 5.8 ? 0.5 : u > 1.35 ? 0.88 : 1), size);
    marsh.visible = u < 6.7;

    // 김: 다 익어 갈 때는 마시멜로에서, 뜨거울 때는 입에서
    steamPuffs.forEach((m, i) => {
      const k = (s * 0.8 + i / 4) % 1;
      const strong = hot ? 0.75 : blowing ? 0.5 : u > -6 && u < 1.35 ? 0.3 : 0;
      if (hot) m.position.set((i - 1.5) * 0.16 * (0.5 + k), 0.85 + k * 0.55, 0.5);
      else if (blowing) m.position.set(tip.x * k, 0.72 - k * 0.05, 0.5 + k * 0.35);
      else m.position.set(marsh.position.x, marsh.position.y + 0.1 + k * 0.4, marsh.position.z);
      m.scale.setScalar(0.12 + k * 0.24);
      m.material.opacity = calm ? 0 : strong * Math.sin(k * PI);
    });

    // 앗 뜨거: 폴짝 뛰며 고개를 젓고 왼손을 파닥인다
    if (hot && !calm) {
      o.position.y += Math.abs(Math.sin((u - 1.35) * 9)) * 0.16 * hot;
      head.rotation.y += Math.sin(u * 30) * 0.22 * hot;
      head.rotation.x -= 0.28 * hot;
      arms[0].sh.rotation.set(-2.3, 0, -0.5 + Math.sin(u * 32) * 0.4);
      arms[0].el.rotation.x = -0.5;
    }
    if (blowing) head.rotation.x += 0.1 + 0.06 * Math.sin(u * 8);
    if (chewing && !calm) {
      head.rotation.x += Math.sin(u * 13) * 0.035;
      head.scale.set(1 + 0.018 * Math.sin(u * 13), 1 - 0.018 * Math.sin(u * 13), 1);
    } else head.scale.set(1, 1, 1);
    if (happy && !calm) {
      body.rotation.z += Math.sin(u * 5) * 0.09 * happy;
      head.rotation.z += Math.sin(u * 5) * 0.12 * happy;
    }
    const open = hot ? 1.25 : within(u, 0.9, 1.35) || within(u, 5.3, 5.75) || within(u, 6.4, 6.7) ? 1.35 : blowing ? 0.55 : 0;
    mouth.visible = open > 0 || chewing;
    if (mouth.visible) mouth.scale.set(open || 0.9, open || 0.35 + 0.35 * Math.abs(Math.sin(u * 6.5)), 0.5);
    smile.visible = !mouth.visible;

    const lines = [[1.4, '앗 뜨거!'], [3.1, '후~ 후~'], [5.9, '냠냠'], [7.7, '맛있다!']];
    while (said < lines.length && u >= lines[said][0]) {
      if (u - lines[said][0] < 1) api.say(lines[said][1], false);
      said++;
    }
    return hot ? 1.3 : happy > 0.4 ? 0.14 : 1;
  }
  /* 토닥토닥. 해 주는 쪽은 상대 쪽 손을 뻗고, 받는 쪽은 눈을 감고 하트가 떠오른다 */
  const PAT_TIME = 2.6;
  let patT = -1,
    patWho = null,
    gotT = -1,
    hearts = null;
  const patSpot = new T.Vector3();
  function patPose(dt) {
    patT += dt;
    const weight = smoothStep(0, 0.35, patT) * (1 - smoothStep(PAT_TIME - 0.4, PAT_TIME, patT));
    patWho.o.getWorldPosition(patSpot);
    patSpot.y += patWho.sitting ? 0.95 : 1.25;
    chest.updateWorldMatrix(true, false);
    chest.worldToLocal(patSpot);
    // 상대가 있는 쪽 손. 마시멜로를 들고 있으면 빈손으로
    const right = patSpot.x > 0.05 && !snackOn;
    patSpot.y += 0.1 * Math.abs(Math.sin(patT * 8.5)) - 0.03;
    reachHand(arms[right ? 1 : 0], patSpot, weight);
    if (right) tongs.visible = weight < 0.2;
    if (!calm) body.rotation.z -= Math.sign(patSpot.x) * Math.min(1, Math.abs(patSpot.x)) * 0.12 * weight;
    if (patT > PAT_TIME) {
      patT = -1;
      patWho = null;
      if (!snackOn) tongs.visible = true;
    }
  }
  function pattedPose(dt) {
    gotT += dt;
    hearts ??= [0, 1, 2, 3].map(() => {
      const m = new T.Sprite(new T.SpriteMaterial({ map: heartMap(), transparent: true, opacity: 0, depthWrite: false, fog: false }));
      m.renderOrder = 4;
      o.add(m);
      return m;
    });
    const weight = smoothStep(0.2, 0.5, gotT) * (1 - smoothStep(2.6, 3.1, gotT));
    if (!calm) {
      const push = Math.abs(Math.sin(Math.min(gotT, PAT_TIME) * 8.5)) * weight;
      head.scale.set(1 + 0.03 * push, 1 - 0.05 * push, 1 + 0.03 * push);
      head.rotation.z += Math.sin(gotT * 4) * 0.07 * weight;
    }
    hearts.forEach((m, i) => {
      const k = clamp((gotT - 0.4 - i * 0.45) / 1.6, 0, 1);
      m.position.set((i % 2 ? 0.34 : -0.34) + Math.sin(k * 5 + i) * 0.1, (sitK > 0.5 ? 1.35 : 1.75) + k * 0.75, 0.1);
      m.scale.setScalar(0.2 + 0.12 * Math.sin(k * PI));
      m.material.opacity = Math.sin(k * PI);
    });
    if (gotT > 3.6) {
      gotT = -1;
      head.scale.set(1, 1, 1);
    }
    return 1 - 0.85 * weight;
  }

  const api = {
    // 다른 아바타를 토닥인다
    pat(other) {
      patT = 0;
      patWho = other;
      api.say('토닥토닥', false);
      bub.position.y = 2.8;
    },
    patted() {
      gotT = 0;
    },
    get sitting() {
      return sitK > 0.5;
    },
    o,
    label,
    color(i) {
      sc.forEach(m => (m.material = wool[i]));
    },
    // wave: 말하면서 왼손을 흔들지
    say(t, wave = true) {
      waving = wave;
      if (bub) scrap(bub);
      bub = pill(t, '#faf4e6', '#43302a');
      bub.position.y = tag ? 2.75 : 2.3;
      o.add(bub);
      bt = 3;
    },
    remove() {
      world3d.remove(o);
      if (tag) scrap(tag);
      if (bub) scrap(bub);
    },
    roast(on, from = 0) {
      snackOn = on ? 1 : 0;
      snackAt = -1;
      snackT = on ? from : -1;
      said = 0;
    },
    // 굽기 시작한 뒤 지난 시간. 안 굽고 있으면 -1
    get snack() {
      return snackOn ? snackT : -1;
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
        if (bt > 1.4 && a.q < 0 && waving) {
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
      let eyeOpen = cl;
      if (snackOn) {
        if (!stick) makeStick();
        if (snackAt < 0) snackAt = s - snackT;
        snackT = s - snackAt;
        if (snackT > SNACK_TIME) snackOn = 0;
        else eyeOpen = snackPose(snackT, dt, s) * (cl < 0.2 ? 0.2 : 1);
      }
      if (stick) {
        const holding = snackOn && stick.visible;
        handOn += ((holding ? 1 : 0) - handOn) * (1 - Math.exp(-9 * dt));
        if (handOn > 0.01) reachHand(arms[1], hold, handOn);
        tongs.visible = !holding;
        if (!snackOn) {
          stick.visible = marsh.visible = mouth.visible = false;
          smile.visible = true;
          head.scale.set(1, 1, 1);
          steamPuffs.forEach(m => (m.material.opacity = 0));
        }
      }
      if (patT >= 0) patPose(dt);
      if (gotT >= 0) eyeOpen *= pattedPose(dt);
      eyes.forEach(e => (e.scale.y = eyeOpen));
      if (bub && (bt -= dt) < 0) {
        scrap(bub);
        bub = null;
      }
    },
  };
  return api;
}
