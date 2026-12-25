import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { NAME, plan, stats } from "./city.js";

const $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color("#0b1026");
const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 2000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.autoRotate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
controls.autoRotateSpeed = 0.7;
controls.maxPolarAngle = Math.PI / 2.1;
scene.add(new THREE.HemisphereLight("#aab8ff", "#1b1330", 1.6));
const sun = new THREE.DirectionalLight("#ffe2b8", 1.6);
sun.position.set(30, 60, 20);
scene.add(sun);
let town = new THREE.Group();
scene.add(town);

const CELL = 3;
function windowsTexture(lit, height) {
  const c = document.createElement("canvas");
  c.width = 32; c.height = 64;
  const x = c.getContext("2d");
  x.fillStyle = "#000"; x.fillRect(0, 0, 32, 64);
  for (let row = 0; row < 8; row++)
    for (let col = 0; col < 4; col++) {
      x.fillStyle = Math.random() < (lit ? 0.75 : 0.08) ? "#ffd98a" : "#101010";
      x.fillRect(col * 8 + 2, row * 8 + 2, 4, 5);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.y = height / 6; // same window size on every building
  return t;
}

function block(buildings, offset, label) {
  const group = new THREE.Group();
  const span = Math.max(3, Math.ceil(Math.sqrt(buildings.length))) * CELL + CELL;
  const ground = new THREE.Mesh(new THREE.BoxGeometry(span, 0.4, span), new THREE.MeshLambertMaterial({ color: "#232b55" }));
  ground.position.y = -0.2;
  group.add(ground);
  for (const b of buildings) {
    const side = new THREE.MeshLambertMaterial({ color: b.colour, emissive: "#ffffff", emissiveMap: windowsTexture(b.lit, b.height) });
    const roof = new THREE.MeshLambertMaterial({ color: b.colour });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, b.height, 2), [side, side, roof, roof, side, side]);
    mesh.position.set(b.x * CELL, b.height / 2, b.z * CELL);
    mesh.userData = b;
    group.add(mesh);
  }
  const c = document.createElement("canvas");
  c.width = 512; c.height = 96;
  const x = c.getContext("2d");
  x.fillStyle = "#fff"; x.font = "bold 56px system-ui"; x.textAlign = "center"; x.fillText(label, 256, 66, 500);
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  sign.scale.set(16, 3, 1);
  sign.position.set(0, Math.max(...buildings.map((b) => b.height)) + 2.5, 0);
  sign.scale.multiplyScalar(Math.min(1, span / 16));
  group.add(sign);
  group.position.x = offset;
  return { group, span };
}

async function load(user) {
  const res = await fetch(`https://api.github.com/users/${user}/repos?per_page=100&type=owner&sort=pushed`, { signal: AbortSignal.timeout(15000) });
  if (res.status === 404) throw new Error(`No GitHub user called ${user}.`);
  if (res.status === 403 || res.status === 429) throw new Error("GitHub's hourly limit for visitors is used up. Try again later.");
  if (!res.ok) throw new Error(`GitHub answered ${res.status}.`);
  const buildings = plan(await res.json());
  if (!buildings.length) throw new Error(`${user} has no public repositories of their own yet.`);
  return buildings;
}

function card(...lines) {
  const div = document.createElement("div");
  div.className = "card";
  div.style.whiteSpace = "pre-line";
  div.textContent = lines.join("\n");
  return div;
}

async function build() {
  const users = [$("u").value, $("vs").value].map((s) => s.trim()).filter(Boolean);
  if (!users.every((u) => NAME.test(u))) return $("info").replaceChildren(card("That is not a valid GitHub username."));
  $("info").replaceChildren(card("Building…"));
  try {
    const cities = await Promise.all(users.map(load));
    scene.remove(town);
    town.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { m?.map?.dispose(); m?.emissiveMap?.dispose(); m?.dispose(); }); });
    town = new THREE.Group();
    const blocks = cities.map((b, i) => block(b, 0, users[i]));
    if (blocks.length === 2) {
      blocks[0].group.position.x = -blocks[0].span / 2 - 2;
      blocks[1].group.position.x = blocks[1].span / 2 + 2;
    }
    blocks.forEach((b) => town.add(b.group));
    scene.add(town);
    const width = blocks.reduce((n, b) => n + b.span, 0);
    const tall = Math.max(...cities.flat().map((b) => b.height));
    // stand far enough back that the whole city and its name fit, on wide and tall screens
    const radius = Math.hypot(width / 2, (tall + 6) / 2);
    const distance = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) / Math.min(1, camera.aspect * 1.15);
    controls.target.set(0, (tall + 2) / 2, 0);
    camera.position.set(0.5, 0.45, 0.75).normalize().multiplyScalar(distance).add(controls.target);
    $("info").replaceChildren(...cities.map((b, i) => {
      const s = stats(b);
      return card(users[i], `${s.repos} buildings · ${s.stars} stars`, `${s.active} lit · tallest: ${s.tallest}`);
    }));
    const legend = card();
    for (const [lang, colour] of new Map(cities.flat().map((b) => [b.repo.language || "Other", b.colour]))) {
      const dot = document.createElement("i");
      dot.style.background = colour;
      legend.append(dot, lang);
    }
    $("info").append(legend);
    history.replaceState(null, "", "?" + new URLSearchParams({ u: users[0], ...(users[1] && { vs: users[1] }) }));
  } catch (e) {
    $("info").replaceChildren(card(e.message));
  }
}

const ray = new THREE.Raycaster();
function pick(event) {
  ray.setFromCamera(new THREE.Vector2((event.clientX / innerWidth) * 2 - 1, -(event.clientY / innerHeight) * 2 + 1), camera);
  return ray.intersectObjects(town.children, true).find((h) => h.object.userData.repo)?.object.userData;
}
renderer.domElement.addEventListener("pointermove", (e) => {
  const b = pick(e), tip = $("tip");
  tip.style.display = b ? "block" : "none";
  if (!b) return;
  tip.textContent = `${b.repo.name}\n${b.repo.language || "Other"} · ${b.repo.stargazers_count} stars\nClick to open`;
  tip.style.left = Math.min(e.clientX + 14, innerWidth - 180) + "px";
  tip.style.top = e.clientY + 14 + "px";
});
let down = [0, 0];
renderer.domElement.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]));
renderer.domElement.addEventListener("pointerup", (e) => {
  if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; // that was a drag
  const b = pick(e);
  if (b) window.open(b.repo.html_url, "_blank", "noopener");
});

$("form").addEventListener("submit", (e) => { e.preventDefault(); build(); });
$("save").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = renderer.domElement.toDataURL("image/png");
  a.download = `code-city-${$("u").value || "picture"}.png`;
  a.click();
});
$("share").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(location.href); $("share").textContent = "Copied"; }
  catch { $("share").textContent = "Copy it from the address bar"; }
  setTimeout(() => ($("share").textContent = "Copy link"), 2000);
});

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();
camera.position.set(20, 20, 30);
renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });

const params = new URLSearchParams(location.search);
if (params.get("u")) {
  $("u").value = params.get("u");
  $("vs").value = params.get("vs") || "";
  build();
}
