import { ISLANDS, SKILL_CATALOG } from "../generators/index.js";
import { getRecommendedSkillId } from "../state/mastery.js";
import { store, textFor } from "../state/store.js";
import { mascotMarkup } from "./mascot.js";

const TIER_LABELS = {
  guided: ["引導探索", "Guided"],
  practice: ["自主練習", "Practice"],
  fluent: ["熟練挑戰", "Fluent"]
};

export function renderMissionMap(container, onSelectSkill) {
  const recId = getRecommendedSkillId(store.stats);
  const recSkill = SKILL_CATALOG.find(s => s.id === recId) || SKILL_CATALOG[0];

  container.replaceChildren();

  const hero = document.createElement("section");
  hero.className = "map-hero";
  hero.innerHTML = `
    <div class="map-hero-left">
      <div class="mascot-wrap">${mascotMarkup("mapMascot")}</div>
      <div>
        <h2>${textFor("揀一個數學小島開始探險！", "Pick a math island to start exploring!").replace("\n", " · ")}</h2>
        <p>${textFor("每關 5 題，動手拉一拉、拆一拆，自然學識數學原理。", "5 short interactive puzzles per mission—build, drag, and discover why math works.").replace("\n", " ")}</p>
      </div>
    </div>`;

  const cta = document.createElement("button");
  cta.type = "button";
  cta.className = "continue-cta";
  cta.id = "btnRecommendedMission";
  cta.textContent = `▶ ${textFor(recSkill.zh, recSkill.en).replace("\n", " · ")}`;
  cta.onclick = () => onSelectSkill(recSkill.id);
  hero.appendChild(cta);
  container.appendChild(hero);

  const grid = document.createElement("div");
  grid.className = "islands-grid";

  ISLANDS.forEach(island => {
    const card = document.createElement("section");
    card.className = "island-card";
    card.dataset.theme = island.theme;

    const head = document.createElement("div");
    head.className = "island-head";
    head.innerHTML = `
      <div>
        <div class="island-title">${island.zh}</div>
        <div class="island-sub">${island.en}</div>
      </div>`;
    card.appendChild(head);

    const list = document.createElement("div");
    list.className = "mission-list";

    SKILL_CATALOG.filter(s => s.island === island.id).forEach(skill => {
      const rec = store.stats.skills[skill.id] || { stars: 0, tier: "guided" };
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mission-node" + (skill.id === recId ? " recommended" : "");
      btn.dataset.skill = skill.id;
      const tierPair = TIER_LABELS[rec.tier] || TIER_LABELS.guided;
      const starsStr = "⭐".repeat(rec.stars) + "☆".repeat(3 - rec.stars);

      btn.innerHTML = `
        <div class="mission-node-main">
          <span class="mission-icon" aria-hidden="true">${skill.icon}</span>
          <div>
            <div class="mission-name">${store.langMode === "en" ? skill.en : store.langMode === "zh" ? skill.zh : `${skill.zh} · ${skill.en}`}</div>
            <div class="mission-tier">${store.langMode === "en" ? tierPair[1] : store.langMode === "zh" ? tierPair[0] : `${tierPair[0]} · ${tierPair[1]}`}</div>
          </div>
        </div>
        <span class="mission-stars" aria-label="${rec.stars} of 3 stars">${starsStr}</span>`;
      btn.onclick = () => onSelectSkill(skill.id);
      list.appendChild(btn);
    });

    card.appendChild(list);
    grid.appendChild(card);
  });

  container.appendChild(grid);
}
