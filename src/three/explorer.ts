import { Color, Group, Mesh, MeshPhysicalMaterial, PerspectiveCamera, Scene, Vector3 } from 'three';
import { C, clamp, damp, ease, enamel, lights, loop, makeCut, net, part, renderer, studio, type Skin } from './kit';

const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const io3 = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };

type Stage = { group: Group; skins: Skin[]; play(t: number): void };

/** One tooth, six treatments. `progress` runs 0 to 6; each whole number is a treatment. */
export function mountExplorer(canvas: HTMLCanvasElement, progress: () => number, still: boolean) {
  const r = renderer(canvas, true);
  const scene = new Scene();
  const cam = new PerspectiveCamera(26, 1, 0.1, 60);
  scene.environment = studio(r, false);
  lights(scene);
  const root = new Group();
  scene.add(root);

  const stage = (build: (g: Group, skin: (o?: Parameters<typeof enamel>[0]) => Skin) => (t: number) => void): Stage => {
    const group = new Group(), skins: Skin[] = [];
    const play = build(group, (o) => { const s = enamel(o); skins.push(s); return s; });
    root.add(group);
    return { group, skins, play };
  };

  const stages: Stage[] = [
    stage((g, skin) => { // Kontrolle: the scan passes through, the net becomes enamel
      const cut = makeCut(new Vector3(0, 1, 0), 9, 0.02);
      const wire = net(cut, C.blue, 0.4);
      g.add(new Mesh(part('tooth'), skin({ cut })), wire.group);
      return (t) => { const v = new Vector3(); g.getWorldPosition(v); cut.at.value = v.y + (1.9 - 4.7 * io3(span(t, 0.08, 0.85))) * root.scale.x; };
    }),
    stage((g, skin) => { // Füllung
      const fill = new Mesh(part('filling'), skin());
      const hole = skin();
      g.add(new Mesh(part('cavity'), hole), fill);
      return (t) => {
        hole.u.decay.value = 1 - io3(span(t, 0.18, 0.42));
        const k = ease(span(t, 0.42, 0.85));
        fill.position.y = (1 - k) * 1.15; fill.rotation.y = (1 - k) * 0.9; fill.visible = t > 0.4;
      };
    }),
    stage((g, skin) => { // Wurzelbehandlung: glass tooth, inflamed canals, then filled from the tip up
      const shell = new Mesh(part('tooth'), new MeshPhysicalMaterial({ color: C.ice, transparent: true, opacity: 0.26, roughness: 0.08, clearcoat: 1, depthWrite: false }));
      const above = makeCut(new Vector3(0, 1, 0), -9, 0);
      const nerve = skin({ plain: C.pain, rough: 0.45, cut: above });
      const cut = makeCut(new Vector3(0, -1, 0), -9, 0);
      const done = skin({ plain: C.cyan, rough: 0.35, cut });
      const a = new Mesh(part('pulp'), nerve), b = new Mesh(part('pulp'), done);
      shell.renderOrder = 2; g.add(a, b, shell);
      const mat = shell.material as MeshPhysicalMaterial;
      return (t) => {
        const v = new Vector3(); g.getWorldPosition(v);
        above.at.value = v.y + (-2.4 + 3.6 * io3(span(t, 0.25, 0.85))) * root.scale.x;
        cut.at.value = -above.at.value;
        mat.opacity = 0.26 * nerve.u.fade.value; nerve.emissive = new Color(C.pain); nerve.emissiveIntensity = 0.25;
      };
    }),
    stage((g, skin) => { // Krone
      const cap = new Mesh(part('cap'), skin());
      g.add(new Mesh(part('stump'), skin()), cap);
      return (t) => { const k = ease(span(t, 0.2, 0.85)); cap.position.y = (1 - k) * 1.25; cap.rotation.set((1 - k) * 0.35, (1 - k) * 0.8, 0); };
    }),
    stage((g, skin) => { // Implantat
      const steel = { plain: C.metal, metal: 1, rough: 0.3 };
      const screw = new Mesh(part('screw'), skin(steel)), post = new Mesh(part('abutment'), skin(steel)), cap = new Mesh(part('cap'), skin());
      g.add(screw, post, cap);
      return (t) => {
        const s = io3(span(t, 0.05, 0.5)), p = ease(span(t, 0.35, 0.7)), c = ease(span(t, 0.5, 0.92));
        screw.position.y = -(1 - s) * 1.1; screw.rotation.y = -(1 - s) * 9; post.position.y = (1 - p) * 0.95; cap.position.y = (1 - c) * 1.3;
      };
    }),
    stage((g, skin) => { // Zahnaufhellung
      const s = skin(); s.u.stain.value = 1; g.add(new Mesh(part('tooth'), s));
      return (t) => { s.u.sweep.value = -1.7 + 3.4 * io3(span(t, 0.15, 0.85)); };
    }),
  ];

  const layout = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    r.setSize(w, h, false); cam.aspect = w / h;
    cam.position.z = Math.max(12.4, 8 / cam.aspect); cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(() => { layout(); draw(0.016); });
  ro.observe(canvas);

  // How far each treatment is tipped towards the viewer; the filling is seen from above.
  const TILT = [0.24, 0.72, 0.12, 0.3, 0.14, 0.26];
  // The view each treatment reads best from. The tooth turns between them, never during one.
  const YAW = [0.45, 1.05, 3.36, 3.7, 5.3, 6.7];
  const yaw = (p: number) => { const i = Math.min(Math.round(p), YAW.length - 1); return i === 0 ? YAW[0] : YAW[i - 1] + (YAW[i] - YAW[i - 1]) * io3((p - i + 0.18) / 0.36); };
  let shown = progress(), spin = 0, tilt = TILT[0];
  function draw(dt: number) {
    const p = clamp(progress(), 0, stages.length - 0.001);
    shown = still ? p : damp(shown, p, 9, dt);
    const idx = Math.floor(shown);
    spin += dt * 0.12;
    tilt = still ? TILT[idx] : damp(tilt, TILT[idx], 3.5, dt);
    root.rotation.set(tilt, yaw(shown) + (still ? 0 : Math.sin(spin * 1.6) * 0.18), 0);
    root.position.y = 0.02;
    stages.forEach((s, i) => {
      const d = shown - i;
      const f = i === 0 && d < 0.5 ? 1 : i === stages.length - 1 && d > 0.5 ? 1 : clamp(Math.min((d + 0.05) / 0.1, (1.05 - d) / 0.1));
      s.group.visible = f > 0.001 && Math.abs(i - idx) <= 1;
      if (!s.group.visible) return;
      s.skins.forEach((k) => { k.u.fade.value = f; });
      s.group.updateWorldMatrix(true, false);
      s.play(still ? 1 : clamp(d));
    });
    r.render(scene, cam);
  }
  layout(); draw(1);
  const stop = loop(canvas, draw);
  return () => { stop(); ro.disconnect(); r.dispose(); };
}
