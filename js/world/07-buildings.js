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
placeAt(11.6, 0, -14.6, -0.5, () => {
  addBox('stone', 2.2, 0.9, 1.2, 0, 0.45, 0, {
    c: '#c4baac',
  });
  addRoundBox('plaster', 2.3, 0.1, 1.3, 0, 0.93, 0, {
    c: '#b8afa3',
    r: 0.03,
  });
  for (const x of [-0.9, 0.9])
    addCylinder('wood', 0.08, 0.09, 1.9, x, 1.85, -0.3, {
      c: PILLAR_COLOR,
    });
  placeAt(0, 2.75, 0, 0, () => gable(1.7, 1.1, 0.85, 0.25));
  for (const x of [-0.7, 0.7]) {
    addCylinder('plaster', 0.06, 0.07, 0.28, x, 1.12, 0.3, {
      c: '#fff1d6',
    });
    addSphere('glow', 0.045, x, 1.33, 0.3, {
      c: '#ffc678',
      k: 3,
      s: [1, 1.8, 1],
    });
    lamp(x, 1.4, 0.35, '#ffae5c', 0.5, 1, 0.5);
  }
  addLathe(
    'metal',
    [
      [0, 0],
      [0.1, 0],
      [0.17, 0.08],
      [0.16, 0.17],
      [0.18, 0.19],
    ],
    0,
    0.98,
    0.3,
    {
      c: '#a8854a',
    }
  );
});
blockBox(11.6, -14.6, 1.2, 0.7, -0.5);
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

