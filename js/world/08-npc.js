/* 이름표와 NPC 네 명(고양이, 부엉이, 나방, 거북이) */

// 이름표
function pill(t, bg = '#1d2547', fg = '#fdf3df') {
  const f = '40px "Gowun Dodum","Malgun Gothic",sans-serif',
    m = document.createElement('canvas').getContext('2d');
  m.font = f;
  const w = Math.max(92, Math.ceil(m.measureText(t).width) + 48),
    s = new T.Sprite(
      new T.SpriteMaterial({
        map: paint(w, 64, g => {
          g.fillStyle = bg;
          g.beginPath();
          g.arc(32, 32, 32, PI / 2, PI * 1.5);
          g.arc(w - 32, 32, 32, -PI / 2, PI / 2);
          g.fill();
          g.fillStyle = fg;
          g.font = f;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(t, w / 2, 35);
        }),
        transparent: true,
        depthWrite: false,
        fog: false,
      })
    );
  s.scale.set(w * 0.0068, 64 * 0.0068, 1);
  s.renderOrder = 5;
  return s;
}

const scrap = s => {
  s.parent?.remove(s);
  s.material.map.dispose();
  s.material.dispose();
};

// 캐릭터 재질: 가까운 등불이 얼굴과 털에 비친다
const charUniforms = () => ({
    uLc: {
      value: new T.Color(0, 0, 0),
    },
    uLd: {
      value: vec3(0, 1, 0),
    },
  }),
  rimColor = {
    value: toColor('#7f86d8'),
  };

function charMaterial(U, o = {}) {
  const { fur, coal, ...p } = o,
    m = new T.MeshStandardMaterial({
      vertexColors: !p.color && !p.map,
      roughness: 0.8,
      ...p,
    });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, {
      uRim: rimColor,
    });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vNw;varying vec3 vOp;' +
          (fur ? 'attribute float sh;varying float vSh;' : '')
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvOp=position;' +
          (fur
            ? `vSh=sh;transformed+=normal*sh*${fur[0].toFixed(3)}+vec3(0.,-1.,0.)*sh*sh*${(fur[0] * 0.55).toFixed(3)};`
            : '')
      )
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nvNw=mat3(modelMatrix)*objectNormal;'
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vNw;varying vec3 vOp;uniform vec3 uLc;uniform vec3 uLd;uniform vec3 uRim;' +
          (fur ? 'varying float vSh;' : '') +
          'float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}'
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n' +
          (fur
            ? `vec3 fq=vOp*${fur[1].toFixed(1)},fi=floor(fq);float fr=hh(fi+3.);float fd=length(fract(fq)-.5-.22*(vec3(hh(fi+7.),hh(fi+11.),hh(fi+19.))-.5));if(vSh>.001&&(fd>.62*(1.-vSh)+.1||fr<vSh*.45))discard;diffuseColor.rgb*=mix(.62,1.08,vSh)*(.9+.2*fr);`
            : coal
              ? 'diffuseColor.rgb*=.7+.6*n3(vOp*16.);'
              : 'diffuseColor.rgb*=.93+.14*n3(vOp*22.);')
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nvec3 nw=normalize(vNw);float wr=clamp(dot(nw,uLd)*.62+.38,0.,1.);totalEmissiveRadiance+=diffuseColor.rgb*uLc*wr;float rm=pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);totalEmissiveRadiance+=uRim*rm*' +
          (coal ? '.16' : '.08') +
          ';' +
          (coal
            ? 'float cr=abs(n3(vOp*5.5+4.)-.5)+.35*abs(n3(vOp*15.)-.5);totalEmissiveRadiance+=vec3(1.5,.36,.06)*smoothstep(.055,.0,cr)*smoothstep(.45,.7,n3(vOp*2.3+9.))*.8;'
            : '')
      );
  };
  m.customProgramCacheKey = () => 'c' + (fur ? fur.join() : '') + (coal ? 1 : 0);
  return m;
}

const tmpPos = vec3(0, 0, 0),
  tmpDir = vec3(0, 0, 0),
  tmpLight = new T.Color();

function lightChar(U, x, y, z, dt) {
  let r = 0,
    g = 0,
    b = 0;
  tmpDir.set(0, 0.35, 0);
  for (const l of LAMPS) {
    const dx = l.p.x - x,
      dy = l.p.y - y,
      dz = l.p.z - z,
      d = Math.hypot(dx, dy, dz);
    if (d > l.r * 5) continue;
    const f = (l.i / (1 + (d / l.r) ** 2 * 2.2)) * (1 - smoothStep(l.r * 3, l.r * 5, d)),
      c = l.f ? fireColor.value : l.c;
    r += c.r * f;
    g += c.g * f;
    b += c.b * f;
    tmpDir.x += (dx / d) * f;
    tmpDir.y += (dy / d) * f * 0.6;
    tmpDir.z += (dz / d) * f;
  }
  const m = Math.max(1, Math.max(r, g, b) / 1.35),
    k = dt ? Math.min(1, dt * 6) : 1;
  U.uLc.value.lerp(tmpLight.setRGB(r / m + 0.16, g / m + 0.13, b / m + 0.09), k);
  U.uLd.value.lerp(tmpDir.normalize(), k);
}

