import {
  AmbientLight, BackSide, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DirectionalLight,
  DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  PMREMGenerator, Quaternion, Scene, ShaderMaterial, SphereGeometry, PlaneGeometry, Texture, Vector3, WebGLRenderer,
} from 'three';
import data from './teeth.json';

export type PartName = 'tooth' | 'cavity' | 'filling' | 'cap' | 'stump' | 'pulp' | 'screw' | 'abutment';
type Packed = { p: string; n: string; i: string };

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
const cache = new Map<PartName, BufferGeometry>();

export function part(name: PartName): BufferGeometry {
  const hit = cache.get(name);
  if (hit) return hit;
  const d = (data as unknown as Record<PartName, Packed>)[name];
  const g = new BufferGeometry();
  const q = new Int16Array(bytes(d.p));
  const pos = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) pos[i] = (q[i] / 32767) * 3;
  const nor = new Int8Array(bytes(d.n));
  const count = nor.length / 4;
  const normal = new Float32Array(count * 3);
  const flag = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) normal[i * 3 + k] = nor[i * 4 + k] / 127;
    flag[i] = nor[i * 4 + 3] > 0 ? 1 : 0;
  }
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(normal, 3));
  g.setAttribute('aFlag', new BufferAttribute(flag, 1));
  g.setIndex(new BufferAttribute(new Uint16Array(bytes(d.i)), 1));
  cache.set(name, g);
  return g;
}

/** Brand colours, linear-light in the scene. */
export const C = {
  navy: new Color('#0a1f57'), blue: new Color('#1657c4'), cyan: new Color('#29b8db'), ice: new Color('#d9f3fb'),
  enamel: new Color('#f4f3ee'), root: new Color('#eadfc8'), stain: new Color('#d9b777'), decay: new Color('#3a2418'),
  pain: new Color('#e2583e'), metal: new Color('#b9c4d0'),
};

/** A cut that travels through the model: net on one side, enamel on the other. */
export type Cut = { axis: { value: Vector3 }; at: { value: number }; soft: { value: number }; time: { value: number } };
export const makeCut = (axis: Vector3, at: number, soft = 0.05): Cut =>
  ({ axis: { value: axis }, at: { value: at }, soft: { value: soft }, time: { value: 0 } });

const CUT_GLSL = /* glsl */ `
  uniform vec3 uAxis; uniform float uAt; uniform float uSoft; uniform float uTime;
  float cutAt(vec3 w) {
    float wob = sin(w.y * 3.1 + uTime * 0.9) * 0.5 + sin(w.y * 5.3 - uTime * 0.7 + w.z * 2.0) * 0.3 + sin(w.z * 4.0 + uTime * 0.5) * 0.2;
    return dot(w, uAxis) - uAt - wob * uSoft;
  }`;
const HASH = /* glsl */ `float hash12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;

export type Skin = MeshPhysicalMaterial & { u: { fade: { value: number }; stain: { value: number }; sweep: { value: number }; decay: { value: number } } };

/** Glazed enamel over a warmer root, with an optional travelling cut and a dissolve. */
export function enamel(opts: { cut?: Cut; plain?: Color; rough?: number; metal?: number } = {}): Skin {
  const m = new MeshPhysicalMaterial({
    color: 0xffffff, roughness: opts.rough ?? 0.24, metalness: opts.metal ?? 0, clearcoat: opts.metal ? 0 : 1, clearcoatRoughness: 0.08,
    side: DoubleSide, envMapIntensity: opts.metal ? 1.1 : 0.62,
  }) as Skin;
  m.u = { fade: { value: 1 }, stain: { value: 0 }, sweep: { value: -9 }, decay: { value: 1 } };
  const cut = opts.cut;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uFade: m.u.fade, uStain: m.u.stain, uSweep: m.u.sweep, uDecay: m.u.decay, uEnamel: { value: opts.plain ?? C.enamel }, uRoot: { value: opts.plain ?? C.root },
      uStainCol: { value: C.stain }, uDecayCol: { value: C.decay }, uGlow: { value: C.cyan },
      ...(cut ? { uAxis: cut.axis, uAt: cut.at, uSoft: cut.soft, uTime: cut.time } : {}),
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFlag; varying float vFlag; varying vec3 vObj; varying vec3 vWorld;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvFlag = aFlag; vObj = position; vWorld = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vFlag; varying vec3 vObj; varying vec3 vWorld;
        uniform float uFade, uStain, uSweep, uDecay; uniform vec3 uEnamel, uRoot, uStainCol, uDecayCol, uGlow;
        ${HASH} ${cut ? CUT_GLSL : ''}`)
      .replace('#include <color_fragment>', `
        if (uFade < 1.0 && hash12(gl_FragCoord.xy) > uFade) discard;
        float edge = 0.0;
        ${cut ? 'float cd = cutAt(vWorld); if (cd < 0.0) discard; edge = exp(-cd * 22.0);' : ''}
        float crownMix = smoothstep(-0.28, 0.12, vObj.y + 0.05 * sin(vObj.x * 5.0));
        vec3 base = mix(uRoot, uEnamel, crownMix);
        float swept = smoothstep(-0.12, 0.12, uSweep - vObj.x - vObj.y * 0.25);
        base = mix(base, base * uStainCol * 1.12, uStain * (1.0 - swept) * crownMix);
        edge += uStain * crownMix * exp(-pow((uSweep - vObj.x - vObj.y * 0.25) * 9.0, 2.0)) * 0.8;
        base = mix(base, uDecayCol, vFlag * uDecay);
        diffuseColor.rgb = base;`)
      .replace('#include <emissivemap_fragment>', `
        totalEmissiveRadiance += uGlow * edge * 1.5;
        ${cut ? 'if (!gl_FrontFacing) { diffuseColor.rgb *= vec3(0.42, 0.6, 0.86); }' : ''}`);
  };
  m.customProgramCacheKey = () => `enamel-${cut ? 'cut' : 'full'}`;
  return m;
}

