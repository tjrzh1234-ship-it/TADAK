/* 하늘, 안개, 달빛 */

// 하늘
const skyM = new T.MeshBasicMaterial({
    color: new T.Color(1.9, 1.9, 1.9),
    side: T.BackSide,
    fog: false,
    toneMapped: true,
  }),
  // 달과 별은 마을 한가운데서 160m에 떠 있다. 마을 끝까지 걸어가도 하늘에 파묻히지 않게 넉넉히 키운다
  sky = new T.Mesh(new T.SphereGeometry(260, 40, 24), skyM);
scene.add(sky);
const ridgeM = new T.MeshBasicMaterial({
    color: new T.Color(1.5, 1.5, 1.5),
    side: T.BackSide,
    transparent: true,
    fog: false,
    depthWrite: false,
  }),
  ridge = new T.Mesh(new T.CylinderGeometry(165, 165, 46, 64, 1, true), ridgeM);
ridge.position.y = 14;
scene.add(ridge);

function paintSky() {
  const e = 80,
    st = [
      [0, '#0d1330'],
      [0.26, '#1b2350'],
      [0.38, '#303466'],
      [0.45, '#514a78'],
      [0.49, '#7d5f80'],
      [0.503, '#8a6a80'],
      [0.53, '#4d446c'],
      [0.72, '#1f2044'],
    ];
  skyM.map = canvasTexture(
    canvas(2048, 1024, (g, w, h) => {
      const r = g.createLinearGradient(0, 0, 0, h);
      st.forEach(a => r.addColorStop(a[0], a[1]));
      g.fillStyle = r;
      g.fillRect(0, 0, w, h);
      if (e === 90)
        for (let i = 0; i < 420; i++) {
          g.fillStyle = `rgba(255,250,235,${randRange(0.12, 0.75)})`;
          g.fillRect(random() * w, random() * h * 0.38, randRange(0.7, 1.9), randRange(0.7, 1.9));
        }
      g.filter = 'blur(5px)';
      for (let i = 0; i < 34; i++) {
        const y = randRange(0.24, 0.485) * h,
          x = random() * w,
          L = randRange(90, 390),
          n = 9;
        for (let k = 0; k < n; k++) {
          const f = k / n;
          g.fillStyle =
            e === 80
              ? `rgba(${randRange(170, 220)},${randRange(120, 150)},${randRange(150, 180)},${0.02 + 0.03 * random()})`
              : `rgba(150,95,150,.045)`;
          g.beginPath();
          g.ellipse(
            (x + f * L) % w,
            y + randRange(-6, 6),
            L * randRange(0.1, 0.22),
            randRange(3, 10),
            -0.03,
            0,
            7
          );
          g.fill();
        }
      }
      g.filter = 'none';
    })
  );
  skyM.needsUpdate = true;
  ridge.visible = false;
  scene.fog = new T.FogExp2('#3f3b62', 0.0085);
  const pm = new T.PMREMGenerator(glRenderer),
    es = new T.Scene();
  es.add(new T.Mesh(sky.geometry, skyM));
  const gd = new T.Mesh(
    new T.CircleGeometry(170, 24),
    new T.MeshBasicMaterial({
      color: '#3a3440',
    })
  );
  gd.rotation.x = -1.57;
  gd.position.y = -3;
  es.add(gd);
  if (scene.environment) scene.environment.dispose();
  scene.environment = pm.fromScene(es, 0.03, 0.1, 400).texture;
  pm.dispose();
}

const moonLight = new T.DirectionalLight('#c0c8f4', 1.2),
  ambientLight = new T.HemisphereLight('#98a0d0', '#6a5040', 1);
scene.add(moonLight, moonLight.target, ambientLight);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
Object.assign(moonLight.shadow.camera, {
  left: -15,
  right: 15,
  top: 15,
  bottom: -15,
  near: 1,
  far: 60,
});
moonLight.shadow.bias = -0.0004;
moonLight.shadow.normalBias = 0.04;
moonLight.shadow.radius = 5;
