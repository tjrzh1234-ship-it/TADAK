/* 기와집, 등불, 모닥불, 담장, 나무 등 마을 배치 */

// 기와
const TILE = ['#505a70', '#475066', '#59637a', '#4c566c'],
  curve = pts => new T.CatmullRomCurve3(pts.map(p => vec3(...p)));

const strip = (nu, nv, f) => {
  const g = new T.PlaneGeometry(1, 1, nu, nv),
    p = g.attributes.position;
  for (let j = 0, i = 0; j <= nv; j++) for (let k = 0; k <= nu; k++, i++) p.setXYZ(i, ...f(k / nu, j / nv));
  g.computeVertexNormals();
  return g;
};

function gable(W, D, h, lift = 0.5) {
  const y = (x, t) => h * (1 - t) ** 1.55 + lift * Math.abs(x / W) ** 3 * (0.45 + 0.55 * t);
  for (const q of [0, PI])
    placeAt(0, 0, 0, q, () => {
      addShape(
        'tile',
        strip(20, 8, (u, v) => {
          const x = (u * 2 - 1) * W;
          return [x, y(x, v), v * D];
        }),
        0,
        0,
        0,
        {
          c: '#363e50',
        }
      );
      addShape(
        'wood',
        strip(16, 6, (u, v) => {
          const x = -(u * 2 - 1) * W * 0.985;
          return [x, y(x, v) - 0.16, v * D * 0.98];
        }),
        0,
        0,
        0,
        {
          c: '#7a4f38',
        }
      );
      const n = Math.round((W * 2) / 0.3);
      for (let i = 0; i <= n; i++) {
        const x = ((i / n) * 2 - 1) * W;
        addShape(
          'tile',
          new T.TubeGeometry(
            curve([0, 0.25, 0.5, 0.75, 1].map(t => [x, y(x, t) + 0.03, t * (D + 0.05)])),
            9,
            0.088,
            7
          ),
          0,
          0,
          0,
          {
            c: pick(TILE),
          }
        );
        addCylinder('tile', 0.105, 0.105, 0.06, x, y(x, 1) + 0.03, D + 0.06, {
          rx: PI / 2,
          c: '#66718a',
          g: 12,
        });
        if (i < n) {
          const x2 = x + W / n;
          addShape('tile', new T.CircleGeometry(0.15, 12, PI, PI), x2, y(x2, 1) + 0.03, D + 0.035, {
            c: '#566078',
          });
        }
      }
      for (let i = 0; i <= (W * 2) / 0.42; i++) {
        const x = ((i / ((W * 2) / 0.42)) * 2 - 1) * W * 0.97;
        addCylinder('wood', 0.062, 0.062, D * 0.62, x, y(x, 1) - 0.15, D * 0.72, {
          rx: PI / 2 + 0.2,
          c: '#8a5a3e',
          g: 8,
        });
      }
    });
  for (const [k, r, c] of [
    [0.12, 0.2, '#5b6680'],
    [0.34, 0.15, '#4a5369'],
    [0.5, 0.11, '#5b6680'],
  ])
    addShape(
      'tile',
      new T.TubeGeometry(
        curve(
          Array.from(
            {
              length: 9,
            },
            (_, i) => {
              const x = (i / 4 - 1) * W * 1.01;
              return [x, y(x, 0) + k, 0];
            }
          )
        ),
        24,
        r,
        9
      ),
      0,
      0,
      0,
      {
        c,
      }
    );
  for (const q of [1, -1]) {
    addRoundBox('tile', 0.3, 0.7, 0.36, q * W * 1.01, y(W, 0) + 0.42, 0, {
      c: '#66718a',
      r: 0.1,
    });
    const sh = new T.Shape();
    sh.moveTo(-D * 0.8, 0);
    sh.lineTo(D * 0.8, 0);
    sh.quadraticCurveTo(D * 0.25, h * 0.32, 0, h * 0.96);
    sh.quadraticCurveTo(-D * 0.25, h * 0.32, -D * 0.8, 0);
    addShape('plaster', new T.ShapeGeometry(sh), q * W * 0.8, -0.02, 0, {
      ry: (q * PI) / 2,
      c: '#dcc9a8',
    });
  }
}

function hip(D, h, lift = 0.5) {
  for (let k = 0; k < 4; k++)
    placeAt(0, 0, 0, (k * PI) / 2, () => {
      const y = (x, t) => h * (1 - t) ** 1.5 + lift * Math.abs(x / D) ** 4;
      addShape(
        'tile',
        strip(16, 8, (u, v) => {
          const x = (u * 2 - 1) * v * D;
          return [x, y(x, v), v * D];
        }),
        0,
        0,
        0,
        {
          c: '#363e50',
        }
      );
      addShape(
        'wood',
        strip(12, 6, (u, v) => {
          const x = -(u * 2 - 1) * v * D * 0.97;
          return [x, y(x, v) - 0.17, v * D * 0.97];
        }),
        0,
        0,
        0,
        {
          c: '#7a4f38',
        }
      );
      const n = Math.round((D * 2) / 0.3);
      for (let i = 0; i <= n; i++) {
        const x = ((i / n) * 2 - 1) * D,
          t0 = Math.abs(x) / D;
        if (t0 < 0.96)
          addShape(
            'tile',
            new T.TubeGeometry(
              curve(
                [0, 0.33, 0.66, 1].map(v => {
                  const t = mixValue(t0, 1, v);
                  return [x, y(x, t) + 0.03, t * (D + 0.05)];
                })
              ),
              8,
              0.088,
              7
            ),
            0,
            0,
            0,
            {
              c: pick(TILE),
            }
          );
        addCylinder('tile', 0.105, 0.105, 0.06, x, y(x, 1) + 0.03, D + 0.06, {
          rx: PI / 2,
          c: '#66718a',
          g: 12,
        });
      }
      addShape(
        'tile',
        new T.TubeGeometry(
          curve(
            Array.from(
              {
                length: 7,
              },
              (_, i) => {
                const t = i / 6;
                return [t * D, h * (1 - t) ** 1.5 + lift * t ** 4 + 0.12, t * D];
              }
            )
          ),
          14,
          0.15,
          8
        ),
        0,
        0,
        0,
        {
          c: '#5b6680',
        }
      );
    });
  addSphere('tile', 0.3, 0, h + 0.3, 0, {
    c: '#66718a',
    s: [1, 1.25, 1],
  });
  addSphere('metal', 0.14, 0, h + 0.75, 0, {
    c: '#d9a24f',
  });
}

// 등불
function lantern(x, y, z, s = 1, c = '#ffc27a', i = 1) {
  addLathe(
    'glow',
    [
      [0, -0.4],
      [0.17, -0.39],
      [0.28, -0.25],
      [0.33, 0],
      [0.28, 0.25],
      [0.17, 0.39],
      [0, 0.4],
    ].map(p => [p[0] * s, p[1] * s]),
    x,
    y,
    z,
    {
      c,
      k: 1.15,
    }
  );
  for (let q = -3; q <= 3; q++)
    addShape(
      'plain',
      new T.TorusGeometry((0.337 - Math.abs(q / 3) ** 2.2 * 0.13) * s, 0.008 * s, 5, 22),
      x,
      y + q * 0.105 * s,
      z,
      {
        rx: PI / 2,
        c: '#9a6236',
      }
    );
  for (const q of [-1, 1])
    addCylinder('wood', 0.19 * s, 0.19 * s, 0.07 * s, x, y + q * 0.42 * s, z, {
      c: '#5a3626',
    });
  addCylinder('plain', 0.008, 0.008, 0.3 * s, x, y + 0.6 * s, z, {
    c: '#3a2a22',
    g: 5,
  });
  addCylinder('cloth', 0.025 * s, 0.05 * s, 0.3 * s, x, y - 0.62 * s, z, {
    c: '#b83c2c',
    g: 8,
  });
  lamp(x, y - 0.1, z, c, 1.25 * s * i, 1.75, 1.15 * s);
}

const bulb = (x, y, z) => {
  addCylinder('plain', 0.025, 0.025, 0.07, x, y + 0.08, z, {
    c: '#2a2220',
    g: 6,
  });
  addSphere('glow', 0.06, x, y, z, {
    c: '#ffc678',
    k: 2.6,
    g: 10,
    g2: 8,
  });
  lamp(x, y, z, '#ffae5c', 0.3, 1.8, 0.42);
};