// 뒤뜰: 당산나무, 옛 가마, 장독대
placeAt(0, 0, -20, 0, () => {
  const lump = (g, r) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        a = Math.atan2(z, x),
        k = 1 + 0.1 * Math.sin(a * 5 + y) + 0.06 * Math.sin(a * 9 - y * 2);
      p.setX(i, x * k);
      p.setZ(i, z * k);
    }
    g.computeVertexNormals();
    return g;
  };
  const limb = (pts, a, b) => {
    const c = curve(pts),
      g = new T.TubeGeometry(c, 14, 1, 14),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const j = Math.floor(i / 15),
        t = j / 14,
        q = c.getPointAt(t),
        r = mixValue(a, b, t) * (1 + 0.1 * Math.sin((i % 15) * 1.8 + t * 5));
      p.setXYZ(i, q.x + (p.getX(i) - q.x) * r, q.y + (p.getY(i) - q.y) * r, q.z + (p.getZ(i) - q.z) * r);
    }
    g.computeVertexNormals();
    addShape('bark', g, 0, 0, 0, {
      c: '#7a5f4e',
      grain: 'y',
    });
  };
  limb(
    [
      [0, -0.3, 0],
      [0.25, 1.6, 0.1],
      [-0.2, 3.4, 0],
      [0.2, 5.4, 0],
    ],
    0.98,
    0.55
  );
  const tips = [
    [3.2, 6.4, 0.6],
    [-3.4, 6, 0.4],
    [0.7, 7.4, -1.8],
    [-0.8, 6.6, 2.2],
    [1.9, 7.2, 1.6],
    [-2, 7.3, -1.2],
  ];
  for (const [x, y, z] of tips)
    limb(
      [
        [0, 3.4, 0],
        [x * 0.45, y * 0.72, z * 0.45],
        [x, y, z],
      ],
      0.42,
      0.12
    );
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2 + rand(0.2);
    limb(
      [
        [Math.cos(a) * 0.3, 0.9, Math.sin(a) * 0.3],
        [Math.cos(a) * 1, 0.25, Math.sin(a) * 1],
        [Math.cos(a) * 2.1, -0.1, Math.sin(a) * 2.1],
      ],
      0.34,
      0.08
    );
  }
  for (const t of [
    ...tips,
    [0, 8.4, 0],
    [2.6, 7.8, -1],
    [-2.8, 7.6, 1.6],
    [1, 6.2, 3],
    [-1, 6.4, -3],
    [4.2, 6.2, -1],
    [-4.4, 6.3, -0.6],
  ])
    foliage(
      [t[0], t[1] + 0.4, t[2]],
      [1.75, 1.15, 1.75],
      84,
      1.15,
      pick(['#d9793f', '#c9592f', '#e29a4a', '#d88a3a', '#e0b05a'])
    );
  addShape('cloth', new T.TorusGeometry(0.98, 0.085, 8, 40), 0.1, 1.9, 0.06, {
    rx: PI / 2,
    c: '#e2d0a8',
  });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * PI * 2;
    addBox('cloth', 0.16, rand(0.95, 0.6), 0.02, 0.1 + Math.cos(a) * 1.05, 1.48, 0.06 + Math.sin(a) * 1.05, {
      ry: PI / 2 - a,
      rx: 0.05,
      c: pick(['#c24a3a', '#3f6f9c', '#efe2c8', '#d0a03f', '#5f8a55']),
    });
  }
  for (let i = 0; i < 120; i++) {
    const a = rand(6.3),
      r = Math.sqrt(rand()) * 6;
    addShape('leaf', new T.PlaneGeometry(0.3, 0.3), Math.cos(a) * r, 0.05, Math.sin(a) * r, {
      rx: -PI / 2 + rand(0.3, -0.3),
      rz: rand(6),
      uv: 1,
      ns: 1,
      c: pick(['#c9592f', '#e29a4a', '#d9793f']),
    });
  }
});
block(0, -20, 1.5);
tall.push([0, -20, 1.2, 5]);
placeAt(
  7.4,
  0,
  -18.5,
  -0.35,
  () => {
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 24 - r; i++) {
        const a = ((i + r * 0.5) / (24 - r)) * PI * 2,
          q = 2.75 - r * 0.12;
        if (Math.abs(Math.atan2(Math.cos(a), Math.sin(a))) < 0.36) continue;
        rock(
          Math.cos(a) * q,
          0.2 + r * 0.34,
          Math.sin(a) * q,
          rand(0.42, 0.32),
          pick(['#a39c95', '#8e8781', '#b5aaa0'])
        );
      }
    {
      const g = new T.LatheGeometry(
          [
            [2.62, 0],
            [2.6, 0.9],
            [2.5, 1.8],
            [2.2, 2.8],
            [1.7, 3.6],
            [1.2, 4.1],
            [1.05, 4.35],
            [1.12, 4.6],
            [0.95, 4.66],
            [0.85, 4.4],
          ].map(p => new T.Vector2(...p)),
          48
        ),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          k = 0.97 + 0.07 * valueNoise(x * 1.1 + 40, y * 1.2 + z * 1.1 + 40, 256);
        p.setX(i, x * k);
        p.setZ(i, z * k);
      }
      g.computeVertexNormals();
      addShape('plaster', g, 0, 0, 0, {
        c: '#c08a62',
      });
    }
    const sh = new T.Shape();
    sh.moveTo(-0.95, 0);
    sh.lineTo(-0.95, 0.8);
    sh.absarc(0, 0.8, 0.95, PI, 0, true);
    sh.lineTo(0.95, 0);
    addShape('glow', new T.ShapeGeometry(sh), 0, 0.3, 2.68, {
      c: '#ff7a2a',
      k: 0.9,
      ember: 1,
    });
    for (let i = 0; i < 13; i++) {
      const a = (PI * i) / 12;
      rock(Math.cos(a) * 1.12, 1.1 + Math.sin(a) * 1.12, 2.66, 0.25, pick(['#8e8781', '#a39c95']));
    }
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) rock(q * 1.14, 0.3 + i * 0.3, 2.66, 0.25, '#8e8781');
    for (let i = 0; i < 4; i++)
      addCylinder('wood', 0.1, 0.12, 1.3, (i - 1.5) * 0.3, 0.5 + (i % 2) * 0.13, 2.75, {
        rz: PI / 2 - 0.35 + i * 0.22,
        c: '#3a2620',
      });
    lamp(0, 1, 3.6, '#ff8436', 2, 2.2, 1.5);
    smoke(0, 4.6, 0, 1.7, '#b8aebf', 0.25);
  },
  0,
  0,
  0.75
);
block(7.4, -18.5, 2.3);
tall.push([7.4, -18.5, 1.9, 3.7]);
addBox('stone', 6.6, 0.3, 4, -8.3, 0.1, -22.5, {
  c: '#c4baac',
});
for (let r = 0; r < 3; r++)
  for (let i = 0; i < 5; i++)
    placeAt(0, 0.24, 0, 0, () =>
      jar(
        -10.5 + i * 1.12 + rand(0.12, -0.12),
        -23.6 + r * 1.1,
        1.42 - r * 0.25 + rand(0.1, -0.1),
        pick(['#6b3f2c', '#5a3426', '#7a4a34', '#4f3028'])
      )
    );
