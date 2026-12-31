/* 불꽃놀이. 정해진 시각에 밤이 깊어지고, 폭죽이 오른 뒤 하늘에 응원 글귀가 뜬다.
   시작 시각을 씨앗으로 순서를 정하므로, 같은 때 들어온 사람은 모두 같은 폭죽을 본다 */
// 장면이 바뀌는 때(초). 전체 60초
const SHOW = { first: 4.5, finale: 31, last: 40.5, words: 44, wordsEnd: 55, end: 60 };
const SHOW_COLORS = ['#ffd27a', '#ff8f6e', '#ff9ecb', '#8fd0ff', '#a6f0c4', '#c9a8ff', '#fff1d8'].map(c => toColor(c));

const Fireworks = (() => {
  const DISTANCE = 62;
  const POOL = 36000;
  const night = { value: 0 };
  let flash = 0;
  const flashColor = new T.Color(1, 1, 1);

  // ---- 별 ----
  const starSpots = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const around = random() * PI * 2;
    const up = 0.08 + random() ** 0.8 * 1.35;
    starSpots.set([Math.cos(around) * Math.cos(up) * 172, Math.sin(up) * 172, Math.sin(around) * Math.cos(up) * 172], i * 3);
  }
  const starShape = new T.BufferGeometry();
  starShape.setAttribute('position', new T.BufferAttribute(starSpots, 3));
  const nightStars = new T.Points(
    starShape,
    new T.PointsMaterial({
      color: '#fff4dc',
      size: 1.9,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    })
  );
  nightStars.frustumCulled = false;
  sky.add(nightStars);

  // ---- 불티. 자리 계산은 그래픽 카드가 하고, 여기서는 태어난 값만 넣는다 ----
  const shape = new T.BufferGeometry();
  const slots = {};
  for (const [name, size] of [['position', 3], ['speed', 3], ['tint', 3], ['life', 4], ['look', 3]]) {
    slots[name] = new T.BufferAttribute(new Float32Array(POOL * size), size);
    slots[name].setUsage(T.DynamicDrawUsage);
    shape.setAttribute(name, slots[name]);
  }
  slots.life.array.fill(-999);
  const sparkMaterial = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 }, scale: { value: 600 } },
    vertexShader: `
      attribute vec3 speed, tint, look;  // look: 크기, 무게, 반짝임
      attribute vec4 life;               // 태어난 때, 수명, 꼬리 순서(초), 공기 저항
      uniform float time, scale;
      varying vec3 vTint;
      varying float vGlow;
      void main() {
        float age = time - life.x - life.z;
        float left = 1.0 - age / life.y;
        if (age < 0.0 || left <= 0.0) { gl_Position = vec4(9.0, 9.0, 9.0, 1.0); gl_PointSize = 0.0; return; }
        vec3 p = position + speed * (1.0 - exp(-life.w * age)) / life.w;
        p.y -= look.y * age * age;
        vec4 seen = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * seen;
        float tail = 1.0 - clamp(life.z * 3.2, 0.0, 0.85);
        float twinkle = 1.0;
        if (look.z > 0.0 && left < 0.6) {
          float beat = floor(time * 14.0) + position.x * 7.0 + speed.y * 31.0 + speed.x * 17.0;
          twinkle = step(0.55, fract(sin(beat * 12.9898) * 43758.5453)) * 1.6;
        }
        vGlow = pow(left, 1.2) * tail * twinkle;
        vTint = mix(vec3(1.0, 0.95, 0.85), tint, smoothstep(0.0, 0.12, age / life.y));
        gl_PointSize = max(1.5, look.x * tail * (0.55 + 0.45 * left) * scale / -seen.z);
      }`,
    fragmentShader: `
      varying vec3 vTint;
      varying float vGlow;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float glow = (1.0 - smoothstep(0.15, 1.0, d)) * vGlow;
        gl_FragColor = vec4(vTint * glow * 1.7, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sparks = new T.Points(shape, sparkMaterial);
  sparks.frustumCulled = false;
  sparks.renderOrder = 1;
  sparks.visible = false;
  world3d.add(sparks);

  let cursor = 0;
  function spark(at, from, speed, tint, { life = 2, drag = 1.6, size = 0.6, weight = 0.7, glitter = 0, tail = 7, gap = 0.03 }) {
    for (let i = 0; i < tail; i++) {
      const n = cursor++ % POOL;
      slots.position.setXYZ(n, from.x, from.y, from.z);
      slots.speed.setXYZ(n, speed.x, speed.y, speed.z);
      slots.tint.setXYZ(n, tint.r, tint.g, tint.b);
      slots.life.setXYZW(n, at, life, i * gap, drag);
      slots.look.setXYZ(n, size, weight, glitter);
    }
  }
  const upload = () => Object.values(slots).forEach(slot => (slot.needsUpdate = true));

  // ---- 폭죽 종류 ----
  const go = new T.Vector3();
  const ball = roll => {
    const y = roll() * 2 - 1;
    const a = roll() * PI * 2;
    const r = Math.sqrt(1 - y * y);
    return go.set(Math.cos(a) * r, y, Math.sin(a) * r);
  };
  const KINDS = {
    round(at, p, side, colors, roll, big) {
      for (let i = 0; i < 130 * big; i++)
        spark(at, p, ball(roll).multiplyScalar((13 + roll() * 2) * big), colors[i % 2 ? 0 : 1], { life: 1.9 + roll() * 0.5 });
      for (let i = 0; i < 40; i++)
        spark(at, p, ball(roll).multiplyScalar(6 * big), colors[2], { life: 1.5, tail: 3 });
    },
    // 금빛으로 길게 늘어지는 버드나무
    willow(at, p, side, colors, roll, big) {
      for (let i = 0; i < 100 * big; i++)
        spark(at, p, ball(roll).multiplyScalar((9 + roll() * 4) * big), SHOW_COLORS[0], {
          life: 3 + roll() * 0.9,
          drag: 1.1,
          weight: 0.85,
          size: 0.5,
          tail: 12,
          gap: 0.05,
          glitter: 1,
        });
    },
    ring(at, p, side, colors, roll, big) {
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * PI * 2;
        const flat = go.copy(side).multiplyScalar(Math.cos(a) * 14 * big);
        flat.y += Math.sin(a) * 14 * big;
        spark(at, p, flat, colors[0], { life: 2, size: 0.7 });
      }
      for (let i = 0; i < 60; i++) spark(at, p, ball(roll).multiplyScalar(6), colors[1], { life: 1.7, glitter: 1 });
    },
    heart(at, p, side, colors, roll, big) {
      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * PI * 2;
        const x = 16 * Math.sin(a) ** 3;
        const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
        const flat = go.copy(side).multiplyScalar(x * 0.85 * big);
        flat.y += y * 0.85 * big;
        spark(at, p, flat, SHOW_COLORS[2], { life: 2.5, size: 0.75, weight: 0.45 });
      }
    },
    // 잘게 반짝이는 국화
    glitter(at, p, side, colors, roll, big) {
      for (let i = 0; i < 150 * big; i++)
        spark(at, p, ball(roll).multiplyScalar((6 + roll() * 9) * big), colors[i % 3], {
          life: 2.4 + roll() * 0.7,
          size: 0.55,
          tail: 3,
          glitter: 1,
        });
    },
  };

  const seeded = seed => () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  function makePlan(seed) {
    const roll = seeded((seed % 2147483000) + 7);
    const plan = [];
    const add = (t, big = 1, kind) => {
      const names = ['round', 'round', 'willow', 'ring', 'glitter', 'heart'];
      const first = Math.floor(roll() * SHOW_COLORS.length);
      plan.push({
        t,
        big,
        kind: kind || names[Math.floor(roll() * names.length)],
        colors: [0, 2, 5].map(n => SHOW_COLORS[(first + n) % SHOW_COLORS.length]),
        side: (roll() - 0.5) * 1.15,
        up: roll(),
        seed: Math.floor(roll() * 1e9) + 1,
      });
    };
    for (let t = SHOW.first; t < SHOW.finale; t += 0.75 + roll() * 0.85) {
      add(t, 0.85 + roll() * 0.3);
      if (roll() < 0.3) add(t + 0.25);
    }
    for (let t = SHOW.finale; t < SHOW.last - 1.5; t += 0.32) add(t, 0.8 + roll() * 0.35);
    for (const n of [0, 1, 2]) add(SHOW.last - 0.6 + n * 0.3, 1.25, 'willow');
    return plan;
  }

  // 지금 보고 있는 쪽 하늘에서 터지게 한다
  const facing = new T.Vector3();
  function spot(side, up) {
    cam.getWorldDirection(facing);
    const around = Math.atan2(facing.x, facing.z) + side * Math.min(1, cam.aspect * 0.75);
    const lift = clamp(Math.asin(facing.y) + 0.08 + up * 0.2, 0.24, 0.75);
    return {
      place: new T.Vector3(
        cam.position.x + Math.sin(around) * Math.cos(lift) * DISTANCE,
        cam.position.y + Math.sin(lift) * DISTANCE,
        cam.position.z + Math.cos(around) * Math.cos(lift) * DISTANCE
      ),
      side: new T.Vector3(Math.cos(around), 0, -Math.sin(around)),
    };
  }

  const RISE = 1.15;
  let plan = null,
    planSeed = null,
    bursts = [];
  function launch(shot, s) {
    const { place, side } = spot(shot.side, shot.up);
    const from = place.clone();
    from.y = 1;
    // 올라가는 꼬리
    go.set(0, ((place.y - 1) * 0.9) / (1 - Math.exp(-0.9 * RISE)), 0);
    spark(s, from, go, SHOW_COLORS[0], { life: RISE, drag: 0.9, weight: 0, size: 0.45, tail: 12, gap: 0.03 });
    bursts.push({ at: s + RISE, place, side, shot });
    upload();
  }
  function burst({ place, side, shot }, s) {
    KINDS[shot.kind](s, place, side, shot.colors, seeded(shot.seed), shot.big);
    flash = Math.min(1, flash + 0.4 * shot.big);
    flashColor.copy(shot.colors[0]);
    upload();
    World.onBoom?.(shot.big, shot.kind === 'glitter' || shot.kind === 'willow');
  }

  // ---- 응원 글귀 ----
  let words = null;
  function makeWords(text) {
    const tall = cam.aspect < 1;
    const half = text.lastIndexOf(' ', Math.ceil(text.length / 2) + 1);
    const lines = tall || text.length > 18 ? [text.slice(0, half), text.slice(half + 1)] : [text];
    const px = 110;
    const font = `${px}px "Yeon Sung", "Malgun Gothic", sans-serif`;
    const ruler = document.createElement('canvas').getContext('2d');
    ruler.font = font;
    const w = Math.ceil(Math.max(...lines.map(l => ruler.measureText(l).width))) + 80;
    const h = Math.round(px * 1.3 * lines.length + 60);
    const paper = document.createElement('canvas');
    paper.width = w;
    paper.height = h;
    const g = paper.getContext('2d', { willReadFrequently: true });
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    const write = () => lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * px * 1.3));
    write();
    const dots = g.getImageData(0, 0, w, h).data;
    const spots = [];
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) if (dots[(y * w + x) * 4 + 3] > 130) spots.push(x, y);
    const sight = 2 * Math.tan((cam.fov * PI) / 360) * DISTANCE * cam.aspect;
    const unit = Math.min(50, sight * 0.86) / w;
    const count = spots.length / 2;
    const to = new Float32Array(count * 3);
    const wait = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      to.set([(spots[i * 2] - w / 2) * unit, (h / 2 - spots[i * 2 + 1]) * unit, 0], i * 3);
      wait[i] = Math.random();
    }
    const dotShape = new T.BufferGeometry();
    dotShape.setAttribute('position', new T.BufferAttribute(to, 3));
    dotShape.setAttribute('wait', new T.BufferAttribute(wait, 1));
    const dotMaterial = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: T.AdditiveBlending,
      uniforms: { t: { value: 0 }, out_: { value: 0 }, time: { value: 0 }, scale: { value: 600 }, unit: { value: unit } },
      vertexShader: `
        attribute float wait;
        uniform float t, out_, time, scale, unit;
        varying float vGlow;
        void main() {
          float k = clamp((t - wait * 0.7) / 1.5, 0.0, 1.0);
          k = 1.0 - (1.0 - k) * (1.0 - k) * (1.0 - k);
          vec3 p = position * k;
          p.y -= out_ * out_ * (2.0 + wait * 7.0);
          p.x += out_ * (wait - 0.5) * 2.0;
          vec4 seen = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * seen;
          vGlow = (0.7 + 0.5 * sin(time * 5.0 + wait * 60.0)) * (1.0 - smoothstep(wait * 0.5, 0.5 + wait * 0.5, out_)) * smoothstep(0.0, 0.1, k);
          gl_PointSize = max(1.5, unit * 6.5 * scale / -seen.z);
        }`,
      fragmentShader: `
        varying float vGlow;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vec3(1.5, 1.0, 0.45) * (1.0 - smoothstep(0.1, 1.0, d)) * vGlow, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    // 불티만으로는 획이 성겨서, 같은 글자를 은은하게 깔아 또렷하게 한다
    g.clearRect(0, 0, w, h);
    g.shadowColor = '#ffb04a';
    g.shadowBlur = 26;
    g.fillStyle = '#ffe9bd';
    write();
    const sheet = new T.Mesh(
      new T.PlaneGeometry(w * unit, h * unit),
      new T.MeshBasicMaterial({
        map: canvasTexture(paper),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
        fog: false,
      })
    );
    const points = new T.Points(dotShape, dotMaterial);
    points.frustumCulled = false;
    sheet.renderOrder = 3;
    points.renderOrder = 4;
    const group = new T.Group();
    group.add(sheet, points);
    world3d.add(group);
    return { group, sheet, points, placed: false };
  }
  function dropWords() {
    world3d.remove(words.group);
    for (const m of [words.sheet, words.points]) {
      m.geometry.dispose();
      m.material.map?.dispose();
      m.material.dispose();
    }
    words = null;
  }
  const spotNow = new T.Vector3();
  function showWords(t, s, dt, text) {
    if (!words) words = makeWords(text);
    const age = t - SHOW.words;
    const out = Math.max(0, t - (SHOW.wordsEnd - 1.6));
    cam.getWorldDirection(facing);
    const around = Math.atan2(facing.x, facing.z);
    const lift = clamp(Math.asin(facing.y) + (cam.fov * PI) / 180 * 0.17, 0.2, 0.9);
    spotNow
      .set(Math.sin(around) * Math.cos(lift), Math.sin(lift), Math.cos(around) * Math.cos(lift))
      .multiplyScalar(DISTANCE)
      .add(cam.position);
    // 고개를 돌리면 글귀도 천천히 따라온다
    words.group.position.lerp(spotNow, words.placed ? 1 - Math.exp(-3 * dt) : 1);
    words.placed = true;
    words.group.quaternion.copy(cam.quaternion);
    words.sheet.material.opacity = 0.92 * smoothStep(1, 2.4, age) * (1 - smoothStep(0, 1.1, out));
    const u = words.points.material.uniforms;
    u.t.value = age;
    u.out_.value = out;
    u.time.value = calm ? 0 : s;
    u.scale.value = pixelScale();
  }
  const pixelScale = () => renderer.domElement.height / (2 * Math.tan((cam.fov * PI) / 360));

  const SKY_DAY = new T.Color(1.9, 1.9, 1.9),
    SKY_NIGHT = new T.Color(0.42, 0.5, 0.82),
    FOG_DAY = toColor('#3f3b62'),
    FOG_NIGHT = toColor('#171a36'),
    AMBIENT = ambientLight.color.clone(),
    ENVIRONMENT = world3d.environmentIntensity;

  /* show: { t: 시작한 뒤 지난 초, seed, text } 또는 null. 고개를 얼마나 들지(0~1)를 돌려준다 */
  function update(dt, s, show) {
    const t = show ? show.t : -1;
    const goal = show ? smoothStep(0, 4.5, t) * (1 - smoothStep(SHOW.wordsEnd, SHOW.end, t)) : 0;
    const changed = Math.abs(goal - night.value) > 0.0005 || flash > 0.003;
    night.value += (goal - night.value) * (1 - Math.exp(-3 * dt));
    if (!show && night.value < 0.001) night.value = 0;
    flash *= Math.exp(-4.5 * dt);
    if (changed || night.value > 0) {
      const n = night.value;
      const pop = calm ? 0 : flash;
      skyM.color.copy(SKY_DAY).lerp(SKY_NIGHT, n);
      world3d.fog.color.copy(FOG_DAY).lerp(FOG_NIGHT, n);
      world3d.environmentIntensity = ENVIRONMENT * (1 - 0.6 * n);
      moonLight.intensity = 1.2 * (1 - 0.55 * n);
      ambientLight.intensity = 1 - 0.6 * n + pop * 0.9;
      ambientLight.color.copy(AMBIENT).lerp(flashColor, Math.min(0.7, pop));
      nightStars.material.opacity = 0.85 * n;
    }
    nightStars.visible = night.value > 0.01;
    // 글귀가 떠 있는 동안에는 달이 글자를 가리지 않게 물러난다
    const clear = show ? smoothStep(SHOW.words - 1.5, SHOW.words + 0.5, t) * (1 - smoothStep(SHOW.wordsEnd, SHOW.wordsEnd + 3, t)) : 0;
    moon.material.opacity = 1 - 0.94 * clear;
    halo.material.opacity = 0.3 * (1 - 0.9 * clear);

    sparks.visible = !!show && t > SHOW.first - 1;
    sparkMaterial.uniforms.time.value = s;
    sparkMaterial.uniforms.scale.value = pixelScale();
    if (!show) {
      plan = planSeed = null;
      bursts = [];
      if (words) dropWords();
      return 0;
    }
    if (planSeed !== show.seed) {
      planSeed = show.seed;
      plan = makePlan(show.seed);
      bursts = [];
    }
    while (plan.length && plan[0].t <= t) {
      const shot = plan.shift();
      // 늦게 들어온 사람에게 지난 폭죽을 몰아서 터뜨리지 않는다. 움직임을 줄인 설정이면 절반만 쏜다
      if (t - shot.t < 0.6 && !(calm && plan.length % 2)) launch(shot, s);
    }
    bursts = bursts.filter(b => {
      if (s < b.at) return true;
      burst(b, s);
      return false;
    });
    if (t > SHOW.words && t < SHOW.wordsEnd) showWords(t, s, dt, show.text);
    else if (words) dropWords();
    return smoothStep(1.5, 5.5, t) * (1 - smoothStep(SHOW.wordsEnd, SHOW.wordsEnd + 5, t));
  }
  return { update };
})();
World.showLength = SHOW.end;
World.showWords = SHOW.words;
