import { numericQuestion, pickOne, randInt } from "./utils.js";

export function generateOlympiad(kind = null) {
  const type = kind || pickOne(["queue", "sawing", "age"]);
  if (type === "queue") {
    const front = randInt(4, 7);
    const back = randInt(4, 6);
    const answer = front + back - 1;
    return numericQuestion({
      module: "olympiad",
      skillId: "oly_queue",
      level: "🏆 奧數：排隊重疊 · Queue Logic",
      isOlympiad: true,
      zh: `排隊買雪糕：紅波波由前數排第 ${front}，由後數排第 ${back}。這隊共有多少人？`,
      en: `Red Ball is #${front} from the front and #${back} from the back. How many in the queue?`,
      helperType: "olympiad",
      kind: type,
      front,
      back,
      equationLeft: "共有 Total =",
      clueZh: "點按前面同後面嘅人數，睇吓邊個被重疊數咗兩次！",
      clueEn: "Tap the front and back counts to spot who got counted twice!",
      solutionZh: `${front} + ${back} − 1 = ${answer} 人（減去重複數的紅波波）。`,
      solutionEn: `${front} + ${back} − 1 = ${answer} (subtract Red Ball counted twice).`
    }, answer, [front + back, answer - 1, answer + 2], "人", "people");
  }

  if (type === "sawing") {
    const pieces = randInt(3, 6);
    const minutes = randInt(2, 4);
    const cuts = pieces - 1;
    const answer = cuts * minutes;
    return numericQuestion({
      module: "olympiad",
      skillId: "oly_sawing",
      level: "🏆 奧數：鋸木間隔 · Interval Logic",
      isOlympiad: true,
      zh: `一條木頭逐刀鋸成 ${pieces} 段。每鋸一刀要 ${minutes} 分鐘，一共要多少分鐘？`,
      en: `Saw one log into ${pieces} pieces one cut at a time. Each cut takes ${minutes} min. Total time?`,
      helperType: "olympiad",
      kind: type,
      pieces,
      minutes,
      cuts,
      equationLeft: "共需 Time =",
      clueZh: "點按木頭中間鋸開成幾段，數吓一共落咗幾多刀！",
      clueEn: "Tap between pieces to make cuts—count how many cuts it takes!",
      solutionZh: `刀數 = ${pieces} − 1 = ${cuts}。時間 = ${cuts} × ${minutes} = ${answer} 分鐘。`,
      solutionEn: `Cuts = ${pieces} − 1 = ${cuts}. Time = ${cuts} × ${minutes} = ${answer} min.`
    }, answer, [pieces * minutes, answer - minutes, answer + 1], "分鐘", "minutes");
  }

  const gap = randInt(3, 6);
  const later = randInt(4, 9);
  return numericQuestion({
    module: "olympiad",
    skillId: "oly_age",
    level: "🏆 奧數：年齡差不變 · Age Difference",
    isOlympiad: true,
    zh: `今年哥哥比妹妹大 ${gap} 歲。${later} 年後，哥哥比妹妹大多少歲？`,
    en: `Brother is ${gap} years older than sister. In ${later} years, how many years older is he?`,
    helperType: "olympiad",
    kind: "age",
    gap,
    later,
    equationLeft: "相差 Gap =",
    clueZh: "拖動時間軸去未來，睇吓兩人嘅差距有冇變！",
    clueEn: "Slide the timeline forward and watch whether the gap changes!",
    solutionZh: `兩人都長大 ${later} 歲，年齡差不變，仍相差 ${gap} 歲。`,
    solutionEn: `Both grow ${later} years older, so the age gap stays ${gap} years.`
  }, gap, [gap + later, later, gap + 1], "歲", "years");
}
