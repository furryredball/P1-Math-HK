import { generateForSkill } from "../generators/index.js";
import { getWeakSkills } from "../state/mastery.js";

export const SEEN_KEY = "redball_seen_v1";

function questionSignature(q) {
  return `${q.skillId}::${q.zh}`;
}

function loadSeen(storage = globalThis.localStorage) {
  try {
    const raw = storage && storage.getItem(SEEN_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveSeen(seen, storage = globalThis.localStorage) {
  try {
    if (storage) storage.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {}
}

/**
 * Draws an unseen question for a skill before repeating, persisting the cycle
 * in localStorage (`redball_seen_v1`) so reloads do not restart the cycle.
 */
export function drawUnseenForSkill(skillId, tier = "practice", sample = false, storage = globalThis.localStorage) {
  if (sample) return generateForSkill(skillId, tier, true);
  const seen = loadSeen(storage);
  const list = Array.isArray(seen[skillId]) ? seen[skillId] : [];
  const seenSet = new Set(list);

  let chosen = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const q = generateForSkill(skillId, tier, false);
    if (!seenSet.has(questionSignature(q))) {
      chosen = q;
      break;
    }
  }

  if (!chosen) {
    // Pool exhausted: start a fresh cycle
    seen[skillId] = [];
    chosen = generateForSkill(skillId, tier, false);
  }

  const sig = questionSignature(chosen);
  if (!Array.isArray(seen[skillId])) seen[skillId] = [];
  if (!seen[skillId].includes(sig)) seen[skillId].push(sig);
  saveSeen(seen, storage);
  return chosen;
}

/**
 * Picks the next adaptive, non-repeating question for an active mission.
 * Uses 80% target skill + 20% spaced review of a weak skill on question #4 when available.
 */
export function nextMissionQuestion(stats, targetSkillId, missionIndex, storage = globalThis.localStorage) {
  let chosenSkillId = targetSkillId;
  if (missionIndex === 3) {
    const weak = getWeakSkills(stats, 3).find(w => w.skill.id !== targetSkillId && w.rec.attempts > 0);
    if (weak && weak.rec.tier !== "fluent") {
      chosenSkillId = weak.skill.id;
    }
  }
  const rec = stats.skills[chosenSkillId] || { tier: "guided", attempts: 0 };
  const sample = chosenSkillId === "p2_sub" && rec.attempts === 0 && missionIndex === 0;
  const question = drawUnseenForSkill(chosenSkillId, rec.tier, sample, storage);
  return { question, tier: rec.tier, isReview: chosenSkillId !== targetSkillId };
}

export function buildDistinctQuestions(skillIds, count = 10) {
  const seen = new Set();
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 30) {
    const skillId = skillIds[guard % skillIds.length];
    guard++;
    const q = generateForSkill(skillId, "practice");
    const sig = questionSignature(q);
    if (!seen.has(sig)) {
      seen.add(sig);
      out.push(q);
    }
  }
  return out;
}

export function buildWeakSkillsWorksheet(stats, count = 10) {
  const weak = getWeakSkills(stats, 5).map(w => w.skill.id);
  return buildDistinctQuestions(weak, count);
}
