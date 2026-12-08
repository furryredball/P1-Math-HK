export const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
export const pickOne = list => list[randInt(0, list.length - 1)];

export function shuffleArray(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function esc(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

export function buildOptions(correct, traps, unitZh = "", unitEn = "") {
  const values = new Set([correct]);
  for (const value of traps) {
    if (values.size >= 4) break;
    if (Number.isFinite(value) && value >= 0) values.add(value);
  }
  for (let offset = 1; values.size < 4; offset++) {
    values.add(correct + offset);
  }
  const format = value => {
    if (unitZh && unitEn) return `${value} ${unitZh} (${unitEn})`;
    if (unitZh) return `${value} ${unitZh}`;
    return String(value);
  };
  return {
    answerValue: correct,
    unitZh,
    unitEn,
    ans: format(correct),
    options: shuffleArray([...values].map(format))
  };
}

export function numericQuestion(base, value, traps, unitZh = "", unitEn = "") {
  return {
    inputType: "numpad",
    ...base,
    ...buildOptions(value, traps, unitZh, unitEn)
  };
}
