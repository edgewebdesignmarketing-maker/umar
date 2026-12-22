import { Group, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3 } from 'three';
import { C, clamp, damp, ease, enamel, lights, loop, makeCut, net, part, renderer, studio } from './kit';

export type HeroHandle = { setPaused(p: boolean): void; dispose(): void };

/** The practice's logo in three dimensions: a net that turns into enamel along a moving edge. */
export function mountHero(canvas: HTMLCanvasElement, slot: HTMLElement, still: boolean): HeroHandle {
  const r = renderer(canvas, false);
  const scene = new Scene();
  const cam = new PerspectiveCamera(26, 1, 0.1, 60);
  cam.position.z = 12;
  scene.environment = studio(r, true);
  lights(scene);

  const u = { uT: { value: 0 }, uRes: { value: new Vector2(1, 1) }, uAt: { value: new Vector2(0.65, 0.55) }, navy: { value: C.navy }, blue: { value: C.blue }, cyan: { value: C.cyan }, ice: { value: C.ice } };
  const glaze = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: /* glsl */ `varying vec2 v; uniform float uT; uniform vec2 uRes, uAt; uniform vec3 navy, blue, cyan, ice;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        float asp = uRes.x / uRes.y; vec2 p = (v - uAt) * vec2(asp, 1.); float t = uT * .11;
        for (int i = 0; i < 3; i++) { float k = float(i) + 1.; p += .16 / k * vec2(sin(p.y * 2.6 * k + t * 2. + k), cos(p.x * 2.1 * k - t * 1.6 + k * 2.)); }
        float fold = dot(p, normalize(vec2(.62, .78)));
        float lit = smoothstep(-.62, .5, fold) * smoothstep(1.35, .1, length((v - uAt) * vec2(asp, 1.) * vec2(.85, 1.)));
        vec3 c = mix(navy, blue, smoothstep(.12, .62, lit));
        c = mix(c, cyan, smoothstep(.55, .98, lit) * .92);
        c = mix(c, ice, smoothstep(.0, .05, sin(fold * 5.2 + t * 2.) - .93) * lit * .16);
        c *= mix(.72, 1., smoothstep(-.1, .55, v.y + v.x * .15)) * mix(1., .42, smoothstep(asp < 1. ? .5 : .78, asp < 1. ? .8 : .97, v.y));
        c += (h(gl_FragCoord.xy) - .5) / 160.;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  glaze.frustumCulled = false; glaze.renderOrder = -10;
  scene.add(glaze);

  const cut = makeCut(new Vector3(1, 0.12, 0).normalize(), 3, 0.09);
  const holder = new Group(), body = new Group();
  body.add(new Mesh(part('tooth'), enamel({ cut })));
  const wire = net(cut, C.cyan.clone().lerp(C.ice, 0.45));
  body.add(wire.group);
  body.position.y = 0.42;
  holder.add(body);
  scene.add(holder);

  let paused = still, spin = 0, vel = 0, drag = false, px = 0, py = 0, tilt = 0, tiltTo = 0, aim: number | null = null, clock = 0, scale = 1;
  let bx = 0;
  const layout = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const a = canvas.getBoundingClientRect(), b = slot.getBoundingClientRect();
    const cx = (b.left - a.left + b.width / 2) / w, cy = (b.top - a.top + b.height / 2) / h;
    const vh = 2 * cam.position.z * Math.tan((cam.fov * Math.PI) / 360), vw = vh * cam.aspect;
    holder.position.set((cx - 0.5) * vw, (0.5 - cy) * vh, 0);
    scale = Math.min((b.height / h) * vh / 3.75, (b.width / w) * vw / 2.75);
    bx = holder.position.x;
    u.uAt.value.set(cx, 1 - cy); u.uRes.value.set(w, h);
  };
  const ro = new ResizeObserver(() => { layout(); draw(0); });
  ro.observe(canvas); ro.observe(slot);

  function draw(dt: number) {
    clock += dt;
    const intro = still ? 1 : ease((clock - 0.25) / 1.9);
    if (!drag) { spin += dt * 0.22 + vel * dt; vel = damp(vel, 0, 2.4, dt); }
    tilt = damp(tilt, tiltTo, 5, dt);
    body.rotation.set(0.1 + tilt, 0.55 + spin, 0);
    holder.scale.setScalar(scale * (0.92 + 0.08 * intro));
    // Net first, then the enamel edge arrives; afterwards it follows the pointer or drifts.
    const rest = aim ?? bx + Math.sin(clock * 0.45) * 0.34 * scale;
    const goal = bx + (1 - intro) * 2.2 * scale + (rest - bx) * intro;
    cut.at.value = clock < 2.4 && !still ? goal * cut.axis.value.x : damp(cut.at.value, goal * cut.axis.value.x + holder.position.y * cut.axis.value.y, 4, dt || 1);
    cut.time.value = u.uT.value = clock;
    r.render(scene, cam);
  }
  layout(); draw(0);

  const down = (e: PointerEvent) => { drag = true; px = e.clientX; py = e.clientY; slot.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => {
    const b = slot.getBoundingClientRect();
    if (drag) {
      const dx = (e.clientX - px) / 160; spin += dx; vel = dx * 14; tiltTo = clamp(tiltTo + (e.clientY - py) / 260, -0.55, 0.75); px = e.clientX; py = e.clientY;
    } else if (e.pointerType === 'mouse') aim = bx + ((e.clientX - b.left) / b.width - 0.5) * 2.3 * scale;
    if (paused) draw(0.016);
  };
  const up = () => { drag = false; tiltTo = 0; };
  const leave = () => { aim = null; };
  slot.addEventListener('pointerdown', down); slot.addEventListener('pointermove', move);
  slot.addEventListener('pointerup', up); slot.addEventListener('pointercancel', up); slot.addEventListener('pointerleave', leave);

  const stop = loop(canvas, (dt) => { if (!paused) draw(dt); });
  return {
    setPaused(p) { paused = p; },
    dispose() {
      stop(); ro.disconnect();
      slot.removeEventListener('pointerdown', down); slot.removeEventListener('pointermove', move);
      slot.removeEventListener('pointerup', up); slot.removeEventListener('pointercancel', up); slot.removeEventListener('pointerleave', leave);
      r.dispose();
    },
  };
}
