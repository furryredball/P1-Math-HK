export function detectMisconception(q, entered) {
  const value = typeof entered === "number" ? entered : parseInt(entered, 10);
  if (!Number.isFinite(value)) return null;

  if (q.skillId === "p2_sub") {
    if (value === q.swap) {
      return {
        id: "reversed_ones_borrow",
        zh: `唔好倒轉做 ${q.bo} − ${q.ao}！先拖一條十棒拆成 10 粒。`,
        en: `Don't flip ${q.bo} − ${q.ao}! Drag a ten-rod to unbundle 10 ones first.`,
        spotlight: "[data-spot='tens-col']"
      };
    }
    if (value === q.answerValue + 10) {
      return {
        id: "forgot_borrowed_ten",
        zh: "拆咗一條十棒後，十位要少 1 條呀！",
        en: "After unbundling one ten-rod, there is 1 fewer ten left!",
        spotlight: "[data-spot='tens-col']"
      };
    }
  }

  if (q.skillId === "p2_mul" && value === q.per + q.groups) {
    return {
      id: "added_instead_of_multiplied",
      zh: `唔係 ${q.per} + ${q.groups}，係 ${q.groups} 籠、每籠 ${q.per} 件！`,
      en: `Not ${q.per} + ${q.groups}—count ${q.groups} baskets of ${q.per}!`,
      spotlight: "[data-spot='groups-stage']"
    };
  }

  if (q.skillId === "word_comparison" && value === Math.max(1, q.a - q.diff)) {
    return {
      id: "comparison_direction_flip",
      zh: "再睇清楚：小華較少，即係小明較多喎！",
      en: "Look again: Wah has fewer, so Ming must have MORE!",
      spotlight: "[data-spot='bar-ming']"
    };
  }

  if (q.skillId === "oly_queue" && value === q.front + q.back) {
    return {
      id: "fencepost_off_by_one",
      zh: "紅波波被數咗兩次，記得減返 1 呀！",
      en: "Red Ball was counted twice—remember to subtract 1!",
      spotlight: "[data-spot='queue-line']"
    };
  }

  if (q.skillId === "oly_sawing" && value === q.pieces * q.minutes) {
    return {
      id: "fencepost_off_by_one",
      zh: `鋸成 ${q.pieces} 段只需 ${q.cuts} 刀，唔係 ${q.pieces} 刀！`,
      en: `Making ${q.pieces} pieces takes ${q.cuts} cuts, not ${q.pieces}!`,
      spotlight: "[data-spot='log-track']"
    };
  }

  return null;
}

/**
 * Builds deterministic Synthesis-style Socratic beats for a question & tier.
 * Guided tier introduces 1-2 short interactive discovery beats before final answer.
 */
export function buildBeats(q, tier = "practice") {
  const answerBeat = {
    id: "solve",
    kind: "answer",
    zh: q.zh,
    en: q.en,
    spotlight: null
  };

  if (tier === "fluent") {
    return [answerBeat];
  }

  if (tier === "guided") {
    if (q.skillId === "p1_make10") {
      return [
        {
          id: "make10_drag",
          kind: "action",
          actionKey: "made_ten",
          zh: `先拖 ${q.need} 粒紅波入十格陣，湊成 10！`,
          en: `Drag ${q.need} red dots into the frame to make 10!`,
          spotlight: "[data-spot='frame-1']"
        },
        {
          id: "solve",
          kind: "answer",
          zh: `湊成 10 喇！10 + ${q.b - q.need} 等於幾多？`,
          en: `You made 10! What is 10 + ${q.b - q.need}?`,
          spotlight: null
        }
      ];
    }

    if (q.skillId === "p2_sub") {
      return [
        {
          id: "borrow_check",
          kind: "binary",
          zh: `個位有 ${q.ao} 粒，夠唔夠減 ${q.bo} 粒？`,
          en: `We have ${q.ao} ones. Enough to take away ${q.bo}?`,
          spotlight: "[data-spot='ones-col']",
          choices: [
            { zh: "唔夠 Not enough", en: "Not enough", correct: true },
            { zh: "夠 Enough", en: "Enough", correct: false }
          ],
          wrongZh: `數吓個位：${q.ao} 細過 ${q.bo}，唔夠減！`,
          wrongEn: `Check ones: ${q.ao} is less than ${q.bo}!`
        },
        {
          id: "borrow_unbundle",
          kind: "action",
          actionKey: "unbundled",
          zh: "拖一條十棒入個位，拆成 10 粒！",
          en: "Drag 1 ten-rod into ones to unbundle 10 cubes!",
          spotlight: "[data-spot='tens-col']"
        },
        {
          id: "solve",
          kind: "answer",
          zh: `拎走 ${q.bo} 粒一、${q.bt} 條十，剩返幾多？`,
          en: `Take away ${q.bo} ones and ${q.bt} tens. What is left?`,
          spotlight: null
        }
      ];
    }

    if (q.skillId === "word_comparison") {
      return [
        {
          id: "comp_who",
          kind: "binary",
          zh: `小華比小明少 ${q.diff} 粒。邊個多啲？`,
          en: `Wah has ${q.diff} fewer than Ming. Who has MORE?`,
          spotlight: "[data-spot='bar-stage']",
          choices: [
            { zh: "小明 Ming", en: "Ming", correct: true },
            { zh: "小華 Wah", en: "Wah", correct: false }
          ],
          wrongZh: "小華少啲，所以小明多啲！",
          wrongEn: "Wah has fewer, so Ming has more!"
        },
        answerBeat
      ];
    }

    if (q.skillId === "oly_sawing") {
      return [
        {
          id: "saw_action",
          kind: "action",
          actionKey: "all_cut",
          zh: `點按木頭鋸成 ${q.pieces} 段，數吓幾多刀！`,
          en: `Tap the log to saw ${q.pieces} pieces and count the cuts!`,
          spotlight: "[data-spot='log-track']"
        },
        answerBeat
      ];
    }
  }

  return [answerBeat];
}
