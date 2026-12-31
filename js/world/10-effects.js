/* NPC 배치, 불꽃, 불티, 반딧불, 화면 보정 */

// NPC 배치
const NPC_BUILDERS = {
    cat: catNPC,
    owl: owlNPC,
    moth: mothNPC,
    turtle: turtleNPC,
  },
  targets = [],
  proxy = new T.MeshBasicMaterial();
const actors = NPC_LIST.map(n => {
  const o = addGroup(world3d, n.x, 0, n.z),
    body = addGroup(o),
    U = charUniforms(),
    base = Math.atan2(-n.x * 0.55, FIRE_Z * 0.3 - n.z * 0.8 + (n.k === 'cat' ? 2 : 0)),
    anim = NPC_BUILDERS[n.k](body, U),
    H = {
      cat: 2.15,
      owl: 2.05,
      moth: 2.1,
      turtle: 1.95,
    }[n.k];
  body.scale.setScalar(n.h / H);
  blobShadow(o, n.k === 'turtle' ? 1.05 : 0.6);
  const l = pill(n.label);
  l.scale.multiplyScalar(0.74);
  l.position.y = n.h + 0.42 + (n.fly ? 0.45 : 0);
  o.add(l);
  const hit = new T.Mesh(new T.CylinderGeometry(0.85, 0.85, n.h, 10), proxy);
  hit.position.set(n.x, n.h / 2, n.z);
  hit.updateMatrixWorld();
  hit.userData.k = n.k;
  targets.push(hit);
  block(n.x, n.z, n.k === 'turtle' ? 1.15 : 0.68);
  o.rotation.y = base;
  lightChar(U, n.x, 1.2, n.z, 0);
  return {
    ...n,
    o,
    body,
    l,
    U,
    anim,
    base,
    face: base,
  };
});
const hot = new T.Mesh(new T.CylinderGeometry(1.2, 2, 3.8, 12), proxy);
hot.position.set(0, 1.9, FIRE_Z);
hot.userData.k = 'kiln';
hot.updateMatrixWorld();
targets.push(hot);
const steam = Array.from(
  {
    length: 6,
  },
  (_, i) => {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: puff,
        color: '#efe6ee',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    world3d.add(s);
    return s;
  }
);

// 불꽃
/* 불꽃 한 장. 아래에서 위로 흐르는 노이즈로 결을 만들고, 온도에 따라 검붉은색에서 흰 노란색까지 칠한다.
   얇은 장을 앞뒤로 여러 겹 세워 두어서 장작 사이로 불이 감아 오르는 것처럼 보인다 */