// NPC 조립 도구
const pushPart = (A, g, c, x = 0, y = 0, z = 0, o = {}) => {
  g = g.index ? g.clone() : g.clone().setIndex([...Array(g.attributes.position.count).keys()]);
  for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (o.s) g.scale(...o.s);
  const p = g.attributes.position,
    a = new Float32Array(p.count * 3),
    f = typeof c === 'function';
  if (!f) tmpColor.set(c);
  for (let i = 0; i < p.count; i++) {
    if (f) tmpColor.set(c(p.getX(i), p.getY(i), p.getZ(i)));
    a[i * 3] = tmpColor.r;
    a[i * 3 + 1] = tmpColor.g;
    a[i * 3 + 2] = tmpColor.b;
  }
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  g.applyMatrix4(
    new T.Matrix4().compose(
      vec3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')),
      vec3(1, 1, 1)
    )
  );
  A.push(g);
  return A;
};

const buildMesh = (A, m, p) => {
    const q = new T.Mesh(K.mergeGeometries(A), m);
    q.castShadow = q.receiveShadow = true;
    p.add(q);
    return q;
  },
  FUR_LAYERS = coarse ? 9 : 16;

const buildFur = (A, m, p) => {
    const base = K.mergeGeometries(A),
      L = Array.from(
        {
          length: FUR_LAYERS,
        },
        (_, i) => {
          const g = base.clone();
          g.setAttribute(
            'sh',
            new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(i / FUR_LAYERS), 1)
          );
          return g;
        }
      ),
      q = new T.Mesh(K.mergeGeometries(L), m);
    q.receiveShadow = true;
    p.add(q);
    const c = new T.Mesh(base, invisibleMaterial);
    c.castShadow = true;
    p.add(c);
    return q;
  },
  invisibleMaterial = new T.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
  });
const sphereGeo = (r, a = 30, b = 22) => new T.SphereGeometry(r, a, b),
  cylinderGeo = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n),
  capsuleGeo = (r, l) => new T.CapsuleGeometry(r, l, 8, 18),
  roundBoxGeo = (w, h, d, r = 0.03) => new K.RoundedBoxGeometry(w, h, d, 3, r),
  torusGeo = (r, t, a = PI * 2, n = 30) => new T.TorusGeometry(r, t, 9, n, a),
  latheGeo = (p, n = 34) =>
    new T.LatheGeometry(
      p.map(a => new T.Vector2(...a)),
      n
    ),
  tubeGeo = (p, r, n = 24) => new T.TubeGeometry(curve(p), n, r, 9),
  coneGeo = (r, h, n = 22) => new T.ConeGeometry(r, h, n),
  addGroup = (p, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  };

const taper = (pts, f, n = 26) => {
  const c = curve(pts),
    g = new T.TubeGeometry(c, n, 1, 14),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / 15) / n,
      q = c.getPointAt(t),
      r = f(t);
    p.setXYZ(i, q.x + (p.getX(i) - q.x) * r, q.y + (p.getY(i) - q.y) * r, q.z + (p.getZ(i) - q.z) * r);
  }
  g.computeVertexNormals();
  return g;
};

const furNoise = (x, y, z) => valueNoise(x + 40, y * 1.3 + z + 40, 512);

