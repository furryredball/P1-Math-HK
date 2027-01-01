import { numericQuestion, pickOne } from "./utils.js";

function buildComparison(a, diff) {
  const answer = a + diff;
  return numericQuestion({
    module: "p1_word",
    skillId: "word_comparison",
    level: "P1 比較型應用題 · Comparison",
    zh: `小華有 ${a} 粒士多啤梨，小華比小明少 ${diff} 粒。小明有多少粒？`,
    en: `Wah has ${a} strawberries. Wah has ${diff} fewer than Ming. How many does Ming have?`,
    helperType: "barmodel",
    kind: "comparison",
    a,
    diff,
    equationLeft: "小明 Ming =",
    clueZh: "小華較少，即係小明較多！先拉長小明嘅條形。",
    clueEn: "Wah has fewer, so Ming has MORE! Stretch Ming's bar longer.",
    solutionZh: `小明比小華多 ${diff} 粒：${a} + ${diff} = ${answer} 粒。`,
    solutionEn: `Ming has ${diff} more: ${a} + ${diff} = ${answer} strawberries.`
  }, answer, [Math.max(1, a - diff), answer + 1, answer - 1], "粒", "strawberries");
}

function buildBus(start, off, on) {
  const answer = start - off + on;
  return numericQuestion({
    module: "p1_word",
    skillId: "word_bus",
    level: "P2 兩步應用題 · Two-Step Word Problem",
    zh: `港鐵車廂原本有 ${start} 人，${off} 人落車，再有 ${on} 人上車。現在有多少人？`,
    en: `A train had ${start} passengers. ${off} got off, then ${on} got on. How many now?`,
    helperType: "barmodel",
    kind: "bus",
    start,
    off,
    on,
    equationLeft: "現在 Now =",
    clueZh: "落車令人數減少，上車令人數增加。分兩步做！",
    clueEn: "Getting off subtracts; getting on adds. Do both steps!",
    solutionZh: `${start} − ${off} = ${start - off}；${start - off} + ${on} = ${answer} 人。`,
    solutionEn: `${start} − ${off} = ${start - off}; ${start - off} + ${on} = ${answer} people.`
  }, answer, [start - off, start + off + on, answer - 2], "人", "people");
}

function buildMoney(a, b) {
  const total = a + b;
  const answer = 50 - total;
  return numericQuestion({
    module: "p1_word",
    skillId: "word_money",
    level: "P2 香港貨幣與找續 · HK Money & Change",
    zh: `果汁售 $${a}，餅乾售 $${b}。付一張 $50 紙幣，應找回多少元？`,
    en: `Juice costs $${a} and biscuits cost $${b}. Pay with $50. What is the change?`,
    helperType: "barmodel",
    kind: "money",
    a,
    b,
    total,
    equationLeft: "找續 Change = $",
    clueZh: "先加起兩件物品總售價，再用 $50 減去。",
    clueEn: "Add both prices first, then subtract from $50.",
    solutionZh: `總售價 ${a} + ${b} = ${total} 元；找續 50 − ${total} = ${answer} 元。`,
    solutionEn: `Total: $${a} + $${b} = $${total}. Change: $50 − $${total} = $${answer}.`
  }, answer, [answer + 10, total, answer - 2], "元", "dollars");
}

export function catalogP1Word(kind) {
  const questions = [];
  if (kind === "comparison") {
    for (let a = 7; a <= 14; a++) {
      for (let diff = 4; diff <= 8; diff++) questions.push(buildComparison(a, diff));
    }
    return questions;
  }
  if (kind === "bus") {
    for (let start = 16; start <= 26; start++) {
      for (let off = 5; off <= 9; off++) {
        for (let on = 4; on <= 10; on++) questions.push(buildBus(start, off, on));
      }
    }
    return questions;
  }
  for (let a = 12; a <= 22; a++) {
    for (let b = 11; b <= 18; b++) questions.push(buildMoney(a, b));
  }
  return questions;
}

export function generateP1Word(kind = null) {
  const type = kind || pickOne(["comparison", "bus", "money"]);
  return pickOne(catalogP1Word(type));
}
