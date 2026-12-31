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
const flameMat = () =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: {
      t: {
        value: 0,
      },
      k: {
        value: 0,
      },
      o: {
        value: live(50),
      },
    },
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform float t,k,o;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+3.1;a*=.5;}return s;}
void main(){float y=v.y,x=(v.x-.5)*2.;vec2 q=vec2(x*1.5+o,y*1.9-t*1.25);float w=fb(q+vec2(0.,-t*.5)),f=fb(vec2(x*2.6+w*1.5+o,y*2.7-t*2.3+w));
x+=(w-.5)*1.35*y*y+(w-.5)*.35*y;float s=1.-smoothstep(0.,1.,abs(x)/(.78*pow(1.-y,.62)*smoothstep(-.12,.16,y)+.001));float d=s*1.35+f*1.15-.92-y*.72;d=clamp(d*1.5,0.,1.3);
vec3 a=mix(vec3(.55,.07,.01),vec3(.18,.04,.5),k),b=mix(vec3(1.35,.3,.03),vec3(.95,.3,2.1),k),c=mix(vec3(1.45,.52,.06),vec3(1.5,.7,2.3),k),e=mix(vec3(1.6,.98,.3),vec3(2.1,1.6,2.6),k);
vec3 z=mix(a,b,smoothstep(.02,.32,d));z=mix(z,c,smoothstep(.3,.7,d));z=mix(z,e,smoothstep(.72,1.15,d));float al=smoothstep(0.,.3,d);gl_FragColor=vec4(z*al,al*.72);}`,
  });

const tongue = (w, h, x, y, z) => {
  const g = new T.PlaneGeometry(w, h);
  g.translate(0, h / 2, 0);
  const m = new T.Mesh(g, flameMat());
  m.position.set(x, y, z);
  m.renderOrder = 2;
  world3d.add(m);
  return m;
};

const bigFire = [
    tongue(3.3, 4.3, 0, 0.1, FIRE_Z),
    tongue(2.3, 3.1, -0.45, 0.1, FIRE_Z + 0.35),
    tongue(2.1, 2.8, 0.5, 0.1, FIRE_Z + 0.5),
  ],
  smallFire = [
    tongue(1.4, 1.75, CAMP_FIRE[0], 0.08, CAMP_FIRE[1]),
    tongue(1, 1.2, CAMP_FIRE[0] + 0.1, 0.08, CAMP_FIRE[1] + 0.15),
  ];
const topGlow = orb('#ff7a2e', 9, 0.3),
  campGlow = orb('#ff7a2e', 4.6, 0.3);
topGlow.position.set(0, 1.7, FIRE_Z);
campGlow.position.set(CAMP_FIRE[0], 0.7, CAMP_FIRE[1]);
const wisps = Array.from(
  {
    length: 8,
  },
  (_, i) => {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: puff,
        color: '#dfe2f6',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    s.userData.t = i / 8;
    world3d.add(s);
    return s;
  }
);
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
    size: 0.17,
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
quality = lockQ ? +quality : coarse ? 1 : 2;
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
  if (quality > 1) {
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