/* 고양이 집배원 */
function catNPC(g, U) {
  const m = charMaterial(U),
    f = charMaterial(U, {
      fur: [0.055, 62],
      roughness: 1,
    }),
    body = addGroup(g),
    head = addGroup(body, 0, 1.4, 0.03),
    W = (x, y, z) => {
      const t = 0.94 + 0.06 * furNoise(x * 5, y * 5, z * 5);
      return new T.Color('#fbf3e6').multiplyScalar(t);
    };
  buildFur(
    pushPart(
      [],
      latheGeo([
        [0, 0.1],
        [0.36, 0.13],
        [0.55, 0.3],
        [0.6, 0.56],
        [0.52, 0.84],
        [0.4, 1.06],
        [0.3, 1.2],
        [0, 1.26],
      ]),
      W,
      0,
      0,
      0,
      {
        s: [1, 1, 0.9],
      }
    ),
    f,
    body
  );
  {
    const A = [];
    for (const q of [-1, 1]) {
      pushPart(A, sphereGeo(0.2), W, q * 0.27, 0.11, 0.16, {
        s: [1, 0.62, 1.35],
      });
      pushPart(A, capsuleGeo(0.17, 0.1), W, q * 0.28, 0.25, 0.02);
    }
    buildFur(A, f, body);
  }
  buildFur(
    pushPart(
      pushPart([], sphereGeo(0.52, 38, 28), W, 0, 0.08, 0, {
        s: [1.12, 0.9, 0.93],
      }),
      sphereGeo(0.2),
      W,
      0,
      -0.1,
      0.34,
      {
        s: [1.35, 0.72, 0.8],
      }
    ),
    f,
    head
  );
  {
    const A = [];
    for (const q of [-1, 1])
      pushPart(A, coneGeo(0.17, 0.33), W, q * 0.33, 0.52, 0.02, {
        rz: -q * 0.3,
        s: [1, 1, 0.55],
      });
    buildFur(
      A,
      charMaterial(U, {
        fur: [0.03, 66],
        roughness: 1,
      }),
      head
    );
  }
  const A = [];
  for (const q of [-1, 1]) {
    pushPart(A, coneGeo(0.1, 0.22), '#f0a898', q * 0.325, 0.505, 0.082, {
      rz: -q * 0.3,
      s: [1, 1, 0.4],
    });
    pushPart(A, torusGeo(0.082, 0.0125, PI), '#3a2620', q * 0.225, 0.1, 0.525, {
      rz: PI,
      ry: q * 0.42,
      rx: 0.06,
      s: [1, 0.55, 1],
    });
    pushPart(A, sphereGeo(0.075), '#f6b3a0', q * 0.36, -0.05, 0.46, {
      s: [1, 0.55, 0.22],
      ry: q * 0.7,
    });
    pushPart(A, torusGeo(0.05, 0.0105, PI), '#4a2f28', q * 0.05, -0.115, 0.56, {
      rz: PI,
      s: [1, 0.75, 1],
    });
    for (let i = 0; i < 3; i++)
      pushPart(A, cylinderGeo(0.0035, 0.002, 0.34, 5), '#fffaf0', q * 0.5, -0.06 - (i - 1) * 0.05, 0.43, {
        rz: PI / 2 + q * (i - 1) * 0.2,
        ry: q * -0.5,
      });
  }
  pushPart(A, sphereGeo(0.036), '#e58d86', 0, -0.055, 0.575, {
    s: [1.25, 0.8, 0.8],
  });
  /* 모자 */
  pushPart(
    A,
    latheGeo([
      [0, 0.26],
      [0.2, 0.26],
      [0.27, 0.22],
      [0.285, 0.15],
      [0.24, 0.08],
      [0.235, 0],
      [0, 0],
    ]),
    '#b93a30',
    0.07,
    0.55,
    0.06,
    {
      rz: -0.12,
      rx: 0.08,
    }
  );
  pushPart(A, torusGeo(0.24, 0.022), '#7d221c', 0.07, 0.58, 0.06, {
    rz: -0.12,
    rx: PI / 2 + 0.08,
  });
  pushPart(A, new T.SphereGeometry(0.26, 26, 8, 0, PI, 0, 1.2), '#231a1c', 0.06, 0.5, 0.15, {
    rx: 0.5,
    s: [1, 0.34, 1],
  });
  pushPart(A, cylinderGeo(0.05, 0.05, 0.025), '#e2b04a', 0.1, 0.69, 0.305, {
    rx: PI / 2 - 0.1,
  });
  buildMesh(A, m, head);
  /* 편지 든 두 손 */
  const arms = addGroup(body, 0, 0.82, 0.1);
  {
    const B = [];
    for (const q of [-1, 1]) {
      pushPart(
        B,
        taper(
          [
            [q * 0.42, 0.12, -0.02],
            [q * 0.5, -0.06, 0.24],
            [q * 0.24, -0.1, 0.47],
          ],
          t => 0.135 - 0.02 * t
        ),
        W
      );
      pushPart(B, sphereGeo(0.125), W, q * 0.22, -0.1, 0.49);
    }
    buildFur(B, f, arms);
    const C = [];
    pushPart(C, roundBoxGeo(0.44, 0.3, 0.035, 0.012), '#f3e4c2', 0, -0.08, 0.6, {
      rx: -0.18,
    });
    const s = new T.Shape();
    s.moveTo(-0.21, 0.14);
    s.lineTo(0.21, 0.14);
    s.lineTo(0, -0.03);
    pushPart(
      C,
      new T.ExtrudeGeometry(s, {
        depth: 0.008,
        bevelEnabled: false,
      }),
      '#e6d2a6',
      0,
      -0.08,
      0.62,
      {
        rx: -0.18,
      }
    );
    pushPart(C, cylinderGeo(0.035, 0.035, 0.015), '#b8342a', 0, -0.1, 0.632, {
      rx: PI / 2 - 0.18,
    });
    buildMesh(C, m, arms);
  }
  /* 가방 */
  {
    const C = [];
    pushPart(
      C,
      tubeGeo(
        [
          [0.33, 1.16, 0.1],
          [0.16, 0.98, 0.46],
          [-0.16, 0.72, 0.56],
          [-0.45, 0.5, 0.4],
          [-0.62, 0.42, 0.12],
        ],
        0.03
      ),
      '#7a4a2c'
    );
    pushPart(
      C,
      tubeGeo(
        [
          [0.33, 1.16, 0.1],
          [0.2, 1.12, -0.3],
          [-0.2, 0.84, -0.55],
          [-0.52, 0.54, -0.35],
          [-0.62, 0.42, 0.0],
        ],
        0.03
      ),
      '#7a4a2c'
    );
    pushPart(C, roundBoxGeo(0.2, 0.4, 0.5, 0.05), '#94603a', -0.68, 0.32, 0.08);
    pushPart(C, roundBoxGeo(0.23, 0.22, 0.53, 0.05), '#7d4d2d', -0.68, 0.43, 0.08);
    pushPart(C, roundBoxGeo(0.03, 0.1, 0.09, 0.01), '#d9a84a', -0.805, 0.3, 0.08);
    for (const [y, r, z] of [
      [0.58, 0.12, 0.02],
      [0.61, -0.15, 0.16],
    ])
      pushPart(C, roundBoxGeo(0.02, 0.2, 0.28, 0.005), '#f3e4c2', -0.68, y, z, {
        rx: r,
      });
    buildMesh(C, m, body);
  }
  const tail = addGroup(body, -0.2, 0.28, -0.45);
  buildFur(
    pushPart(
      [],
      taper(
        [
          [0, 0, 0],
          [-0.3, -0.02, -0.25],
          [-0.62, 0.12, -0.25],
          [-0.72, 0.42, -0.12],
          [-0.62, 0.6, -0.08],
        ],
        t => 0.12 - 0.015 * t + 0.02 * Math.sin(t * 3)
      ),
      W
    ),
    f,
    tail
  );
  return s => {
    head.rotation.set(Math.sin(s * 0.9) * 0.025, 0, Math.sin(s * 0.55) * 0.05);
    tail.rotation.y = Math.sin(s * 1.1) * 0.22;
    arms.position.y = 0.82 + Math.sin(s * 1.6) * 0.012;
    body.scale.set(1, 1 + Math.sin(s * 1.6) * 0.008, 1);
  };
}

