import { sfx } from "../audio/sfx.js";
import { resetMascotEyes, trackMascotEyes } from "../ui/mascot.js";

/**
 * Attaches tactile pointer drag-and-drop with magnetic snap-zone detection
 * plus click/tap fallback so young kids can either drag or tap tokens.
 */
export function makeDraggable(el, { getDropZones, onDrop, onTap }) {
  el.classList.add("drag-token");
  let startX = 0;
  let startY = 0;
  let moved = false;
  let activeZone = null;

  const findZone = (x, y) => {
    const zones = getDropZones();
    for (const z of zones) {
      const r = z.getBoundingClientRect();
      const pad = 24;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) {
        return z;
      }
    }
    return null;
  };

  el.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    event.preventDefault();
    startX = event.clientX;
    startY = event.clientY;
    moved = false;
    el.setPointerCapture(event.pointerId);
    sfx.pickup();
  });

  el.addEventListener("pointermove", event => {
    if (!el.hasPointerCapture(event.pointerId)) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (!moved && Math.hypot(dx, dy) > 6) {
      moved = true;
      el.classList.add("dragging");
    }
    if (!moved) return;

    el.style.transform = `translate(${dx}px, ${dy}px) scale(1.12)`;
    trackMascotEyes(event.clientX, event.clientY);

    const hit = findZone(event.clientX, event.clientY);
    if (activeZone && activeZone !== hit) activeZone.classList.remove("drop-hover");
    activeZone = hit;
    if (activeZone) activeZone.classList.add("drop-hover");
  });

  const finish = event => {
    if (!el.hasPointerCapture(event.pointerId)) return;
    try { el.releasePointerCapture(event.pointerId); } catch {}
    el.classList.remove("dragging");
    el.style.transform = "";
    resetMascotEyes();

    if (activeZone) {
      activeZone.classList.remove("drop-hover");
    }
    if (!moved) {
      if (onTap) onTap();
      return;
    }
    const zone = activeZone || findZone(event.clientX, event.clientY);
    activeZone = null;
    if (zone && onDrop) {
      onDrop(zone);
    }
  };

  el.addEventListener("pointerup", finish);
  el.addEventListener("pointercancel", finish);
}
