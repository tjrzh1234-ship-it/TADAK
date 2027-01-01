/* 뒤뜰, 마음줄, 나무와 풀 */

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
// 수풀. 심는 동안만 자리를 차지하고, 다 심은 뒤에는 헤치고 지나갈 수 있게 풀어 준다
const bushes = [];
guard = planted = 0;
while (planted < 30 && guard++ < 900) {
  const x = rand(28, -28),
    z = rand(24.4, -24.4);
  if (!avoid(x, z)) continue;
  const s = rand(1.15, 0.75);
  bush(x, z, s, pick([null, '#f0c84f', '#ef9db4', '#fff0d8', '#b79ae0']));
  block(x, z, 0.55 * s);
  bushes.push({ x, z, r: 0.8 * s, solid: solids[solids.length - 1] });
  planted++;
}
const freeBushes = () => {
  for (const b of bushes) solids.splice(solids.indexOf(b.solid), 1);
};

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

// 마음줄: 글을 적어 걸어 두는 세 가닥 줄. 종이는 14-board.js가 건다
const ROPES = [2.44, 1.68, 0.92];
placeAt(BOARD.x, 0, BOARD.z, BOARD.ry, () => {
  for (const x of [-2.3, 2.3]) {
    addRoundBox('plaster', 0.5, 0.24, 0.5, x, 0.12, 0, { c: '#a8a097', r: 0.05 });
    addCylinder('wood', 0.1, 0.12, 2.9, x, 1.6, 0, { c: PILLAR_COLOR, g: 20 });
  }
  addRoundBox('wood', 5.3, 0.17, 0.17, 0, 2.95, 0, { c: BEAM_COLOR, r: 0.03 });
  placeAt(0, 3.02, 0, 0, () => gable(3, 0.75, 0.6, 0.22));
  signAt('마음줄', 1.5, 0, 3.2, 1.12);
  for (const y of ROPES) {
    const from = [-2.24, y, 0.02];
    const to = [2.24, y, 0.02];
    addShape('cloth', new T.TubeGeometry(curve([from, [0, y - 0.07, 0.02], to]), 24, 0.014, 6), 0, 0, 0, { c: '#d9c49a' });
  }
  lantern(-2.75, 2.35, 0.1, 0.62);
  lantern(2.75, 2.35, 0.1, 0.62);
  lamp(0, 2.3, 1.1, '#ffb868', 0.75, 2.2, 0);
});
blockBox(BOARD.x, BOARD.z, 2.6, 0.32, BOARD.ry);