/* 부엉이 서기 */
function owlNPC(g, U) {
  const m = charMaterial(U),
    f = charMaterial(U, {
      fur: [0.045, 56],
      roughness: 1,
    }),
    body = addGroup(g),
    head = addGroup(body, 0, 1.34, 0.02),
    mot =
      (a, b, k = 4.5) =>
      (x, y, z) =>
        new T.Color(a).lerp(new T.Color(b), smoothStep(0.42, 0.62, furNoise(x * k, y * k * 1.4, z * k)));
  buildFur(
    pushPart(
      [],
      latheGeo([
        [0, 0.16],
        [0.3, 0.18],
        [0.52, 0.38],
        [0.6, 0.68],
        [0.53, 1],
        [0.4, 1.2],
        [0, 1.28],
      ]),
      (x, y, z) =>
        z > 0.08 && Math.abs(x) < 0.42
          ? new T.Color('#efe3cc').lerp(
              new T.Color('#a88c6e'),
              smoothStep(0.56, 0.68, furNoise(x * 9, y * 7, 2)) * 0.8
            )
          : mot('#a08468', '#7d6450')(x, y, z),
      0,
      0,
      0,
      {
        s: [1, 1, 0.88],
      }
    ),
    f,
    body
  );
  buildFur(
    pushPart(
      [],
      sphereGeo(0.5, 38, 28),
      (x, y, z) => (z > 0.2 && y < 0.24 ? new T.Color('#eadcc4') : mot('#ab9076', '#84694f', 5.5)(x, y, z)),
      0,
      0.1,
      0,
      {
        s: [1.14, 0.92, 0.96],
      }
    ),
    f,
    head
  );
  {
    const A = [];
    for (const q of [-1, 1]) {
      pushPart(
        A,
        taper(
          [
            [q * 0.26, 0.4, 0.1],
            [q * 0.38, 0.58, 0.06],
            [q * 0.5, 0.76, -0.02],
          ],
          t => 0.15 * (1 - t) + 0.012
        ),
        '#8a6f56'
      );
      pushPart(A, sphereGeo(0.27), '#f2e8d4', q * 0.215, 0.08, 0.31, {
        s: [1, 1.02, 0.55],
        ry: q * 0.3,
      });
    }
    pushPart(
      A,
      taper(
        [
          [0, 0.12, 0.46],
          [0, 0.3, 0.42],
          [0, 0.48, 0.28],
        ],
        t => 0.06 * (1 - t) + 0.02
      ),
      '#8a6f56'
    );
    buildFur(
      A,
      charMaterial(U, {
        fur: [0.024, 64],
        roughness: 1,
      }),
      head
    );
  }
  const A = [],
    lids = [];
  for (const q of [-1, 1]) {
    pushPart(A, sphereGeo(0.105), '#3a2418', q * 0.215, 0.1, 0.465, {
      s: [1, 1.02, 0.55],
      ry: q * 0.22,
    });
    pushPart(A, sphereGeo(0.06), '#120a08', q * 0.218, 0.1, 0.502, {
      s: [1, 1, 0.5],
      ry: q * 0.22,
    });
    pushPart(A, sphereGeo(0.022, 10, 8), '#ffffff', q * 0.215 + 0.035, 0.145, 0.53);
    pushPart(A, new T.SphereGeometry(0.118, 22, 10, 0, PI * 2, 0, 1.05), '#9a7f66', q * 0.215, 0.1, 0.458, {
      s: [1, 1, 0.62],
      ry: q * 0.22,
      rx: 0.1,
    });
    pushPart(A, torusGeo(0.185, 0.014), '#c9a25a', q * 0.222, 0.09, 0.54, {
      ry: q * 0.2,
    });
    pushPart(
      A,
      tubeGeo(
        [
          [q * 0.4, 0.1, 0.47],
          [q * 0.52, 0.12, 0.3],
          [q * 0.56, 0.13, 0.05],
        ],
        0.011,
        12
      ),
      '#c9a25a'
    );
  }
  pushPart(A, torusGeo(0.045, 0.012, PI), '#c9a25a', 0, 0.1, 0.565);
  pushPart(A, coneGeo(0.06, 0.17, 14), '#c08a42', 0, -0.02, 0.545, {
    rx: PI - 0.35,
    s: [1, 1, 0.9],
  });
  buildMesh(A, m, head);
  /* 날개: 깃을 겹쳐 붙인다 */
  const wings = [-1, 1].map(q => {
    const w = addGroup(body, q * 0.5, 1.08, 0.02),
      B = [];
    for (let r = 0; r < 6; r++)
      for (let i = 0; i < 5; i++) {
        const u = (i - 2) / 2,
          y = -0.05 - r * 0.135;
        pushPart(
          B,
          sphereGeo(0.13, 14, 10),
          r < 2 ? pick(['#9a7e64', '#a98d70']) : pick(['#7d6450', '#8f7459', '#6e5745']),
          q * (0.1 + 0.07 * Math.sin((r / 6) * PI) - Math.abs(u) * 0.04),
          y,
          u * 0.27 * (1 - r * 0.06) - r * 0.03,
          {
            s: [0.32, 1.25, 0.75],
            rx: u * 0.25 + 0.1,
            rz: q * 0.1,
          }
        );
      }
    buildMesh(B, m, w);
    return w;
  });
  {
    const B = [];
    pushPart(B, torusGeo(0.4, 0.085), '#5f8a5a', 0, 1.14, 0.02, {
      rx: PI / 2,
      s: [1.08, 0.92, 1],
    });
    pushPart(B, sphereGeo(0.085), '#527a4e', 0.02, 1.07, 0.43);
    for (const q of [-1, 1])
      pushPart(
        B,
        taper(
          [
            [0.02, 1.06, 0.45],
            [q * 0.12, 0.97, 0.5],
            [q * 0.19, 0.84, 0.5],
          ],
          t => 0.03 + 0.05 * t * (1.2 - t)
        ),
        '#5f8a5a'
      ); /* 책 */
    pushPart(B, roundBoxGeo(0.36, 0.5, 0.1, 0.02), '#7a4e34', -0.3, 0.64, 0.56, {
      ry: -0.35,
      rz: 0.16,
    });
    pushPart(B, roundBoxGeo(0.33, 0.47, 0.085, 0.01), '#efe2c4', -0.285, 0.635, 0.565, {
      ry: -0.35,
      rz: 0.16,
    });
    pushPart(B, roundBoxGeo(0.05, 0.51, 0.11, 0.015), '#5f3a26', -0.45, 0.61, 0.5, {
      ry: -0.35,
      rz: 0.16,
    });
    pushPart(B, roundBoxGeo(0.38, 0.05, 0.115, 0.01), '#c9984f', -0.3, 0.6, 0.565, {
      ry: -0.35,
      rz: 0.16,
    });
    for (const x of [-0.36, -0.24])
      pushPart(B, capsuleGeo(0.06, 0.16), '#8f7459', x, 0.5, 0.63, {
        rz: 1.2,
        ry: -0.35,
      });
    /* 깃펜 */
    pushPart(B, capsuleGeo(0.07, 0.14), '#8f7459', 0.43, 0.72, 0.45, {
      rz: 0.6,
      rx: -0.4,
    });
    pushPart(B, cylinderGeo(0.008, 0.008, 0.7, 7), '#efe4cc', 0.5, 0.96, 0.52, {
      rz: -0.35,
      rx: 0.1,
    });
    pushPart(B, sphereGeo(0.2, 18, 12), '#f4ead6', 0.565, 1.12, 0.535, {
      s: [0.42, 1.35, 0.08],
      rz: -0.35,
      rx: 0.1,
    });
    pushPart(B, coneGeo(0.014, 0.08, 8), '#2a2226', 0.385, 0.6, 0.485, {
      rx: PI,
      rz: -0.35,
    });
    for (const q of [-1, 1]) {
      pushPart(B, cylinderGeo(0.05, 0.06, 0.2), '#a87c48', q * 0.22, 0.12, 0.06);
      for (const a of [-0.5, 0, 0.5]) {
        pushPart(
          B,
          capsuleGeo(0.036, 0.13),
          '#b88a52',
          q * 0.22 + Math.sin(a) * 0.1,
          0.035,
          0.13 + Math.cos(a) * 0.07,
          {
            rx: PI / 2,
            ry: a,
          }
        );
        pushPart(
          B,
          coneGeo(0.022, 0.06, 8),
          '#3a2a22',
          q * 0.22 + Math.sin(a) * 0.19,
          0.03,
          0.13 + Math.cos(a) * 0.17,
          {
            rx: PI / 2,
            ry: a,
          }
        );
      }
    }
    for (let i = 0; i < 5; i++)
      pushPart(B, sphereGeo(0.16, 12, 9), '#6e5745', (i - 2) * 0.1, 0.3, -0.55, {
        s: [0.5, 0.25, 1.4],
        rx: 0.5,
        ry: (i - 2) * 0.12,
      });
    buildMesh(B, m, body);
  }
  return s => {
    head.rotation.set(Math.sin(s * 0.5) * 0.03, Math.sin(s * 0.33) * 0.12, Math.sin(s * 0.41) * 0.05);
    wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.05 + Math.sin(s * 1.4) * 0.018)));
  };
}