const flameMaterial = () =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: {
      time: { value: 0 },
      purple: { value: 0 },
      seed: { value: live(60) },
      power: { value: 0 },
      fade: { value: 1 },
    },
    vertexShader: `
      varying vec2 vPos;
      void main() {
        vPos = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vPos;
      uniform float time, purple, seed, power, fade;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 345.45));
        p += dot(p, p + 34.345);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                   mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float layers(vec2 p) {
        float sum = 0.0, amp = 0.5;
        for (int i = 0; i < 4; i++) {
          sum += amp * noise(p);
          p = mat2(1.62, 1.18, -1.18, 1.62) * p + 5.3;
          amp *= 0.5;
        }
        return sum / 0.9375;
      }
      void main() {
        float y = clamp(vPos.y, 0.0, 1.0);  // 가장자리에서는 0~1을 살짝 벗어나기도 한다
        float x = (vPos.x - 0.5) * 2.0;
        float speed = time * (1.0 + power * 0.25);

        // 바람에 휘는 큰 흐름과 가장자리의 잔떨림
        float sway = layers(vec2(x * 0.7 + seed, y * 1.2 - speed * 0.75)) - 0.5;
        float curl = layers(vec2(x * 2.2 + seed * 2.0 + sway * 2.0, y * 2.6 - speed * 1.7)) - 0.5;
        float bent = x + sway * 1.5 * y + curl * 0.75 * smoothstep(0.02, 0.7, y);

        // 위로 갈수록 가늘어지는 몸통
        float width = mix(0.62, 0.07, pow(y, 0.72)) * smoothstep(-0.05, 0.14, y);
        float body = 1.0 - abs(bent) / (width + 0.001);

        // 세로로 길게 찢어지는 불길의 결
        float tear = layers(vec2(bent * 3.4 + seed, y * 1.9 - speed * 2.3 + curl));
        float strand = 1.0 - abs(2.0 * noise(vec2(bent * 6.5 + curl * 3.0 + seed, y * 1.7 - speed * 2.8)) - 1.0);

        float heat = body * 0.95 + (tear - 0.5) * 2.1 - y * 0.55 + 0.12;
        heat = clamp(heat, 0.0, 1.0);
        heat *= mix(1.0, 0.45 + 0.75 * strand * strand, smoothstep(0.08, 0.6, y));
        heat *= (1.0 - smoothstep(0.45, 0.98, abs(x))) * (1.0 - smoothstep(0.7, 1.0, y));
        if (heat < 0.012) discard;

        float temp = heat * (1.22 - y * 0.78);
        vec3 color = mix(vec3(0.42, 0.035, 0.004), vec3(1.15, 0.24, 0.02), smoothstep(0.04, 0.34, temp));
        color = mix(color, vec3(1.7, 0.68, 0.1), smoothstep(0.3, 0.66, temp));
        color = mix(color, vec3(1.75, 1.05, 0.34), smoothstep(0.66, 1.05, temp));
        vec3 violet = mix(vec3(0.05, 0.008, 0.2), vec3(0.3, 0.05, 0.8), smoothstep(0.04, 0.4, temp));
        violet = mix(violet, vec3(0.78, 0.42, 1.3), smoothstep(0.5, 1.05, temp));
        color = mix(color, violet, purple);
        // 장작에 닿은 밑동은 푸르스름하고 투명하다
        color += vec3(0.02, 0.07, 0.3) * (1.0 - smoothstep(0.0, 0.13, y)) * (1.0 - purple);

        float alpha = smoothstep(0.0, 0.5, heat) * fade;
        gl_FragColor = vec4(color * alpha * 0.56, alpha * mix(0.46, 0.56, purple));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

const flameSheet = (width, height, x, y, z) => {
  const shape = new T.PlaneGeometry(width, height);
  shape.translate(0, height / 2, 0);
  const sheet = new T.Mesh(shape, flameMaterial());
  sheet.position.set(x, y, z);
  sheet.renderOrder = 2;
  sheet.userData.phase = live(6);
  world3d.add(sheet);
  return sheet;
};

// 가운데 큰 불길 셋, 둘레에 작은 불길 여섯
const bigFire = [
  flameSheet(3.4, 4.1, 0, 0.12, FIRE_Z),
  flameSheet(2.9, 3.5, 0.15, 0.12, FIRE_Z + 0.3),
  flameSheet(2.9, 3.3, -0.15, 0.12, FIRE_Z - 0.3),
];
for (let i = 0; i < 6; i++) {
  const angle = (i / 6) * PI * 2 + 0.4;
  const tall = 1.5 + (i % 3) * 0.45;
  bigFire.push(flameSheet(1.5, tall, Math.cos(angle) * 0.72, 0.1, FIRE_Z + Math.sin(angle) * 0.72));
}
const smallFire = [
  flameSheet(1.5, 1.7, CAMP_FIRE[0], 0.08, CAMP_FIRE[1]),
  flameSheet(1.2, 1.35, CAMP_FIRE[0] + 0.12, 0.08, CAMP_FIRE[1] + 0.16),
  flameSheet(1.1, 1.1, CAMP_FIRE[0] - 0.14, 0.08, CAMP_FIRE[1] - 0.14),
];

const topGlow = orb('#ff7a2e', 9, 0.3),
  campGlow = orb('#ff7a2e', 4.6, 0.3);
topGlow.position.set(0, 1.7, FIRE_Z);
campGlow.position.set(CAMP_FIRE[0], 0.7, CAMP_FIRE[1]);
/* 향 연기. 향 끝에서 가늘게 곧장 오르다가 위로 갈수록 풀리며 흔들린다 */
const incenseSmoke = new T.Group();
incenseSmoke.position.set(ALTAR.x, 0, ALTAR.z);
incenseSmoke.rotation.y = ALTAR.ry;
world3d.add(incenseSmoke);
const incenseThreads = INCENSE.map(([dx, dz, lean], i) => {
  const top = [ALTAR.burner[0] + dx - Math.sin(lean) * 0.34, ALTAR.burner[1] + 0.59, ALTAR.burner[2] + dz];
  const tip = new T.Mesh(new T.SphereGeometry(0.0085, 10, 8), new T.MeshBasicMaterial({ color: toColor('#ff6a2a').multiplyScalar(3) }));
  tip.position.set(...top);
  const shape = new T.PlaneGeometry(0.7, 1.9, 1, 1);
  shape.translate(0, 0.95, 0);
  const thread = new T.Mesh(
    shape,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { time: { value: 0 }, seed: { value: i * 2.7 + 1 } },
      vertexShader: `
        varying vec2 vPos;
        void main() {
          vPos = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        varying vec2 vPos;
        uniform float time, seed;
        void main() {
          float y = clamp(vPos.y, 0.0, 1.0);  // 가장자리에서는 0~1을 살짝 벗어나기도 한다
          float x = (vPos.x - 0.5) * 0.7;
          float loose = smoothstep(0.12, 0.9, y);
          float bend = sin(y * 7.0 - time * 1.1 + seed) * 0.075 + sin(y * 15.0 - time * 1.9 + seed * 2.0) * 0.03;
          float curl = sin(y * 11.0 - time * 1.4 + seed * 3.0) * 0.06;
          float width = 0.0045 + 0.03 * loose * loose;
          float one = exp(-pow((x - bend * loose) / width, 2.0));
          float two = exp(-pow((x - (bend + curl) * loose) / (width * 0.8), 2.0));
          float smoke = (one * 0.6 + two * 0.4) * smoothstep(0.0, 0.02, y) * pow(1.0 - y, 1.3);
          gl_FragColor = vec4(vec3(0.62, 0.62, 0.72), smoke * 0.62);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  thread.position.set(...top);
  thread.renderOrder = 2;
  incenseSmoke.add(tip, thread);
  return thread;
});
const EMBER_COUNT = 110,
  emberPositions = new Float32Array(EMBER_COUNT * 3).fill(-99),
  embers = Array.from(
    {
      length: EMBER_COUNT,
    },
    () => ({
      t: 9,
      l: 1,
    })
  ),
  emberGeometry = new T.BufferGeometry();
