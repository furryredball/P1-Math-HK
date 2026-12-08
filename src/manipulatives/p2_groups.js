import { sfx } from "../audio/sfx.js";
import { textFor } from "../state/store.js";
import { makeDraggable } from "./drag.js";

export function renderP2GroupsToy(q, container) {
  const state = q._toyState || (q._toyState = initState(q));
  render();

  function initState(question) {
    if (question.mode === "mul") return { filledBaskets: 0 };
    if (question.mode === "share") return { pool: question.total, plates: Array(question.d).fill(0) };
    return { pool: question.total, groups: 0 };
  }

  function render() {
    container.replaceChildren();
    const stage = document.createElement("div");
    stage.className = "groups-stage";
    stage.dataset.spot = "groups-stage";

    if (q.mode === "mul") {
      const row = document.createElement("div");
      row.className = "plates-row";

      for (let i = 0; i < q.groups; i++) {
        const filled = i < state.filledBaskets;
        const vessel = document.createElement("button");
        vessel.type = "button";
        vessel.className = "group-vessel" + (filled ? " filled" : "");
        const running = i === q.groups - 1 ? "?" : String((i + 1) * q.per);
        vessel.innerHTML = `
          <div class="vessel-items">${filled ? "🥟".repeat(q.per) : "＋"}</div>
          <div class="vessel-caption">${filled ? textFor(`累計 ${running}`, `Total ${running}`).replace("\n", " ") : textFor("點按加入", "Tap to fill").replace("\n", " ")}</div>`;
        vessel.onclick = () => {
          if (state.filledBaskets < q.groups) {
            state.filledBaskets++;
            sfx.countTick(state.filledBaskets);
            render();
          }
        };
        row.appendChild(vessel);
      }
      stage.appendChild(row);
    } else if (q.mode === "share") {
      const pool = document.createElement("div");
      pool.className = "cookie-pool";
      const plateEls = [];

      const dealOneToPlate = idx => {
        if (state.pool <= 0) return;
        state.pool--;
        state.plates[idx]++;
        sfx.drop();
        render();
      };

      const dealRound = () => {
        if (state.pool < q.d) return;
        state.pool -= q.d;
        for (let i = 0; i < q.d; i++) state.plates[i]++;
        sfx.countTick(state.plates[0]);
        render();
      };

      for (let i = 0; i < state.pool; i++) {
        const tok = document.createElement("button");
        tok.type = "button";
        tok.className = "emoji-token";
        tok.textContent = "🍪";
        makeDraggable(tok, {
          getDropZones: () => plateEls,
          onDrop: zone => dealOneToPlate(Number(zone.dataset.plate)),
          onTap: dealRound
        });
        pool.appendChild(tok);
      }
      if (state.pool === 0) {
        pool.textContent = textFor("✓ 全部分完！只數一隻碟有幾多塊！", "✓ All shared! Count cookies on ONE plate!").replace("\n", " · ");
      }

      const row = document.createElement("div");
      row.className = "plates-row";
      state.plates.forEach((cnt, idx) => {
        const p = document.createElement("div");
        p.className = "group-vessel plate drop-zone";
        p.dataset.plate = String(idx);
        p.innerHTML = `
          <div class="vessel-items">${cnt ? "🍪".repeat(cnt) : "—"}</div>
          <div class="vessel-caption">${textFor(`碟 ${idx + 1}（${cnt} 塊）`, `Plate ${idx + 1} (${cnt})`).replace("\n", " ")}</div>`;
        plateEls.push(p);
        row.appendChild(p);
      });

      const actions = document.createElement("div");
      actions.className = "toy-action-row";
      if (state.pool >= q.d) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "toy-btn primary";
        btn.textContent = textFor("🍪 每碟派一塊", "🍪 Deal 1 to each plate").replace("\n", " · ");
        btn.onclick = dealRound;
        actions.appendChild(btn);
      }
      stage.append(pool, row, actions);
    } else {
      // Grouping division
      const pool = document.createElement("div");
      pool.className = "cookie-pool";
      const makeGroup = () => {
        if (state.pool < q.d) return;
        state.pool -= q.d;
        state.groups++;
        sfx.countTick(state.groups);
        render();
      };

      pool.textContent = state.pool > 0
        ? "🍪".repeat(state.pool)
        : textFor("✓ 分組完成！數一數有幾多個圈！", "✓ All grouped! Count how many rings!").replace("\n", " · ");

      const row = document.createElement("div");
      row.className = "plates-row";
      for (let i = 0; i < state.groups; i++) {
        const box = document.createElement("div");
        box.className = "group-vessel filled";
        box.innerHTML = `
          <div class="vessel-items">${"🍪".repeat(q.d)}</div>
          <div class="vessel-caption">${textFor(`第 ${i + 1} 組`, `Group ${i + 1}`).replace("\n", " ")}</div>`;
        row.appendChild(box);
      }

      const actions = document.createElement("div");
      actions.className = "toy-action-row";
      if (state.pool >= q.d) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "toy-btn primary";
        btn.textContent = textFor(`⭕ 圈出 ${q.d} 塊成一組（剩 ${state.pool}）`, `⭕ Circle ${q.d} into 1 group (${state.pool} left)`).replace("\n", " · ");
        btn.onclick = makeGroup;
        actions.appendChild(btn);
      }
      stage.append(pool, row, actions);
    }

    container.appendChild(stage);
  }
}
