/* 렌더러, 카메라, 난수처럼 어디서나 쓰는 준비 코드 */

const canvasEl = document.getElementById('world');
const K = KIT,
  T = KIT,
  turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
let seed = 11;

const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  },
  randRange = (a, b) => a + random() * (b - a),
  pickRandom = a => a[Math.floor(random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, t) => a + (b - a) * t,
  smoothStep = (a, b, v) => {
    v = clamp((v - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  };
const coarse = matchMedia('(pointer:coarse)').matches;
const mergeGeometries = K.mergeGeometries,
  RoundedBoxGeometry = K.RoundedBoxGeometry;
const glRenderer = new T.WebGLRenderer({
  canvas: canvasEl,
  antialias: true,
  powerPreference: 'high-performance',
});
glRenderer.toneMapping = T.ACESFilmicToneMapping;
glRenderer.toneMappingExposure = 1.5;
glRenderer.shadowMap.enabled = true;
glRenderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(42, 1, 0.1, 320);
