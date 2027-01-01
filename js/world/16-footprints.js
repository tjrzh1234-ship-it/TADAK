/* 발밑. 무엇을 밟는지 알아내고, 발자국을 잠깐 남긴다 */
const onSlab = (x, z) => slabs.some(s => (x - s[0]) ** 2 + (z - s[1]) ** 2 < s[2] ** 2);

const inBush = (x, z) => bushes.some(b => (x - b.x) ** 2 + (z - b.z) ** 2 < b.r ** 2);

// 'snow', 'stone', 'dirt', 'grass' 가운데 하나
const surfaceAt = (x, z) => {
  const melted = Math.hypot(x, z - FIRE_Z) < 5 || Math.hypot(x - CAMP_FIRE[0], z - CAMP_FIRE[1]) < 2.4;
  if (weatherLook.uSnow.value > 0.35 && !melted) return 'snow';
  if (onSlab(x, z)) return 'stone';
  return dirtAmount(x, z) > 0.5 ? 'dirt' : 'grass';
};

const Footprints = (() => {
  const MANY = 260;
  // 색, 진하기, 남아 있는 시간(초). 숯이라 마른 땅과 돌에는 검댕이 묻는다
  const LOOKS = {
    dirt: { color: '#1d110d', dark: 0.8, stay: 9 },
    stone: { color: '#120d0e', dark: 0.66, stay: 7 },
    grass: { color: '#141d08', dark: 0.72, stay: 6 },
    snow: { color: '#39436f', dark: 0.74, stay: 26 },
  };
  for (const k in LOOKS) LOOKS[k].color = toColor(LOOKS[k].color);

  const quad = new T.PlaneGeometry(0.34, 0.5);
  quad.rotateX(-PI / 2);
  const shape = new T.InstancedBufferGeometry();
  shape.index = quad.index;
  shape.setAttribute('position', quad.attributes.position);
  shape.setAttribute('uv', quad.attributes.uv);
  const slots = {
    spot: new T.InstancedBufferAttribute(new Float32Array(MANY * 4), 4), // x, y, z, 방향
    time: new T.InstancedBufferAttribute(new Float32Array(MANY * 3).fill(-999), 3), // 찍힌 때, 남는 시간, 왼발/오른발
    tint: new T.InstancedBufferAttribute(new Float32Array(MANY * 4), 4),
  };
  for (const k in slots) {
    slots[k].setUsage(T.DynamicDrawUsage);
    shape.setAttribute(k, slots[k]);
  }
  const prints = new T.Mesh(
    shape,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
      uniforms: { now: { value: 0 } },
      vertexShader: `
        attribute vec4 spot, tint;
        attribute vec3 time;
        uniform float now;
        varying vec2 vPos;
        varying vec4 vTint;
        void main() {
          float age = now - time.x;
          float left = 1.0 - age / max(time.y, 0.01);
          if (left <= 0.0 || age < 0.0) { gl_Position = vec4(9.0, 9.0, 9.0, 1.0); return; }
          float s = sin(spot.w), c = cos(spot.w);
          vec3 p = vec3(position.x * c + position.z * s, position.y, -position.x * s + position.z * c);
          gl_Position = projectionMatrix * viewMatrix * vec4(p + spot.xyz, 1.0);
          vPos = vec2((uv.x - 0.5) * time.z, 0.5 - uv.y);
          vTint = vec4(tint.rgb, tint.a * smoothstep(0.0, 0.5, left) * smoothstep(0.0, 0.05, age));
        }`,
      fragmentShader: `
        varying vec2 vPos;
        varying vec4 vTint;
        void main() {
          // 앞꿈치와 뒤꿈치, 둥근 숯발
          float toe = length((vPos - vec2(0.03, 0.13)) / vec2(0.33, 0.25));
          float heel = length((vPos - vec2(-0.02, -0.24)) / vec2(0.24, 0.17));
          float foot = max(1.0 - smoothstep(0.72, 1.0, toe), 1.0 - smoothstep(0.7, 1.0, heel));
          if (foot < 0.01) discard;
          gl_FragColor = vec4(vTint.rgb, foot * vTint.a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  prints.frustumCulled = false;
  prints.renderOrder = 1;
  world3d.add(prints);

  let turn = 0;
  let clock = 0;
  const ground = (x, z, kind) =>
    kind === 'stone' || onSlab(x, z)
      ? 0.118
      : 0.1 * (valueNoise(x * 0.3 + 60, z * 0.3 + 90, 512) - 0.5) * (1 - dirtAmount(x, z)) + 0.02 + 0.03 * (1 - dirtAmount(x, z));

  // q는 왼발 -1, 오른발 1. 무엇을 밟았는지 돌려준다
  function press(x, z, ry, q) {
    const fx = x + Math.cos(ry) * q * 0.17 + Math.sin(ry) * 0.12;
    const fz = z - Math.sin(ry) * q * 0.17 + Math.cos(ry) * 0.12;
    const kind = surfaceAt(fx, fz);
    const { color, dark, stay } = LOOKS[kind];
    const n = turn++ % MANY;
    slots.spot.setXYZW(n, fx, ground(fx, fz, kind), fz, ry + q * 0.12);
    slots.time.setXYZ(n, clock, stay, q);
    slots.tint.setXYZW(n, color.r, color.g, color.b, dark);
    for (const k in slots) slots[k].needsUpdate = true;
    if (!calm && (kind === 'dirt' || kind === 'snow')) puffAt(fx, fz);
    return inBush(x, z) ? 'bush' : kind;
  }
  const update = s => {
    clock = s;
    prints.material.uniforms.now.value = s;
  };
  return { press, update };
})();
World.footprint = Footprints.press;
