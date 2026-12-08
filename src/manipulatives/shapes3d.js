import { SHAPE_LIB, shapeName } from "../generators/shapes3d.js";
import { esc } from "../generators/utils.js";
import { sfx } from "../audio/sfx.js";
import { textFor } from "../state/store.js";

let threeStates = [];
let threeLoopId = 0;

const SHAPE_COLOR = {
  cylinder: 0x88cb9d,
  cube: 0xf2b880,
  cuboid: 0xe0a468,
  cone: 0xd94e4e,
  sphere: 0x9bb7d4,
  pyramid: 0xc5b3e6
};

export function dispose3D() {
  if (threeLoopId) cancelAnimationFrame(threeLoopId);
  threeLoopId = 0;
  threeStates.forEach(st => {
    window.removeEventListener("resize", st.onResize);
    st.mesh.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach(m => m.dispose());
      }
    });
    st.renderer.dispose();
    if (st.renderer.forceContextLoss) st.renderer.forceContextLoss();
    st.canvas.remove();
  });
  threeStates = [];
}

function startThreeLoop() {
  if (threeLoopId || !threeStates.length) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const frame = () => {
    if (!threeStates.length) {
      threeLoopId = 0;
      return;
    }
    threeLoopId = requestAnimationFrame(frame);
    threeStates.forEach(st => {
      if (!st.dragging && !reduced) st.mesh.rotation.y += st.spin;
      st.renderer.render(st.scene, st.camera);
    });
  };
  threeLoopId = requestAnimationFrame(frame);
}

function shapeGeometry(key) {
  switch (key) {
    case "cylinder": return new THREE.CylinderGeometry(1, 1, 1.9, 40);
    case "cube": return new THREE.BoxGeometry(1.7, 1.7, 1.7);
    case "cuboid": return new THREE.BoxGeometry(2.3, 1.2, 1.3);
    case "cone": return new THREE.ConeGeometry(1.15, 2.1, 40);
    case "sphere": return new THREE.SphereGeometry(1.25, 32, 24);
    case "pyramid": return new THREE.ConeGeometry(1.4, 2, 4);
    default: return new THREE.BoxGeometry(1.5, 1.5, 1.5);
  }
}

