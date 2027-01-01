/* 돌, 나무, 흙, 천 질감을 캔버스로 그리고 재질로 묶는다 */

// 질감
const hashTable = new Float32Array(65536);
for (let i = 0; i < 65536; i++) hashTable[i] = random();
const hashAt = (x, y, p) =>
  hashTable[((((x % p) + p) % p) * 157 + (((y % p) + p) % p) * 311 + p * 17) & 65535];

function valueNoise(x, y, p) {
  const a = Math.floor(x),
    b = Math.floor(y);
  let u = x - a,
    v = y - b;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return lerp(
    lerp(hashAt(a, b, p), hashAt(a + 1, b, p), u),
    lerp(hashAt(a, b + 1, p), hashAt(a + 1, b + 1, p), u),
    v
  );
}

function layeredNoise(x, y, p, o = 4) {
  let s = 0,
    a = 0.5,
    n = 0;
  for (let i = 0; i < o; i++) {
    s += a * valueNoise(x * p, y * p, p);
    n += a;
    a *= 0.5;
    p *= 2;
  }
  return s / n;
}

function cellNoise(x, y, p) {
  x *= p;
  y *= p;
  const a = Math.floor(x),
    b = Math.floor(y);
  let d1 = 9,
    d2 = 9,
    id = 0;
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++) {
      const cx = a + i,
        cy = b + j,
        dx = cx + 0.15 + 0.7 * hashAt(cx, cy, p) - x,
        dy = cy + 0.15 + 0.7 * hashAt(cx + 91, cy + 37, p) - y,
        d = Math.hypot(dx, dy);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        id = hashAt(cx + 13, cy + 71, p);
      } else if (d < d2) d2 = d;
    }
  return [d1, d2 - d1, id];
}

const canvas = (w, h, f) => canvasF(w, h, f);

function canvasF(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  return c;
}