function wire(a, b, sag = 0.9) {
  const n = Math.max(4, Math.round(a.distanceTo(b) / 1)),
    p = t => [mixValue(a.x, b.x, t), mixValue(a.y, b.y, t) - sag * 4 * t * (1 - t), mixValue(a.z, b.z, t)];
  addShape(
    'plain',
    new T.TubeGeometry(
      curve(
        Array.from(
          {
            length: 9,
          },
          (_, i) => p(i / 8)
        )
      ),
      16,
      0.011,
      4
    ),
    0,
    0,
    0,
    {
      c: '#241c1c',
    }
  );
  for (let i = 1; i < n; i++) {
    const q = p(i / n);
    bulb(q[0], q[1] - 0.13, q[2]);
  }
}

const post = (x, z, h = 4.6) => {
  addCylinder('wood', 0.1, 0.14, h, x, h / 2, z, {
    c: '#7d5640',
  });
  addRoundBox('wood', 0.3, 0.12, 0.3, x, h, z, {
    c: '#5f3f2e',
    r: 0.03,
  });
  for (let i = 0; i < 4; i++)
    rock(x + rand(0.25, -0.25), 0.02, z + rand(0.25, -0.25), rand(0.16, 0.09), pick(GREY));
  block(x, z, 0.2);
};

for (const z of [22, 16.6, 11.2])
  for (const q of [-1, 1]) {
    post(q * 2.9, z, 3.5);
    addRoundBox('wood', 0.95, 0.08, 0.08, q * 2.52, 3.3, z, {
      c: '#6b4532',
      r: 0.02,
    });
    lantern(q * 2.2, 2.62, z, 0.85);
  }
{
  const ring = [
    [-5.2, 7],
    [-10.3, 1.5],
    [-10.6, -6.5],
    [-6, -13],
    [6, -13],
    [10.6, -6.5],
    [10.3, 1.5],
    [5.2, 7],
  ];
  ring.forEach(([x, z]) => post(x, z));
  for (let i = 0; i < 7; i++)
    wire(vec3(ring[i][0], 4.5, ring[i][1]), vec3(ring[i + 1][0], 4.5, ring[i + 1][1]));
  wire(vec3(-5.2, 4.5, 7), vec3(-2.9, 3.4, 11.2), 0.3);
  wire(vec3(5.2, 4.5, 7), vec3(2.9, 3.4, 11.2), 0.3);
}

const stoneLamp = (x, z, s = 1) => {
  placeAt(
    x,
    0,
    z,
    rand(6),
    () => {
      addCylinder('stone', 0.3, 0.38, 0.16, 0, 0.08, 0, {
        g: 8,
        c: '#b8b0a5',
      });
      addCylinder('stone', 0.12, 0.17, 0.72, 0, 0.5, 0, {
        g: 8,
        c: '#aea69b',
      });
      addCylinder('stone', 0.34, 0.22, 0.14, 0, 0.92, 0, {
        g: 6,
        c: '#b8b0a5',
      });
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3;
        addRoundBox('stone', 0.08, 0.34, 0.08, Math.cos(a) * 0.22, 1.14, Math.sin(a) * 0.22, {
          ry: -a,
          c: '#aea69b',
          r: 0.02,
        });
      }
      addSphere('glow', 0.1, 0, 1.12, 0, {
        c: '#ffc678',
        k: 2.4,
      });
      addLathe(
        'stone',
        [
          [0.5, 0],
          [0.5, 0.05],
          [0.3, 0.17],
          [0.1, 0.3],
          [0.07, 0.36],
          [0.09, 0.43],
          [0, 0.48],
        ],
        0,
        1.31,
        0,
        {
          g: 6,
          c: '#a59d93',
        }
      );
      foliage([0.2, 0.05, 0.2], [0.2, 0.06, 0.2], 5, 0.2, '#6d8a45');
      lamp(0, 1.12, 0, '#ffae5c', 1.1, 1.7, 0.9);
    },
    0,
    0,
    s
  );
  block(x, z, 0.42 * s);
};

for (const [x, z] of [
  [-3.4, 5.6],
  [3.4, 5.6],
  [-8.8, -6.4],
  [9, -7.8],
  [3.4, 19.4],
  [-3.4, 19.4],
  [12, 6],
  [-12.8, 6.6],
])
  stoneLamp(x, z);

// 한가운데 모닥불
for (let r = 0; r < 2; r++)
  for (let i = 0; i < 17; i++) {
    const a = ((i + r * 0.5) / 17) * PI * 2;
    rock(
      Math.cos(a) * (1.78 - r * 0.16),
      0.14 + r * 0.26,
      FIRE_Z + Math.sin(a) * (1.78 - r * 0.16),
      rand(0.44, 0.33),
      pick(['#a39c95', '#8e8781', '#b5aaa0'])
    );
  }
addCylinder('dirt', 1.55, 1.6, 0.16, 0, 0.06, FIRE_Z, {
  c: '#3a2a26',
  g: 28,
});
for (let i = 0; i < 90; i++) {
  const a = rand(PI * 2),
    r = Math.sqrt(rand()) * 1.4;
  rock(
    Math.cos(a) * r,
    0.16,
    FIRE_Z + Math.sin(a) * r,
    rand(0.13, 0.05),
    pick(['#241a1a', '#332422', '#4a2a20'])
  );
  if (i < 80)
    addShape('glow', pick(rockGeometries), Math.cos(a + 1) * r, 0.17, FIRE_Z + Math.sin(a + 1) * r, {
      s: rand(0.09, 0.03),
      c: pick(['#ff5a1e', '#ff8a35', '#e8401a']),
      k: rand(2.2, 1),
      ember: 1,
    });
}

// 울퉁불퉁한 장작. 위는 덜 타고 아래는 숯이 됐다
const firewood = (length, radius) => {
  const shape = new T.CylinderGeometry(radius * 0.72, radius, length, 14, 12);
  const points = shape.attributes.position;
  const twist = rand(20);
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i);
    const y = points.getY(i);
    const z = points.getZ(i);
    const angle = Math.atan2(z, x);
    const bump = 0.84 + 0.36 * valueNoise(Math.cos(angle) * 1.6 + twist + 3, y * 2.4 + Math.sin(angle) + 9, 256);
    points.setX(i, x * bump + 0.05 * Math.sin(y * 1.7 + twist));
    points.setZ(i, z * bump);
  }
  shape.computeVertexNormals();
  return shape;
};
for (let i = 0; i < 8; i++)
  placeAt(0, 0, FIRE_Z, ((i + rand(0.25, -0.25)) / 8) * PI * 2, () => {
    addShape('char', firewood(rand(2.5, 2), rand(0.17, 0.12)), 0, 0.92, rand(0.68, 0.56), {
      rx: rand(-0.46, -0.6),
      c: pick(['#3d2d25', '#33251f', '#48372c']),
      grain: 'y',
    });
  });
for (let i = 0; i < 7; i++)
  addShape('char', firewood(rand(2, 1.5), 0.17), Math.cos(i * 0.9) * 0.6, 0.27, FIRE_Z + Math.sin(i * 0.9) * 0.6, {
    rx: PI / 2,
    ry: i * 0.9 + 1.2,
    c: '#2a201c',
    grain: 'y',
  });
smoke(0, 3.4, FIRE_Z, 1.5, '#5d5258', 0.2);
block(0, FIRE_Z, 2.05);
lamp(0, 2, FIRE_Z, '#fff', 2.9, 3.9, 0, 1);
const LOG_COLORS = ['#8a6448', '#785440', '#997052'],
  logEnd = (x, y, z, r, ry = 0) =>
    addShape('rings', new T.CircleGeometry(r, 22), x, y, z, {
      ry,
      uv: 1,
      c: '#e8c79a',
    });
const log = (L, r, y, c) => {
  const g = new T.CylinderGeometry(r, r * 1.05, L, 20, 10),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      k = 1 + 0.035 * Math.sin(a * 5 + 1) + 0.02 * Math.sin(a * 11 + p.getY(i) * 3);
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  addShape('bark', g, 0, y, 0, {
    rz: PI / 2,
    c,
    grain: 'y',
  });
  for (const q of [-1, 1]) logEnd(q * (L / 2 + 0.012), y, 0, r * 0.99, (q * PI) / 2);
};