export function shapeSvgFallback(key) {
  const s = 'stroke="#3f7a36" stroke-width="2"';
  const a = "#cfeeda", b = "#a9dcb9", c = "#88cb9d";
  let inner = "";
  if (key === "cylinder") {
    inner = `<path d="M45 55 L45 145 A55 18 0 0 0 155 145 L155 55 Z" fill="${b}" ${s}/><ellipse cx="100" cy="55" rx="55" ry="18" fill="${a}" ${s}/>`;
  } else if (key === "cube") {
    inner = `<polygon points="62,72 118,48 158,70 102,94" fill="${a}" ${s}/><polygon points="62,72 102,94 102,152 62,130" fill="${c}" ${s}/><polygon points="102,94 158,70 158,128 102,152" fill="${b}" ${s}/>`;
  } else if (key === "cuboid") {
    inner = `<polygon points="34,84 118,52 172,74 88,106" fill="${a}" ${s}/><polygon points="34,84 88,106 88,150 34,128" fill="${c}" ${s}/><polygon points="88,106 172,74 172,118 88,150" fill="${b}" ${s}/>`;
  } else if (key === "cone") {
    inner = `<path d="M100 40 L155 145 A55 18 0 0 1 45 145 Z" fill="${b}" ${s}/><path d="M45 145 A55 18 0 0 1 155 145" fill="none" stroke="#3f7a36" stroke-dasharray="5 4"/>`;
  } else if (key === "sphere") {
    inner = `<circle cx="100" cy="100" r="56" fill="${c}" ${s}/><ellipse cx="80" cy="77" rx="20" ry="13" fill="${a}" opacity=".75"/>`;
  } else {
    inner = `<polygon points="100,40 42,145 100,168" fill="${c}" ${s}/><polygon points="100,40 158,145 100,168" fill="${b}" ${s}/><path d="M42 145 L100 126 L158 145 M100 40 L100 126" fill="none" stroke="#3f7a36" stroke-width="1.4" stroke-dasharray="5 4"/>`;
  }
  return `<svg class="shape-svg" viewBox="0 0 200 200" role="img" aria-label="${esc(shapeName(key))}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
}

function uniqueVertices(geometry, key) {
  if (key === "cone") return [new THREE.Vector3(0, 1.05, 0)];
  if (!["cube", "cuboid", "pyramid"].includes(key)) return [];
  const pos = geometry.attributes.position;
  const seen = new Map();
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i);
    const id = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
    if (!seen.has(id)) seen.set(id, v);
  }
  return [...seen.values()];
}

function makeShapeViewer(host, key, { small = false, countType = null, onMarkChange = null } = {}) {
  const fallback = () => {
    host.innerHTML = shapeSvgFallback(key);
    return null;
  };
  if (typeof THREE === "undefined") return fallback();

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return fallback();
  }

  const width = host.clientWidth || 280;
  const height = host.clientHeight || 220;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  const canvas = renderer.domElement;
  canvas.style.cssText = "display:block;cursor:grab;touch-action:none";
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", textFor(`${SHAPE_LIB[key].zh}。拖動旋轉，點按上色計數。`, `${SHAPE_LIB[key].en}. Drag to spin, tap to count.`));
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
  camera.position.set(0, 0.7, small ? 5.5 : 5.4);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6e4e5, 0.95));
  const light = new THREE.DirectionalLight(0xffffff, 0.8);
  light.position.set(4, 6, 5);
  scene.add(light);

  const geometry = shapeGeometry(key);
  const poly = ["cube", "cuboid", "pyramid"].includes(key);
  const material = new THREE.MeshStandardMaterial({
    color: SHAPE_COLOR[key],
    roughness: 0.6,
    metalness: 0.04,
    flatShading: poly
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -0.14;
  if (key === "pyramid") mesh.rotation.y = Math.PI / 4;

  const tapTargets = [];
  const marked = new Set();

  if (poly) {
    mesh.add(new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry, 15),
      new THREE.LineBasicMaterial({ color: 0x3f7a36 })
    ));
  }

  // Add interactive tap-to-count hit targets for vertices or straight edges
  if (!small && countType === "vertices") {
    uniqueVertices(geometry, key).forEach((pt, idx) => {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 12),
        new THREE.MeshStandardMaterial({ color: 0x3f7a36 })
      );
      dot.position.copy(pt);
      dot.userData.markId = `v_${idx}`;
      mesh.add(dot);
      tapTargets.push(dot);
    });
  } else if (!small && countType === "edges" && poly) {
    const edgesGeo = new THREE.EdgesGeometry(geometry, 15);
    const pos = edgesGeo.attributes.position;
    for (let i = 0; i < pos.count; i += 2) {
      const a = new THREE.Vector3().fromBufferAttribute(pos, i);
      const b = new THREE.Vector3().fromBufferAttribute(pos, i + 1);
      const len = a.distanceTo(b);
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, len, 8),
        new THREE.MeshStandardMaterial({ color: 0x3f7a36 })
      );
      cyl.position.copy(a).add(b).multiplyScalar(0.5);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      cyl.userData.markId = `e_${i / 2}`;
      mesh.add(cyl);
      tapTargets.push(cyl);
    }
    edgesGeo.dispose();
  }

  scene.add(mesh);

  const st = {
    renderer, canvas, scene, camera, mesh,
    dragging: false, spin: small ? 0.007 : 0.004, onResize: null
  };

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let startX = 0, startY = 0, lastX = 0, lastY = 0, moved = false;

  const notifyMarks = () => {
    if (onMarkChange) onMarkChange(marked.size);
  };

  const handleTap = (clientX, clientY) => {
    if (small || !countType) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    if (tapTargets.length > 0) {
      const hits = raycaster.intersectObjects(tapTargets, false);
      if (!hits.length) return;
      const obj = hits[0].object;
      const id = obj.userData.markId;
      if (marked.has(id)) {
        marked.delete(id);
        obj.material.color.setHex(0x3f7a36);
        sfx.pickup();
      } else {
        marked.add(id);
        obj.material.color.setHex(0xf59e0b);
        sfx.countTick(marked.size);
      }
      notifyMarks();
      return;
    }

    // Flat or curved face counting via surface normal bucket
    const hits = raycaster.intersectObject(mesh, false);
    if (!hits.length) return;
    const hit = hits[0];
    const n = hit.face.normal;
    let bucketId = null;

    if (countType === "flat") {
      if (key === "sphere") return;
      if (key === "cylinder" || key === "cone") {
        if (Math.abs(n.y) < 0.85) return; // curved side, not flat
        bucketId = n.y > 0 ? "top" : "bottom";
      } else {
        bucketId = `${Math.round(n.x * 2)}_${Math.round(n.y * 2)}_${Math.round(n.z * 2)}`;
      }
    } else if (countType === "curved") {
      if (poly) return;
      if ((key === "cylinder" || key === "cone") && Math.abs(n.y) >= 0.85) return;
      bucketId = "curved_surface";
    }

    if (!bucketId || marked.has(bucketId)) return;
    marked.add(bucketId);

    // Stamp a golden pin on the tapped face so child sees it was counted
    const localPoint = mesh.worldToLocal(hit.point.clone());
    const pin = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b })
    );
    pin.position.copy(localPoint);
    pin.userData.isFacePin = true;
    mesh.add(pin);
    sfx.countTick(marked.size);
    notifyMarks();
  };

  canvas.addEventListener("pointerdown", e => {
    st.dragging = true;
    moved = false;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
    canvas.style.cursor = "grabbing";
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });

  canvas.addEventListener("pointermove", e => {
    if (!st.dragging) return;
    if (Math.hypot(e.clientX - startX, e.clientY - startY) > 6) moved = true;
    mesh.rotation.y += (e.clientX - lastX) * 0.013;
    mesh.rotation.x += (e.clientY - lastY) * 0.013;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  const stop = e => {
    if (!st.dragging) return;
    st.dragging = false;
    canvas.style.cursor = "grab";
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
    if (!moved) handleTap(e.clientX, e.clientY);
  };
  canvas.addEventListener("pointerup", stop);
  canvas.addEventListener("pointercancel", stop);

  canvas.addEventListener("keydown", e => {
    const dir = { ArrowLeft: [0, -0.15], ArrowRight: [0, 0.15], ArrowUp: [-0.15, 0], ArrowDown: [0.15, 0] }[e.key];
    if (!dir) return;
    e.preventDefault();
    mesh.rotation.x += dir[0];
    mesh.rotation.y += dir[1];
  });

  st.onResize = () => {
    const w = host.clientWidth || width;
    const h = host.clientHeight || height;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  window.addEventListener("resize", st.onResize);
  threeStates.push(st);

  return {
    resetMarks() {
      marked.clear();
      tapTargets.forEach(t => t.material.color.setHex(0x3f7a36));
      mesh.children.filter(c => c.userData.isFacePin).forEach(pin => {
        mesh.remove(pin);
        pin.geometry.dispose();
        pin.material.dispose();
      });
      notifyMarks();
    }
  };
}

export function render3DToy(q, container) {
  dispose3D();
  container.replaceChildren();
  const stage = document.createElement("div");
  stage.className = "three-stage";

  if (q.helperType === "threejs-gallery") {
    const grid = document.createElement("div");
    grid.className = "three-gallery";
    stage.appendChild(grid);
    container.appendChild(stage);

    const tiles = [];
    q.galleryKeys.forEach(key => {
      const tile = document.createElement("div");
      tile.className = "three-tile";
      const box = document.createElement("div");
      box.className = "three-tile-box";
      const label = document.createElement("div");
      label.className = "three-tile-label";
      label.textContent = textFor(SHAPE_LIB[key].zh, SHAPE_LIB[key].en).replace("\n", " · ");
      tile.append(box, label);
      grid.appendChild(tile);
      tiles.push({ key, box });
    });
    tiles.forEach(t => makeShapeViewer(t.box, t.key, { small: true }));
    startThreeLoop();
    return;
  }

  const host = document.createElement("div");
  host.className = "three-single";
  stage.appendChild(host);

  const hud = document.createElement("div");
  hud.className = "three-hud";
  const tally = document.createElement("span");
  tally.className = "tally-pill";
  tally.textContent = q.countType
    ? textFor("點按立體標記計數：0", "Tap solid to mark & count: 0").replace("\n", " · ")
    : textFor(SHAPE_LIB[q.shapeKey].zh, SHAPE_LIB[q.shapeKey].en).replace("\n", " · ");
  hud.appendChild(tally);

  stage.appendChild(hud);
  container.appendChild(stage);

  const controller = makeShapeViewer(host, q.shapeKey, {
    countType: q.countType || null,
    onMarkChange: count => {
      tally.textContent = textFor(`已標記計數：${count}`, `Marked count: ${count}`).replace("\n", " · ");
    }
  });

  if (q.countType && controller) {
    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "toy-btn";
    resetBtn.textContent = textFor("↺ 清除標記", "↺ Clear marks").replace("\n", " ");
    resetBtn.onclick = () => controller.resetMarks();
    hud.appendChild(resetBtn);
  }

  startThreeLoop();
}
