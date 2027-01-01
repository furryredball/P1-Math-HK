import { numericQuestion, pickOne } from "./utils.js";

function buildSub(at, ao, bt, bo) {
  const a = at * 10 + ao;
  const b = bt * 10 + bo;
  const answer = a - b;
  const swap = (at - bt) * 10 + (bo - ao);
  return numericQuestion({
    module: "p2_adv",
    skillId: "p2_sub",
    level: "P2 兩位數退位減法 · 2-Digit Borrowing",
    zh: `計算：${a} − ${b} = ?`,
    en: `Calculate: ${a} − ${b} = ?`,
    helperType: "p2_blocks",
    mode: "sub",
    at,
    ao,
    bt,
    bo,
    a,
    b,
    swap,
    equationLeft: `${a} − ${b} =`,
    clueZh: `${ao} 唔夠減 ${bo}，先拖一條十棒入個位拆成 10 粒！`,
    clueEn: `${ao} is less than ${bo}. Drag a ten-rod into ones to unbundle 10 cubes!`,
    solutionZh: `${a} = ${(at - 1) * 10} + ${ao + 10}。個位：${ao + 10} − ${bo} = ${ao + 10 - bo}；十位：${at - 1} − ${bt} = ${at - 1 - bt}。答案 ${answer}。`,
    solutionEn: `Unbundle a ten: ${a} = ${(at - 1) * 10} + ${ao + 10}. Ones: ${ao + 10} − ${bo} = ${ao + 10 - bo}. Tens: ${at - 1} − ${bt} = ${at - 1 - bt}. Answer: ${answer}.`
  }, answer, [swap, answer + 10, answer - 1, answer + 1]);
}

function buildMul(per, groups) {
  const answer = per * groups;
  return numericQuestion({
    module: "p2_adv",
    skillId: "p2_mul",
    level: "P2 乘法分組 · Multiplication Groups",
    zh: `每隻蒸籠有 ${per} 件點心，${groups} 隻蒸籠共有多少件？（${per} × ${groups} = ?）`,
    en: `Each basket has ${per} dim sum pieces. How many in ${groups} baskets? (${per} × ${groups} = ?)`,
    helperType: "p2_groups",
    mode: "mul",
    per,
    groups,
    equationLeft: `${per} × ${groups} =`,
    clueZh: `逐隻蒸籠填滿 ${per} 件點心，邊放邊跳數！`,
    clueEn: `Fill each basket with ${per} pieces and skip-count as you go!`,
    solutionZh: `${groups} 組，每組 ${per} 件：${Array(groups).fill(per).join(" + ")} = ${answer}。`,
    solutionEn: `${groups} groups of ${per}: ${Array(groups).fill(per).join(" + ")} = ${answer}.`
  }, answer, [per + groups, answer + per, answer - per], "件", "pieces");
}

function buildDivision(mode, d, k) {
  const total = d * k;
  const sharing = mode === "share";
  return numericQuestion({
    module: "p2_adv",
    skillId: sharing ? "p2_share" : "p2_group",
    level: sharing ? "P2 除法平分 · Division: Sharing" : "P2 除法分組 · Division: Grouping",
    zh: sharing
      ? `${total} 塊餅平均分到 ${d} 隻碟，每碟有多少塊？（${total} ÷ ${d} = ?）`
      : `${total} 塊餅，每組放 ${d} 塊，可以分成多少組？（${total} ÷ ${d} = ?）`,
    en: sharing
      ? `Share ${total} cookies equally onto ${d} plates. How many on each plate? (${total} ÷ ${d} = ?)`
      : `Put ${total} cookies into groups of ${d}. How many groups can you make? (${total} ÷ ${d} = ?)`,
    helperType: "p2_groups",
    mode,
    d,
    k,
    total,
    equationLeft: `${total} ÷ ${d} =`,
    clueZh: sharing
      ? "平均分到每隻碟，分完後只數一隻碟有幾多塊！"
      : `每次拎 ${d} 塊放入一個圈，分完數共有幾多組！`,
    clueEn: sharing
      ? "Share equally onto plates, then count cookies on ONE plate!"
      : `Pack ${d} cookies into each ring, then count the GROUPS!`,
    solutionZh: sharing
      ? `${total} ÷ ${d} = ${k}，每碟有 ${k} 塊。`
      : `${total} ÷ ${d} = ${k}，可分成 ${k} 組。`,
    solutionEn: sharing
      ? `${total} ÷ ${d} = ${k} cookies per plate.`
      : `${total} ÷ ${d} = ${k} groups.`
  }, k, [d, k + 1, k - 1, total - d, k + 2], sharing ? "塊" : "組", sharing ? "cookies" : "groups");
}

export function sampleBorrowQuestion() {
  return buildSub(5, 3, 2, 9);
}

export function catalogP2Adv(topic, tier = "practice") {
  const questions = [];
  if (topic === "sub") {
    const atEnd = tier === "guided" ? 6 : 9;
    for (let at = 3; at <= atEnd; at++) {
      for (let ao = 0; ao <= 7; ao++) {
        for (let bt = 1; bt <= at - 1; bt++) {
          for (let bo = ao + 1; bo <= 9; bo++) questions.push(buildSub(at, ao, bt, bo));
        }
      }
    }
    return questions;
  }
  if (topic === "mul") {
    const groupEnd = tier === "guided" ? 5 : 7;
    for (let per = 2; per <= 5; per++) {
      for (let groups = 2; groups <= groupEnd; groups++) questions.push(buildMul(per, groups));
    }
    return questions;
  }
  for (let d = 2; d <= 5; d++) {
    for (let k = 2; k <= 5; k++) questions.push(buildDivision(topic, d, k));
  }
  return questions;
}

export function generateP2Adv(topic = "mixed", tier = "practice", sample = false) {
  if (sample) return sampleBorrowQuestion();
  const mode = topic === "mixed" ? pickOne(["sub", "mul", "share", "group"]) : topic;
  return pickOne(catalogP2Adv(mode, tier));
}
