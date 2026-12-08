import { sfx } from "../audio/sfx.js";
import { textFor } from "../state/store.js";

export function renderBarModelToy(q, container) {
  const state = q._toyState || (q._toyState = {
    mingPct: 55,
    busStep: 0, // 0=start, 1=after off, 2=after on
    boughtA: false,
    boughtB: false
  });

  render();

  function render() {
    container.replaceChildren();
    const wrap = document.createElement("div");
    wrap.className = "story-stage";
    wrap.dataset.spot = "bar-stage";

    if (q.kind === "comparison") {
      const wahPct = Math.round((q.a / (q.a + q.diff)) * 88);
      wrap.innerHTML = `
        <div class="bar-row">
          <div class="bar-name">${textFor("小華", "Wah").replace("\n", " ")}</div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${wahPct}%;background:var(--primary-green)">${q.a}</div>
          </div>
        </div>
        <div class="bar-row" data-spot="bar-ming">
          <div class="bar-name">${textFor("小明", "Ming").replace("\n", " ")}</div>
          <div class="bar-track">
            <div class="bar-fill" id="mingBarFill" style="width:${state.mingPct}%;background:var(--sky)">
              ${state.mingPct > wahPct ? `${q.a} + ${q.diff} = ?` : "?"}
            </div>
          </div>
        </div>`;

      const slider = document.createElement("input");
      slider.type = "range";
      slider.min = "25";
      slider.max = "95";
      slider.value = String(state.mingPct);
      slider.setAttribute("aria-label", textFor("拖動調整小明條形長度", "Slide to adjust Ming's bar length"));
      slider.oninput = () => {
        state.mingPct = Number(slider.value);
        const fill = wrap.querySelector("#mingBarFill");
        if (fill) {
          fill.style.width = `${state.mingPct}%`;
          fill.textContent = state.mingPct > wahPct ? `${q.a} + ${q.diff} = ?` : "?";
        }
      };
      wrap.appendChild(slider);
    } else if (q.kind === "bus") {
      const count = state.busStep === 0 ? q.start : state.busStep === 1 ? q.start - q.off : q.start - q.off + q.on;
      const pct = Math.min(95, Math.max(20, Math.round((count / (q.start + q.on)) * 95)));
      wrap.innerHTML = `
        <div class="bar-row">
          <div class="bar-name">🚇 MTR</div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${pct}%;background:var(--primary-green)">
              ${state.busStep === 0 ? `${q.start} 人` : state.busStep === 1 ? `${q.start} − ${q.off} = ${q.start - q.off}` : `(${q.start} − ${q.off}) + ${q.on} = ?`}
            </div>
          </div>
        </div>`;

      const actions = document.createElement("div");
      actions.className = "toy-action-row";

      const btnOff = document.createElement("button");
      btnOff.type = "button";
      btnOff.className = "toy-btn" + (state.busStep === 0 ? " primary" : "");
      btnOff.textContent = textFor(`① ${q.off} 人落車 (−${q.off})`, `① ${q.off} get off (−${q.off})`).replace("\n", " ");
      btnOff.onclick = () => {
        state.busStep = 1;
        sfx.drop();
        render();
      };

      const btnOn = document.createElement("button");
      btnOn.type = "button";
      btnOn.className = "toy-btn" + (state.busStep === 1 ? " primary" : "");
      btnOn.disabled = state.busStep < 1;
      btnOn.textContent = textFor(`② ${q.on} 人上車 (+${q.on})`, `② ${q.on} get on (+${q.on})`).replace("\n", " ");
      btnOn.onclick = () => {
        state.busStep = 2;
        sfx.snap10();
        render();
      };

      actions.append(btnOff, btnOn);
      wrap.appendChild(actions);
    } else {
      // HKD $50 change
      const spent = (state.boughtA ? q.a : 0) + (state.boughtB ? q.b : 0);
      const spentPct = Math.round((spent / 50) * 100);
      wrap.innerHTML = `
        <div class="hkd-bills">
          ${[10, 20, 30, 40, 50].map(v => `<span class="hkd-note ${spent >= v ? "spent" : ""}">HK$10</span>`).join("")}
        </div>
        <div class="bar-row">
          <div class="bar-name">$50</div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${Math.max(18, spentPct)}%;background:var(--redball-color)">
              ${textFor(`已付 $${spent}`, `Spent $${spent}`).replace("\n", " ")}
            </div>
          </div>
        </div>`;

      const actions = document.createElement("div");
      actions.className = "toy-action-row";

      const btnA = document.createElement("button");
      btnA.type = "button";
      btnA.className = "toy-btn" + (state.boughtA ? "" : " primary");
      btnA.textContent = textFor(`🧃 果汁 $${q.a}`, `🧃 Juice $${q.a}`).replace("\n", " ");
      btnA.onclick = () => {
        state.boughtA = !state.boughtA;
        sfx.drop();
        render();
      };

      const btnB = document.createElement("button");
      btnB.type = "button";
      btnB.className = "toy-btn" + (state.boughtB ? "" : " primary");
      btnB.textContent = textFor(`🍪 餅乾 $${q.b}`, `🍪 Biscuits $${q.b}`).replace("\n", " ");
      btnB.onclick = () => {
        state.boughtB = !state.boughtB;
        sfx.drop();
        render();
      };

      actions.append(btnA, btnB);
      wrap.appendChild(actions);
    }

    container.appendChild(wrap);
  }
}
