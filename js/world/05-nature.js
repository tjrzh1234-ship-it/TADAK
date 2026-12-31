/* 잎, 풀, 돌, 장독, 연기 */

// 잎, 풀, 돌

/* 잎 */
function foliage(c, r, n, s, col, o = {}) {
  const q = new T.Quaternion(),
    e = new T.Euler();
  for (let i = 0; i < n; i++) {
    const u = random() * 2 - 1,
      a = random() * 6.283,
      k = Math.cbrt(randRange(o.in ?? 0.35, 1)),
      f = Math.sqrt(1 - u * u),
      d = new T.Vector3(f * Math.cos(a), u, f * Math.sin(a)),
      g = new T.PlaneGeometry(s * randRange(0.7, 1.3), s * randRange(0.7, 1.3)),
      t = (0.62 + 0.38 * clamp(u * 0.7 + 0.5 + 0.3 * k, 0, 1)) * 1.15,
      cc = new T.Color(col)
        .offsetHSL(randRange(-0.03, 0.03), randRange(-0.08, 0.08), randRange(-0.05, 0.05))
        .multiplyScalar(t);
    const nn = d
      .clone()
      .setY(d.y + 0.35)
      .normalize()
      .applyMatrix3(new T.Matrix3().setFromMatrix4(currentMatrix))
      .normalize();
    addShape(o.mat || 'leaf', g, c[0] + d.x * r[0] * k, c[1] + d.y * r[1] * k, c[2] + d.z * r[2] * k, {
      rx: randRange(-1.2, 1.2),
      ry: random() * 6.3,
      rz: random() * 6.3,
      c: '#fff',
      uv: 1,
      ns: o.ns,
      fix: g => {
        const N = g.attributes.normal,
          C = g.attributes.color;
        for (let j = 0; j < N.count; j++) {
          N.setXYZ(j, nn.x, nn.y, nn.z);
          C.setXYZ(j, cc.r, cc.g, cc.b);
        }
      },
    });
  }
}

function grass(x, z, s = 0.5, col = '#7f9150') {
  const cc = new T.Color(col)
    .offsetHSL(randRange(-0.03, 0.03), 0, randRange(-0.07, 0.05))
    .multiplyScalar(1.15);
  for (let k = 0; k < 2; k++)
    addShape('grass', new T.PlaneGeometry(s * 1.2, s), x, s * 0.46, z, {
      ry: random() * 3 + k * 1.57,
      uv: 1,
      ns: 1,
      fix: g => {
        const N = g.attributes.normal,
          C = g.attributes.color;
        for (let j = 0; j < N.count; j++) {
          N.setXYZ(j, 0, 1, 0.2);
          C.setXYZ(j, cc.r, cc.g, cc.b);
        }
      },
    });
}

const rockGeometries = [0, 1, 2].map(() => {
  const g = new T.IcosahedronGeometry(1, 3),
    p = g.attributes.position,
    o = random() * 50;
  for (let i = 0; i < p.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(p, i),
      k =
        0.72 +
        0.42 * valueNoise(v.x * 1.3 + o, v.y * 1.3 + v.z * 1.1 + o, 64) +
        0.1 * valueNoise(v.x * 4 + o, v.z * 4 + v.y * 3 + o, 64);
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  // 이 도형은 삼각형마다 점이 따로라, 같은 자리의 법선을 모아 평균 내야 각이 안 진다
  g.computeVertexNormals();
  const normals = g.attributes.normal;
  const shared = new Map();
  const keyOf = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join();
  for (let i = 0; i < p.count; i++) {
    const sum = shared.get(keyOf(i)) || new T.Vector3();
    shared.set(keyOf(i), sum.add(new T.Vector3().fromBufferAttribute(normals, i)));
  }
  for (let i = 0; i < p.count; i++) {
    const sum = shared.get(keyOf(i)).clone().normalize();
    normals.setXYZ(i, sum.x, sum.y, sum.z);
  }
  return g;
});
const rock = (x, y, z, s, c = '#a8a39a', o = {}) =>
  addShape('plaster', pickRandom(rockGeometries), x, y, z, {
    s: [s * randRange(0.85, 1.25), s * randRange(0.5, 0.8), s * randRange(0.8, 1.15)],
    ry: random() * 6,
    c,
    ...o,
  });

const jar = (x, z, s, c = '#6b3f28') => {
  placeAt(
    x,
    0,
    z,
    0,
    () => {
      addLathe(
        'tile',
        [
          [0, 0],
          [0.2, 0],
          [0.31, 0.1],
          [0.4, 0.3],
          [0.4, 0.46],
          [0.3, 0.68],
          [0.29, 0.73],
          [0.33, 0.77],
          [0.3, 0.79],
          [0, 0.79],
        ],
        0,
        0,
        0,
        {
          c,
        }
      );
      addLathe(
        'tile',
        [
          [0.36, 0.76],
          [0.37, 0.8],
          [0.2, 0.88],
          [0.07, 0.9],
          [0.07, 0.95],
          [0, 0.96],
        ],
        0,
        0,
        0,
        {
          c: tmpColor.set(c).multiplyScalar(0.8).getStyle(),
        }
      );
    },
    0,
    0,
    s
  );
};

const smokes = [];

function smoke(x, y, z, s = 1, c = '#e8d8d4', o = 0.32) {
  for (let i = 0; i < 14; i++) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: puff,
        color: c,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    m.userData = {
      o: i / 14,
      b: worldPoint(x, y, z),
      s,
      k: o,
      r: random() * 6,
    };
    buildGroup.add(m);
    smokes.push(m);
  }
}

const puff = canvasTexture(
  canvas(128, 128, g => {
    for (let i = 0; i < 26; i++) {
      const x = 64 + randRange(-26, 26),
        y = 64 + randRange(-26, 26),
        q = randRange(14, 32),
        r = g.createRadialGradient(x, y, 0, x, y, q);
      r.addColorStop(0, 'rgba(255,255,255,.17)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    }
  })
);
