import { generateForSkill, questionsForSkill } from "../generators/index.js";
import { getWeakSkills } from "../state/mastery.js";
import { pickOne, shuffleArray } from "../generators/utils.js";

export const SEEN_KEY = "redball_seen_v1";

export function questionSignature(q) {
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

function remember(seen, skillId, signature, storage) {
  if (!Array.isArray(seen[skillId])) seen[skillId] = [];
  if (!seen[skillId].includes(signature)) seen[skillId].push(signature);
  saveSeen(seen, storage);
}

/**
 * Deals one question from the skill's finite catalog. A question is not
 * dealt again until every other question in that catalog has been shown.
 * The cycle is stored in localStorage (`redball_seen_v1`).
 */
export function drawUnseenForSkill(skillId, tier = "practice", sample = false, storage = globalThis.localStorage) {
  const seen = loadSeen(storage);
  const list = Array.isArray(seen[skillId]) ? seen[skillId] : [];
  const seenSet = new Set(list);

  if (sample) {
    const sampleQuestion = generateForSkill(skillId, tier, true);
    if (!seenSet.has(questionSignature(sampleQuestion))) {
      remember(seen, skillId, questionSignature(sampleQuestion), storage);
      return sampleQuestion;
    }
  }

  const catalog = questionsForSkill(skillId, tier);
  const tierSignatures = new Set(catalog.map(questionSignature));
  let remaining = catalog.filter(q => !seenSet.has(questionSignature(q)));
  if (!remaining.length) {
    seen[skillId] = list.filter(signature => !tierSignatures.has(signature));
    remaining = catalog;
  }

  const chosen = pickOne(remaining);
  remember(seen, skillId, questionSignature(chosen), storage);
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
  const pools = skillIds.map(skillId => shuffleArray(questionsForSkill(skillId, "practice")));
  const seen = new Set();
  const out = [];
  let progressed = true;
  while (out.length < count && progressed) {
    progressed = false;
    for (const pool of pools) {
      while (pool.length) {
        const question = pool.pop();
        const signature = questionSignature(question);
        if (seen.has(signature)) continue;
        seen.add(signature);
        out.push(question);
        progressed = true;
        break;
      }
      if (out.length >= count) break;
    }
  }
  return out;
}

export function buildWeakSkillsWorksheet(stats, count = 10) {
  const weak = getWeakSkills(stats, 5).map(w => w.skill.id);
  return buildDistinctQuestions(weak, count);
}
