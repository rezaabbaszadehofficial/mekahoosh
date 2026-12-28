import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Mesh,
  MeshStandardMaterial,
  DirectionalLight,
  HemisphereLight,
  Group,
  CylinderGeometry,
  BoxGeometry,
  GridHelper,
  Color,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export function mount(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new Scene();
  scene.background = new Color(0x0a1019);
  const camera = new PerspectiveCamera(41, 1, 0.1, 180);
  camera.position.set(26, 21, 48);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(3, 3, 0);
  controls.enablePan = false;
  controls.minDistance = 22;
  controls.maxDistance = 86;
  controls.maxPolarAngle = Math.PI * 0.92;
  const ivory = new MeshStandardMaterial({
    color: 0xe8ecf1,
    roughness: 0.36,
    metalness: 0.28,
  });
  const steel = new MeshStandardMaterial({
    color: 0x394251,
    roughness: 0.3,
    metalness: 0.65,
  });
  const orange = new MeshStandardMaterial({
    color: 0xff721d,
    roughness: 0.32,
    metalness: 0.22,
  });
  const root = new Group(),
    shoulder = new Group(),
    elbow = new Group();
  scene.add(root);
  root.add(shoulder);
  shoulder.add(elbow);
  elbow.position.x = 12;
  function box(group: Group, dims: number[], at: number[], mat = ivory) {
    const m = new Mesh(new BoxGeometry(...dims), mat);
    m.position.fromArray(at);
    group.add(m);
    return m;
  }
  function disc(group: Group, r: number, h: number, mat = steel) {
    const m = new Mesh(new CylinderGeometry(r, r, h, 40), mat);
    group.add(m);
    return m;
  }
  function link(group: Group, len: number, r: number) {
    disc(group, r, 3.8).rotation.x = Math.PI / 2;
    disc(group, r * 0.78, 4, orange).rotation.x = Math.PI / 2;
    disc(group, r * 0.52, 4.2, ivory).rotation.x = Math.PI / 2;
    disc(group, r * 0.23, 4.3).rotation.x = Math.PI / 2;
    box(group, [len, 2.1, 2.4], [len / 2, 0, 0]);
    for (const z of [-1.25, 1.25]) {
      box(group, [len - 3.3, 0.52, 0.18], [len / 2, 0, z], steel);
      box(group, [1, 0.52, 0.23], [len / 2 + 1, 0, z], orange);
    }
  }
  link(shoulder, 12, 2.2);
  link(elbow, 8, 1.8);
  box(elbow, [1.6, 2.3, 2.5], [8, 0, 0], steel);
  for (const z of [-1, 1]) box(elbow, [2, 0.75, 0.35], [9.6, 0, z], orange);
  // Rear axle and support sit behind the plane of motion.
  disc(root, 1.1, 4).rotateX(Math.PI / 2).position.z = -3;
  box(root, [2.8, 23, 2.8], [0, -11, -5.5], steel);
  disc(root, 4, 1.2, orange).position.set(0, -21.7, -5.5);
  const grid = new GridHelper(64, 32, 0x59748e, 0x243347);
  grid.position.y = -22.4;
  scene.add(grid);
  scene.add(new HemisphereLight(0xfffffa, 0x92adcf, 1.9));
  const key = new DirectionalLight(0xffefd8, 3);
  key.position.set(6, 10, 8);
  scene.add(key);
  const rim = new DirectionalLight(0x85cbff, 4);
  rim.position.set(-5, 5, -4);
  scene.add(rim);
  const render = () => renderer.render(scene, camera);
  const joint = (id: string) => document.querySelector<HTMLInputElement>(id)!;
  const sync = () => {
    shoulder.rotation.z = (joint("#angle").valueAsNumber * Math.PI) / 180;
    elbow.rotation.z = (joint("#joint").valueAsNumber * Math.PI) / 180;
    render();
  };
  controls.update();
  controls.saveState();
  canvas.tabIndex = 0;
  canvas.addEventListener("keydown", (event) => {
    if (
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "-"].includes(
        event.key,
      )
    )
      return;
    event.preventDefault();
    const offset = camera.position.clone().sub(controls.target);
    if (event.key === "+" || event.key === "-")
      offset.multiplyScalar(event.key === "+" ? 0.9 : 1.1);
    else {
      const axis = offset.clone().set(0, 1, 0);
      if (["ArrowUp", "ArrowDown"].includes(event.key))
        axis.cross(offset).normalize();
      offset.applyAxisAngle(
        axis,
        ["ArrowRight", "ArrowDown"].includes(event.key) ? 0.14 : -0.14,
      );
    }
    camera.position.copy(controls.target).add(offset);
    controls.update();
  });
  controls.addEventListener("change", render);
  document.querySelector("#experiment")!.addEventListener("input", sync);
  document
    .querySelector("#experiment button")!
    .addEventListener("click", () => {
      controls.reset();
      sync();
    });
  document
    .querySelector("#reset-view")!
    .addEventListener("click", () => controls.reset());
  new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    render();
  }).observe(canvas);
  sync();
}
