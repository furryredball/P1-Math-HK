#!/usr/bin/env node
/**
 * Fails if a skill repeats a question before its pool is used up,
 * if a reload forgets that cycle, or if a worksheet repeats a question.
 *
 *   node scripts/check_questions.mjs
 */

import { generateForSkill, mixedPrintQuestions, SKILL_CATALOG } from "../src/generators/index.js";
import { buildDistinctQuestions, drawUnseenForSkill, questionSignature } from "../src/tutor/adaptive.js";

// A constant roll makes the old rejection sampler repeat immediately.
// The catalog dealer must still use every question once.
Math.random = () => 0;

const PRACTICE_POOL = {
  p1_make10: 26,
  p1_break10: 36,
  p1_missing: 30,
  word_comparison: 40,
  word_bus: 385,
  word_money: 88,
  p2_sub: 1540,
  p2_mul: 24,
  p2_share: 16,
  p2_group: 16,
  oly_queue: 12,
  oly_sawing: 12,
  oly_age: 24,
  shape_count: 24,
  shape_everyday: 6,
  shape_property: 6
};

const GUIDED_POOL = {
  ...PRACTICE_POOL,
  p1_make10: 21,
  p1_break10: 30,
  p2_sub: 616,
  p2_mul: 16
};

function fail(message) {
  console.error("FAIL: " + message);
  process.exit(1);
}

function memoryStorage(seed) {
  const data = seed ? { ...seed } : {};
  return {
    data,
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); }
  };
}

function drawCycle(skillId, tier, poolSize) {
  const storage = memoryStorage();
  const seen = new Set();
  for (let i = 0; i < poolSize; i++) {
    const question = drawUnseenForSkill(skillId, tier, false, storage);
    const signature = questionSignature(question);
    if (seen.has(signature)) {
      fail(`${skillId} (${tier}) repeated ${question.zh} at question ${i + 1} of ${poolSize}`);
    }
    seen.add(signature);
  }
  if (seen.size !== poolSize) fail(`${skillId} (${tier}) dealt ${seen.size} questions, expected ${poolSize}`);
  const restarted = drawUnseenForSkill(skillId, tier, false, storage);
  if (!questionSignature(restarted)) fail(`${skillId} (${tier}) restart produced no question`);
  return storage;
}

for (const skill of SKILL_CATALOG) {
  if (PRACTICE_POOL[skill.id] == null) fail("no pool size recorded for " + skill.id);
  drawCycle(skill.id, "practice", PRACTICE_POOL[skill.id]);
  drawCycle(skill.id, "guided", GUIDED_POOL[skill.id]);
  for (let i = 0; i < 20; i++) {
    const question = generateForSkill(skill.id, "practice");
    if (question.skillId !== skill.id) fail("generateForSkill drifted for " + skill.id);
  }
}

const shareSize = PRACTICE_POOL.p2_share;
const firstVisit = memoryStorage();
const shown = [];
for (let i = 0; i < 3; i++) shown.push(questionSignature(drawUnseenForSkill("p2_share", "practice", false, firstVisit)));
const reloaded = memoryStorage({ redball_seen_v1: firstVisit.getItem("redball_seen_v1") });
const afterReload = new Set(shown);
for (let i = 0; i < shareSize - 3; i++) {
  const signature = questionSignature(drawUnseenForSkill("p2_share", "practice", false, reloaded));
  if (afterReload.has(signature)) fail("reload repeated a sharing question before the pool was used up: " + signature);
  afterReload.add(signature);
}
if (afterReload.size !== shareSize) fail("reloaded sharing cycle did not cover the pool");

const sampleStore = memoryStorage();
const sample = drawUnseenForSkill("p2_sub", "guided", true, sampleStore);
if (sample.a !== 53 || sample.b !== 29) fail("subtraction sample is no longer 53 − 29");
const saved = JSON.parse(sampleStore.getItem("redball_seen_v1") || "{}");
if (!Array.isArray(saved.p2_sub) || !saved.p2_sub.includes(questionSignature(sample))) {
  fail("the 53 − 29 sample was not saved, so the next visit can show it again");
}
const afterSample = drawUnseenForSkill("p2_sub", "guided", true, sampleStore);
if (questionSignature(afterSample) === questionSignature(sample)) {
  fail("53 − 29 was shown again before the subtraction pool was used up");
}

function assertSheet(questions, label, length) {
  if (questions.length !== length) fail(`${label} has ${questions.length} questions, expected ${length}`);
  const signatures = questions.map(questionSignature);
  if (new Set(signatures).size !== questions.length) fail(`${label} repeats a question`);
}

assertSheet(buildDistinctQuestions(["p2_share"], 10), "sharing worksheet", 10);
assertSheet(buildDistinctQuestions(["shape_property"], 10), "short property worksheet", 6);
assertSheet(mixedPrintQuestions(), "mixed worksheet", 10);

console.log("ok: every skill pool is dealt once before a repeat, reloads keep the cycle, worksheets are distinct");