function canvasTexture(c, srgb = true, rep = false) {
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  if (rep) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

/* f(u,v)->[높이, 밝기, (r,g,b 색조), 거칠기] */
function makeSurface(n, f, bump = 2) {
  const H = new Float32Array(n * n),
    c = canvas(n, n, g => {
      const im = g.createImageData(n, n);
      const rc = (rough = new Float32Array(n * n));
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const r = f(x / n, y / n),
            i = y * n + x;
          H[i] = r[0];
          rc[i] = r[5] === undefined ? 1 : r[5];
          const l = r[1] * 255;
          im.data[i * 4] = l * (r[2] ?? 1);
          im.data[i * 4 + 1] = l * (r[3] ?? 1);
          im.data[i * 4 + 2] = l * (r[4] ?? 1);
          im.data[i * 4 + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    });
  const rg = rough,
    nm = canvas(n, n, g => {
      const im = g.createImageData(n, n);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const a = H[y * n + ((x + 1) % n)] - H[y * n + ((x + n - 1) % n)],
            b = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x];
          let nx = (-a * bump * n) / 64,
            ny = (b * bump * n) / 64,
            l = 1 / Math.hypot(nx, ny, 1),
            i = (y * n + x) * 4;
          im.data[i] = (nx * l * 0.5 + 0.5) * 255;
          im.data[i + 1] = (ny * l * 0.5 + 0.5) * 255;
          im.data[i + 2] = (l * 0.5 + 0.5) * 255;
          im.data[i + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    });
  const o = {
    map: canvasTexture(c, true, true),
    normalMap: canvasTexture(nm, false, true),
  };
  if (rg.some(v => v !== 1))
    o.roughnessMap = canvasTexture(
      canvas(n, n, g => {
        const im = g.createImageData(n, n);
        for (let i = 0; i < n * n; i++) {
          im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = rg[i] * 255;
          im.data[i * 4 + 3] = 255;
        }
        g.putImageData(im, 0, 0);
      }),
      false,
      true
    );
  return o;
}

let rough;
const SURFACES = {
  plaster: () =>
    makeSurface(
      512,
      (u, v) => {
        const a = layeredNoise(u, v, 4, 5),
          b = layeredNoise(u + 0.3, v, 28, 3),
          s = layeredNoise(u, v * 0.25, 18, 3),
          cr = Math.abs(layeredNoise(u + 0.1, v + 0.7, 5, 4) - 0.5),
          k = cr < 0.004 && layeredNoise(u + 0.6, v + 0.3, 3, 2) > 0.56 ? 0.8 : 0;
        return [
          a * 0.35 + b * 0.25 - k * 0.35,
          (0.74 + 0.3 * a + 0.1 * b) * (1 - 0.2 * smoothStep(0.55, 0.8, s)) - k * 0.22,
          1,
          0.985,
          0.95,
        ];
      },
      1.5
    ),
  wood: () =>
    makeSurface(
      512,
      (u, v) => {
        const p = Math.floor(u * 4),
          f = u * 4 - p,
          e = Math.min(f, 1 - f),
          g = valueNoise(u * 64, v * 4 + p * 3, 64),
          g2 = valueNoise(u * 150, v * 5 + p, 150),
          w = layeredNoise(u, v, 5, 3),
          seam = smoothStep(0, 0.035, e),
          t = 0.82 + 0.26 * hashAt(p, 3, 4);
        return [
          0.3 * g + 0.2 * g2 + seam * 0.7,
          (0.52 + 0.34 * g + 0.18 * g2 + 0.14 * w) * t * (0.4 + 0.6 * seam),
          1,
          0.95,
          0.88,
        ];
      },
      1.5
    ),
  stone: () =>
    makeSurface(
      512,
      (u, v) => {
        const w = 0.02 * layeredNoise(u, v, 8, 3),
          r = cellNoise(u + w, v + w, 6),
          m = smoothStep(0.01, 0.14, r[1]),
          n = layeredNoise(u, v, 20, 4);
        return [
          m * (0.8 + 0.35 * (1 - r[0])) + n * 0.22,
          m * (0.55 + 0.38 * r[2] + 0.28 * (n - 0.4)) + (1 - m) * 0.32,
          1,
          0.97,
          0.92,
        ];
      },
      2.2
    ),
  dirt: () =>
    makeSurface(
      1024,
      (u, v) => {
        const a = layeredNoise(u, v, 5, 6),
          b = layeredNoise(u + 0.4, v + 0.2, 60, 3),
          r = cellNoise(u, v, 46),
          pe = r[2] > 0.86 ? smoothStep(0.4, 0.1, r[0]) * 0.6 : 0;
        return [
          a * 0.9 + b * 0.3 + pe * 0.3,
          0.36 + 0.46 * a + 0.2 * b + pe * 0.16,
          1,
          0.94,
          0.86,
        ];
      },
      1.8
    ),
  paint: () =>
    makeSurface(
      256,
      (u, v) => {
        const a = layeredNoise(u, v, 6, 4),
          b = layeredNoise(u + 0.5, v, 36, 2);
        return [
          a * 0.12 + b * 0.08,
          (0.88 + 0.18 * a) * (1 - 0.14 * smoothStep(0.7, 0.78, layeredNoise(u + 0.2, v + 0.5, 9, 4))),
        ];
      },
      1
    ),
  grass: () =>
    makeSurface(
      1024,
      (u, v) => {
        const a = layeredNoise(u, v, 5, 5),
          b = valueNoise(u * 260, v * 90, 130),
          d = valueNoise(u * 120 + 3, v * 240, 120),
          e = layeredNoise(u + 0.3, v + 0.6, 40, 2);
        return [b * 0.35 + d * 0.3 + a * 0.4, 0.3 + 0.3 * a + 0.22 * b + 0.16 * d + 0.1 * e, 0.86, 1, 0.5];
      },
      1.6
    ),
  bark: () =>
    makeSurface(
      512,
      (u, v) => {
        const w = 0.05 * layeredNoise(u, v, 6, 3),
          x = (u + w) * 14,
          f = Math.abs((x % 1) - 0.5) * 2,
          g = layeredNoise(u * 1, v * 0.35, 24, 4),
          k = smoothStep(0.05, 0.5, f) * (0.6 + 0.4 * g);
        return [k, 0.3 + 0.5 * k + 0.25 * (g - 0.5), 1, 0.95, 0.9];
      },
      2.4
    ),
  cloth: () =>
    makeSurface(
      256,
      (u, v) => {
        const a = Math.sin(u * 402) * Math.sin(v * 402),
          n = layeredNoise(u, v, 5, 3);
        return [a * 0.2 + n * 0.4, 0.86 + 0.2 * n + a * 0.05];
      },
      0.8
    ),
};

const materials = {};
const fireColor = {
  value: new T.Color(1, 0.42, 0.14),
};

// 카메라 바로 앞을 가리는 전깃줄이나 기둥은 점점이 비워서 보이지 않게 한다
const NEAR_FADE = `
  float nearDist = length(vViewPosition);
  if (nearDist < 2.3) {
    float grainy = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (nearDist < 1.3 + grainy) discard;
  }
`;
// 불에 탄 장작의 갈라진 틈에서 새어 나오는 붉은 빛
const CHAR_GLOW = `
  vec2 wobble = vec2(sin(vWp.y * 9.0 + vWp.x * 7.0), sin(vWp.x * 11.0 + vWp.z * 8.0)) * 0.22;
  vec2 cell = vMapUv * vec2(9.0, 4.2) + wobble, base = floor(cell);
  float first = 9.0, second = 9.0;
  for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) {
    vec2 at = base + vec2(i, j);
    vec2 spot = at + fract(sin(vec2(dot(at, vec2(127.1, 311.7)), dot(at, vec2(269.5, 183.3)))) * 43758.5);
    float d = distance(cell, spot);
    if (d < first) { second = first; first = d; } else if (d < second) second = d;
  }
  float crack = 1.0 - smoothstep(0.0, 0.07, second - first);
  // 틈마다 달아오른 정도가 다르다
  float patchy = 0.5 + 0.5 * sin(vWp.x * 5.3 + vWp.y * 4.1) * sin(vWp.z * 6.1 - vWp.y * 3.3 + 1.0);
  crack *= smoothstep(0.35, 0.85, patchy);
  float burning = 1.0 - smoothstep(0.3, 1.9, vWp.y);
  totalEmissiveRadiance += (mix(vec3(0.9, 0.16, 0.02), vec3(0.55, 0.12, 1.1), smoothstep(0.7, 1.2, uFire.b / max(uFire.r, 0.01))) * crack * burning * 1.1 + vec3(0.05, 0.007, 0.0) * burning) * uFire.r;
`;

/* 날씨가 표면에 남기는 것. 값은 15-weather.js가 넣는다
   uRoof는 마을을 위에서 내려다본 높이 그림이다. 지붕 밑에는 눈도 비도 닿지 않게 한다 */
// 걷는 사람 자리. 잎과 풀이 비켜난다
const walker = { uWalker: { value: new T.Vector3(0, 0, 0) } };
const weatherLook = { uSnow: { value: 0 }, uWet: { value: 0 }, uRoof: { value: null } };
const WEATHER_SURFACE = `
  // 둘레까지 재서 가장 낮은 값을 쓴다. 전깃줄처럼 가는 것은 눈을 막지 못한다
  float wRoof = 0.0;
  if (uSnow + uWet > 0.0) {
    vec2 wAt = (vec2(vWp.x, -vWp.z) + 36.0) / 72.0;
    const float wStep = 0.34 / 72.0;
    wRoof = min(
      min(texture2D(uRoof, wAt + vec2(wStep, 0.0)).r, texture2D(uRoof, wAt - vec2(wStep, 0.0)).r),
      min(texture2D(uRoof, wAt + vec2(0.0, wStep)).r, texture2D(uRoof, wAt - vec2(0.0, wStep)).r));
  }
  float wOpen = smoothstep(-0.45, -0.12, vWp.y - wRoof);
  // 모닥불 둘레는 녹아 있다
  float wMelt = smoothstep(2.9, 6.2, distance(vWp.xz, vec2(0.0, -4.0))) * smoothstep(1.2, 3.0, distance(vWp.xz, vec2(-9.6, 14.0)));
  float wNoise = sin(vWp.x * 1.9 + sin(vWp.z * 1.3) * 1.7) * sin(vWp.z * 2.3 + sin(vWp.x * 1.1) * 1.5);
  float wLay = smoothstep(0.3, 0.72, vUp + wNoise * 0.12) * wOpen * wMelt;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.79, 0.9), clamp(wLay * uSnow * (1.0 + wNoise * 0.25), 0.0, 0.94));
  float wWet = uWet * wOpen * smoothstep(0.2, 0.8, vUp);
  diffuseColor.rgb *= 1.0 - 0.38 * wWet;
`;

const LEAF_PART = `
  vec2 wPush = position.xz - uWalker.xy;
  float wFar = length(wPush);
  float wPart = uWalker.z * (1.0 - smoothstep(0.15, 1.0, wFar)) * (1.0 - smoothstep(0.7, 1.6, position.y)) * smoothstep(0.0, 0.25, position.y);
  transformed.xz += wPush / max(wFar, 0.05) * wPart * 0.34;
  transformed.y -= wPart * 0.16;
`;

function patch(m, grime, leaf, land, charred) {
  let gt = null;
  if (land) {
    gt = SURFACES.grass();
  }
  m.onBeforeCompile = s => {
    s.uniforms.uFire = fireColor;
    Object.assign(s.uniforms, weatherLook, walker);
    if (land) {
      s.uniforms.gMap = {
        value: gt.map,
      };
    }
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 uWalker;attribute vec4 lit;varying vec4 vLit;varying vec3 vWp;varying float vUp;'
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n' +
          (leaf ? LEAF_PART : '') +
          'vLit=lit;vWp=(modelMatrix*vec4(position,1.)).xyz;vUp=normalize(mat3(modelMatrix)*objectNormal).y;'
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 vLit;varying vec3 vWp;varying float vUp;uniform vec3 uFire;uniform float uSnow,uWet;uniform sampler2D uRoof;' +
          (land ? 'uniform sampler2D gMap;' : '')
      )
      .replace(
        '#include <color_fragment>',
        (land
          ? 'float dl=dot(diffuseColor.rgb,vec3(.333));vec3 gr=texture2D(gMap,vMapUv*1.3).rgb*vec3(.92,.94,.58)*(.75+.5*texture2D(gMap,vMapUv*.17).g*1.6);float mk=smoothstep(.38,.62,vColor.g+(dl-.32)*.9);diffuseColor.rgb=mix(gr,diffuseColor.rgb*vec3(1.12,.98,.84),mk)*vColor.r;'
          : '#include <color_fragment>') +
          '\n' +
          NEAR_FADE +
          (grime ? 'diffuseColor.rgb*=mix(.5,1.,smoothstep(-.1,.75,vWp.y));' : '') +
          WEATHER_SURFACE
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.3, wWet);'
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nfloat dt=clamp(.35+.65*dot(normal,normalize(vNormal)),0.,1.);totalEmissiveRadiance+=diffuseColor.rgb*(vLit.rgb+vLit.a*uFire)*dt*dt;' +
          (charred ? CHAR_GLOW : '')
      );
    if (leaf)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'
      );
  };
  m.customProgramCacheKey = () => 'p' + [grime, leaf, land, charred].map(Boolean).join();
  return m;
}