/* 나방 상인 */
function mothNPC(g, U) {
  const m = charMaterial(U),
    f = charMaterial(U, {
      fur: [0.075, 54],
      roughness: 1,
    }),
    body = addGroup(g),
    head = addGroup(body, 0, 1.28, 0.02),
    Q = (x, y, z) => new T.Color('#f8edd2').multiplyScalar(0.92 + 0.1 * furNoise(x * 6, y * 6, z * 6));
  buildFur(
    pushPart(
      pushPart(
        [],
        latheGeo([
          [0, 0.22],
          [0.22, 0.24],
          [0.36, 0.4],
          [0.4, 0.64],
          [0.34, 0.9],
          [0.24, 1.06],
          [0, 1.1],
        ]),
        Q,
        0,
        0,
        0,
        {
          s: [1, 1, 0.92],
        }
      ),
      torusGeo(0.24, 0.13),
      Q,
      0,
      1.03,
      0.02,
      {
        rx: PI / 2,
      }
    ),
    f,
    body
  );
  buildFur(
    pushPart([], sphereGeo(0.4, 34, 26), Q, 0, 0.1, 0, {
      s: [1.1, 0.96, 0.98],
    }),
    f,
    head
  );
  {
    const A = [];
    for (const q of [-1, 1]) {
      pushPart(A, sphereGeo(0.092), '#2a1814', q * 0.19, 0.06, 0.375, {
        s: [0.95, 1.25, 0.5],
        ry: q * 0.4,
      });
      pushPart(A, sphereGeo(0.028, 12, 9), '#ffffff', q * 0.19 + 0.025, 0.115, 0.425);
      pushPart(A, sphereGeo(0.014, 8, 6), '#ffffff', q * 0.19 - 0.025, 0.02, 0.428);
      pushPart(A, sphereGeo(0.066), '#f6b9a0', q * 0.285, -0.045, 0.345, {
        s: [1, 0.55, 0.22],
        ry: q * 0.7,
      });
    }
    pushPart(A, torusGeo(0.042, 0.01, PI), '#4a2f28', 0, -0.02, 0.435, {
      rz: PI,
    });
    buildMesh(A, m, head);
  }
  const ant = [-1, 1].map(q => {
    const a = addGroup(head, q * 0.13, 0.42, 0.06),
      B = [],
      P = [
        [0, 0, 0],
        [q * 0.1, 0.2, 0.04],
        [q * 0.27, 0.42, 0.06],
        [q * 0.4, 0.5, 0.06],
      ],
      c = curve(P);
    pushPart(B, tubeGeo(P, 0.014, 14), '#c0a07a');
    for (let i = 2; i < 19; i++) {
      const t = i / 19,
        p = c.getPointAt(t),
        L = 0.13 * Math.sin(t * PI) ** 0.7 + 0.025;
      for (const k of [-1, 1])
        pushPart(
          B,
          sphereGeo(0.02, 7, 5),
          '#ead3aa',
          p.x + k * L * 0.5 * 0.75,
          p.y - k * L * 0.5 * 0.62 * q + 0.02,
          p.z,
          {
            s: [L * 26, 0.42, 0.6],
            rz: -k * q * 0.6 + (k < 0 ? 0 : 0),
          }
        );
    }
    buildMesh(B, m, a);
    return a;
  });
  const wingT = low =>
    canvasTexture(
      canvas(512, 512, c => {
        c.clearRect(0, 0, 512, 512);
        c.save();
        c.beginPath();
        if (!low) {
          c.moveTo(12, 300);
          c.bezierCurveTo(60, 120, 230, 20, 430, 14);
          c.bezierCurveTo(520, 40, 505, 190, 440, 300);
          c.bezierCurveTo(370, 400, 160, 430, 12, 330);
        } else {
          c.moveTo(12, 60);
          c.bezierCurveTo(160, 20, 380, 60, 440, 210);
          c.bezierCurveTo(480, 350, 370, 480, 270, 490);
          c.bezierCurveTo(130, 480, 40, 260, 12, 90);
        }
        c.closePath();
        c.clip();
        const r = c.createLinearGradient(0, 200, 512, 200);
        r.addColorStop(0, '#f7e2d0');
        r.addColorStop(0.35, '#e9c6e0');
        r.addColorStop(0.75, '#b79ae0');
        r.addColorStop(1, '#8f7ac8');
        c.fillStyle = r;
        c.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 500; i++) {
          c.fillStyle = `rgba(255,245,255,${randRange(0.03, 0.14)})`;
          c.beginPath();
          c.arc(random() * 512, random() * 512, randRange(1, 8), 0, 7);
          c.fill();
        }
        c.strokeStyle = 'rgba(110,80,140,.5)';
        c.lineWidth = 3;
        for (let i = 0; i < 9; i++) {
          c.beginPath();
          c.moveTo(12, low ? 75 : 315);
          c.quadraticCurveTo(200, (low ? 90 : 250) + (i - 4) * 22, 500, (low ? 260 : 170) + (i - 4) * 62);
          c.stroke();
        }
        const eye = (x, y, s) => {
          for (const [k, q] of [
            [1, '#f8e6c4'],
            [0.74, '#8a6ab8'],
            [0.5, '#f0b47a'],
            [0.26, '#3f2c5a'],
          ]) {
            c.fillStyle = q;
            c.beginPath();
            c.ellipse(x, y, s * k, s * k * 0.85, 0.2, 0, 7);
            c.fill();
          }
        };
        eye(low ? 290 : 345, low ? 270 : 160, low ? 58 : 62);
        c.restore();
        c.strokeStyle = 'rgba(120,90,150,.85)';
        c.lineWidth = 7;
        c.stroke();
      })
    );
  const wings = [-1, 1].flatMap(q =>
    [0, 1].map(low => {
      const w = addGroup(body, q * 0.12, low ? 0.8 : 0.98, -0.2),
        S0 = low ? 0.95 : 1.28,
        h = low ? 0.95 : 1.1,
        ge = new T.PlaneGeometry(S0, h, 14, 8),
        p = ge.attributes.position;
      ge.translate(S0 / 2, low ? -0.32 : 0.28, 0);
      for (let i = 0; i < p.count; i++)
        p.setZ(i, -0.16 * Math.sin((p.getX(i) / S0) * 2.4) + 0.03 * Math.sin(p.getY(i) * 7));
      ge.computeVertexNormals();
      const M = charMaterial(U, {
        map: wingT(low),
        side: T.DoubleSide,
        alphaTest: 0.4,
        roughness: 0.55,
        emissive: '#ffffff',
        emissiveIntensity: 0.16,
      });
      M.emissiveMap = M.map;
      const k = new T.Mesh(ge, M);
      k.castShadow = true;
      k.scale.x = q;
      w.add(k);
      w.userData = {
        q,
        low,
      };
      return w;
    })
  );
  {
    const B = [];
    for (const q of [-1, 1]) {
      pushPart(
        B,
        taper(
          [
            [q * 0.26, 0.92, 0.12],
            [q * 0.34, 0.76, 0.3],
            [q * 0.12, 0.74, 0.43],
          ],
          () => 0.072
        ),
        Q
      );
    }
    buildFur(B, f, body);
    const C = [];
    for (const q of [-1, 1]) {
      pushPart(C, sphereGeo(0.058), '#8a6a58', q * 0.1, 0.74, 0.45);
      pushPart(C, capsuleGeo(0.052, 0.1), '#8a6a58', q * 0.15, 0.14, 0.03);
      pushPart(C, sphereGeo(0.075), '#7a5a4a', q * 0.15, 0.045, 0.07, {
        s: [1, 0.6, 1.4],
      });
    }
    pushPart(
      C,
      tubeGeo(
        [
          [0.34, 0.56, 0.42],
          [0, 0.77, 0.5],
          [-0.34, 1, 0.5],
          [-0.62, 1.16, 0.46],
          [-0.7, 1.1, 0.46],
        ],
        0.024
      ),
      '#7a5236'
    );
    buildMesh(C, m, body);
  }
  const lan = addGroup(body, -0.7, 1.08, 0.46);
  {
    const C = [];
    pushPart(C, cylinderGeo(0.006, 0.006, 0.12, 5), '#3a2a22', 0, -0.06, 0);
    for (const y of [-0.14, -0.6]) pushPart(C, cylinderGeo(0.1, 0.1, 0.045), '#6b4430', 0, y, 0);
    for (let i = -2; i <= 2; i++)
      pushPart(C, torusGeo(0.222 - Math.abs(i) ** 2 * 0.02, 0.007), '#9a6236', 0, -0.37 + i * 0.08, 0, {
        rx: PI / 2,
      });
    buildMesh(C, m, lan);
    const b = new T.Mesh(
      latheGeo([
        [0.09, -0.58],
        [0.18, -0.5],
        [0.215, -0.37],
        [0.18, -0.24],
        [0.09, -0.16],
      ]),
      new T.MeshBasicMaterial({
        color: toColor('#ffc27a').multiplyScalar(1.4),
        side: T.DoubleSide,
      })
    );
    lan.add(b);
    const h = orb('#ffae5c', 1.9, 0.5);
    world3d.remove(h);
    h.position.y = -0.37;
    lan.add(h);
  }
  return s => {
    const fl = Math.sin(s * 8.5);
    wings.forEach(w => {
      const { q, low } = w.userData;
      w.rotation.y = q * (0.42 + (low ? 0.32 : 0.4) * (fl * 0.5 + 0.5));
      w.rotation.z = q * (low ? -0.1 : 0.12);
    });
    ant.forEach((a, i) => (a.rotation.z = Math.sin(s * 1.7 + i) * 0.06));
    lan.rotation.z = Math.sin(s * 1.5) * 0.1;
    head.rotation.z = Math.sin(s * 0.8) * 0.05;
  };
}