blockBox(-8.3, -22.5, 3.4, 2.1, 0);

// 나무와 풀
function pine(x, z, s, k = 1) {
  placeAt(
    x,
    0,
    z,
    rand(6),
    () => {
      const b = rand(0.7, -0.7),
        seg = [
          [0, -0.2, 0],
          [b * 0.8, 1.3, 0.1],
          [-b * 0.5, 2.7, 0],
          [b, 4.1, 0],
        ],
        tr = (pts, a, c2) => {
          const c = curve(pts),
            g = new T.TubeGeometry(c, 9, 1, 9),
            p = g.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const t = Math.floor(i / 10) / 9,
              q = c.getPointAt(t),
              r = mixValue(a, c2, t);
            p.setXYZ(
              i,
              q.x + (p.getX(i) - q.x) * r,
              q.y + (p.getY(i) - q.y) * r,
              q.z + (p.getZ(i) - q.z) * r
            );
          }
          g.computeVertexNormals();
          addShape('bark', g, 0, 0, 0, {
            c: '#8a6654',
            grain: 'y',
          });
        };
      tr(seg, 0.26, 0.1);
      for (const [px, py, pz, r] of [
        [b, 4.35, 0, 1.25],
        [-1.25, 3.05, 0.4, 1.05],
        [1.35, 2.65, -0.3, 1],
        [0.1, 3.5, -1.15, 0.95],
        [-0.3, 3.75, 1, 0.85],
      ]) {
        tr(
          [
            [mixValue(0, b, 0.4) * 0.4, py - 0.75, 0],
            [px * 0.6, py - 0.3, pz * 0.6],
            [px, py, pz],
          ],
          0.1,
          0.04
        );
        const c = pick(['#86aa66', '#97b86c', '#78a068']);
        foliage([px, py + 0.1, pz], [r, r * 0.34, r], Math.round(42 * k), 0.62, c, {
          mat: 'needle',
          in: 0.2,
        });
      }
    },
    0,
    0,
    s
  );
}

function bush(x, z, s, flower) {
  const c = pick(['#86a85c', '#98b862', '#7a9f60']);
  for (let k = 0; k < 3; k++)
    foliage(
      [x + rand(0.35, -0.35) * s, 0.36 * s, z + rand(0.35, -0.35) * s],
      [0.55 * s, 0.42 * s, 0.55 * s],
      26,
      0.4,
      c
    );
  if (flower)
    for (let k = 0; k < 14; k++) {
      const a = rand(6.3),
        r = rand(0.75) * s;
      addSphere(
        'cloth',
        0.05,
        x + Math.cos(a) * r,
        (0.45 + 0.36 * (1 - r / s)) * s + 0.1,
        z + Math.sin(a) * r,
        {
          c: flower,
          g: 7,
          g2: 5,
          s: [1, 0.7, 1],
        }
      );
    }
}