function defMat(n, o) {
  materials[n] = {
    o,
    m: null,
  };
}

const getMaterial = n => {
  const d = materials[n];
  if (d.m) return d.m;
  const { tex, scale, grime = true, bs = 1, land, ...p } = d.o;
  if (tex) {
    const t = SURFACES[tex].t || (SURFACES[tex].t = SURFACES[tex]());
    Object.assign(p, t);
  }
  if (n === 'water') {
    const h = makeSurface(256, (u, v) => [layeredNoise(u, v, 5, 4), 1], 2.2);
    p.normalMap = h.normalMap;
  }
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0,
    ...p,
  });
  if (m.normalMap) m.normalScale.set(bs, bs);
  return (d.m = patch(m, grime, n === 'leaf' || n === 'grass' || n === 'needle', land, n === 'char'));
};

defMat('plaster', {
  tex: 'plaster',
  scale: 2.6,
});
defMat('wood', {
  tex: 'wood',
  scale: 0.85,
  roughness: 0.8,
});
defMat('stone', {
  tex: 'stone',
  scale: 1.7,
  bs: 1.2,
});
defMat('dirt', {
  tex: 'dirt',
  scale: 4.2,
  grime: false,
});
defMat('paint', {
  tex: 'paint',
  scale: 1.3,
  roughness: 0.55,
});
defMat('tile', {
  tex: 'paint',
  scale: 1,
  roughness: 0.62,
});
defMat('cloth', {
  tex: 'cloth',
  scale: 0.8,
  side: T.DoubleSide,
});
defMat('metal', {
  tex: 'paint',
  scale: 1,
  roughness: 0.38,
  metalness: 0.65,
});
defMat('plain', {
  roughness: 0.6,
});
defMat('glass', {
  roughness: 0.08,
  metalness: 0.1,
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
});
const needleTex = () =>
  canvasTexture(
    canvas(256, 256, g => {
      for (let k = 0; k < 11; k++) {
        const x = randRange(60, 196),
          y = randRange(60, 196);
        for (let i = 0; i < 34; i++) {
          const a = random() * 6.283,
            L = randRange(34, 62),
            l = randRange(120, 250);
          g.strokeStyle = `rgb(${l * 0.82},${l},${l * 0.72})`;
          g.lineWidth = randRange(2.2, 4);
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L);
          g.stroke();
        }
      }
    })
  );
