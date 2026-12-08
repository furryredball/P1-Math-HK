import { numericQuestion, pickOne, randInt } from "./utils.js";

export function generateP1Num(kind = null, tier = "practice") {
  const type = kind || pickOne(["make10", "break10", "missing"]);
  if (type === "make10") {
    const a = tier === "guided" ? randInt(7, 9) : randInt(6, 9);
    const b = randInt(11 - a, 9);
    const total = a + b;
    const need = 10 - a;
    return numericQuestion({
      module: "p1_num",
      skillId: "p1_make10",
      level: "P1 湊十進位加法 · Make-10 Addition",
      zh: `計算：${a} + ${b} = ?`,
      en: `Calculate: ${a} + ${b} = ?`,
      helperType: "tenframe",
      kind: type,
      a,
      b,
      need,
      equationLeft: `${a} + ${b} =`,
      clueZh: `拖 ${need} 粒紅色入第一個十格陣，湊成 10 再數！`,
      clueEn: `Drag ${need} red dots into the first ten-frame to make 10!`,
      solutionZh: `${a} 加 ${need} 湊成 10，剩低 ${b - need}，所以 10 + ${b - need} = ${total}。`,
      solutionEn: `Move ${need} to make 10, leaving ${b - need}. So 10 + ${b - need} = ${total}.`
    }, total, [total - 1, total + 1, total - 2]);
  }

  if (type === "break10") {
    const a = tier === "guided" ? randInt(11, 15) : randInt(11, 18);
    const b = randInt(a - 9, 9);
    const answer = a - b;
    return numericQuestion({
      module: "p1_num",
      skillId: "p1_break10",
      level: "P1 破十減法 · Break-10 Subtraction",
      zh: `計算：${a} − ${b} = ?`,
      en: `Calculate: ${a} − ${b} = ?`,
      helperType: "tenframe",
      kind: type,
      a,
      b,
      equationLeft: `${a} − ${b} =`,
      clueZh: `把 ${b} 粒拉落拎走盤，再數剩餘幾多粒。`,
      clueEn: `Drag ${b} dots into the take-away tray, then count what is left.`,
      solutionZh: `${a} = 10 + ${a - 10}。先算 10 − ${b} = ${10 - b}，再加 ${a - 10}，答案係 ${answer}。`,
      solutionEn: `Split ${a} into 10 and ${a - 10}. (10 − ${b}) + ${a - 10} = ${answer}.`
    }, answer, [answer + 1, answer - 1, 10 + b - (a - 10)]);
  }

  const a = randInt(5, 9);
  const missing = randInt(4, 9);
  const total = a + missing;
  return numericQuestion({
    module: "p1_num",
    skillId: "p1_missing",
    level: "P1 未知加數 · Missing Addend",
    zh: `填空：${a} + [ ? ] = ${total}`,
    en: `Fill in the blank: ${a} + [ ? ] = ${total}`,
    helperType: "tenframe",
    kind: "missing",
    a,
    total,
    equationLeft: `${a} + ? = ${total} → ? =`,
    clueZh: `由 ${a} 開始加紅波，加到共有 ${total} 粒，數紅波數目！`,
    clueEn: `Start from ${a} and add red dots up to ${total}. Count the red dots!`,
    solutionZh: `未知加數 = ${total} − ${a} = ${missing}。`,
    solutionEn: `The missing addend is ${total} − ${a} = ${missing}.`
  }, missing, [total + a, missing + 1, missing - 1]);
}
