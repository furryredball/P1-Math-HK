import { sfx } from "../audio/sfx.js";
import { textFor } from "../state/store.js";
import { makeDraggable } from "./drag.js";

export function renderP2BlocksToy(q, container, { onAction }) {
  const state = q._toyState || (q._toyState = {
    tens: q.at,
    ones: q.ao,
    unbundledCount: 0,
    removedOnes: 0,
    removedTens: 0
  });

  render();

  function render() {
    container.replaceChildren();
    const wrap = document.createElement("div");
    wrap.className = "b10-workspace";

    const cols = document.createElement("div");
    cols.className = "b10-columns";

    const tensCol = document.createElement("div");
    tensCol.className = "b10-col";
    tensCol.dataset.spot = "tens-col";

    const onesCol = document.createElement("div");
    onesCol.className = "b10-col drop-zone";
    onesCol.dataset.spot = "ones-col";

    const tray = document.createElement("div");
    tray.className = "b10-takeaway drop-zone";
    tray.dataset.spot = "takeaway-tray";

    const unbundleTen = () => {
      if (state.tens <= 0 || state.unbundledCount >= 1) return;
      state.tens--;
      state.ones += 10;
      state.unbundledCount++;
      sfx.unbundle();
      if (onAction) onAction("unbundled");
      render();
    };

    const removeOneCube = () => {
      if (state.ones <= 0 || state.removedOnes >= q.bo) return;
      state.ones--;
      state.removedOnes++;
      sfx.countTick(state.removedOnes);
      render();
    };

    const removeTenRod = () => {
      if (state.tens <= 0 || state.removedTens >= q.bt) return;
      state.tens--;
      state.removedTens++;
      sfx.countTick(state.removedTens);
      render();
    };

    const tensTitle = document.createElement("div");
    tensTitle.className = "b10-col-title";
    tensTitle.textContent = textFor(`十位 Tens（${state.tens} 條）`, `Tens (${state.tens} rods)`).replace("\n", " ");

    const rodsWrap = document.createElement("div");
    rodsWrap.className = "b10-rods";

    for (let i = 0; i < state.tens; i++) {
      const rod = document.createElement("button");
      rod.type = "button";
      rod.className = "b10-rod";
      rod.innerHTML = "<i></i>".repeat(10);
      rod.setAttribute("aria-label", textFor("十棒：拖去個位拆十，或拖去拎走盤", "Ten rod: drag to ones to unbundle or to take-away tray"));
      makeDraggable(rod, {
        getDropZones: () => (state.unbundledCount === 0 ? [onesCol] : [tray]),
        onDrop: zone => {
          if (zone === onesCol) unbundleTen();
          else removeTenRod();
        },
        onTap: () => {
          if (state.unbundledCount === 0) unbundleTen();
          else removeTenRod();
        }
      });
      rodsWrap.appendChild(rod);
    }

    tensCol.append(tensTitle, rodsWrap);

    const onesTitle = document.createElement("div");
    onesTitle.className = "b10-col-title";
    onesTitle.textContent = textFor(`個位 Ones（${state.ones} 粒）`, `Ones (${state.ones} cubes)`).replace("\n", " ");

    const onesWrap = document.createElement("div");
    onesWrap.className = "b10-ones";

    for (let i = 0; i < state.ones; i++) {
      const cube = document.createElement("button");
      cube.type = "button";
      cube.className = "b10-cube" + (state.unbundledCount > 0 && i >= q.ao ? " unbundled" : "");
      cube.setAttribute("aria-label", textFor("個位方塊：拖去拎走盤", "One cube: drag to take-away tray"));
      makeDraggable(cube, {
        getDropZones: () => [tray],
        onDrop: removeOneCube,
        onTap: removeOneCube
      });
      onesWrap.appendChild(cube);
    }

    onesCol.append(onesTitle, onesWrap);
    cols.append(tensCol, onesCol);

    tray.innerHTML = `
      <div class="b10-takeaway-label">
        ${textFor(
          `拎走盤（目標減 ${q.b}）：已拎走 ${state.removedTens}/${q.bt} 條十 · ${state.removedOnes}/${q.bo} 粒一`,
          `Take-away tray (minus ${q.b}): ${state.removedTens}/${q.bt} tens · ${state.removedOnes}/${q.bo} ones`
        ).replace("\n", " · ")}
      </div>`;

    const quickRow = document.createElement("div");
    quickRow.className = "toy-action-row";
    if (state.unbundledCount === 0) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "toy-btn primary";
      btn.id = "btnUnbundleTen";
      btn.textContent = textFor("⚡ 拆一條十棒成 10 粒一", "⚡ Unbundle 1 ten into 10 ones").replace("\n", " · ");
      btn.onclick = unbundleTen;
      quickRow.appendChild(btn);
    } else if (state.removedOnes < q.bo || state.removedTens < q.bt) {
      if (state.removedOnes < q.bo) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "toy-btn";
        btn.textContent = textFor(`拎走 1 粒一（${state.removedOnes}/${q.bo}）`, `Remove 1 one (${state.removedOnes}/${q.bo})`).replace("\n", " ");
        btn.onclick = removeOneCube;
        quickRow.appendChild(btn);
      }
      if (state.removedTens < q.bt) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "toy-btn";
        btn.textContent = textFor(`拎走 1 條十（${state.removedTens}/${q.bt}）`, `Remove 1 ten (${state.removedTens}/${q.bt})`).replace("\n", " ");
        btn.onclick = removeTenRod;
        quickRow.appendChild(btn);
      }
    }

    wrap.append(cols, tray, quickRow);
    container.appendChild(wrap);
  }
}