function bamboo(x, z) {
  for (let i = 0; i < 13; i++) {
    const X = x + rand(1.7, -1.7),
      Z = z + rand(1.1, -1.1),
      h = rand(6.6, 4.4),
      t = rand(0.07, -0.07);
    addCylinder('paint', 0.045, 0.065, h, X, h / 2, Z, {
      rz: t,
      c: pick(['#8aa65a', '#76954f', '#9ab062']),
      g: 9,
    });
    for (let k = 1; k < h / 0.55; k++)
      addShape('plain', new T.TorusGeometry(0.055, 0.009, 5, 12), X - t * (k * 0.55 - h / 2), k * 0.55, Z, {
        rx: PI / 2,
        c: '#5f7a40',
      });
    foliage([X - t * h * 0.4, h * 0.84, Z], [0.6, h * 0.2, 0.6], 18, 0.55, pick(['#7a9a52', '#688a4c']));
  }
}

const avoid = (x, z, pd = 2.5, nd = 3) =>
  !solids.some(o => hitBox(o, x, z, 1.5)) &&
  distanceToPath(x, z) > pd &&
  Math.hypot(x, z + 4) > 13.5 &&
  !NPC_LIST.some(n => Math.hypot(n.x - x, n.z - z) < nd) &&
  Math.hypot(CAMP_FIRE[0] - x, CAMP_FIRE[1] - z) > 5;
let guard = 0,
  planted = 0;
while (planted < 15 && guard++ < 900) {
  const x = rand(28, -28),
    z = rand(24, -24);
  if (!avoid(x, z, 4.6, 7.5) || (Math.abs(x) < 9 && z > 0)) continue;
  pine(x, z, rand(1.25, 0.9));
  block(x, z, 0.55);
  tall.push([x, z, 1.2, 5]);
  planted++;
}

for (let i = 0; i < 34; i++) {
  const a = (i / 34) * PI * 2 + rand(0.08, -0.08),
    k = islandRadius(a) - rand(3.6, 2.2),
    x = Math.cos(a) * k,
    z = Math.sin(a) * k;
  if (Math.abs(x) < WALL_X + 0.9 && Math.abs(z) < WALL_Z + 0.9) continue;
  pine(x, z, rand(1.6, 1), 0.6);
}

bamboo(27.4, -23);
bamboo(23.5, -24);
bamboo(-27.6, -4);
bamboo(-28, 0);
block(27.4, -23, 1.7);
block(23.5, -24, 1.7);
block(-27.8, -2, 2);
guard = planted = 0;
while (planted < 30 && guard++ < 900) {
  const x = rand(28, -28),
    z = rand(24.4, -24.4);
  if (!avoid(x, z)) continue;
  const s = rand(1.15, 0.75);
  bush(x, z, s, pick([null, '#f0c84f', '#ef9db4', '#fff0d8', '#b79ae0']));
  block(x, z, 0.55 * s);
  planted++;
}

guard = planted = 0;
while (planted < 1500 * (coarse ? 0.55 : 1) && guard++ < 20000) {
  const x = rand(34, -34),
    z = rand(31, -31);
  if (
    Math.hypot(x, z) > islandRadius(Math.atan2(z, x)) - 0.8 ||
    dirtAmount(x, z) > 0.5 ||
    Math.hypot(x - POND[0], z - POND[1]) < 7.6
  )
    continue;
  grass(x, z, rand(0.62, 0.3), pick(['#b4c878', '#cfc97c', '#9fbb6c', '#c0ca72']));
  planted++;
}

guard = 0;
for (let i = 0; i < 260 && guard++ < 4000; i++) {
  const x = rand(29, -29),
    z = rand(25, -25),
    k = dirtAmount(x, z);
  if (k < 0.15 || Math.hypot(x, z - FIRE_Z) < 2.2) continue;
  rock(x, 0, z, rand(0.1, 0.03), pick(GREY), {
    ns: 1,
  });
}

