import { generateForSkill } from "../generators/index.js";
import { getWeakSkills } from "../state/mastery.js";

/**
 * Picks the next adaptive question for an active mission.
 * Uses 80% target skill + 20% spaced review of a weak skill on question #4 when available.
 */
export function nextMissionQuestion(stats, targetSkillId, missionIndex) {
  let chosenSkillId = targetSkillId;
  if (missionIndex === 3) {
    const weak = getWeakSkills(stats, 3).find(w => w.skill.id !== targetSkillId && w.rec.attempts > 0);
    if (weak && weak.rec.tier !== "fluent") {
      chosenSkillId = weak.skill.id;
    }
  }
  const rec = stats.skills[chosenSkillId] || { tier: "guided", attempts: 0 };
  const sample = chosenSkillId === "p2_sub" && rec.attempts === 0 && missionIndex === 0;
  const question = generateForSkill(chosenSkillId, rec.tier, sample);
  return { question, tier: rec.tier, isReview: chosenSkillId !== targetSkillId };
}

export function buildWeakSkillsWorksheet(stats, count = 10) {
  const weak = getWeakSkills(stats, 5);
  const questions = [];
  for (let i = 0; i < count; i++) {
    const pick = weak[i % weak.length];
    questions.push(generateForSkill(pick.skill.id, "practice"));
  }
  return questions;
}
