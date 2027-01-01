/* 서울의 날씨를 마을에 옮긴다. 눈, 비, 흐린 하늘, 안개 */
const Weather = (() => {
  // ---- 마을을 위에서 내려다본 높이 그림 ----
  const roofMap = new T.WebGLRenderTarget(1024, 1024, { type: T.HalfFloatType });
  {
    const above = new T.OrthographicCamera(-36, 36, 36, -36, 1, 80);
    above.position.set(0, 60, 0);
    above.up.set(0, 0, -1);
    above.lookAt(0, 0, 0);
    above.updateMatrixWorld();
    const height = new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader: `
        varying float vHeight;
        void main() {
          vec4 p = modelMatrix * vec4(position, 1.0);
          vHeight = p.y;
          gl_Position = projectionMatrix * viewMatrix * p;
        }`,
      fragmentShader: `
        varying float vHeight;
        void main() { gl_FragColor = vec4(vHeight, 0.0, 0.0, 1.0); }`,
    });
    // 나뭇잎과 풀은 눈을 막지 않는 것으로 친다
    const thin = ['leaf', 'needle', 'grass', 'glow', 'ember', 'glass'].map(k => materials[k]?.m);
    const kept = town.children.map(m => [m, m.material, m.visible]);
    for (const [m, material] of kept) {
      if (!m.isMesh || thin.includes(material)) m.visible = false;
      else m.material = height;
    }
    const before = glRenderer.getRenderTarget();
    const shadows = glRenderer.shadowMap.autoUpdate;
    glRenderer.shadowMap.autoUpdate = false;
    glRenderer.setRenderTarget(roofMap);
    glRenderer.clear();
    glRenderer.render(town, above);
    glRenderer.setRenderTarget(before);
    glRenderer.shadowMap.autoUpdate = shadows;
    for (const [m, material, visible] of kept) {
      m.material = material;
      m.visible = visible;
    }
    height.dispose();
  }
  weatherLook.uRoof.value = roofMap.texture;

  // ---- 내리는 것. 카메라를 따라다니는 상자 안에서 계속 되풀이된다 ----
  const BOX = [30, 15, 30];
  const FLAKES = 6500;
  const DROPS = 3200;
  const common = {
    time: { value: 0 },
    eye: { value: cam.position },
    roof: { value: roofMap.texture },
    amount: { value: 0 },
    scale: { value: 600 },
  };
  const WRAP = `
    uniform float time, amount, scale;
    uniform vec3 eye;
    uniform sampler2D roof;
    const vec3 BOX = vec3(${BOX.map(n => n.toFixed(1)).join(', ')});
    vec3 wrap(vec3 p) {
      vec3 middle = eye + vec3(0.0, 2.0, 0.0);
      return mod(p - middle + BOX * 0.5, BOX) - BOX * 0.5 + middle;
    }
    float roofAt(vec2 p) { return texture2D(roof, (vec2(p.x, -p.y) + 36.0) / 72.0).r; }
  `;
  const own = () => ({ ...common, amount: { value: 0 } });
  const scatter = count => {
    const at = new Float32Array(count * 3);
    for (let i = 0; i < at.length; i++) at[i] = random() * BOX[i % 3];
    return at;
  };

  const snowShape = new T.BufferGeometry();
  snowShape.setAttribute('position', new T.BufferAttribute(scatter(FLAKES), 3));
  snowShape.setAttribute('own', new T.BufferAttribute(Float32Array.from({ length: FLAKES }, () => random()), 1));
  const snow = new T.Points(
    snowShape,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: own(),
      vertexShader: `
        ${WRAP}
        attribute float own;
        varying float vShow;
        void main() {
          float fall = 0.75 + own * 0.75;
          vec3 p = position;
          p.y -= time * fall;
          p.x += time * 0.28 + sin(time * (0.5 + own) + own * 40.0) * 0.45;
          p.z += cos(time * (0.4 + own * 0.8) + own * 70.0) * 0.4;
          p = wrap(p);
          vec4 seen = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * seen;
          float size = 0.034 + 0.05 * fract(own * 17.0);
          gl_PointSize = clamp(size * scale / -seen.z, 1.5, 26.0);
          vShow = step(own, amount) * smoothstep(0.0, 0.15, p.y - roofAt(p.xz)) * smoothstep(0.6, 1.8, -seen.z);
          if (vShow <= 0.0) gl_Position = vec4(9.0, 9.0, 9.0, 1.0);
        }`,
      fragmentShader: `
        varying float vShow;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vec3(0.86, 0.89, 1.0), (1.0 - smoothstep(0.25, 1.0, d)) * vShow * 0.85);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );

  const rainShape = new T.BufferGeometry();
  {
    const from = scatter(DROPS);
    const at = new Float32Array(DROPS * 6);
    const tail = new Float32Array(DROPS * 2);
    const mine = new Float32Array(DROPS * 2);
    for (let i = 0; i < DROPS; i++) {
      at.set(from.subarray(i * 3, i * 3 + 3), i * 6);
      at.set(from.subarray(i * 3, i * 3 + 3), i * 6 + 3);
      tail[i * 2 + 1] = 1;
      mine[i * 2] = mine[i * 2 + 1] = random();
    }
    rainShape.setAttribute('position', new T.BufferAttribute(at, 3));
    rainShape.setAttribute('tail', new T.BufferAttribute(tail, 1));
    rainShape.setAttribute('own', new T.BufferAttribute(mine, 1));
  }
  const rain = new T.LineSegments(
    rainShape,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: own(),
      vertexShader: `
        ${WRAP}
        attribute float tail, own;
        varying float vShow;
        void main() {
          float fall = 9.5 + own * 3.0;
          vec3 p = position;
          p.y -= time * fall;
          p.x += time * 0.9;
          p = wrap(p);
          vShow = step(own, amount) * step(roofAt(p.xz), p.y) * (1.0 - tail);
          p += vec3(-0.035, 0.42, 0.0) * tail;
          vec4 seen = viewMatrix * vec4(p, 1.0);
          vShow *= smoothstep(0.8, 2.5, -seen.z);
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: `
        varying float vShow;
        void main() {
          gl_FragColor = vec4(vec3(0.66, 0.72, 0.9), vShow * 0.5);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );

  // 빗방울이 바닥과 지붕에 튀는 자국
  const SPLASHES = 900;
  const splashShape = new T.BufferGeometry();
  splashShape.setAttribute('position', new T.BufferAttribute(scatter(SPLASHES), 3));
  splashShape.setAttribute('own', new T.BufferAttribute(Float32Array.from({ length: SPLASHES }, () => random()), 1));
  const splash = new T.Points(
    splashShape,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: own(),
      vertexShader: `
        ${WRAP}
        attribute float own;
        varying float vAge, vShow;
        void main() {
          float beat = time * 2.4 + own * 10.0;
          vAge = fract(beat);
          float turn = floor(beat);
          vec3 p = wrap(position + vec3(fract(turn * 0.618 + own) * 30.0, 0.0, fract(turn * 0.414 + own * 3.0) * 30.0));
          p.y = roofAt(p.xz) + 0.03;
          vec4 seen = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * seen;
          gl_PointSize = clamp((0.05 + 0.14 * vAge) * scale / -seen.z, 1.0, 40.0);
          vShow = step(own, amount);
        }`,
      fragmentShader: `
        varying float vAge, vShow;
        void main() {
          vec2 q = (gl_PointCoord - 0.5) * vec2(2.0, 4.4);
          float ring = 1.0 - smoothstep(0.0, 0.3, abs(length(q) - 0.75));
          gl_FragColor = vec4(vec3(0.7, 0.76, 0.92), ring * (1.0 - vAge) * vShow * 0.42);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  const falling = [snow, rain, splash];
  for (const thing of falling) {
    thing.frustumCulled = false;
    thing.visible = false;
    thing.renderOrder = 3;
    world3d.add(thing);
  }

  // 하늘을 덮는 구름
  const veil = new T.Mesh(
    new T.SphereGeometry(235, 24, 16),
    new T.MeshBasicMaterial({ color: '#77728f', side: T.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false })
  );
  veil.renderOrder = -2;
  sky.add(veil);

  const now = { snow: 0, rain: 0, lying: 0, cover: 0, fog: 0 };
  let started = false;
  const CLEAR_SKY = LOOK.sky.clone(),
    GREY_SKY = new T.Color(1.35, 1.38, 1.5),
    CLEAR_FOG = LOOK.fog.clone(),
    GREY_FOG = toColor('#5f5d7c');

  /* weather: { snow, rain, lying, cover, fog } 모두 0~1. 없으면 맑은 날 */
  function update(dt, s, weather) {
    for (const k in now) {
      const goal = weather?.[k] || 0;
      // 들어왔을 때는 이미 내리고 있던 것처럼, 그 뒤로는 천천히 바뀐다
      now[k] += (goal - now[k]) * (weather && !started ? 1 : 1 - Math.exp(-dt * 0.35));
      if (now[k] < 0.002 && !goal) now[k] = 0;
    }
    if (weather) started = true;
    weatherLook.uSnow.value = now.lying;
    weatherLook.uWet.value = now.rain > 0 ? 0.55 + 0.45 * now.rain : 0;
    weatherLook.uWet.value *= smoothStep(0, 0.3, now.rain);

    LOOK.sky.copy(CLEAR_SKY).lerp(GREY_SKY, now.cover);
    LOOK.fog.copy(CLEAR_FOG).lerp(GREY_FOG, now.cover);
    LOOK.moon = 1 - 0.96 * smoothStep(0.25, 0.85, now.cover);
    LOOK.stars = 1 - smoothStep(0.2, 0.8, now.cover);
    LOOK.light = 1 - 0.4 * now.cover;
    faintStars.material.opacity = 0.8 * LOOK.stars;
    brightStars.material.opacity = LOOK.stars;
    veil.material.opacity = 0.72 * now.cover;
    world3d.fog.density = 0.0085 + 0.005 * now.snow + 0.004 * now.rain + 0.03 * now.fog;

    common.time.value = calm ? 0 : s;
    common.scale.value = renderer.domElement.height / (2 * Math.tan((cam.fov * PI) / 360));
    snow.material.uniforms.amount.value = now.snow * (quality ? 1 : 0.5);
    rain.material.uniforms.amount.value = splash.material.uniforms.amount.value = now.rain * (quality ? 1 : 0.5);
    snow.visible = now.snow > 0;
    rain.visible = splash.visible = now.rain > 0;
  }
  return { update };
})();