const ringTex = () =>
  canvasTexture(
    canvas(256, 256, g => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 256, 256);
      for (let i = 22; i > 0; i--) {
        g.strokeStyle = `rgba(120,74,40,${randRange(0.2, 0.55)})`;
        g.lineWidth = randRange(1.5, 4);
        g.beginPath();
        for (let k = 0; k <= 40; k++) {
          const a = (k / 40) * 6.283,
            r = i * 5.5 + 3 * Math.sin(a * 3 + i * 0.4) + 2 * Math.sin(a * 7);
          g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
        }
        g.stroke();
      }
      for (let i = 0; i < 7; i++) {
        const a = random() * 6.283;
        g.strokeStyle = 'rgba(80,46,26,.55)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(128, 128);
        g.lineTo(128 + Math.cos(a) * randRange(50, 115), 128 + Math.sin(a) * randRange(50, 115));
        g.stroke();
      }
      g.strokeStyle = '#5a3a28';
      g.lineWidth = 14;
      g.beginPath();
      g.arc(128, 128, 124, 0, 7);
      g.stroke();
    })
  );
const cellTex = leaf =>
  canvasTexture(
    canvas(256, 256, (g, w) => {
      g.clearRect(0, 0, w, w);
      if (leaf) {
        for (let i = 0; i < 46; i++) {
          const x = randRange(34, 222),
            y = randRange(34, 222),
            a = random() * 6.3,
            s = randRange(13, 24),
            l = randRange(150, 255);
          if (Math.hypot(x - 128, y - 128) > 104) continue;
          g.save();
          g.translate(x, y);
          g.rotate(a);
          g.fillStyle = `rgb(${l * 0.95},${l},${l * 0.8})`;
          g.beginPath();
          g.moveTo(-s, 0);
          g.quadraticCurveTo(0, -s * 0.75, s, 0);
          g.quadraticCurveTo(0, s * 0.75, -s, 0);
          g.fill();
          g.strokeStyle = 'rgba(60,70,30,.4)';
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(-s, 0);
          g.lineTo(s, 0);
          g.stroke();
          g.restore();
        }
      } else
        for (let i = 0; i < 34; i++) {
          const x = randRange(50, 206),
            h = randRange(90, 240),
            b = randRange(-50, 50),
            l = randRange(120, 255);
          const r = g.createLinearGradient(0, 256, 0, 256 - h);
          r.addColorStop(0, `rgb(${l * 0.7},${l * 0.74},${l * 0.55})`);
          r.addColorStop(1, `rgb(${l * 0.95},${l},${l * 0.65})`);
          g.fillStyle = r;
          g.beginPath();
          g.moveTo(x - 5, 256);
          g.quadraticCurveTo(x + b * 0.2 - 3, 256 - h * 0.6, x + b, 256 - h);
          g.quadraticCurveTo(x + b * 0.2 + 5, 256 - h * 0.5, x + 5, 256);
          g.fill();
        }
    })
  );