emberGeometry.setAttribute('position', new T.BufferAttribute(emberPositions, 3));
const emberPoints = new T.Points(
  emberGeometry,
  new T.PointsMaterial({
    map: haloT,
    size: 0.1,
    color: toColor('#ffa040').multiplyScalar(2.4),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
);
emberPoints.frustumCulled = false;
world3d.add(emberPoints);

const spit = (x, y, z, k) => {
  const e = embers.find(e => e.t > e.l);
  if (e)
    Object.assign(e, {
      x,
      y,
      z,
      vx: live(k, -k),
      vy: live(3.2, 1.2),
      vz: live(k, -k),
      t: 0,
      l: live(3.2, 1.2),
    });
};

const flies = cloud(
    Array.from(
      {
        length: 60,
      },
      () => [rand(28, -28), rand(2.4, 0.4), rand(24, -24)]
    ),
    0.24,
    '#e6f58a'
  ),
  flyBase = flies.geometry.attributes.position.array.slice();
flies.material.color.multiplyScalar(1.6);
const puffs = Array.from(
  {
    length: 14,
  },
  () => {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: puff,
        color: '#b89c7c',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    s.userData.t = 9;
    world3d.add(s);
    return s;
  }
);
let puffIndex = 0;

const puffAt = (x, z) => {
  const p = puffs[puffIndex++ % 14];
  p.position.set(x, 0.12, z);
  p.userData.t = 0;
};

const risers = [],
  glitter = [];

function star(n, own, sparkle, count) {
  for (let i = 0; i < n; i++)
    risers.push({
      s: orb('#ffe6b0', 1.2, 1),
      t: -i * 0.35,
      to: vec3(...starAt(count + 1 + i)),
    });
  for (let i = 0; i < 26; i++) spit(live(1, -1), 2.6, FIRE_Z + live(1, -1), 1.1);
  if (sparkle)
    for (let i = 0; i < 44; i++) {
      const s = orb(['#ffd9f2', '#cfe3ff', '#fff1b8', '#d9ffe9'][i % 4], live(0.42, 0.18), 1);
      s.position.set(live(7, -7), live(8.5, 4), FIRE_Z + live(8, -3));
      glitter.push({
        s,
        t: 0,
        l: live(7, 3.5),
        vx: live(0.4, -0.4),
        p: live(6),
      });
    }
}

// 화면 마무리: 구석 그늘, 번지는 빛, 색 보정
let quality = new URLSearchParams(location.search).get('q');
const lockQ = quality !== null;
quality = lockQ ? +quality : coarse ? 1 : 3;
let comp;

function setupPostProcess() {
  comp = new K.EffectComposer(
    renderer,
    new T.WebGLRenderTarget(4, 4, {
      type: T.HalfFloatType,
      samples: quality > 1 ? 4 : 2,
    })
  );
  comp.addPass(new K.RenderPass(world3d, cam));
  if (quality > 2) {
    const ao = new K.GTAOPass(world3d, cam, 4, 4);
    ao.updateGtaoMaterial({
      radius: 0.6,
      distanceExponent: 1.4,
      thickness: 1.2,
      scale: 1.15,
      samples: 12,
      distanceFallOff: 1,
      screenSpaceRadius: false,
    });
    ao.updatePdMaterial({
      lumaPhi: 10,
      depthPhi: 2,
      normalPhi: 3,
      radius: 6,
      rings: 2,
      samples: 12,
    });
    ao.blendIntensity = 0.9;
    ao.overrideVisibility = function () {
      const c = this._visibilityCache;
      world3d.traverse(o => {
        c.set(o, o.visible);
        if (
          o.isPoints ||
          o.isLine ||
          o.isSprite ||
          (o.material &&
            (o.material.alphaTest > 0 || o.material.transparent || o.material.colorWrite === false))
        )
          o.visible = false;
      });
    };
    comp.addPass(ao);
  }
  /* 계산이 깨진 점(NaN)이 하나라도 있으면 빛 번짐이 그 점을 퍼뜨려 화면에 커다란 검은 상자가 생긴다.
     번지기 전에 걸러서, 깨진 점은 둘레의 멀쩡한 색으로 메운다 */
  comp.addPass(
    new K.ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: `
        varying vec2 vPos;
        void main() {
          vPos = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        varying vec2 vPos;
        bool broken(vec3 c) {
          return any(isnan(c)) || any(isinf(c));
        }
        void main() {
          vec4 c = texture2D(tDiffuse, vPos);
          if (broken(c.rgb)) {
            vec2 pixel = 2.0 / vec2(textureSize(tDiffuse, 0));
            vec3 sum = vec3(0.0);
            float count = 0.0;
            for (int i = 0; i < 4; i++) {
              vec2 side = i < 2 ? vec2(float(i) * 2.0 - 1.0, 0.0) : vec2(0.0, float(i) * 2.0 - 5.0);
              vec3 beside = texture2D(tDiffuse, vPos + side * pixel).rgb;
              if (!broken(beside)) { sum += beside; count += 1.0; }
            }
            c.rgb = sum / max(count, 1.0);
          }
          gl_FragColor = vec4(clamp(c.rgb, 0.0, 60.0), 1.0);
        }`,
    })
  );
  comp.addPass(new K.UnrealBloomPass(new T.Vector2(4, 4), 0.4, 0.7, 0.95));
  comp.addPass(new K.OutputPass());
  comp.addPass(
    new K.ShaderPass({
      uniforms: {
        tDiffuse: {
          value: null,
        },
      },
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform sampler2D tDiffuse;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec3 c=texture2D(tDiffuse,v).rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.07);c+=mix(vec3(.01,.006,.03),vec3(.018,.008,-.01),smoothstep(0.,.7,l));vec2 q=v-.5;c*=1.-dot(q,q)*.6;c+=(h(v*917.)-.5)*.016;gl_FragColor=vec4(c,1.);}',
    })
  );
}

let slow = 0,
  averageFrame = 0;

function adapt(raw) {
  if (lockQ || document.hidden || raw > 0.5) return;
  averageFrame += (raw - averageFrame) * 0.05;
  if (averageFrame > 0.037) {
    if ((slow += raw) > 2.5 && quality > 0) {
      quality--;
      slow = 0;
      averageFrame = 0.02;
      if (quality) setupPostProcess();
      size();
    }
  } else slow = 0;
}