// 통나무마다 두 자리. front는 앉기 전에 서는 곳
const LOG_SEATS = [];
for (const deg of [2, 178, -52, -128, 47, 133]) {
  const a = (deg / 180) * PI,
    x = Math.cos(a) * 4.5,
    z = FIRE_Z + Math.sin(a) * 4.5,
    ry = PI / 2 - a;
  placeAt(x, 0, z, ry, () => {
    log(2.3, 0.34, 0.42, pick(LOG_COLORS));
    for (const q of [-1, 1]) {
      rock(q * 0.72, 0.06, 0.22, 0.2);
      rock(q * 0.72, 0.06, -0.22, 0.2);
    }
    if (rand() < 0.6) blanket(0.3, 0.77, 0.95, pick(['#b8604e', '#5f7f9e', '#c49a4a']));
    foliage([-0.9, 0.1, 0.3], [0.25, 0.08, 0.12], 4, 0.22, '#6d8a45');
  });
  blockBox(x, z, 1.2, 0.38, ry);
  for (const side of [-0.56, 0.56]) {
    const sx = x + Math.cos(ry) * side;
    const sz = z - Math.sin(ry) * side;
    const face = Math.atan2(-sx, FIRE_Z - sz);
    LOG_SEATS.push({
      x: sx + Math.sin(face) * 0.08,
      z: sz + Math.cos(face) * 0.08,
      ry: face,
      front: [sx + Math.sin(face) * 1.05, sz + Math.cos(face) * 1.05],
    });
  }
}

function blanket(x, y, w, c) {
  const g = strip(8, 18, (u, v) => {
    const t = (v - 0.5) * 1.5,
      z = Math.abs(t) < 0.28 ? t : Math.sign(t) * (0.28 + 0.1 * Math.min(1, (Math.abs(t) - 0.28) * 5)),
      yy = Math.abs(t) < 0.28 ? 0.02 - t * t * 0.9 : -0.05 - (Math.abs(t) - 0.28) * 0.95;
    return [(u - 0.5) * w + 0.02 * Math.sin(v * 20), yy + 0.01 * Math.sin(u * 14 + v * 9), -z];
  });
  addShape('cloth', g, x, y, 0, {
    c,
  });
}

// 소품
placeAt(-6.9, 0, -8.8, 0.5, () => {
  for (let r = 0; r < 5; r++)
    for (let i = 0; i < 6 - r; i++)
      placeAt(-1.1 + i * 0.43 + r * 0.21, 0, rand(0.06, -0.06), PI / 2, () =>
        log(1.5, 0.2, 0.21 + r * 0.365, pick(LOG_COLORS))
      );
  addRoundBox('wood', 0.12, 1.1, 0.12, -1.5, 0.5, 0.5, {
    c: '#6b4a36',
  });
  addRoundBox('wood', 0.12, 1.1, 0.12, 1.5, 0.5, 0.5, {
    c: '#6b4a36',
  });
});
block(-6.9, -8.8, 1.5);

const pail = (x, z, s = 1) => {
  placeAt(
    x,
    0,
    z,
    rand(6),
    () => {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * PI * 2;
        addRoundBox('wood', 0.165, 0.72, 0.05, Math.sin(a) * 0.42, 0.36, Math.cos(a) * 0.42, {
          ry: a,
          rx: 0.13,
          c: pick(['#9a6b48', '#8a5d3f', '#a87852']),
          r: 0.012,
        });
      }
      for (const [y, r] of [
        [0.16, 0.41],
        [0.56, 0.475],
      ])
        addShape('metal', new T.TorusGeometry(r, 0.018, 6, 28), 0, y, 0, {
          rx: PI / 2,
          c: '#5a5450',
        });
      addCylinder('water', 0.42, 0.42, 0.02, 0, 0.6, 0, {
        c: '#6f93a8',
        g: 24,
      });
    },
    0,
    0,
    s
  );
  block(x, z, 0.5 * s);
};

pail(6.4, -7.4, 1.15);
pail(-3.6, 3.4, 0.9);
/* 글 쓰는 책상 */
const desk = (x, z, ry) => {
  placeAt(x, 0, z, ry, () => {
    for (let i = 0; i < 5; i++)
      addRoundBox('wood', 1.8, 0.07, 0.2, 0, 0.86, -0.42 + i * 0.21, {
        c: pick(['#9a6d4a', '#8a5f42', '#a87a54']),
        r: 0.015,
      });
    for (const a of [-0.75, 0.75])
      for (const b of [-0.36, 0.36])
        addRoundBox('wood', 0.1, 0.84, 0.1, a, 0.42, b, {
          c: '#6b4632',
          r: 0.02,
        });
    addRoundBox('wood', 1.5, 0.08, 0.06, 0, 0.3, 0, {
      c: '#6b4632',
      r: 0.02,
    });
    for (let i = 0; i < 4; i++)
      addShape(
        'plain',
        new T.PlaneGeometry(0.26, 0.34),
        rand(0.45, -0.25),
        0.905 + i * 0.004,
        rand(0.2, -0.2),
        {
          rx: -PI / 2,
          ry: rand(1, -1),
          c: '#f6ecd4',
        }
      );
    addRoundBox('wood', 0.22, 0.12, 0.16, 0.62, 0.95, -0.22, {
      c: '#7a5038',
      r: 0.02,
    });
    addCylinder('plaster', 0.06, 0.05, 0.14, 0.3, 0.97, -0.28, {
      c: '#d8cbb4',
    });
    addCylinder('plain', 0.008, 0.01, 0.3, 0.31, 1.1, -0.28, {
      rz: -0.25,
      c: '#3a2a22',
      g: 6,
    });
    placeAt(-0.62, 0.9, -0.1, 0, () => {
      addRoundBox('wood', 0.26, 0.05, 0.26, 0, 0.02, 0, {
        c: '#5a3a2a',
        r: 0.01,
      });
      addRoundBox('glow', 0.2, 0.3, 0.2, 0, 0.2, 0, {
        c: '#ffc27a',
        k: 1.2,
        r: 0.02,
      });
      for (const a of [-0.1, 0.1])
        for (const b of [-0.1, 0.1])
          addRoundBox('wood', 0.025, 0.32, 0.025, a, 0.2, b, {
            c: '#5a3a2a',
            r: 0.005,
          });
      addRoundBox('wood', 0.27, 0.05, 0.27, 0, 0.38, 0, {
        c: '#5a3a2a',
        r: 0.01,
      });
      lamp(0, 0.25, 0, '#ffae5c', 1, 1.4, 0.8);
    });
    for (let i = 0; i < 2; i++)
      addRoundBox('wood', 1.3, 0.06, 0.17, 0, 0.46, 0.74 + i * 0.19, {
        c: '#8a5f42',
        r: 0.015,
      });
    for (const a of [-0.5, 0.5])
      addRoundBox('wood', 0.08, 0.44, 0.34, a, 0.22, 0.83, {
        c: '#6b4632',
        r: 0.015,
      });
  });
  blockBox(x, z, 1, 0.95, ry);
};

desk(-8.6, 3.8, 0.7);
desk(8.4, 3.2, -0.9);
desk(9.6, -9.6, 2.4);

// 한옥
const PILLAR_COLOR = '#8a5a42',
  BEAM_COLOR = '#74493a';

function doorPanel(x, y, z, w, h) {
  addRoundBox('glow', w, h * 0.76, 0.03, x, y + h * 0.12, z - 0.03, {
    c: '#ffca86',
    k: 0.72,
    r: 0.01,
  });
  addRoundBox('wood', w, h * 0.22, 0.08, x, y - h * 0.39, z, {
    c: PILLAR_COLOR,
    r: 0.02,
  });
  for (const q of [-1, 1]) {
    addRoundBox('wood', 0.08, h, 0.1, x + (q * w) / 2, y, z, {
      c: BEAM_COLOR,
      r: 0.015,
    });
    addRoundBox('wood', w, 0.08, 0.1, x, y + (q * h) / 2, z, {
      c: BEAM_COLOR,
      r: 0.015,
    });
  }
  const n = Math.round(w / 0.16);
  for (let i = 1; i < n; i++)
    addRoundBox('wood', 0.022, h * 0.76, 0.04, x - w / 2 + (i * w) / n, y + h * 0.12, z, {
      c: BEAM_COLOR,
      r: 0.005,
    });
  for (const k of [-0.2, -0.12, 0.1, 0.18, 0.4, 0.46])
    addRoundBox('wood', w, 0.022, 0.045, x, y + h * k, z, {
      c: BEAM_COLOR,
      r: 0.005,
    });
}