for (let i = 0; i < 110; i++) {
  const x = rand(28, -28),
    z = rand(24, -24);
  if (
    dirtAmount(x, z) > 0.3 ||
    Math.hypot(x - POND[0], z - POND[1]) < 7.8 ||
    solids.some(o => hitBox(o, x, z, 0.2))
  )
    continue;
  const c = pick(['#fff3da', '#f3cf6a', '#e9a8bd', '#c3aee6']);
  for (let k = 0; k < 4; k++) {
    const X = x + rand(0.3, -0.3),
      Z = z + rand(0.3, -0.3),
      h = rand(0.32, 0.18);
    addCylinder('plain', 0.008, 0.008, h, X, h / 2, Z, {
      c: '#6f8f4c',
      g: 4,
      ns: 1,
    });
    addSphere('cloth', 0.035, X, h, Z, {
      c,
      g: 7,
      g2: 5,
      s: [1, 0.6, 1],
      ns: 1,
    });
  }
}

const town = finish();
town.traverse(o => {
  if (o.matrixAutoUpdate && !smokes.includes(o)) {
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  }
});

// 하늘
paintSky();
world3d.environmentIntensity = 0.8;

const skyAt = (a, h, r = 168) => {
  const q = Math.sqrt(1 - h * h);
  return [Math.cos(a) * q * r, h * r, Math.sin(a) * q * r];
};

cloud(
  Array.from(
    {
      length: 520,
    },
    () => skyAt(rand(PI * 2), rand(0.98, 0.14))
  ),
  1.1,
  '#fff1da',
  {
    fog: false,
    opacity: 0.8,
  }
);
cloud(
  Array.from(
    {
      length: 46,
    },
    () => skyAt(rand(PI * 2), rand(0.9, 0.2))
  ),
  2.8,
  '#ffe6c0',
  {
    fog: false,
  }
);
const moon = new T.Sprite(
  new T.SpriteMaterial({
    fog: false,
    depthWrite: false,
    transparent: true,
    color: new T.Color(1.6, 1.5, 1.3),
    map: canvasTexture(
      canvas(256, 256, g => {
        const r = g.createRadialGradient(110, 110, 10, 128, 128, 104);
        r.addColorStop(0, '#fff6e0');
        r.addColorStop(1, '#ecd9b4');
        g.fillStyle = r;
        g.beginPath();
        g.arc(128, 128, 100, 0, 7);
        g.fill();
        g.globalCompositeOperation = 'source-atop';
        for (let i = 0; i < 16; i++) {
          g.fillStyle = `rgba(170,150,130,${randRange(0.06, 0.2)})`;
          g.beginPath();
          g.arc(randRange(50, 200), randRange(50, 200), randRange(6, 26), 0, 7);
          g.fill();
        }
      })
    ),
  })
);
moon.scale.set(13, 13, 1);
moon.position.set(...skyAt(-1.05, 0.4, 160));
world3d.add(moon);
const halo = orb('#ffdcae', 52, 0.3);
halo.position.copy(moon.position);
const mist = Array.from(
  {
    length: 30,
  },
  (_, i) => {
    const a = (i / 30) * PI * 2 + rand(0.3),
      r = rand(86, 46),
      s = new T.Sprite(
        new T.SpriteMaterial({
          map: puff,
          color: toColor(pick(['#9a8fb8', '#b09abb', '#7f80b0'])),
          transparent: true,
          opacity: rand(0.55, 0.28),
          depthWrite: false,
          fog: false,
        })
      );
    s.scale.set(rand(60, 36), rand(22, 13), 1);
    s.position.set(Math.cos(a) * r, rand(-7, -18), Math.sin(a) * r);
    s.userData = {
      a,
      r,
    };
    world3d.add(s);
    return s;
  }
);
const MAXSTAR = 160,
  starAt = i => skyAt(-PI / 2 + Math.sin(i * 12.99) * 1.5, 0.2 + 0.5 * Math.abs(Math.sin(i * 7.23)), 160),
  burnStars = cloud(
    Array.from(
      {
        length: MAXSTAR,
      },
      (_, i) => starAt(i + 1)
    ),
    6,
    '#ffd694',
    {
      fog: false,
    }
  );
burnStars.geometry.setDrawRange(0, 0);