/** The logo's net as thin struts and nodes, visible only on the open side of the cut. */
export function net(cut: Cut, color: Color, glow = 1) {
  const src = data.net as { nodes: number[]; edges: number[] };
  const at = (i: number) => new Vector3(src.nodes[i * 3], src.nodes[i * 3 + 1], src.nodes[i * 3 + 2]);
  const fade = { value: 1 };
  const mat = new ShaderMaterial({
    transparent: true, depthWrite: true,
    uniforms: { uAxis: cut.axis, uAt: cut.at, uSoft: cut.soft, uTime: cut.time, uColor: { value: color }, uHot: { value: C.ice }, uGlow: { value: glow }, uFade: fade },
    vertexShader: /* glsl */ `varying vec3 vW; varying float vFacing;
      void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz;
        vec3 o = normalize((modelMatrix * vec4(instanceMatrix[3].xyz * vec3(1.0, 0.15, 1.0), 0.0)).xyz + 1e-4);
        vFacing = dot(o, normalize(cameraPosition - w.xyz)); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `varying vec3 vW; varying float vFacing; uniform vec3 uColor, uHot; uniform float uGlow, uFade; ${CUT_GLSL}
      void main() { float d = cutAt(vW); if (d > 0.015) discard;
        float near = exp(d * 5.0); float a = mix(0.2, 1.0, smoothstep(-0.55, 0.35, vFacing));
        gl_FragColor = vec4(mix(uColor, uHot, near * 0.75 * uGlow), a * uFade);
        #include <colorspace_fragment>
      }`,
  });
  const strut = new CylinderGeometry(0.0062, 0.0062, 1, 5, 1, true);
  const bars = new InstancedMesh(strut, mat, src.edges.length / 2);
  const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0);
  for (let e = 0; e < src.edges.length; e += 2) {
    const a = at(src.edges[e]), b = at(src.edges[e + 1]);
    const dir = b.clone().sub(a), len = dir.length();
    q.setFromUnitVectors(up, dir.normalize());
    bars.setMatrixAt(e / 2, m.compose(a.add(b).multiplyScalar(0.5), q, new Vector3(1, len, 1)));
  }
  const dots = new InstancedMesh(new IcosahedronGeometry(0.023, 1), mat, src.nodes.length / 3);
  for (let i = 0; i < src.nodes.length / 3; i++) dots.setMatrixAt(i, m.makeTranslation(at(i)));
  const group = new Group();
  group.add(bars, dots);
  return { group, fade };
}

/** Soft boxes and a blue ground, so the glaze reflects the brand colours. */
export function studio(r: WebGLRenderer, dark: boolean): Texture {
  const s = new Scene();
  s.add(new Mesh(new SphereGeometry(20, 32, 16), new ShaderMaterial({
    side: BackSide, uniforms: { a: { value: dark ? C.navy : new Color('#7fa3cf') }, b: { value: dark ? C.cyan : new Color('#b9dcea') }, c: { value: C.ice } },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 v; uniform vec3 a,b,c; void main(){ float h = v.y*.5+.5; vec3 k = mix(a*${dark ? '0.9' : '1.0'}, b*.9, smoothstep(.12,.62,h+v.x*.12)); k = mix(k, c*1.1, smoothstep(.55,1.,h)); gl_FragColor = vec4(k,1.); }`,
  })));
  const box = (w: number, h: number, x: number, y: number, z: number, i: number) => {
    const b = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(i, i, i), side: DoubleSide }));
    b.position.set(x, y, z); b.lookAt(0, 0, 0); s.add(b);
  };
  box(5, 11, 12, 4, 7, 8); box(2, 14, -12, 2, 5, 6); box(9, 3, 0, 14, 2, 3); box(10, 2, -2, -9, 9, 1.4);
  const g = new PMREMGenerator(r);
  const t = g.fromScene(s, 0.02).texture;
  g.dispose();
  return t;
}

export function lights(s: Scene) {
  const key = new DirectionalLight(0xffffff, 1.15); key.position.set(4, 5, 5);
  const rim = new DirectionalLight(C.cyan, 1.5); rim.position.set(-5, 1, -4);
  s.add(key, rim, new AmbientLight(0xffffff, 0.12));
}

export function renderer(canvas: HTMLCanvasElement, alpha: boolean) {
  const r = new WebGLRenderer({ canvas, alpha, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  return r;
}

/** Runs a frame callback only while the canvas is on screen and the tab is visible. */
export function loop(canvas: HTMLElement, frame: (dt: number, t: number) => void) {
  let raf = 0, last = 0, t = 0, seen = false;
  const tick = (now: number) => {
    // A frame's timestamp can predate the resume, so never step backwards.
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.25); last = now; t += dt; frame(dt, t); raf = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(raf);
    if (seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); });
  io.observe(canvas);
  document.addEventListener('visibilitychange', sync);
  return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener('visibilitychange', sync); };
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t: number) => 1 - (1 - clamp(t)) ** 4;
export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
