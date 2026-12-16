import { sfx } from "../audio/sfx.js";
import { resetMascotEyes, trackMascotEyes } from "../ui/mascot.js";

/**
 * Apple Fluid Interfaces helpers:
 * - Exponential momentum projection (WWDC 2018 Designing Fluid Interfaces)
 * - Progressive rubber-banding at soft bounds
 * - Interruptible 2D spring return from live presentation position + release velocity
 */
function project(velocityPxPerSec, decelerationRate = 0.992) {
  return (velocityPxPerSec / 1000) * decelerationRate / (1 - decelerationRate);
}

function rubberband(offset, limit = 260, constant = 0.55) {
  if (Math.abs(offset) <= limit) return offset;
  const sign = Math.sign(offset);
  const overshoot = Math.abs(offset) - limit;
  const damped = (overshoot * limit * constant) / (limit + constant * overshoot);
  return sign * (limit + damped);
}

/**
 * Attaches fluid 1:1 pointer drag with momentum-projected snap detection,
 * rubber-band boundary resistance, interruptible spring return, and tap fallback.
 */
export function makeDraggable(el, { getDropZones, onDrop, onTap }) {
  el.classList.add("drag-token");

  let startX = 0;
  let startY = 0;
  let curX = 0;
  let curY = 0;
  let moved = false;
  let activeZone = null;
  let springFrame = 0;
  let history = [];

  const stopSpring = () => {
    if (springFrame) {
      cancelAnimationFrame(springFrame);
      springFrame = 0;
    }
  };

  const findZone = (x, y) => {
    const zones = getDropZones();
    for (const z of zones) {
      const r = z.getBoundingClientRect();
      const pad = 28;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) {
        return z;
      }
    }
    return null;
  };

  const computeVelocity = () => {
    const now = performance.now();
    const recent = history.filter(p => now - p.t <= 90);
    if (recent.length < 2) return { vx: 0, vy: 0 };
    const first = recent[0];
    const last = recent[recent.length - 1];
    const dt = Math.max(8, last.t - first.t) / 1000;
    return {
      vx: (last.x - first.x) / dt,
      vy: (last.y - first.y) / dt
    };
  };

  // Critically damped 2D spring (damping ~0.92, response ~0.32s) starting from live position & velocity
  const springBack = (vx, vy) => {
    stopSpring();
    const omega = (2 * Math.PI) / 0.32;
    const zeta = 0.92;
    let lastT = performance.now();

    const step = now => {
      const dt = Math.min(0.032, (now - lastT) / 1000);
      lastT = now;

      const ax = -omega * omega * curX - 2 * zeta * omega * vx;
      const ay = -omega * omega * curY - 2 * zeta * omega * vy;
      vx += ax * dt;
      vy += ay * dt;
      curX += vx * dt;
      curY += vy * dt;

      if (Math.hypot(curX, curY) < 0.6 && Math.hypot(vx, vy) < 8) {
        curX = 0;
        curY = 0;
        el.style.transform = "";
        springFrame = 0;
        return;
      }
      el.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0)`;
      springFrame = requestAnimationFrame(step);
    };
    springFrame = requestAnimationFrame(step);
  };

  el.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    event.preventDefault();
    stopSpring(); // Interruptible mid-flight grab!
    startX = event.clientX - curX;
    startY = event.clientY - curY;
    moved = false;
    history = [{ x: event.clientX, y: event.clientY, t: performance.now() }];
    el.setPointerCapture(event.pointerId);
    sfx.pickup();
  });

  el.addEventListener("pointermove", event => {
    if (!el.hasPointerCapture(event.pointerId)) return;
    const rawX = event.clientX - startX;
    const rawY = event.clientY - startY;

    if (!moved && Math.hypot(rawX - curX, rawY - curY) > 7) {
      moved = true;
      el.classList.add("dragging");
    }
    if (!moved) return;

    curX = rubberband(rawX, 260, 0.55);
    curY = rubberband(rawY, 220, 0.55);
    el.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) scale(1.1)`;

    const now = performance.now();
    history.push({ x: event.clientX, y: event.clientY, t: now });
    if (history.length > 6) history.shift();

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
    resetMascotEyes();

    if (activeZone) activeZone.classList.remove("drop-hover");

    if (!moved) {
      curX = 0;
      curY = 0;
      el.style.transform = "";
      if (onTap) onTap();
      return;
    }

    const { vx, vy } = computeVelocity();
    // Momentum projection: a gentle flick toward a drop zone lands cleanly in it!
    const projectedX = event.clientX + project(vx, 0.992);
    const projectedY = event.clientY + project(vy, 0.992);

    const zone = activeZone
      || findZone(event.clientX, event.clientY)
      || findZone(projectedX, projectedY);
    activeZone = null;

    if (zone && onDrop) {
      curX = 0;
      curY = 0;
      el.style.transform = "";
      onDrop(zone);
    } else {
      springBack(vx, vy);
    }
  };

  el.addEventListener("pointerup", finish);
  el.addEventListener("pointercancel", finish);
}
