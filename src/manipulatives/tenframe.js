import { sfx } from "../audio/sfx.js";
import { textFor } from "../state/store.js";
import { makeDraggable } from "./drag.js";

export function renderTenFrameToy(q, container, { onAction, onEquationUpdate }) {
  const state = q._toyState || (q._toyState = initTenFrameState(q));
  render();

  function initTenFrameState(question) {
    if (question.kind === "make10") {
      return {
        frame1Green: question.a,
        frame1Coral: 0,
        frame2Coral: question.b,
        locked10: false
      };
    }
    if (question.kind === "break10") {
      return {
        remaining: question.a,
        removed: 0
      };
    }
    return {
      green: question.a,
      addedCoral: 0
    };
  }

  function render() {
    container.replaceChildren();
    const board = document.createElement("div");
    board.className = "tf-board";

    if (q.kind === "make10") {
      const row = document.createElement("div");
      row.className = "tf-frames-row";

      const f1 = document.createElement("div");
      f1.className = "tf-frame drop-zone" + (state.locked10 ? " locked-10" : "");
      f1.dataset.spot = "frame-1";
      if (state.locked10) {
        const badge = document.createElement("span");
        badge.className = "tf-badge-10";
        badge.textContent = "10 ✓";
        f1.appendChild(badge);
      }

      const f1Total = state.frame1Green + state.frame1Coral;
      for (let i = 0; i < 10; i++) {
        const slot = document.createElement("div");
        slot.className = "tf-slot";
        if (i < state.frame1Green) {
          slot.innerHTML = `<span class="tf-counter green"></span>`;
        } else if (i < f1Total) {
          slot.innerHTML = `<span class="tf-counter coral"></span>`;
        }
        f1.appendChild(slot);
      }

      const f2 = document.createElement("div");
      f2.className = "tf-frame";
      f2.dataset.spot = "frame-2";

      const moveOneToFrame1 = () => {
        if (state.frame1Green + state.frame1Coral >= 10 || state.frame2Coral <= 0) return;
        state.frame2Coral--;
        state.frame1Coral++;
        if (state.frame1Green + state.frame1Coral === 10) {
          state.locked10 = true;
          sfx.snap10();
          if (onEquationUpdate) onEquationUpdate(`10 + ${state.frame2Coral} =`);
          if (onAction) onAction("made_ten");
        } else {
          sfx.drop();
        }
        render();
      };

      for (let i = 0; i < 10; i++) {
        const slot = document.createElement("div");
        slot.className = "tf-slot";
        if (i < state.frame2Coral) {
          const dot = document.createElement("button");
          dot.type = "button";
          dot.className = "tf-counter coral";
          dot.setAttribute("aria-label", textFor("拖入第一個十格陣", "Move red dot to first ten-frame"));
          makeDraggable(dot, {
            getDropZones: () => [f1],
            onDrop: moveOneToFrame1,
            onTap: moveOneToFrame1
          });
          slot.appendChild(dot);
        }
        f2.appendChild(slot);
      }

      row.append(f1, f2);
      board.appendChild(row);

      if (!state.locked10) {
        const hint = document.createElement("div");
        hint.className = "toy-action-row";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "toy-btn";
        btn.textContent = textFor("👆 點或拖紅波湊成 10", "👆 Tap or drag red dots to make 10").replace("\n", " · ");
        btn.onclick = moveOneToFrame1;
        hint.appendChild(btn);
        board.appendChild(hint);
      }
    } else if (q.kind === "break10") {
      const row = document.createElement("div");
      row.className = "tf-frames-row";
      const tray = document.createElement("div");
      tray.className = "tf-tray drop-zone";
      tray.dataset.spot = "takeaway-tray";

      const removeOne = () => {
        if (state.removed >= q.b || state.remaining <= 0) return;
        state.remaining--;
        state.removed++;
        sfx.countTick(state.removed);
        render();
      };

      for (let f = 0; f < 2; f++) {
        const box = document.createElement("div");
        box.className = "tf-frame";
        for (let i = 0; i < 10; i++) {
          const idx = f * 10 + i;
          const slot = document.createElement("div");
          slot.className = "tf-slot";
          if (idx < state.remaining) {
            const dot = document.createElement("button");
            dot.type = "button";
            dot.className = "tf-counter green";
            dot.setAttribute("aria-label", textFor("拎走一粒", "Remove one dot"));
            makeDraggable(dot, {
              getDropZones: () => [tray],
              onDrop: removeOne,
              onTap: removeOne
            });
            slot.appendChild(dot);
          }
          box.appendChild(slot);
        }
        row.appendChild(box);
      }

      tray.innerHTML = `<span>${textFor(`拎走盤：${state.removed} / ${q.b}`, `Take-away tray: ${state.removed} / ${q.b}`).replace("\n", " · ")}</span>`;
      for (let i = 0; i < state.removed; i++) {
        const d = document.createElement("span");
        d.className = "tf-counter coral";
        d.style.width = "24px";
        d.style.height = "24px";
        tray.appendChild(d);
      }

      board.append(row, tray);
    } else {
      // Missing addend
      const row = document.createElement("div");
      row.className = "tf-frames-row";
      const totalNow = state.green + state.addedCoral;

      const addOne = () => {
        if (totalNow >= 20) return;
        state.addedCoral++;
        sfx.countTick(state.addedCoral);
        render();
      };

      const removeCoral = () => {
        if (state.addedCoral <= 0) return;
        state.addedCoral--;
        sfx.pickup();
        render();
      };

      for (let f = 0; f < 2; f++) {
        const box = document.createElement("div");
        box.className = "tf-frame drop-zone";
        for (let i = 0; i < 10; i++) {
          const idx = f * 10 + i;
          const slot = document.createElement("div");
          slot.className = "tf-slot";
          if (idx < state.green) {
            slot.innerHTML = `<span class="tf-counter green"></span>`;
          } else if (idx < totalNow) {
            const c = document.createElement("button");
            c.type = "button";
            c.className = "tf-counter coral";
            c.onclick = removeCoral;
            slot.appendChild(c);
          }
          box.appendChild(slot);
        }
        row.appendChild(box);
      }

      const actions = document.createElement("div");
      actions.className = "toy-action-row";
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "toy-btn primary";
      addBtn.textContent = textFor(`➕ 加一粒紅波（現共 ${totalNow} / 目標 ${q.total}）`, `➕ Add 1 red dot (now ${totalNow} / target ${q.total})`).replace("\n", " · ");
      addBtn.onclick = addOne;
      actions.appendChild(addBtn);

      board.append(row, actions);
    }

    container.appendChild(board);
  }
}
