import { loadMastery, saveMastery } from "./mastery.js";

const loaded = loadMastery();

export const store = {
  view: "map", // "map" | "stage"
  langMode: "bilingual", // "bilingual" | "zh" | "en"
  activeSkillId: "p1_make10",
  missionLength: 5,
  missionIndex: 0,
  missionSolved: [],
  currentQuestion: null,
  currentBeatIndex: 0,
  stats: loaded.stats,
  storageAvailable: loaded.storageAvailable
};

export function persistStats() {
  store.storageAvailable = saveMastery(store.stats);
  return store.storageAvailable;
}

export function textFor(zh, en) {
  if (store.langMode === "zh") return zh;
  if (store.langMode === "en") return en;
  return `${zh}\n${en}`;
}

export function displayOption(opt) {
  const match = opt.match(/^(\d+)\s+([^()]+)\s+\(([^()]+)\)$/);
  if (match) {
    if (store.langMode === "zh") return `${match[1]} ${match[2].trim()}`;
    if (store.langMode === "en") return `${match[1]} ${match[3]}`;
    return opt;
  }
  const shape = opt.match(/^(.+)（(.+)）$/);
  if (shape) {
    if (store.langMode === "zh") return shape[1];
    if (store.langMode === "en") return shape[2];
  }
  return opt;
}