function hanok(w, d, { h = 2.8, open = false } = {}) {
  addBox('stone', w + 1.7, 0.55, d + 1.7, 0, 0.27, 0, {
    c: '#c4baac',
  });
  for (let i = 0; i < (w + 1.7) / 0.95; i++)
    addRoundBox('plaster', 0.92, 0.1, 0.5, -(w + 1.7) / 2 + 0.48 + i * 0.95, 0.58, d / 2 + 0.62, {
      c: pick(GREY),
      r: 0.03,
    });
  addRoundBox('plaster', 2.3, 0.26, 0.6, 0, 0.13, d / 2 + 1.15, {
    c: '#b8afa3',
    r: 0.05,
  });
  const y0 = 0.6;
  for (let i = 0; i <= 3; i++)
    for (const q of [-1, 1]) {
      const x = (i / 3 - 0.5) * w;
      addCylinder('wood', 0.15, 0.17, h, x, y0 + h / 2, (q * d) / 2, {
        c: PILLAR_COLOR,
      });
      addCylinder('plaster', 0.24, 0.3, 0.16, x, y0 + 0.05, (q * d) / 2, {
        c: '#a8a097',
        g: 10,
      });
    }
  for (const q of [-1, 1]) {
    addRoundBox('wood', w + 0.5, 0.3, 0.22, 0, y0 + h, (q * d) / 2, {
      c: BEAM_COLOR,
      r: 0.04,
    });
    addRoundBox('wood', w, 0.16, 0.16, 0, y0 + h - 0.42, (q * d) / 2, {
      c: BEAM_COLOR,
      r: 0.03,
    });
    addRoundBox('wood', 0.22, 0.3, d + 0.4, (q * w) / 2, y0 + h, 0, {
      c: BEAM_COLOR,
      r: 0.04,
    });
    addBox('plaster', 0.14, h, d - 0.2, (q * w) / 2, y0 + h / 2, 0, {
      c: '#e2d2b2',
    });
    addRoundBox('wood', 0.2, 0.16, d, (q * w) / 2, y0 + 1, 0, {
      c: PILLAR_COLOR,
      r: 0.03,
    });
  }
  addBox('plaster', w - 0.2, h, 0.14, 0, y0 + h / 2, -d / 2, {
    c: '#d9c6a4',
  });
  for (let i = 0; i < d / 0.3; i++)
    addRoundBox('wood', w, 0.06, 0.285, 0, y0 + 0.04, -d / 2 + 0.15 + i * 0.3, {
      c: pick(['#a87a54', '#9a6d4a', '#b08560']),
      r: 0.01,
    });
  if (!open)
    for (let i = 0; i < 3; i++) {
      const x = ((i + 0.5) / 3 - 0.5) * w,
        W = w / 3 - 0.36;
      for (const q of [-1, 1]) doorPanel(x + (q * W) / 4, y0 + 1.2, d / 2, W / 2 - 0.03, 2.2);
      lamp(x, y0 + 1.3, d / 2 + 0.6, '#ffb765', 0.75, 1.9, 0);
    }
  placeAt(0, y0 + h + 0.15, 0, 0, () => gable(w / 2 + 1.25, d / 2 + 1.25, 1.9, 0.55));
}

const tall = [],
  signAt = (t, w, x, y, z) =>
    placeAt(x, y, z, 0, () => {
      addRoundBox('wood', w + 0.16, 0.78, 0.12, 0, 0, -0.02, {
        c: '#4a2f24',
        r: 0.03,
      });
      decal(
        canvas(512, Math.round((512 * 0.62) / w), (g, W, H) => {
          g.fillStyle = '#3a241c';
          g.fillRect(0, 0, W, H);
          for (let i = 0; i < 70; i++) {
            g.strokeStyle = `rgba(150,100,70,${randRange(0.05, 0.2)})`;
            const y = random() * H;
            g.beginPath();
            g.moveTo(0, y);
            g.bezierCurveTo(W / 3, y + randRange(-5, 5), W / 2, y + randRange(-5, 5), W, y);
            g.stroke();
          }
          g.strokeStyle = '#c9984f';
          g.lineWidth = 5;
          g.strokeRect(9, 9, W - 18, H - 18);
          g.fillStyle = '#f6dfb0';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          fitText(g, t, W / 2, H / 2 + 5, W * 0.84, H * 0.66, '"Yeon Sung","Malgun Gothic",serif');
        }),
        w,
        0.62,
        0,
        0,
        0.05,
        {
          e: 0.55,
        }
      );
    });
const place = (x, z, ry, hw, hd, h, f) => {
  placeAt(x, 0, z, ry, f);
  blockBox(x, z, hw, hd, ry);
  tall.push([x, z, Math.hypot(hw, hd) * 0.85, h]);
};

const BOOK = ['#8a4438', '#3f5f7d', '#5e7540', '#b38544', '#6a4a72', '#a8674a', '#47616a'],
  scrollAt = (x, y, z) => {
    addCylinder('cloth', 0.055, 0.055, 0.52, x, y, z, {
      rx: PI / 2,
      c: pick(['#eee0c0', '#e2d0a8']),
    });
    addCylinder('wood', 0.02, 0.02, 0.6, x, y, z, {
      rx: PI / 2,
      c: '#7a4a32',
      g: 7,
    });
  };
