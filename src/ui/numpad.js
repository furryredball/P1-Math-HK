import { displayOption, store, textFor } from "../state/store.js";
import { sfx } from "../audio/sfx.js";

let activeKeyHandler = null;

export function detachInputKeys() {
  if (activeKeyHandler) {
    window.removeEventListener("keydown", activeKeyHandler);
    activeKeyHandler = null;
  }
}

export function renderNumpad(dock, { unitZh = "", unitEn = "", onSubmit, onValueChange }) {
  detachInputKeys();
  dock.replaceChildren();
  let buffer = "";

  const wrap = document.createElement("div");
  wrap.className = "numpad-wrap";

  const display = document.createElement("div");
  display.className = "numpad-display";

  const readout = document.createElement("div");
  readout.className = "numpad-readout";
  readout.id = "numpadReadout";
  readout.textContent = "?";

  const unit = document.createElement("span");
  unit.className = "numpad-unit";
  unit.textContent = unitZh || unitEn ? textFor(unitZh, unitEn).replace("\n", " ") : "";

  display.append(readout, unit);

  const grid = document.createElement("div");
  grid.className = "numpad-grid";

  const goBtn = document.createElement("button");
  goBtn.type = "button";
  goBtn.className = "num-key key-go";
  goBtn.textContent = store.langMode === "en" ? "Check ✓" : "確定 ✓";
  goBtn.disabled = true;

  const sync = () => {
    readout.textContent = buffer || "?";
    goBtn.disabled = !buffer;
    if (onValueChange) onValueChange(buffer);
  };

  const pushDigit = d => {
    if (buffer.length >= 3) return;
    sfx.pickup();
    buffer += d;
    sync();
  };

  const backspace = () => {
    if (!buffer) return;
    sfx.pickup();
    buffer = buffer.slice(0, -1);
    sync();
  };

  const submit = () => {
    if (!buffer) return;
    const val = parseInt(buffer, 10);
    const keep = onSubmit(val);
    if (keep === false) {
      buffer = "";
      sync();
    }
  };

  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].forEach(d => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "num-key";
    btn.textContent = d;
    btn.onclick = () => pushDigit(d);
    grid.appendChild(btn);
  });

  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "num-key key-del";
  delBtn.setAttribute("aria-label", "Backspace");
  delBtn.textContent = "⌫";
  delBtn.onclick = backspace;

  goBtn.onclick = submit;
  grid.append(delBtn, goBtn);

  wrap.append(display, grid);
  dock.appendChild(wrap);

  activeKeyHandler = event => {
    if (document.querySelector(".modal-overlay.active")) return;
    if (event.key >= "0" && event.key <= "9") {
      event.preventDefault();
      pushDigit(event.key);
    } else if (event.key === "Backspace") {
      event.preventDefault();
      backspace();
    } else if (event.key === "Enter" && buffer) {
      event.preventDefault();
      submit();
    }
  };
  window.addEventListener("keydown", activeKeyHandler);
}

export function renderChoiceDock(dock, { choices, wrongSet = new Set(), onPick }) {
  detachInputKeys();
  dock.replaceChildren();
  const grid = document.createElement("div");
  grid.className = "choice-dock";

  choices.forEach(item => {
    const isObj = typeof item === "object";
    const label = isObj ? textFor(item.zh, item.en).replace("\n", " ") : displayOption(item);
    const value = isObj ? item : item;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice-pill";
    const isWrong = !isObj && wrongSet.has(item);
    btn.disabled = isWrong;
    if (isWrong) btn.classList.add("wrong");
    btn.textContent = (isWrong ? "✗ " : "") + label;
    btn.onclick = () => onPick(value, btn);
    grid.appendChild(btn);
  });

  dock.appendChild(grid);
}

export function renderNextBanner(dock, { labelZh, labelEn, subZh, subEn, onNext }) {
  detachInputKeys();
  dock.replaceChildren();
  const bar = document.createElement("div");
  bar.className = "next-banner";

  const info = document.createElement("div");
  info.style.fontWeight = "800";
  info.style.color = "var(--primary-green-dark)";
  info.textContent = textFor(subZh, subEn).replace("\n", " · ");

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "next-btn";
  btn.id = "btnNextStep";
  btn.textContent = textFor(labelZh, labelEn).replace("\n", " ");
  btn.onclick = onNext;

  bar.append(info, btn);
  dock.appendChild(bar);
  btn.focus();
}
