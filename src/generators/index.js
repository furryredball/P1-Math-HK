import { catalogP1Num, generateP1Num } from "./p1_num.js";
import { catalogP1Word, generateP1Word } from "./p1_word.js";
import { catalogP2Adv, generateP2Adv } from "./p2_adv.js";
import { catalogOlympiad, generateOlympiad } from "./olympiad.js";
import { catalogShapes3D, generateShapes3D } from "./shapes3d.js";
import { pickOne } from "./utils.js";

export const SKILL_CATALOG = [
  { id: "p1_make10", island: "make10", module: "p1_num", icon: "🔟", zh: "湊十加法", en: "Make-10 Addition" },
  { id: "p1_break10", island: "make10", module: "p1_num", icon: "✂️", zh: "破十減法", en: "Break-10 Subtraction" },
  { id: "p1_missing", island: "make10", module: "p1_num", icon: "❓", zh: "未知加數", en: "Missing Addend" },
  { id: "word_comparison", island: "story", module: "p1_word", icon: "🍓", zh: "比較多與少", en: "More / Fewer Bars" },
  { id: "word_bus", island: "story", module: "p1_word", icon: "🚇", zh: "港鐵兩步題", en: "MTR Two-Step" },
  { id: "word_money", island: "story", module: "p1_word", icon: "💵", zh: "香港貨幣找續", en: "HK$50 Change" },
  { id: "p2_sub", island: "dimsum", module: "p2_adv", icon: "🧱", zh: "兩位數退位減", en: "2-Digit Borrowing" },
  { id: "p2_mul", island: "dimsum", module: "p2_adv", icon: "🥟", zh: "點心乘法分組", en: "Dim Sum Groups" },
  { id: "p2_share", island: "dimsum", module: "p2_adv", icon: "🍪", zh: "除法平分", en: "Cookie Sharing" },
  { id: "p2_group", island: "dimsum", module: "p2_adv", icon: "⭕", zh: "除法分組", en: "Cookie Grouping" },
  { id: "oly_queue", island: "olympiad", module: "olympiad", icon: "🍦", zh: "排隊重疊", en: "Queue Overlap" },
  { id: "oly_sawing", island: "olympiad", module: "olympiad", icon: "🪵", zh: "鋸木間隔", en: "Log Sawing" },
  { id: "oly_age", island: "olympiad", module: "olympiad", icon: "🎂", zh: "年齡差不變", en: "Age Difference" },
  { id: "shape_count", island: "shapes3d", module: "shapes3d", icon: "🧊", zh: "數面棱頂點", en: "Count 3D Parts" },
  { id: "shape_everyday", island: "shapes3d", module: "shapes3d", icon: "🥫", zh: "日常立體物件", en: "Everyday Solids" },
  { id: "shape_property", island: "shapes3d", module: "shapes3d", icon: "🔭", zh: "立體性質比較", en: "Compare 4 Solids" }
];

export const ISLANDS = [
  { id: "make10", theme: "mint", zh: "1. 十格陣海灣", en: "Make-10 Cove · P1" },
  { id: "story", theme: "coral", zh: "2. 應用題市集", en: "Story Market · P1–P2" },
  { id: "dimsum", theme: "sky", zh: "3. 點心退位碼頭", en: "Borrowing & Dim Sum · P2" },
  { id: "olympiad", theme: "gold", zh: "4. 🏆 奧數高峰", en: "Olympiad Peak" },
  { id: "shapes3d", theme: "violet", zh: "5. 3D 立體實驗室", en: "3D Shape Lab" }
];

export function questionsForSkill(skillId, tier = "practice") {
  switch (skillId) {
    case "p1_make10": return catalogP1Num("make10", tier);
    case "p1_break10": return catalogP1Num("break10", tier);
    case "p1_missing": return catalogP1Num("missing", tier);
    case "word_comparison": return catalogP1Word("comparison");
    case "word_bus": return catalogP1Word("bus");
    case "word_money": return catalogP1Word("money");
    case "p2_sub": return catalogP2Adv("sub", tier);
    case "p2_mul": return catalogP2Adv("mul", tier);
    case "p2_share": return catalogP2Adv("share", tier);
    case "p2_group": return catalogP2Adv("group", tier);
    case "oly_queue": return catalogOlympiad("queue");
    case "oly_sawing": return catalogOlympiad("sawing");
    case "oly_age": return catalogOlympiad("age");
    case "shape_count": return catalogShapes3D("count");
    case "shape_everyday": return catalogShapes3D("everyday");
    case "shape_property": return catalogShapes3D("property");
    default: return catalogP1Num("make10", tier);
  }
}

export function generateForSkill(skillId, tier = "practice", sample = false) {
  switch (skillId) {
    case "p1_make10": return generateP1Num("make10", tier);
    case "p1_break10": return generateP1Num("break10", tier);
    case "p1_missing": return generateP1Num("missing", tier);
    case "word_comparison": return generateP1Word("comparison");
    case "word_bus": return generateP1Word("bus");
    case "word_money": return generateP1Word("money");
    case "p2_sub": return generateP2Adv("sub", tier, sample);
    case "p2_mul": return generateP2Adv("mul", tier);
    case "p2_share": return generateP2Adv("share", tier);
    case "p2_group": return generateP2Adv("group", tier);
    case "oly_queue": return generateOlympiad("queue");
    case "oly_sawing": return generateOlympiad("sawing");
    case "oly_age": return generateOlympiad("age");
    case "shape_count": return generateShapes3D("count");
    case "shape_everyday": return generateShapes3D("everyday");
    case "shape_property": return generateShapes3D("property");
    default: return generateP1Num("make10", tier);
  }
}

export function mixedPrintQuestions() {
  const plan = [
    "p1_make10",
    "p1_break10",
    "word_comparison",
    "word_money",
    "p2_sub",
    "p2_mul",
    "p2_share",
    "p2_group",
    "oly_queue",
    "shape_count"
  ];
  const seen = new Set();
  const out = [];
  for (const id of plan) {
    const question = pickOne(questionsForSkill(id, "practice").filter(q => !seen.has(`${q.skillId}::${q.zh}`)));
    if (!question) continue;
    seen.add(`${question.skillId}::${question.zh}`);
    out.push(question);
  }
  return out;
}