/* 서고: 부엉이 */
place(-20.5, -15.5, 0.78, 5.2, 3.6, 6, () => {
  hanok(8.4, 4.6, {
    open: true,
  });
  signAt('서고', 2, 0, 3.02, 2.5);
  for (const x of [-2.6, 0, 2.6]) {
    for (let r = 0; r < 5; r++) {
      addRoundBox('wood', 2.35, 0.07, 0.62, x, 0.9 + r * 0.5, -1.8, {
        c: '#7a5038',
        r: 0.01,
      });
      if (r < 4)
        for (let q = -1.08; q < 1; q += 0.001) {
          const w = rand(0.17, 0.09),
            t = rand();
          if (t < 0.66) {
            const h = rand(0.4, 0.28);
            addRoundBox('cloth', w, h, 0.36, x + q + w / 2, 0.94 + r * 0.5 + h / 2, -1.74, {
              c: pick(BOOK),
              r: 0.012,
              rz: rand(0.05, -0.05),
            });
            q += w + 0.012;
          } else if (t < 0.9) {
            for (let k = 0; k < 3; k++) scrollAt(x + q + 0.08 + k * 0.115, 1 + r * 0.5, -1.72);
            q += 0.4;
          } else q += 0.16;
        }
    }
    for (const q of [-1.17, 1.17])
      addRoundBox('wood', 0.08, 2.1, 0.66, x + q, 1.9, -1.8, {
        c: '#6b4632',
        r: 0.015,
      });
  }
  lantern(-3, 2.55, 2.1);
  lantern(3, 2.55, 2.1);
  lamp(0, 2.6, 0.2, '#ffb765', 1.6, 2.6, 0);
});
placeAt(-16.4, 0, -9.6, 0.78, () => {
  for (let i = 0; i < 5; i++)
    addRoundBox('wood', 3, 0.1, 0.275, 0, 1.03, -0.56 + i * 0.28, {
      c: pick(['#a8744e', '#9a6846']),
      r: 0.02,
    });
  for (const a of [-1.3, 1.3])
    for (const b of [-0.5, 0.5])
      addRoundBox('wood', 0.15, 1, 0.15, a, 0.5, b, {
        c: '#7d5240',
        r: 0.025,
      });
  addRoundBox('wood', 2.7, 0.24, 1.05, 0, 0.84, 0, {
    c: '#8f5f42',
    r: 0.02,
  });
  addShape('plain', new T.PlaneGeometry(0.9, 0.62), 0.1, 1.09, 0.1, {
    rx: -PI / 2,
    ry: 0.2,
    c: '#f6ebd0',
  });
  scrollAt(-0.7, 1.15, 0.1);
  scrollAt(-0.86, 1.15, 0.02);
  for (let i = 0; i < 3; i++)
    addRoundBox('cloth', 0.5, 0.1, 0.36, -1.1, 1.14 + i * 0.1, -0.2, {
      ry: rand(0.4, -0.4),
      c: BOOK[i],
      r: 0.015,
    });
  addLathe(
    'plaster',
    [
      [0, 0],
      [0.12, 0],
      [0.15, 0.1],
      [0.12, 0.3],
      [0.14, 0.34],
    ],
    0.95,
    1.08,
    -0.35,
    {
      c: '#cdbfa9',
    }
  );
  for (let i = 0; i < 5; i++)
    addCylinder('wood', 0.012, 0.012, 0.46, 0.95 + rand(0.05, -0.05), 1.5, -0.35 + rand(0.05, -0.05), {
      rz: rand(0.3, -0.3),
      rx: rand(0.3, -0.3),
      c: '#8a6242',
      g: 5,
    });
  lantern(1.25, 1.72, 0.1, 0.6);
  addCylinder('wood', 0.03, 0.03, 0.9, 1.42, 1.6, -0.2, {
    c: '#5a3a2a',
  });
});
blockBox(-16.4, -9.6, 1.6, 0.8, 0.78);
/* 만물상: 나방 */
place(19.8, -14.6, -0.82, 4.4, 2.2, 4.4, () => {
  for (const x of [-3.6, 0, 3.6]) {
    addCylinder('wood', 0.1, 0.13, 3.9, x, 1.95, -1.5, {
      c: PILLAR_COLOR,
    });
    addCylinder('wood', 0.1, 0.13, 3.1, x, 1.55, 1.5, {
      c: PILLAR_COLOR,
    });
  }
  const st = ['#8d78b0', '#efe2c8'];
  for (let i = 0; i < 14; i++)
    addShape(
      'cloth',
      strip(3, 14, (u, v) => {
        const x = ((i + u) / 14) * 8.4 - 4.2,
          z = v * 4.4 - 2;
        return [
          x,
          4.05 -
            v * 1.05 -
            Math.sin(v * PI) * 0.22 -
            0.035 * Math.sin((i + u) * PI) -
            (v > 0.93 ? (v - 0.93) * 4.6 : 0),
          v > 0.93 ? 2.1 : z,
        ];
      }),
      0,
      0,
      0,
      {
        c: st[i % 2],
      }
    );
  for (let i = 0; i < 14; i++)
    addShape('cloth', new T.CircleGeometry(0.3, 16, PI, PI), -3.9 + i * 0.6, 2.68, 2.12, {
      c: st[i % 2],
    });
  for (let i = 0; i < 10; i++)
    addRoundBox('wood', 0.74, 0.92, 0.08, -3.33 + i * 0.74, 0.48, 1.48, {
      c: pick(['#94633f', '#86583a', '#a06d47']),
      r: 0.02,
    });
  addRoundBox('wood', 7.8, 0.1, 1.3, 0, 1.03, 1, {
    c: '#b5825a',
    r: 0.03,
  });
  addBox('cloth', 7.2, 2.5, 0.06, 0, 1.9, -1.5, {
    c: '#6a4a72',
  });
  for (let r = 0; r < 3; r++) {
    addRoundBox('wood', 7, 0.06, 0.5, 0, 1.25 + r * 0.62, -1.2, {
      c: '#7a5038',
      r: 0.01,
    });
    for (let i = 0; i < 17; i++) {
      const x = -3.25 + i * 0.4,
        c = pick(['#7f9ec2', '#c98aa0', '#a58fd0', '#d9a65c', '#7fae95', '#c96a5a']),
        y = 1.28 + r * 0.62;
      [
        () => {
          addLathe(
            'glass',
            [
              [0, 0],
              [0.12, 0],
              [0.14, 0.16],
              [0.05, 0.25],
              [0.05, 0.33],
              [0.07, 0.34],
            ],
            x,
            y,
            -1.15,
            {
              c: '#fff',
            }
          );
          addLathe(
            'plain',
            [
              [0, 0.01],
              [0.105, 0.01],
              [0.12, 0.14],
              [0, 0.14],
            ],
            x,
            y,
            -1.15,
            {
              c,
            }
          );
          addCylinder('wood', 0.045, 0.04, 0.07, x, y + 0.35, -1.15, {
            c: '#b08050',
            g: 8,
          });
        },
        () =>
          addLathe(
            'plaster',
            [
              [0, 0],
              [0.1, 0],
              [0.15, 0.12],
              [0.1, 0.26],
              [0.12, 0.3],
              [0, 0.3],
            ],
            x,
            y,
            -1.15,
            {
              c,
            }
          ),
        () =>
          addRoundBox('cloth', 0.24, 0.2, 0.22, x, y + 0.1, -1.15, {
            c,
            r: 0.03,
          }),
        () => {
          addSphere('glow', 0.085, x, y + 0.1, -1.15, {
            c: pick(['#c9a0ff', '#ffc98a', '#a0e0ff']),
            k: 1.1,
          });
          addCylinder('wood', 0.1, 0.1, 0.03, x, y + 0.015, -1.15, {
            c: '#6b4632',
          });
        },
      ][Math.floor(rand(3.99))]();
    }
  }
  /* 진열품: 원화의 물건 여섯 가지 */
  const X = i => -2.9 + i * 1.16,
    Y = 1.08,
    Z = 1.05;
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      r = 0.045 * Math.sqrt(i);
    placeAt(
      X(0) + Math.cos(a) * r,
      Y + 0.3,
      Z + Math.sin(a) * r,
      0,
      () => {
        addRoundBox('wood', 0.035, 0.5, 0.035, 0, 0, 0, {
          c: '#e0b67c',
          r: 0.006,
        });
        addSphere('plain', 0.034, 0, 0.27, 0, {
          c: '#c9401f',
          s: [1, 1.4, 1],
          g: 9,
        });
      },
      Math.sin(a) * r * 1.2,
      -Math.cos(a) * r * 1.2
    );
  }
  addShape('cloth', new T.TorusGeometry(0.16, 0.025, 7, 20), X(0), Y + 0.26, Z, {
    rx: PI / 2,
    c: '#8a5a34',
  });
  addLathe(
    'glass',
    [
      [0, 0],
      [0.17, 0],
      [0.25, 0.12],
      [0.24, 0.28],
      [0.09, 0.42],
      [0.08, 0.54],
      [0.11, 0.56],
    ],
    X(1),
    Y,
    Z,
    {
      c: '#e9dcff',
    }
  );
  addLathe(
    'glow',
    [
      [0, 0.02],
      [0.16, 0.02],
      [0.23, 0.13],
      [0.22, 0.25],
      [0, 0.25],
    ],
    X(1),
    Y,
    Z,
    {
      c: '#7a3ad8',
      k: 0.9,
    }
  );
  addCylinder('wood', 0.08, 0.07, 0.13, X(1), Y + 0.59, Z, {
    c: '#b08050',
  });
  lamp(X(1), Y + 0.2, Z + 0.1, '#a060ff', 0.6, 0.9, 0.7);
  addLathe(
    'cloth',
    [
      [0, 0],
      [0.2, 0.01],
      [0.26, 0.14],
      [0.2, 0.33],
      [0.07, 0.43],
      [0.06, 0.47],
      [0.16, 0.58],
      [0.12, 0.57],
      [0, 0.5],
    ],
    X(2),
    Y,
    Z,
    {
      c: '#e8cfe0',
    }
  );
  addShape('cloth', new T.TorusGeometry(0.07, 0.02, 6, 16), X(2), Y + 0.45, Z, {
    rx: PI / 2,
    c: '#a87a4a',
  });
  for (let i = 0; i < 14; i++) {
    const a = rand(6.3),
      y = rand(0.3, 0.06);
    addSphere('glow', 0.012, X(2) + Math.cos(a) * 0.245, Y + y, Z + Math.sin(a) * 0.245, {
      c: pick(['#fff1b8', '#cfe3ff', '#ffd9f2']),
      k: 2,
      g: 6,
      g2: 5,
    });
  }
  addRoundBox('paint', 0.56, 0.5, 0.4, X(3), Y + 0.26, Z, {
    c: '#8fc4a8',
    r: 0.05,
  });
  addRoundBox('plain', 0.38, 0.2, 0.02, X(3), Y + 0.2, Z + 0.2, {
    c: '#33443c',
    r: 0.01,
  });
  for (let i = 0; i < 8; i++)
    addRoundBox('plain', 0.03, 0.17, 0.01, X(3) - 0.14 + i * 0.04, Y + 0.18, Z + 0.212, {
      rz: rand(0.15, -0.15),
      c: '#f6ecd4',
      r: 0.003,
    });
  addShape('plain', new T.PlaneGeometry(0.26, 0.24), X(3), Y + 0.6, Z, {
    rx: -0.2,
    c: '#f6ecd4',
  });
  addCylinder('metal', 0.02, 0.02, 0.2, X(3) + 0.34, Y + 0.3, Z, {
    rz: PI / 2,
    c: '#6f9a84',
  });
  addCylinder('metal', 0.018, 0.018, 0.14, X(3) + 0.42, Y + 0.23, Z, {
    c: '#6f9a84',
  });
  for (let i = 0; i < 5; i++)
    addRoundBox('cloth', 0.46, 0.025, 0.34, X(4) + rand(0.02, -0.02), Y + 0.02 + i * 0.03, Z, {
      ry: rand(0.15, -0.15),
      c: pick(['#eee0c0', '#e2d0a8']),
      r: 0.005,
    });
  for (const [w, d] of [
    [0.48, 0.025],
    [0.025, 0.36],
  ])
    addRoundBox('cloth', w, 0.02, d, X(4), Y + 0.16, Z, {
      c: '#8a5a34',
      r: 0.005,
    });
  for (const q of [-1, 1])
    addShape('cloth', new T.TorusGeometry(0.05, 0.012, 6, 14), X(4) + q * 0.05, Y + 0.2, Z, {
      rz: q * 0.5,
      c: '#8a5a34',
    });
  addLathe(
    'plaster',
    [
      [0, 0],
      [0.18, 0],
      [0.21, 0.05],
      [0.16, 0.1],
      [0.05, 0.13],
      [0, 0.11],
    ],
    X(5),
    Y,
    Z,
    {
      c: '#c9d4d8',
    }
  );
  addCylinder('plain', 0.008, 0.008, 0.5, X(5) + 0.09, Y + 0.33, Z, {
    rz: -0.4,
    c: '#7a5a9a',
    g: 6,
  });
  addSphere('glow', 0.013, X(5) + 0.19, Y + 0.56, Z, {
    c: '#ff7a35',
    k: 3,
  });
  for (const [x, c] of [
    [-3.3, '#ffc27a'],
    [-1.1, '#ffa97a'],
    [1.1, '#d8b0ff'],
    [3.3, '#ffc27a'],
  ])
    lantern(x, 2.18, 1.75, 0.72, c);
  signAt('만물상', 2.4, 0, 3.3, 2.2);
});
// 향 피우는 제단. 향 연기는 10-effects.js가 같은 자리에 그린다
const ALTAR = { x: 11.6, z: -14.6, ry: -0.5, burner: [0, 1.02, 0.2] };
placeAt(ALTAR.x, 0, ALTAR.z, ALTAR.ry, () => {
  const STONE = '#b9b0a4';
  const BRASS = '#c79a4e';
  // 두 단 받침과 상석, 그 사이를 받치는 북 모양 돌
  addRoundBox('plaster', 2.7, 0.14, 1.6, 0, 0.07, 0, { c: '#9c948a', r: 0.035 });
  addRoundBox('plaster', 2.4, 0.12, 1.32, 0, 0.19, 0, { c: '#aaa197', r: 0.035 });
  addRoundBox('plaster', 1.7, 0.56, 0.72, 0, 0.53, 0, { c: '#8f877e', r: 0.04 });
  for (const x of [-0.98, 0, 0.98])
    for (const z of [-0.42, 0.42])
      addLathe(
        'plaster',
        [[0, 0], [0.13, 0], [0.17, 0.05], [0.2, 0.17], [0.205, 0.28], [0.2, 0.39], [0.17, 0.51], [0.13, 0.56], [0, 0.56]],
        x,
        0.25,
        z,
        { c: STONE, g: 20 }
      );
  addRoundBox('plaster', 2.5, 0.17, 1.42, 0, 0.895, 0, { c: '#c4bbaf', r: 0.045 });

  for (const x of [-1.02, 1.02]) {
    addCylinder('wood', 0.07, 0.08, 1.8, x, 1.88, -0.45, { c: PILLAR_COLOR, g: 18 });
    addCylinder('plaster', 0.13, 0.15, 0.08, x, 1.02, -0.45, { c: '#a8a097', g: 18 });
  }
  addRoundBox('wood', 2.4, 0.12, 0.12, 0, 2.7, -0.45, { c: BEAM_COLOR, r: 0.02 });
  placeAt(0, 2.75, -0.25, 0, () => gable(1.9, 1.2, 0.85, 0.25));

  // 모시 깔개
  addRoundBox('cloth', 1.75, 0.012, 0.62, 0, 0.986, 0.2, { c: '#e9dcc2', r: 0.005 });

  // 향로. 안쪽 벽까지 이어서 빚어야 옆에서 봐도 그릇으로 보인다
  const [bx, by, bz] = ALTAR.burner;
  addLathe(
    'metal',
    [
      [0, 0.03], [0.09, 0.03], [0.15, 0.06], [0.185, 0.12], [0.18, 0.18], [0.145, 0.225], [0.14, 0.25],
      [0.17, 0.27], [0.172, 0.285], [0.155, 0.288], [0.125, 0.255], [0.12, 0.235], [0, 0.235],
    ],
    bx,
    by,
    bz,
    { c: BRASS, g: 36 }
  );
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2 + PI / 2;
    addCylinder('metal', 0.028, 0.016, 0.085, bx + Math.cos(a) * 0.115, by + 0.03, bz + Math.sin(a) * 0.115, { c: BRASS, g: 12 });
  }
  for (const q of [-1, 1])
    addShape('metal', new T.TorusGeometry(0.045, 0.012, 10, 20), bx + q * 0.17, by + 0.29, bz, { c: BRASS });
  // 재와 향 세 자루
  addShape('dirt', new T.SphereGeometry(0.128, 24, 10, 0, PI * 2, 0, PI / 2), bx, by + 0.232, bz, { s: [1, 0.2, 1], c: '#cfc8c0' });
  for (const [dx, dz, lean] of INCENSE)
    addCylinder('plain', 0.0055, 0.0055, 0.34, bx + dx - Math.sin(lean) * 0.17, by + 0.25 + 0.17, bz + dz, { rz: lean, c: '#8a4a34', g: 8 });

  // 촛대와 초
  for (const x of [-0.66, 0.66]) {
    addLathe(
      'metal',
      [
        [0, 0], [0.105, 0], [0.11, 0.015], [0.05, 0.04], [0.022, 0.07], [0.03, 0.1], [0.018, 0.13], [0.02, 0.2],
        [0.075, 0.225], [0.085, 0.245], [0.075, 0.245], [0.03, 0.232], [0, 0.232],
      ],
      x,
      0.99,
      0.22,
      { c: BRASS, g: 28 }
    );
    addLathe(
      'plaster',
      [[0, 0], [0.036, 0], [0.034, 0.2], [0.038, 0.212], [0.03, 0.222], [0.012, 0.214], [0, 0.212]],
      x,
      1.222,
      0.22,
      { c: '#fff3dc', g: 20 }
    );
    addCylinder('plain', 0.004, 0.004, 0.03, x, 1.445, 0.22, { c: '#2a1c18', g: 6 });
    // 물방울 모양 촛불
    addLathe('glow', [[0, 0], [0.012, 0.008], [0.018, 0.026], [0.014, 0.052], [0.006, 0.078], [0, 0.095]], x, 1.448, 0.22, {
      c: '#ffc069',
      k: 2.6,
      g: 14,
    });
    lamp(x, 1.5, 0.3, '#ffae5c', 0.5, 1, 0.5);
  }

  // 굽 달린 제기에 감 네 알
  const dish = (x, z) =>
    addLathe(
      'wood',
      [
        [0, 0], [0.085, 0], [0.09, 0.012], [0.035, 0.035], [0.03, 0.09], [0.06, 0.11], [0.15, 0.13], [0.155, 0.145],
        [0.14, 0.145], [0.05, 0.128], [0, 0.126],
      ],
      x,
      0.99,
      z,
      { c: '#6e3324', g: 30 }
    );
  dish(-0.36, 0.2);
  for (const [dx, dy, dz] of [[-0.055, 0.18, -0.04], [0.06, 0.18, -0.035], [0, 0.18, 0.062], [0, 0.262, -0.004]]) {
    addSphere('plain', 0.056, -0.36 + dx, 0.99 + dy, 0.2 + dz, { c: '#e2762c', g: 18, s: [1, 0.8, 1] });
    addCylinder('plain', 0.022, 0.026, 0.008, -0.36 + dx, 0.99 + dy + 0.044, 0.2 + dz, { c: '#6f7a3c', g: 6 });
  }
  // 정화수 한 그릇
  addLathe(
    'plaster',
    [[0, 0], [0.05, 0], [0.052, 0.018], [0.095, 0.05], [0.115, 0.1], [0.118, 0.112], [0.108, 0.112], [0.1, 0.09], [0, 0.088]],
    0.36,
    0.99,
    0.2,
    { c: '#f4f1ea', g: 32 }
  );
  addShape('plain', new T.CircleGeometry(0.1, 28), 0.36, 1.084, 0.2, { rx: -PI / 2, c: '#7f93b4' });
});
blockBox(ALTAR.x, ALTAR.z, 1.35, 0.8, ALTAR.ry);
/* 우체국: 고양이 */
place(21.6, 8.6, -1.45, 4.1, 3.2, 5.8, () => {
  hanok(6.2, 4);
  signAt('우체국', 2.4, 0, 3.02, 2.24);
  lantern(-2.6, 2.6, 2.7);
  lantern(2.6, 2.6, 2.7);
});
placeAt(
  16.6,
  0,
  6.4,
  -1.2,
  () => {
    const c = '#c23a2c';
    addCylinder('paint', 0.42, 0.46, 0.14, 0, 0.07, 0, {
      c: '#7a2018',
      g: 24,
    });
    addLathe(
      'paint',
      [
        [0.36, 0.1],
        [0.38, 0.16],
        [0.36, 0.24],
        [0.36, 1.5],
        [0.41, 1.54],
        [0.43, 1.62],
        [0.38, 1.72],
        [0.24, 1.84],
        [0, 1.9],
      ],
      0,
      0,
      0,
      {
        c,
        g: 30,
      }
    );
    addRoundBox('plain', 0.4, 0.06, 0.06, 0, 1.36, 0.35, {
      c: '#2d1214',
      r: 0.015,
    });
    addRoundBox('paint', 0.34, 0.3, 0.03, 0, 1.02, 0.355, {
      c: '#f2e6cc',
      r: 0.01,
    });
    for (const y of [1.08, 1.0, 0.94])
      addRoundBox('plain', 0.22, 0.014, 0.01, 0, y, 0.375, {
        c: '#8a7460',
        r: 0.003,
      });
  },
  0,
  0,
  1.15
);
block(16.6, 6.4, 0.75);
for (const [x, y, z, s, a] of [
  [17.4, 0, 13.2, 0.8, 0.3],
  [18.3, 0, 13.6, 0.75, -0.2],
  [17.8, 0.56, 13.4, 0.6, 0.5],
])
  placeAt(x, y, z, a, () => {
    addRoundBox('wood', s, s * 0.72, s * 0.85, 0, s * 0.36, 0, {
      c: '#c49a68',
      r: 0.02,
    });
    addRoundBox('cloth', 0.1, s * 0.74, s * 0.87, 0, s * 0.36, 0, {
      c: '#e2d0a8',
      r: 0.01,
    });
    addRoundBox('plain', s * 0.3, s * 0.2, 0.01, s * 0.24, s * 0.42, s * 0.43, {
      c: '#f6ecd4',
      r: 0.003,
    });
  });