defMat('land', {
  tex: 'dirt',
  scale: 4.2,
  grime: false,
  bs: 1.1,
  land: 1,
});
defMat('char', { tex: 'bark', scale: 0.8, bs: 1.6, grime: false, roughness: 1 });
defMat('bark', {
  tex: 'bark',
  scale: 1.1,
  bs: 1.3,
});
defMat('leafy', {
  roughness: 0.5,
});
defMat('rings', {
  roughness: 0.8,
  grime: false,
});
defMat('needle', {
  alphaTest: 0.4,
  side: T.DoubleSide,
  roughness: 0.9,
  grime: false,
});
defMat('water', {
  roughness: 0.09,
  metalness: 0.25,
  grime: false,
  scale: 3,
  envMapIntensity: 2.2,
});
defMat('leaf', {
  alphaTest: 0.45,
  side: T.DoubleSide,
  roughness: 0.85,
  grime: false,
});
defMat('grass', {
  alphaTest: 0.4,
  side: T.DoubleSide,
  grime: false,
});
materials.glow = {
  m: new T.MeshBasicMaterial({
    vertexColors: true,
  }),
};

materials.ember = {
  m: new T.MeshBasicMaterial({
    vertexColors: true,
  }),
};
for (const { m } of [materials.glow, materials.ember]) {
  m.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vViewPosition;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvViewPosition = -mvPosition.xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vViewPosition;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + NEAR_FADE);
  };
}
