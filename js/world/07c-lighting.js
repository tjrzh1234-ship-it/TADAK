/* 등불 빛을 입혀 마을을 완성하고 하늘을 그린다 */

const town = finish();
freeBushes();
town.traverse(o => {
  if (o.matrixAutoUpdate && !smokes.includes(o)) {
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  }
});

// 하늘
paintSky();
world3d.environmentIntensity = 0.8;
// 평소 하늘빛. 날씨가 이 값을 바꾸고, 불꽃놀이는 여기서부터 어두워진다
const LOOK = { sky: new T.Color(1.9, 1.9, 1.9), fog: toColor('#3f3b62'), moon: 1, stars: 1, light: 1 };

const skyAt = (a, h, r = 168) => {
  const q = Math.sqrt(1 - h * h);
  return [Math.cos(a) * q * r, h * r, Math.sin(a) * q * r];
};

const faintStars = cloud(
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
const brightStars = cloud(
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