block(17.9, 13.4, 0.95);

// 연못과 정자: 거북이
{
  const g = strip(72, 10, (u, v) => {
    const a = -u * PI * 2,
      r = pondR(a) * v;
    return [Math.cos(a) * r, 0, Math.sin(a) * r * 0.88];
  });
  addShape('water', g, POND[0], 0.07, POND[1], {
    c: '#3f6a7c',
  });
  addShape('water', g, POND[0], 0.07, POND[1], {
    c: '#3f6a7c',
    dbl: 1,
  });
}

for (let i = 0; i < 74; i++) {
  const a = (i / 74) * PI * 2,
    k = rand(1.05, 0.97);
  rock(
    POND[0] + Math.cos(a) * pondR(a) * k,
    0.1,
    POND[1] + Math.sin(a) * pondR(a) * 0.88 * k,
    rand(0.5, 0.26),
    pick(GREY)
  );
  if (i % 5 === 0)
    for (let j = 0; j < 7; j++)
      grass(
        POND[0] + Math.cos(a) * pondR(a) * 1.04 + rand(0.3, -0.3),
        POND[1] + Math.sin(a) * pondR(a) * 0.92 + rand(0.3, -0.3),
        rand(1.1, 0.6),
        '#7a9450'
      );
}

for (let i = 0; i < 5; i++)
  solids.push({
    x: POND[0] + (i - 2) * 1.7,
    z: POND[1],
    r: 6.4 - Math.abs(i - 2) * 0.9,
  });
