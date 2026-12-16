import { SKILL_CATALOG } from "../generators/index.js";

export const LEGACY_STATS_KEY = "redball_stats_v5";
export const STATS_KEY = "redball_stats_v6";

export const MISCONCEPTION_LABELS = {
  reversed_ones_borrow: { zh: "退位減法：倒轉咗個位相減", en: "Borrowing: reversed ones subtraction" },
  forgot_borrowed_ten: { zh: "退位減法：忘記十位減一", en: "Borrowing: forgot to reduce tens by 1" },
  added_instead_of_multiplied: { zh: "乘法：把兩數直接相加", en: "Multiplication: added instead of grouping" },
  comparison_direction_flip: { zh: "比較題：搞錯邊個較多", en: "Comparison: flipped more vs. fewer" },
  fencepost_off_by_one: { zh: "奧數間隔／重疊：相差 1", en: "Olympiad overlap/cuts: off by 1" }
};

function defaultSkillRecord() {
  return {
    attempts: 0,
    correct: 0,
    wrong: 0,
    unassistedStreak: 0,
    missStreak: 0,
    tier: "guided", // guided -> practice -> fluent
    stars: 0,
    misconceptions: {}
  };
}

export function createDefaultStats() {
  const skills = {};
  for (const s of SKILL_CATALOG) skills[s.id] = defaultSkillRecord();
  return {
    version: 6,
    stars: 0,
    questionsDone: 0,
    correct: 0,
    wrong: 0,
    unassisted: 0,
    logicTotal: 0,
    logicCorrect: 0,
    hints: 0,
    shapeTotal: 0,
    shapeCorrect: 0,
    soundOn: true,
    skills
  };
}

function safeNonNeg(val, fallback = 0) {
  return Number.isFinite(val) && val >= 0 ? val : fallback;
}

export function migrateStats(rawV6, rawV5) {
  const clean = createDefaultStats();
  const src = rawV6 && typeof rawV6 === "object" ? rawV6 : (rawV5 && typeof rawV5 === "object" ? rawV5 : {});

  for (const k of ["stars", "correct", "unassisted", "logicTotal", "logicCorrect", "hints", "shapeTotal", "shapeCorrect"]) {
    clean[k] = safeNonNeg(src[k], 0);
  }
  clean.questionsDone = safeNonNeg(src.questionsDone, clean.correct);
  clean.wrong = safeNonNeg(src.wrong, clean.hints);
  if (typeof src.soundOn === "boolean") clean.soundOn = src.soundOn;

  if (src.skills && typeof src.skills === "object") {
    for (const s of SKILL_CATALOG) {
      const saved = src.skills[s.id];
      if (!saved || typeof saved !== "object") continue;
      const rec = clean.skills[s.id];
      rec.attempts = safeNonNeg(saved.attempts);
      rec.correct = safeNonNeg(saved.correct);
      rec.wrong = safeNonNeg(saved.wrong, Math.max(0, rec.attempts - rec.correct));
      rec.unassistedStreak = safeNonNeg(saved.unassistedStreak);
      rec.missStreak = safeNonNeg(saved.missStreak);
      rec.stars = Math.min(3, safeNonNeg(saved.stars));
      if (["guided", "practice", "fluent"].includes(saved.tier)) rec.tier = saved.tier;
      if (saved.misconceptions && typeof saved.misconceptions === "object") {
        for (const [mKey, mVal] of Object.entries(saved.misconceptions)) {
          if (Number.isFinite(mVal) && mVal > 0) rec.misconceptions[mKey] = mVal;
        }
      }
    }
  }
  return clean;
}

export function loadMastery(storage = globalThis.localStorage) {
  let v6 = null;
  let v5 = null;
  let storageAvailable = true;
  try {
    const s6 = storage.getItem(STATS_KEY);
    if (s6) v6 = JSON.parse(s6);
    if (!v6) {
      const s5 = storage.getItem(LEGACY_STATS_KEY);
      if (s5) v5 = JSON.parse(s5);
    }
  } catch {
    storageAvailable = false;
  }
  return { stats: migrateStats(v6, v5), storageAvailable };
}

export function saveMastery(stats, storage = globalThis.localStorage) {
  try {
    storage.setItem(STATS_KEY, JSON.stringify(stats));
    return true;
  } catch {
    return false;
  }
}