/* 거북이 찻집 주인 */
function turtleNPC(g, U) {
  const m = charMaterial(U),
    body = addGroup(g),
    head = addGroup(body, 0, 0.82, 0.98),
    skin = (x, y, z) =>
      new T.Color('#7d9268').lerp(
        new T.Color('#5d7350'),
        smoothStep(0.4, 0.65, furNoise(x * 9, y * 9, z * 9))
      );
  {
    const A = [],
      n = 72,
      ge = new T.SphereGeometry(1, n, 40, 0, PI * 2, 0, PI * 0.54),
      p = ge.attributes.position,
      C = [[0, 1, 0]];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      C.push([Math.cos(a) * 0.62, 0.78, Math.sin(a) * 0.62]);
    }
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * PI * 2;
      C.push([Math.cos(a) * 0.97, 0.25, Math.sin(a) * 0.97]);
    }
    const col = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      let a = 9,
        b = 9;
      for (const c of C) {
        const d = Math.hypot(x - c[0], y - c[1], z - c[2]);
        if (d < a) {
          b = a;
          a = d;
        } else if (d < b) b = d;
      }
      const e = smoothStep(0, 0.13, b - a),
        k = 0.93 + 0.075 * e - 0.012 * Math.sin(a * 42) * e;
      p.setXYZ(i, x * k, y * k, z * k);
      col[i] = e;
    }
    ge.computeVertexNormals();
    let i = 0;
    pushPart(
      A,
      ge,
      () => {
        const e = col[i++];
        return new T.Color('#3f4a34').lerp(new T.Color('#8a9264'), e * (0.75 + 0.25 * Math.sin(i)));
      },
      0,
      0.62,
      -0.08,
      {
        s: [0.86, 0.84, 1.02],
      }
    );
    pushPart(A, torusGeo(0.93, 0.1, PI * 2, 48), '#6a7450', 0, 0.58, -0.08, {
      rx: PI / 2,
      s: [0.92, 1.09, 0.8],
    });
    pushPart(A, sphereGeo(0.82), '#c9b88a', 0, 0.56, -0.08, {
      s: [1, 0.3, 1.18],
    });
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        pushPart(
          A,
          taper(
            [
              [x * 0.52, 0.52, z * 0.56 - 0.05],
              [x * 0.66, 0.32, z * 0.66],
              [x * 0.68, 0.08, z * 0.7],
            ],
            t => 0.2 - 0.03 * t
          ),
          skin
        );
        for (let k = -1; k < 2; k++)
          pushPart(A, coneGeo(0.035, 0.09, 8), '#d8c9a0', x * 0.68 + k * 0.09, 0.05, z * 0.7 + 0.19, {
            rx: PI / 2,
          });
      }
    pushPart(
      A,
      taper(
        [
          [0, 0.5, -1],
          [0.05, 0.42, -1.22],
          [0.12, 0.4, -1.36],
        ],
        t => 0.08 * (1 - t) + 0.01
      ),
      skin
    );
    pushPart(
      A,
      taper(
        [
          [0, 0.62, 0.62],
          [0, 0.7, 0.86],
          [0, 0.84, 1.02],
        ],
        () => 0.2
      ),
      skin
    );
    buildMesh(A, m, body);
  }
  buildFur(
    pushPart(
      [],
      new T.SphereGeometry(1, 40, 14, 0, PI * 2, 0, 0.62),
      (x, y, z) => new T.Color('#7fa04a').lerp(new T.Color('#56783a'), furNoise(x * 6, y, z * 6)),
      0,
      0.615,
      -0.08,
      {
        s: [0.87, 0.86, 1.03],
      }
    ),
    charMaterial(U, {
      fur: [0.07, 34],
      roughness: 1,
    }),
    body
  );
  {
    const B = [];
    for (const [x, z] of [
      [0.5, 0.35],
      [-0.55, 0.1],
      [0.42, -0.5],
      [-0.35, -0.62],
      [-0.5, 0.5],
    ]) {
      const y = Math.sqrt(Math.max(0, 1 - (x / 0.87) ** 2 - ((z + 0.08) / 1.03) ** 2));
      pushPart(B, sphereGeo(0.17, 16, 12), '#6f9043', x, 0.6 + y * 0.83, z, {
        s: [1, 0.35, 1],
      });
    }
    buildFur(
      B,
      charMaterial(U, {
        fur: [0.05, 38],
        roughness: 1,
      }),
      body
    );
  }
  {
    const A = [];
    pushPart(A, sphereGeo(0.31, 32, 24), skin, 0, 0.12, 0.1, {
      s: [0.98, 0.86, 1.12],
    });
    pushPart(A, sphereGeo(0.2), skin, 0, 0.04, 0.33, {
      s: [1.1, 0.7, 0.8],
    });
    for (const q of [-1, 1]) {
      pushPart(A, sphereGeo(0.088), '#ece2c0', q * 0.2, 0.18, 0.29, {
        s: [0.7, 1, 0.8],
        ry: q * 0.6,
      });
      pushPart(A, sphereGeo(0.062), '#241812', q * 0.222, 0.175, 0.325, {
        s: [0.7, 1, 0.7],
        ry: q * 0.6,
      });
      pushPart(A, sphereGeo(0.018, 8, 6), '#fff', q * 0.235 + 0.012, 0.21, 0.36);
      pushPart(A, new T.SphereGeometry(0.1, 20, 10, 0, PI * 2, 0, 1.25), '#6b8259', q * 0.2, 0.185, 0.29, {
        s: [0.75, 1, 0.85],
        ry: q * 0.6,
        rx: 0.25,
      });
      pushPart(A, sphereGeo(0.014, 8, 6), '#33402a', q * 0.05, 0.09, 0.485);
    }
    pushPart(A, torusGeo(0.15, 0.011, PI), '#33402a', 0, 0.06, 0.375, {
      rz: PI,
      rx: 0.5,
      s: [1.1, 0.5, 1],
    });
    buildMesh(A, m, head);
  }
  /* 찻잔 */
  const cup = addGroup(body, 0, 1.52, -0.08);
  {
    const A = [];
    pushPart(
      A,
      latheGeo([
        [0, 0],
        [0.12, 0],
        [0.13, 0.03],
        [0.1, 0.05],
        [0.2, 0.13],
        [0.25, 0.28],
        [0.26, 0.36],
        [0.235, 0.36],
        [0.22, 0.28],
        [0, 0.26],
      ]),
      '#a9d0bd'
    );
    buildMesh(
      A,
      charMaterial(U, {
        roughness: 0.25,
      }),
      cup
    );
    buildMesh(
      pushPart([], cylinderGeo(0.225, 0.225, 0.01, 28), '#8a5a34', 0, 0.3, 0),
      charMaterial(U, {
        roughness: 0.15,
      }),
      cup
    );
  }
  return s => {
    head.rotation.set(Math.sin(s * 0.5) * 0.05, Math.sin(s * 0.27) * 0.14, 0);
    head.position.z = 0.98 + Math.sin(s * 0.4) * 0.02;
    cup.rotation.z = Math.sin(s * 0.8) * 0.012;
  };
}

const blobMat = new T.MeshBasicMaterial({
    map: haloT,
    color: 0x0c0812,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  }),
  blobGeo = new T.PlaneGeometry(1, 1);
blobGeo.rotateX(-PI / 2);

const blobShadow = (p, r) => {
  const m = new T.Mesh(blobGeo, blobMat);
  m.scale.set(r * 3.4, 1, r * 3);
  m.position.y = 0.12;
  p.add(m);
  return m;
};