for (let i = 0; i < 30; i++) {
  const a = rand(PI * 2),
    r = rand(6, 3.6),
    x = POND[0] + Math.cos(a) * r,
    z = POND[1] + Math.sin(a) * r * 0.84,
    s = rand(0.44, 0.22);
  addShape('leafy', new T.CircleGeometry(s, 22, 0.25, 5.8), x, 0.1, z, {
    rx: -PI / 2,
    rz: 0,
    ry: rand(6),
    c: pick(['#5d8a4a', '#6f9c55', '#4f7a48']),
  });
  if (rand() < 0.4)
    for (let r2 = 0; r2 < 2; r2++)
      for (let k = 0; k < 7; k++) {
        const b = k * 0.9 + r2 * 0.4;
        addSphere(
          'cloth',
          0.1,
          x + Math.cos(b) * (0.12 - r2 * 0.06),
          0.2 + r2 * 0.06,
          z + Math.sin(b) * (0.12 - r2 * 0.06),
          {
            s: [0.6, 1.3, 0.35],
            ry: -b + PI / 2,
            rx: 0.7 - r2 * 0.4,
            c: pick(['#f0b4c4', '#f6cbd4']),
          }
        );
      }
}

placeAt(-22, 0, 12.2, 1.45, () => {
  for (const x of [-2.1, 2.1])
    for (const z of [-2.1, 2.1]) {
      addCylinder('stone', 0.2, 0.26, 1.2, x, 0.4, z, {
        c: '#aaa297',
        g: 10,
      });
      addCylinder('wood', 0.14, 0.15, 3.1, x, 2.6, z, {
        c: '#94513c',
      });
    }
  for (let i = 0; i < 17; i++)
    addRoundBox('wood', 5.2, 0.14, 0.295, 0, 1.07, -2.45 + i * 0.306, {
      c: pick(['#a87a54', '#9a6d4a', '#b08560']),
      r: 0.02,
    });
  for (const q of [-1, 1]) {
    for (const [y, h] of [
      [1.75, 0.1],
      [1.35, 0.07],
    ]) {
      addRoundBox('wood', 0.1, h, 5, q * 2.45, y, 0, {
        c: '#94513c',
        r: 0.02,
      });
      addRoundBox('wood', 5, h, 0.1, 0, y, -2.45, {
        c: '#94513c',
        r: 0.02,
      });
    }
    addRoundBox('wood', 1.7, 0.1, 0.1, q * 1.65, 1.75, 2.45, {
      c: '#94513c',
      r: 0.02,
    });
    for (let i = -4; i <= 4; i++)
      addRoundBox('wood', 0.06, 0.7, 0.06, q * 2.45, 1.4, i * 0.58, {
        c: '#94513c',
        r: 0.01,
      });
    addRoundBox('wood', 4.4, 0.26, 0.22, 0, 4.05, q * 2.1, {
      c: '#547f6c',
      r: 0.03,
    });
    addRoundBox('wood', 0.22, 0.26, 4.4, q * 2.1, 4.05, 0, {
      c: '#547f6c',
      r: 0.03,
    });
  }
  placeAt(0, 4.25, 0, 0, () => hip(3.5, 1.9, 0.65));
  lantern(0, 3, 2.1, 0.9);
  lantern(-2.1, 3, 2.1, 0.7);
  lantern(2.1, 3, 2.1, 0.7);
  addCylinder('wood', 0.75, 0.75, 0.08, 0, 1.52, 0, {
    c: '#8a5a40',
    g: 30,
  });
  addCylinder('wood', 0.1, 0.2, 0.35, 0, 1.32, 0, {
    c: '#6d4632',
  });
  addLathe(
    'plaster',
    [
      [0, 0],
      [0.12, 0],
      [0.2, 0.1],
      [0.19, 0.2],
      [0.08, 0.27],
      [0, 0.28],
    ],
    0,
    1.56,
    0,
    {
      c: '#8fb8a4',
    }
  );
  addCylinder('plaster', 0.025, 0.035, 0.16, 0.2, 1.7, 0, {
    rz: -0.9,
    c: '#8fb8a4',
    g: 8,
  });
  for (const q of [-0.42, 0.42])
    addLathe(
      'plaster',
      [
        [0, 0],
        [0.05, 0],
        [0.085, 0.1],
        [0.07, 0.1],
        [0.04, 0.03],
        [0, 0.03],
      ],
      q,
      1.56,
      0.2,
      {
        c: '#a9d0bd',
      }
    );
  for (let i = 0; i < 13; i++) {
    const t = i / 12,
      y = 1.06 + Math.sin(t * PI) * 0.38 - t * 0.9;
    addRoundBox('wood', 1.7, 0.09, 0.32, 0, y, 2.8 + i * 0.335, {
      c: pick(['#9a6d4a', '#8a5f42']),
      r: 0.015,
    });
    if (i % 3 === 0)
      for (const q of [-0.8, 0.8])
        addRoundBox('wood', 0.09, 0.9, 0.09, q, y + 0.4, 2.8 + i * 0.335, {
          c: '#94513c',
          r: 0.02,
        });
  }
  signAt('찻집', 1.6, 0, 3.55, 2.32);
});
tall.push([-22, 12.2, 3.2, 6.2]);
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * PI * 2;
  rock(CAMP_FIRE[0] + Math.cos(a) * 0.72, 0.1, CAMP_FIRE[1] + Math.sin(a) * 0.72, rand(0.25, 0.18));
}