export function recordAttempt(stats, { skillId, module, isCorrect, unassisted, misconception = null }) {
  const rec = stats.skills[skillId] || (stats.skills[skillId] = defaultSkillRecord());
  rec.attempts++;

  const isLogic = ["p1_word", "olympiad", "shapes3d"].includes(module);
  const isShape = module === "shapes3d";
  if (isLogic) stats.logicTotal++;
  if (isShape) stats.shapeTotal++;

  if (isCorrect) {
    rec.correct++;
    rec.missStreak = 0;
    stats.correct++;
    stats.questionsDone = safeNonNeg(stats.questionsDone, 0) + 1;
    stats.stars += unassisted && rec.tier === "fluent" ? 2 : 1;
    if (unassisted) {
      stats.unassisted++;
      rec.unassistedStreak++;
    } else {
      rec.unassistedStreak = Math.max(1, rec.unassistedStreak);
    }
    if (isLogic) stats.logicCorrect++;
    if (isShape) stats.shapeCorrect++;

    // Tier promotion: guided -> practice (after 2 solves) -> fluent (after 3 unassisted streak)
    if (rec.tier === "guided" && rec.correct >= 2) {
      rec.tier = "practice";
      rec.stars = Math.max(rec.stars, 1);
    } else if (rec.tier === "practice" && rec.unassistedStreak >= 3) {
      rec.tier = "fluent";
      rec.stars = Math.max(rec.stars, 2);
    } else if (rec.tier === "fluent" && rec.unassistedStreak >= 5) {
      rec.stars = 3;
    }
  } else {
    rec.wrong = safeNonNeg(rec.wrong, 0) + 1;
    stats.wrong = safeNonNeg(stats.wrong, 0) + 1;
    stats.hints++;
    rec.unassistedStreak = 0;
    rec.missStreak++;
    if (misconception) {
      rec.misconceptions[misconception] = (rec.misconceptions[misconception] || 0) + 1;
    }
    // Demote scaffolding tier after 2 consecutive misses
    if (rec.missStreak >= 2) {
      if (rec.tier === "fluent") rec.tier = "practice";
      else if (rec.tier === "practice") rec.tier = "guided";
    }
  }
  return rec;
}

export function getAccuracySummary(stats) {
  const correct = safeNonNeg(stats.correct, 0);
  const wrong = safeNonNeg(stats.wrong, safeNonNeg(stats.hints, 0));
  const totalAttempts = correct + wrong;
  const questionsDone = safeNonNeg(stats.questionsDone, correct);
  const rightPct = totalAttempts > 0 ? Math.round((correct / totalAttempts) * 100) : 0;
  const wrongPct = totalAttempts > 0 ? 100 - rightPct : 0;
  return { questionsDone, correct, wrong, totalAttempts, rightPct, wrongPct };
}

export function getMostMissedSkills(stats, limit = 5) {
  return SKILL_CATALOG
    .map(skill => {
      const rec = stats.skills[skill.id] || defaultSkillRecord();
      const wrong = safeNonNeg(rec.wrong, Math.max(0, rec.attempts - rec.correct));
      const attempts = Math.max(rec.attempts, rec.correct + wrong);
      const errorPct = attempts > 0 ? Math.round((wrong / attempts) * 100) : 0;
      return { skill, wrong, correct: rec.correct, attempts, errorPct };
    })
    .filter(item => item.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || b.errorPct - a.errorPct)
    .slice(0, limit);
}

export function getWeakSkills(stats, limit = 5) {
  return [...SKILL_CATALOG]
    .map(skill => {
      const rec = stats.skills[skill.id] || defaultSkillRecord();
      const acc = rec.attempts > 0 ? rec.correct / rec.attempts : 0.5;
      const miscCount = Object.values(rec.misconceptions).reduce((a, b) => a + b, 0);
      const priority = (rec.tier === "guided" ? 2 : rec.tier === "practice" ? 1 : 0) + (1 - acc) * 2 + miscCount * 0.4;
      return { skill, rec, priority };
    })
    .sort((a, b) => b.priority - a.priority)
    .slice(0, limit);
}

export function getTopMisconceptions(stats, limit = 3) {
  const totals = {};
  for (const rec of Object.values(stats.skills)) {
    for (const [key, count] of Object.entries(rec.misconceptions || {})) {
      totals[key] = (totals[key] || 0) + count;
    }
  }
  return Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id, count]) => ({ id, count, ...(MISCONCEPTION_LABELS[id] || { zh: id, en: id }) }));
}

export function getRecommendedSkillId(stats) {
  for (const s of SKILL_CATALOG) {
    const rec = stats.skills[s.id];
    if (!rec || rec.stars < 2) return s.id;
  }
  return getWeakSkills(stats, 1)[0]?.skill.id || "p1_make10";
}
