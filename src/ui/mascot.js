export function mascotMarkup(id = "mascotSvg") {
  return `
    <svg class="mascot-svg" id="${id}" data-mood="idle" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 6 L57 11 L65 7 L69 14 L78 13 L79 21 L88 23 L86 32 L93 37 L89 45 L95 52 L88 59 L92 67 L84 72 L85 80 L76 82 L74 90 L65 88 L59 95 L50 91 L41 95 L35 88 L26 90 L24 82 L15 80 L16 72 L8 67 L12 59 L5 52 L11 45 L7 37 L14 32 L12 23 L21 21 L22 13 L31 14 L35 7 L43 11 Z"
            fill="#D94E4E" stroke="#B83B3B" stroke-width="2.5" stroke-linejoin="round"/>
      <ellipse cx="38" cy="30" rx="14" ry="8" transform="rotate(-20 38 30)" fill="#F07878" opacity=".5"/>
      <circle cx="37" cy="46" r="9.5" fill="#fff"/>
      <circle cx="63" cy="46" r="9.5" fill="#fff"/>
      <g class="mascot-pupils">
        <circle cx="39" cy="46" r="5" fill="#2B282A"/>
        <circle cx="61" cy="46" r="5" fill="#2B282A"/>
        <circle cx="41" cy="43" r="2" fill="#fff"/>
        <circle cx="63" cy="43" r="2" fill="#fff"/>
      </g>
      <path class="mascot-mouth" d="M43 60 Q50 67 57 60" fill="none" stroke="#2B282A" stroke-width="3.5" stroke-linecap="round"/>
      <ellipse cx="26" cy="54" rx="5" ry="3" fill="#FF9E9E" opacity=".7"/>
      <ellipse cx="74" cy="54" rx="5" ry="3" fill="#FF9E9E" opacity=".7"/>
    </svg>`;
}

export function setMascotMood(mood = "idle") {
  const svg = document.getElementById("mascotSvg");
  if (!svg) return;
  svg.dataset.mood = mood;
  const mouth = svg.querySelector(".mascot-mouth");
  if (!mouth) return;
  if (mood === "curious") {
    mouth.setAttribute("d", "M44 63 Q50 60 56 63");
  } else if (mood === "celebrate") {
    mouth.setAttribute("d", "M40 58 Q50 72 60 58");
  } else if (mood === "speaking") {
    mouth.setAttribute("d", "M44 60 Q50 69 56 60");
  } else {
    mouth.setAttribute("d", "M43 60 Q50 67 57 60");
  }
}

export function trackMascotEyes(clientX, clientY) {
  const svg = document.getElementById("mascotSvg");
  if (!svg) return;
  const pupils = svg.querySelector(".mascot-pupils");
  if (!pupils) return;
  const rect = svg.getBoundingClientRect();
  const dx = Math.max(-3, Math.min(3, (clientX - (rect.left + rect.width / 2)) / 65));
  const dy = Math.max(-2.5, Math.min(2.5, (clientY - (rect.top + rect.height / 2)) / 65));
  pupils.setAttribute("transform", `translate(${dx.toFixed(1)}, ${dy.toFixed(1)})`);
}

export function resetMascotEyes() {
  const pupils = document.querySelector("#mascotSvg .mascot-pupils");
  if (pupils) pupils.removeAttribute("transform");
}

export function burstSparkles(hostEl) {
  if (!hostEl) return;
  const wrap = document.createElement("div");
  wrap.className = "sparkle-burst";
  const colors = ["#529C47", "#f59e0b", "#D94E4E", "#0284c7", "#88CB9D"];
  for (let i = 0; i < 16; i++) {
    const dot = document.createElement("span");
    dot.className = "sparkle-dot";
    const angle = (Math.PI * 2 * i) / 16;
    const dist = 55 + Math.random() * 85;
    dot.style.left = "50%";
    dot.style.top = "45%";
    dot.style.background = colors[i % colors.length];
    dot.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    dot.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
    wrap.appendChild(dot);
  }
  hostEl.appendChild(wrap);
  setTimeout(() => wrap.remove(), 950);
}