for (let i = 0; i < 6; i++)
  addCylinder('wood', 0.06, 0.08, 1, CAMP_FIRE[0], 0.26, CAMP_FIRE[1], {
    ry: i * 1.05,
    rx: 1.12,
    c: '#4a2f24',
  });
for (let i = 0; i < 24; i++) {
  const a = rand(6.3),
    r = rand(0.5);
  addShape(
    'glow',
    pick(rockGeometries),
    CAMP_FIRE[0] + Math.cos(a) * r,
    0.1,
    CAMP_FIRE[1] + Math.sin(a) * r,
    {
      s: rand(0.06, 0.03),
      c: '#ff6a25',
      k: 1.8,
      ember: 1,
    }
  );
}

block(...CAMP_FIRE, 0.72);
lamp(CAMP_FIRE[0], 1, CAMP_FIRE[1], '#fff', 1.7, 2.2, 0, 1);
const SEATS = [0.15, 0.85, 1.55, 2.25, 2.95, -0.6].map(a => ({
  x: CAMP_FIRE[0] + Math.cos(a) * 1.95,
  z: CAMP_FIRE[1] + Math.sin(a) * 1.95,
  ry: Math.atan2(-Math.cos(a), -Math.sin(a)),
}));
SEATS.forEach((s, i) =>
  addLathe(
    'cloth',
    [
      [0, 0.14],
      [0.3, 0.135],
      [0.42, 0.11],
      [0.47, 0.07],
      [0.44, 0.02],
      [0, 0],
    ].reverse(),
    s.x,
    0.03,
    s.z,
    {
      c: ['#a8543f', '#5f7f9e', '#b8904a', '#6f8759', '#8a6a8e', '#a8543f'][i],
      g: 26,
    }
  )
);

// 담장과 대문
function fence(len) {
  addBox('stone', len, 1.45, 0.62, 0, 0.72, 0, {
    c: '#cfc4b4',
  });
  addBox('plaster', len, 0.95, 0.5, 0, 1.9, 0, {
    c: '#dccbaa',
  });
  addRoundBox('wood', len, 0.08, 0.56, 0, 1.45, 0, {
    c: '#7a5240',
    r: 0.015,
  });
  for (const q of [0, PI])
    placeAt(0, 2.36, 0, q, () => {
      addShape('tile', new T.PlaneGeometry(len, 0.66, Math.ceil(len / 0.7), 1), 0, 0.17, 0.3, {
        rx: -PI / 2 + 0.52,
        c: '#363e50',
      });
      for (let x = -len / 2 + 0.15; x < len / 2; x += 0.3) {
        addCylinder('tile', 0.08, 0.088, 0.66, x, 0.2, 0.3, {
          rx: PI / 2 - 0.0 + 0.52,
          c: pick(TILE),
          g: 7,
          open: 1,
        });
        addCylinder('tile', 0.092, 0.092, 0.05, x, 0.035, 0.59, {
          rx: PI / 2,
          c: '#66718a',
          g: 10,
        });
      }
    });
  for (let x = -len / 2; x < len / 2; x += 0.5)
    addRoundBox('tile', 0.49, 0.2, 0.24, x + 0.25, 2.75, 0, {
      c: pick(TILE),
      r: 0.05,
    });
  for (let i = 0; i < len / 7; i++)
    foliage(
      [rand(len / 2, -len / 2), rand(2.2, 1), (rand() < 0.5 ? -1 : 1) * 0.36],
      [rand(0.9, 0.4), rand(0.6, 0.3), 0.06],
      9,
      0.32,
      pick(['#5f8045', '#7a8f45', '#a8683a'])
    );
}

for (const [x, z, l, ry] of [
  [-17.2, 26.6, 26.6, 0],
  [17.2, 26.6, 26.6, 0],
  [0, -26.6, 61, 0],
  [-30.6, 0, 53, PI / 2],
  [30.6, 0, 53, PI / 2],
])
  placeAt(x, 0, z, ry, () => fence(l));
for (const x of [-30.6, 30.6])
  for (const z of [-26.6, 26.6])
    placeAt(x, 0, z, 0, () => {
      addBox('stone', 1.3, 2.9, 1.3, 0, 1.45, 0, {
        c: '#c4baac',
      });
      placeAt(0, 2.95, 0, 0, () => hip(1.15, 0.8, 0.2));
    });
placeAt(0, 0, 26.6, PI, () => {
  for (const x of [-3.2, 3.2]) {
    addRoundBox('wood', 0.5, 3.9, 0.5, x, 1.95, 0, {
      c: PILLAR_COLOR,
      r: 0.06,
    });
    addRoundBox('plaster', 0.9, 0.4, 0.9, x, 0.2, 0, {
      c: '#a8a097',
      r: 0.08,
    });
  }
  addRoundBox('wood', 7.4, 0.46, 0.46, 0, 3.75, 0, {
    c: BEAM_COLOR,
    r: 0.05,
  });
  for (const q of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      addRoundBox('wood', 0.55, 3.3, 0.14, q * (0.3 + i * 0.57), 1.75, 0, {
        c: pick(['#8a5c42', '#7d523c']),
        r: 0.02,
      });
    for (const y of [0.7, 1.75, 2.8]) {
      addRoundBox('metal', 2.75, 0.14, 0.05, q * 1.45, y, 0.1, {
        c: '#4a4342',
        r: 0.015,
      });
      for (let i = 0; i < 5; i++)
        addSphere('metal', 0.05, q * (0.35 + i * 0.55), y, 0.13, {
          c: '#7a7068',
          g: 8,
        });
    }
    addShape('metal', new T.TorusGeometry(0.17, 0.028, 8, 22), q * 0.3, 1.75, 0.17, {
      c: '#c9984f',
    });
    lantern(q * 3.9, 2.6, 0.7, 0.9);
  }
  placeAt(0, 4.05, 0, 0, () => gable(5, 2, 1.7, 0.6));
  signAt('감정소각장', 3.2, 0, 3.3, 0.34);
});
tall.push([0, 26.6, 3.5, 6]);
