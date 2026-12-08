import { sfx } from "../audio/sfx.js";
import { textFor } from "../state/store.js";

export function renderOlympiadToy(q, container, { onAction }) {
  const state = q._toyState || (q._toyState = {
    showFront: false,
    showBack: false,
    cutsDone: Array(q.cuts || 0).fill(false),
    yearsAdded: 0
  });

  render();

  function render() {
    container.replaceChildren();
    const wrap = document.createElement("div");
    wrap.className = "story-stage";

    if (q.kind === "queue") {
      const total = q.front + q.back - 1;
      const redIdx = q.front - 1;
      const line = document.createElement("div");
      line.className = "queue-line";
      line.dataset.spot = "queue-line";

      for (let i = 0; i < total; i++) {
        const kid = document.createElement("div");
        const inFront = state.showFront && i <= redIdx;
        const inBack = state.showBack && i >= redIdx;
        kid.className = "queue-kid"
          + (inFront && inBack ? " overlap-mark" : inFront ? " front-mark" : inBack ? " back-mark" : "");
        kid.textContent = i === redIdx ? "🔴" : "🙂";
        line.appendChild(kid);
      }

      const actions = document.createElement("div");
      actions.className = "toy-action-row";

      const btnF = document.createElement("button");
      btnF.type = "button";
      btnF.className = "toy-btn" + (state.showFront ? "" : " primary");
      btnF.textContent = textFor(`由前數 ${q.front} 個`, `Count ${q.front} from front`).replace("\n", " ");
      btnF.onclick = () => {
        state.showFront = !state.showFront;
        sfx.countTick(q.front);
        render();
      };

      const btnB = document.createElement("button");
      btnB.type = "button";
      btnB.className = "toy-btn" + (state.showBack ? "" : " primary");
      btnB.textContent = textFor(`由後數 ${q.back} 個`, `Count ${q.back} from back`).replace("\n", " ");
      btnB.onclick = () => {
        state.showBack = !state.showBack;
        if (state.showFront && state.showBack) sfx.snap10();
        else sfx.countTick(q.back);
        render();
      };

      actions.append(btnF, btnB);
      wrap.append(line, actions);
    } else if (q.kind === "sawing") {
      const track = document.createElement("div");
      track.className = "log-track";
      track.dataset.spot = "log-track";

      for (let i = 0; i < q.pieces; i++) {
        const seg = document.createElement("div");
        seg.className = "log-seg";
        seg.textContent = `#${i + 1}`;
        track.appendChild(seg);
        if (i < q.cuts) {
          const cutBtn = document.createElement("button");
          cutBtn.type = "button";
          cutBtn.className = "log-cut-btn" + (state.cutsDone[i] ? " cut" : "");
          cutBtn.textContent = state.cutsDone[i] ? "✓" : "🪚";
          cutBtn.setAttribute("aria-label", textFor(`鋸第 ${i + 1} 刀`, `Make cut ${i + 1}`));
          cutBtn.onclick = () => {
            state.cutsDone[i] = !state.cutsDone[i];
            const count = state.cutsDone.filter(Boolean).length;
            sfx.countTick(count || 1);
            if (count === q.cuts && onAction) onAction("all_cut");
            render();
          };
          track.appendChild(cutBtn);
        }
      }

      const count = state.cutsDone.filter(Boolean).length;
      const tally = document.createElement("div");
      tally.className = "three-hud";
      tally.innerHTML = `<span class="tally-pill">${textFor(`已鋸 ${count} 刀（每刀 ${q.minutes} 分鐘）`, `${count} cuts made (${q.minutes} min each)`).replace("\n", " · ")}</span>`;
      wrap.append(track, tally);
    } else {
      // Age difference
      const sisterNow = 6;
      const broNow = sisterNow + q.gap;
      const sisterPct = Math.min(92, (sisterNow + state.yearsAdded) * 4);
      const broPct = Math.min(98, (broNow + state.yearsAdded) * 4);

      wrap.innerHTML = `
        <div class="bar-row">
          <div class="bar-name">${textFor("哥哥", "Brother").replace("\n", " ")}</div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${broPct}%;background:var(--primary-green)">+${state.yearsAdded}</div>
          </div>
        </div>
        <div class="bar-row">
          <div class="bar-name">${textFor("妹妹", "Sister").replace("\n", " ")}</div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${sisterPct}%;background:var(--warm-grey)">+${state.yearsAdded}</div>
          </div>
        </div>`;

      const sliderWrap = document.createElement("div");
      sliderWrap.className = "age-slider-wrap";
      const label = document.createElement("div");
      label.style.textAlign = "center";
      label.style.fontWeight = "900";
      label.textContent = textFor(`時間快轉：+${state.yearsAdded} 年（目標 +${q.later} 年）`, `Time travel: +${state.yearsAdded} years (target +${q.later})`).replace("\n", " · ");

      const slider = document.createElement("input");
      slider.type = "range";
      slider.min = "0";
      slider.max = String(q.later);
      slider.value = String(state.yearsAdded);
      slider.oninput = () => {
        state.yearsAdded = Number(slider.value);
        sfx.pickup();
        render();
      };
      sliderWrap.append(label, slider);
      wrap.appendChild(sliderWrap);
    }

    container.appendChild(wrap);
  }
}
