#!/usr/bin/env python3
"""Headless JavaScriptCore unit + fuzz test suite for P1-Math-HK core modules."""

from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

REPO_ROOT = Path(__file__).resolve().parent.parent
JSC = "/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc"

TEST_SCRIPT = f"""
import {{ SKILL_CATALOG, generateForSkill, mixedPrintQuestions }} from "{REPO_ROOT}/src/generators/index.js";
import {{ SHAPE_LIB, CONCEPT_ASKS }} from "{REPO_ROOT}/src/generators/shapes3d.js";
import {{ createDefaultStats, migrateStats, recordAttempt, getWeakSkills, getTopMisconceptions, getAccuracySummary, getMostMissedSkills }} from "{REPO_ROOT}/src/state/mastery.js";
import {{ buildBeats, detectMisconception }} from "{REPO_ROOT}/src/tutor/engine.js";
import {{ nextMissionQuestion, buildWeakSkillsWorksheet, drawUnseenForSkill, buildDistinctQuestions }} from "{REPO_ROOT}/src/tutor/adaptive.js";
import {{ worksheetHTML }} from "{REPO_ROOT}/src/worksheets/print.js";

function assert(cond, msg) {{
  if (!cond) throw new Error("ASSERTION FAILED: " + msg);
}}

// 1. Fuzz all 16 skills across all 3 tiers (16 * 3 * 25 = 1,200 questions)
const tiers = ["guided", "practice", "fluent"];
for (const skill of SKILL_CATALOG) {{
  for (const tier of tiers) {{
    for (let i = 0; i < 25; i++) {{
      const q = generateForSkill(skill.id, tier);
      assert(q.skillId === skill.id, "skillId mismatch for " + skill.id);
      assert(q.options && q.options.length === 4, "expected 4 options for " + skill.id);
      assert(new Set(q.options).size === 4, "duplicate options for " + skill.id);
      assert(q.options.includes(q.ans), "ans missing from options for " + skill.id);
      assert(q.zh && q.en && q.clueZh && q.clueEn && q.solutionZh && q.solutionEn, "missing bilingual copy for " + skill.id);

      const beats = buildBeats(q, tier);
      assert(beats.length >= 1, "expected >=1 beat");
      assert(beats[beats.length - 1].kind === "answer", "last beat must be answer");
      for (const b of beats) {{
        assert(b.zh.length > 0 && b.en.length > 0, "empty beat copy");
        if (b.kind !== "answer") {{
          assert(b.zh.length <= 36, "guided beat zh too long: " + b.zh);
        }}
      }}
    }}
  }}
}}

// 2. Verify every 3D concept ask maps to a valid shape
for (const c of CONCEPT_ASKS) {{
  assert(Boolean(SHAPE_LIB[c.key]), "unknown shape key " + c.key);
}}

// 3. Verify v5 -> v6 mastery migration preserves legacy totals
const migrated = migrateStats(null, {{ stars: 19, correct: 17, unassisted: 12, logicTotal: 8, logicCorrect: 7, hints: 3, shapeTotal: 4, shapeCorrect: 3 }});
assert(migrated.version === 6, "version should be 6");
assert(migrated.stars === 19 && migrated.correct === 17 && migrated.shapeCorrect === 3, "v5 totals not preserved");
assert(Object.keys(migrated.skills).length === SKILL_CATALOG.length, "all 16 skills should exist");

// 4. Verify tier promotion (guided -> practice -> fluent) & demotion on 2 misses
const stats = createDefaultStats();
recordAttempt(stats, {{ skillId: "p2_sub", module: "p2_adv", isCorrect: true, unassisted: true }});
recordAttempt(stats, {{ skillId: "p2_sub", module: "p2_adv", isCorrect: true, unassisted: true }});
assert(stats.skills.p2_sub.tier === "practice", "should promote to practice after 2 solves");

recordAttempt(stats, {{ skillId: "p2_sub", module: "p2_adv", isCorrect: true, unassisted: true }});
assert(stats.skills.p2_sub.tier === "fluent", "should promote to fluent after 3 unassisted streak");

recordAttempt(stats, {{ skillId: "p2_sub", module: "p2_adv", isCorrect: false, unassisted: false, misconception: "reversed_ones_borrow" }});
recordAttempt(stats, {{ skillId: "p2_sub", module: "p2_adv", isCorrect: false, unassisted: false, misconception: "reversed_ones_borrow" }});
assert(stats.skills.p2_sub.tier === "practice", "should demote after 2 misses");
assert(getTopMisconceptions(stats, 1)[0].id === "reversed_ones_borrow", "top misconception mismatch");

// 4b. Verify Questions Done, Right/Wrong ratio & Most-Missed Question Types analytics
const summary = getAccuracySummary(stats);
assert(summary.questionsDone === 3 && summary.correct === 3 && summary.wrong === 2 && summary.totalAttempts === 5, "accuracy summary counts wrong");
assert(summary.rightPct === 60 && summary.wrongPct === 40, "expected 60/40 right/wrong ratio");
recordAttempt(stats, {{ skillId: "oly_sawing", module: "olympiad", isCorrect: false, unassisted: false }});
const mostMissed = getMostMissedSkills(stats, 5);
assert(mostMissed.length === 2 && mostMissed[0].skill.id === "p2_sub" && mostMissed[0].wrong === 2, "most missed ranking wrong");

// 5. Verify misconception detector catches borrowing reversal
const sampleBorrow = generateForSkill("p2_sub", "guided", true);
assert(sampleBorrow.a === 53 && sampleBorrow.b === 29, "sample borrow should be 53 - 29");
const misc = detectMisconception(sampleBorrow, sampleBorrow.swap);
assert(misc && misc.id === "reversed_ones_borrow", "should detect reversed_ones_borrow");

// 6. Verify adaptive mission, no-repeat cycle & distinct worksheet generation
const memStorage = {{ _d: {{}}, getItem(k) {{ return this._d[k] ?? null; }}, setItem(k, v) {{ this._d[k] = String(v); }} }};
const drawn = new Set();
for (let i = 0; i < 6; i++) {{
  const q = drawUnseenForSkill("shape_property", "practice", false, memStorage);
  drawn.add(q.zh);
}}
assert(drawn.size === 6, "shape_property should deal all 6 distinct asks before repeating, got " + drawn.size);

const next = nextMissionQuestion(stats, "p1_make10", 3, memStorage);
assert(Boolean(next.question && next.tier), "nextMissionQuestion failed");
const weakSheet = buildWeakSkillsWorksheet(stats, 10);
assert(weakSheet.length === 10, "weak sheet must have 10 questions");
assert(new Set(weakSheet.map(q => q.skillId + "::" + q.zh)).size === 10, "weak sheet must have distinct questions");
const topicSheet = buildDistinctQuestions(["p1_make10"], 10);
assert(topicSheet.length === 10 && new Set(topicSheet.map(q => q.zh)).size === 10, "topic sheet must have 10 distinct questions");
const html = worksheetHTML(mixedPrintQuestions(), true);
assert(html.includes("ws-answer-table") && html.includes("ws-header"), "worksheet HTML invalid");

print("ALL CORE TESTS PASSED (1200 fuzzed questions + mastery + beats + worksheets)");
"""

with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False) as f:
    f.write(TEST_SCRIPT)
    tmp_path = f.name

if Path(JSC).exists():
    command = [JSC, "-m", tmp_path]
elif shutil.which("node"):
    # JavaScriptCore's print() is console.log under Node.
    Path(tmp_path).write_text(
        "const print = console.log;\n" + Path(tmp_path).read_text(encoding="utf-8"),
        encoding="utf-8",
    )
    command = ["node", tmp_path]
else:
    print("Need JavaScriptCore or Node to run scripts/test_core.py", file=sys.stderr)
    sys.exit(1)

res = subprocess.run(command, capture_output=True, text=True)
if res.stdout:
    print(res.stdout.strip())
if res.stderr:
    print(res.stderr.strip(), file=sys.stderr)
sys.exit(res.returncode)
