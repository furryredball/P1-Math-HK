import { SKILL_CATALOG, generateForSkill, mixedPrintQuestions } from "./generators/index.js";
import {
  createDefaultStats,
  getAccuracySummary,
  getMostMissedSkills,
  getTopMisconceptions,
  recordAttempt
} from "./state/mastery.js";
import { persistStats, store, textFor } from "./state/store.js";
import { sfx } from "./audio/sfx.js";
import { buildBeats, detectMisconception } from "./tutor/engine.js";
import { buildDistinctQuestions, buildWeakSkillsWorksheet, nextMissionQuestion } from "./tutor/adaptive.js";
import { burstSparkles, mascotMarkup, setMascotMood } from "./ui/mascot.js";
import { applySpotlight, clearSpotlight } from "./ui/spotlight.js";
import { detachInputKeys, renderChoiceDock, renderNextBanner, renderNumpad } from "./ui/numpad.js";
import { wireParentGate } from "./ui/parent_gate.js";
import { renderMissionMap } from "./ui/map.js";
import { renderTenFrameToy } from "./manipulatives/tenframe.js";
import { renderP2BlocksToy } from "./manipulatives/p2_blocks.js";
import { renderP2GroupsToy } from "./manipulatives/p2_groups.js";
import { renderBarModelToy } from "./manipulatives/barmodel.js";
import { renderOlympiadToy } from "./manipulatives/olympiad.js";
import { dispose3D, render3DToy } from "./manipulatives/shapes3d.js";
import { worksheetHTML } from "./worksheets/print.js";

const $ = id => document.getElementById(id);

let activeBeats = [];
let activeTier = "guided";
let activeUsedToy = false;
let activeHadMistake = false;
let activeWrongChoices = new Set();
let activeSolved = false;
let modalReturnFocus = null;

function syncTopBar() {
  $("starScore").textContent = store.stats.stars;
  $("btnBackMap").hidden = store.view !== "stage";
  $("progressDots").hidden = store.view !== "stage";
  $("brandMini").hidden = store.view === "stage";
  $("btnSound").textContent = store.stats.soundOn ? "🔔" : "🔕";
  $("btnLang").textContent = {
    bilingual: "🌐 雙語",
    zh: "🇭🇰 繁中",
    en: "🌐 EN"
  }[store.langMode];

  if (store.view === "stage") {
    const dots = $("progressDots");
    dots.replaceChildren();
    for (let i = 0; i < store.missionLength; i++) {
      const d = document.createElement("span");
      d.className = "progress-dot"
        + (store.missionSolved[i] ? " done" : i === store.missionIndex ? " current" : "");
      dots.appendChild(d);
    }
  }
}

function showMap() {
  dispose3D();
  detachInputKeys();
  clearSpotlight();
  store.view = "map";
  $("mapView").hidden = false;
  $("stageView").hidden = true;
  syncTopBar();
  renderMissionMap($("mapView"), startMission);
}

function startMission(skillId) {
  store.view = "stage";
  store.activeSkillId = skillId;
  store.missionIndex = 0;
  store.missionSolved = Array(store.missionLength).fill(false);
  $("mapView").hidden = true;
  $("stageView").hidden = false;
  loadMissionQuestion();
}

function loadMissionQuestion() {
  dispose3D();
  clearSpotlight();

  const { question, tier } = nextMissionQuestion(store.stats, store.activeSkillId, store.missionIndex);
  store.currentQuestion = question;
  store.currentBeatIndex = 0;
  activeTier = tier;
  activeBeats = buildBeats(question, tier);
  activeUsedToy = tier !== "fluent";
  activeHadMistake = false;
  activeWrongChoices = new Set();
  activeSolved = false;

  syncTopBar();
  renderStage();
}

function setMentorPrompt(zh, en, mood = "idle") {
  $("mentorPromptZh").textContent = zh;
  $("mentorPromptEn").textContent = en;
  $("mentorPromptZh").hidden = store.langMode === "en";
  $("mentorPromptEn").hidden = store.langMode === "zh";
  setMascotMood(mood);
}

function updateEquationBanner(leftText, slotText = "?", solved = false) {
  const banner = $("equationBanner");
  const q = store.currentQuestion;
  if (!q) return;
  if (q.inputType === "numpad" && leftText) {
    banner.innerHTML = `<span>${leftText}</span><span class="eq-slot ${solved ? "solved" : slotText !== "?" ? "filled" : ""}" id="eqSlot">${slotText}</span>`;
  } else {
    banner.textContent = q.level;
  }
}

function mountToy(q, container) {
  const callbacks = {
    onAction: actionKey => {
      activeUsedToy = true;
      const beat = activeBeats[store.currentBeatIndex];
      if (beat && beat.kind === "action" && beat.actionKey === actionKey) {
        store.currentBeatIndex++;
        renderBeat();
      }
    },
    onEquationUpdate: eqLeft => {
      q._liveEquationLeft = eqLeft;
      updateEquationBanner(eqLeft, "?", activeSolved);
    }
  };

  if (q.helperType === "tenframe") renderTenFrameToy(q, container, callbacks);
  else if (q.helperType === "p2_blocks") renderP2BlocksToy(q, container, callbacks);
  else if (q.helperType === "p2_groups") renderP2GroupsToy(q, container, callbacks);
  else if (q.helperType === "barmodel") renderBarModelToy(q, container, callbacks);
  else if (q.helperType === "olympiad") renderOlympiadToy(q, container, callbacks);
  else if (q.helperType === "threejs" || q.helperType === "threejs-gallery") render3DToy(q, container);
}

function renderStage() {
  const q = store.currentQuestion;
  if (!q) return;

  $("mascotHolder").innerHTML = mascotMarkup("mascotSvg");
  $("tierPill").textContent = {
    guided: textFor("🌱 引導探索", "🌱 Guided").replace("\n", " · "),
    practice: textFor("🧩 自主練習", "🧩 Practice").replace("\n", " · "),
    fluent: textFor("⚡ 熟練挑戰", "⚡ Fluent").replace("\n", " · ")
  }[activeTier];

  updateEquationBanner(q._liveEquationLeft || q.equationLeft, "?", false);

  const surface = $("toySurface");
  surface.replaceChildren();

  // In fluent tier on numeric skills, let child attempt mental math first with 1-tap toy reveal
  if (activeTier === "fluent" && !activeUsedToy && q.module !== "shapes3d") {
    const promptBox = document.createElement("div");
    promptBox.style.textAlign = "center";
    promptBox.innerHTML = `<p style="font-weight:800;color:var(--warm-grey);margin-bottom:12px">${textFor("試吓心算！需要時隨時打開互動積木。", "Try mental math first! Open the interactive toy anytime.").replace("\n", " · ")}</p>`;
    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "toy-btn";
    openBtn.textContent = textFor("🛠️ 用積木試吓", "🛠️ Build with blocks").replace("\n", " · ");
    openBtn.onclick = () => {
      activeUsedToy = true;
      sfx.pickup();
      mountToy(q, surface);
    };
    promptBox.appendChild(openBtn);
    surface.appendChild(promptBox);
  } else {
    mountToy(q, surface);
  }

  renderBeat();
}

function renderBeat() {
  const q = store.currentQuestion;
  const beat = activeBeats[store.currentBeatIndex];
  if (!q || !beat) return;

  setMentorPrompt(beat.zh, beat.en, "idle", true);
  applySpotlight(beat.spotlight, $("sandboxCard"));

  const dock = $("inputDock");

  if (beat.kind === "binary") {
    renderChoiceDock(dock, {
      choices: beat.choices,
      onPick: (choice, btn) => {
        if (choice.correct) {
          sfx.snap10();
          store.currentBeatIndex++;
          renderBeat();
        } else {
          sfx.nudge();
          btn.classList.add("wrong");
          btn.disabled = true;
          setMentorPrompt(beat.wrongZh, beat.wrongEn, "curious", true);
        }
      }
    });
    return;
  }

  if (beat.kind === "action") {
    detachInputKeys();
    dock.replaceChildren();
    const hint = document.createElement("div");
    hint.style.fontWeight = "900";
    hint.style.color = "var(--primary-green-dark)";
    hint.textContent = textFor("👆 在上面動手完成呢一步，就會自動繼續！", "👆 Complete the step above to continue!").replace("\n", " · ");
    dock.appendChild(hint);
    return;
  }

  // Final answer beat
  if (q.inputType === "numpad") {
    renderNumpad(dock, {
      unitZh: q.unitZh,
      unitEn: q.unitEn,
      onValueChange: val => {
        updateEquationBanner(q._liveEquationLeft || q.equationLeft, val || "?", false);
      },
      onSubmit: enteredVal => handleAnswerAttempt(enteredVal)
    });
  } else {
    renderChoiceDock(dock, {
      choices: q.options,
      wrongSet: activeWrongChoices,
      onPick: opt => handleAnswerAttempt(opt)
    });
  }
}

function handleAnswerAttempt(entered) {
  const q = store.currentQuestion;
  if (!q || activeSolved) return true;

  const isCorrect = q.inputType === "numpad"
    ? entered === q.answerValue
    : entered === q.ans;

  if (isCorrect) {
    activeSolved = true;
    clearSpotlight();
    store.missionSolved[store.missionIndex] = true;

    const unassisted = !activeHadMistake && (activeTier === "fluent" ? !activeUsedToy : true);
    recordAttempt(store.stats, {
      skillId: q.skillId,
      module: q.module,
      isCorrect: true,
      unassisted
    });
    persistStats();
    syncTopBar();

    sfx.correct();
    burstSparkles($("sandboxCard"));
    updateEquationBanner(q._liveEquationLeft || q.equationLeft, q.inputType === "numpad" ? String(q.answerValue) : "", true);
    setMentorPrompt(`🎉 好嘢！${q.solutionZh}`, `🎉 Awesome! ${q.solutionEn}`, "celebrate", true);

    const isLast = store.missionIndex >= store.missionLength - 1;
    renderNextBanner($("inputDock"), {
      labelZh: isLast ? "🏆 完成任務！返地圖" : "下一題 ➔",
      labelEn: isLast ? "🏆 Mission Clear! Map" : "Next Puzzle ➔",
      subZh: isLast ? "你完成咗今次 5 題探險！" : `進度 ${store.missionIndex + 1} / ${store.missionLength}`,
      subEn: isLast ? "You completed all 5 puzzles!" : `Progress ${store.missionIndex + 1} / ${store.missionLength}`,
      onNext: () => {
        if (isLast) showMap();
        else {
          store.missionIndex++;
          loadMissionQuestion();
        }
      }
    });
    return true;
  }

  // Wrong attempt -> gentle Socratic misconception response
  activeHadMistake = true;
  if (q.inputType !== "numpad") activeWrongChoices.add(entered);

  const misc = detectMisconception(q, entered);
  recordAttempt(store.stats, {
    skillId: q.skillId,
    module: q.module,
    isCorrect: false,
    unassisted: false,
    misconception: misc ? misc.id : null
  });
  persistStats();
  syncTopBar();
  sfx.nudge();

  // If in fluent mode and child missed, reveal the interactive toy automatically!
  if (activeTier === "fluent" && !activeUsedToy && q.module !== "shapes3d") {
    activeUsedToy = true;
    mountToy(q, $("toySurface"));
  }

  if (misc) {
    setMentorPrompt(`🤔 ${misc.zh}`, `🤔 ${misc.en}`, "curious", true);
    applySpotlight(misc.spotlight, $("sandboxCard"));
  } else {
    setMentorPrompt(`🤔 再試吓！${q.clueZh}`, `🤔 Try again! ${q.clueEn}`, "curious", true);
  }

  if (q.inputType !== "numpad") {
    renderChoiceDock($("inputDock"), {
      choices: q.options,
      wrongSet: activeWrongChoices,
      onPick: opt => handleAnswerAttempt(opt)
    });
  }
  return false;
}

/* ==========================================================
   Parent Modal (Diagnostics + Targeted A4 Print)
   ========================================================== */
function openModal(id) {
  modalReturnFocus = document.activeElement;
  $(id).classList.add("active");
  const first = $(id).querySelector("button,input");
  if (first) first.focus();
}

function closeModal(id) {
  $(id).classList.remove("active");
  if (modalReturnFocus && document.contains(modalReturnFocus)) modalReturnFocus.focus();
}

function openParentModal() {
  const s = store.stats;
  const summary = getAccuracySummary(s);
  $("statDone").textContent = summary.questionsDone;
  $("statRightWrong").textContent = `${summary.correct} ✓ / ${summary.wrong} ✗`;
  $("statAccuracyRatio").textContent = summary.totalAttempts
    ? `${summary.rightPct}% 對 · ${summary.wrongPct}% 錯 (${summary.totalAttempts} 次作答)`
    : "--%";
  $("ratioBarRight").style.width = `${summary.rightPct}%`;
  $("ratioBarWrong").style.width = `${summary.wrongPct}%`;
  $("statUnassisted").textContent = s.unassisted;
  const logicPct = s.logicTotal ? Math.round((s.logicCorrect / s.logicTotal) * 100) + "%" : "--%";
  const shapePct = s.shapeTotal ? Math.round((s.shapeCorrect / s.shapeTotal) * 100) + "%" : "--%";
  $("statLogicShape").textContent = `${logicPct} / ${shapePct}`;
  $("storageNotice").hidden = store.storageAvailable;

  const missedBox = $("mostMissedList");
  missedBox.replaceChildren();
  const mostMissed = getMostMissedSkills(s, 5);
  if (!mostMissed.length) {
    const empty = document.createElement("div");
    empty.className = "mastery-row";
    empty.style.color = "var(--text-muted)";
    empty.textContent = textFor("暫未有答錯紀錄，表現好叻！", "No wrong answers recorded yet—great job!").replace("\n", " ");
    missedBox.appendChild(empty);
  } else {
    mostMissed.forEach(item => {
      const row = document.createElement("div");
      row.className = "missed-row";
      row.innerHTML = `
        <div class="missed-head">
          <span>${item.skill.icon} ${item.skill.zh} · ${item.skill.en}</span>
          <span class="missed-stat">錯 ${item.wrong} 次 / 共 ${item.attempts} 次 (${item.errorPct}%)</span>
        </div>
        <div class="error-meter" aria-hidden="true">
          <div class="error-meter-fill" style="width:${item.errorPct}%"></div>
        </div>`;
      missedBox.appendChild(row);
    });
  }

  const matrix = $("masteryMatrix");
  matrix.replaceChildren();
  SKILL_CATALOG.forEach(skill => {
    const rec = s.skills[skill.id] || { attempts: 0, correct: 0, tier: "guided", stars: 0 };
    const row = document.createElement("div");
    row.className = "mastery-row";
    row.innerHTML = `
      <span>${skill.icon} ${skill.zh} · ${skill.en}</span>
      <span>
        <span class="tier-tag ${rec.tier}">${rec.tier}</span>
        ${"⭐".repeat(rec.stars)} (${rec.correct}/${rec.attempts})
      </span>`;
    matrix.appendChild(row);
  });

  const miscBox = $("misconceptionSummary");
  const topMisc = getTopMisconceptions(s, 3);
  miscBox.textContent = topMisc.length
    ? topMisc.map(m => `• ${m.zh} (${m.en}) ×${m.count}`).join("\n")
    : textFor("暫未偵測到重複常犯錯誤。", "No recurring misconceptions recorded yet.").replace("\n", " ");

  openModal("parentModal");
}

function executePrintJob() {
  const mode = document.querySelector('input[name="printMode"]:checked').value;
  let questions;
  if (mode === "current" && store.currentQuestion) {
    questions = [store.currentQuestion];
  } else if (mode === "weak") {
    questions = buildWeakSkillsWorksheet(store.stats, 10);
  } else if (mode === "10topic") {
    questions = buildDistinctQuestions([store.activeSkillId], 10);
  } else {
    questions = mixedPrintQuestions();
  }
  $("printWorksheetContainer").innerHTML = worksheetHTML(questions, $("chkIncludeAnswers").checked);
  closeModal("parentModal");
  setTimeout(() => window.print(), 150);
}

/* ==========================================================
   Bootstrap & Event Wiring
   ========================================================== */
$("btnBackMap").onclick = showMap;

$("btnSound").onclick = () => {
  store.stats.soundOn = !store.stats.soundOn;
  persistStats();
  syncTopBar();
  if (store.stats.soundOn) sfx.pickup();
};

$("btnLang").onclick = () => {
  const modes = ["bilingual", "zh", "en"];
  store.langMode = modes[(modes.indexOf(store.langMode) + 1) % modes.length];
  syncTopBar();
  if (store.view === "map") renderMissionMap($("mapView"), startMission);
  else renderStage();
};

wireParentGate($("btnParentGate"), openParentModal);
$("btnCloseParent").onclick = () => closeModal("parentModal");
$("btnPrintNow").onclick = executePrintJob;
$("btnResetStats").onclick = () => {
  if (!window.confirm(textFor("確定重設所有星星與掌握度紀錄？", "Reset all stars and mastery records?"))) return;
  store.stats = createDefaultStats();
  persistStats();
  syncTopBar();
  openParentModal();
};

document.addEventListener("keydown", e => {
  const modal = document.querySelector(".modal-overlay.active");
  if (modal && e.key === "Escape") {
    e.preventDefault();
    closeModal(modal.id);
  }
});

$("parentModal").addEventListener("click", e => {
  if (e.target === $("parentModal")) closeModal("parentModal");
});

window.addEventListener("beforeprint", () => {
  if (!$("printWorksheetContainer").innerHTML.trim()) {
    const qs = store.currentQuestion ? [store.currentQuestion] : mixedPrintQuestions();
    $("printWorksheetContainer").innerHTML = worksheetHTML(qs, true);
  }
});
window.addEventListener("afterprint", () => {
  $("printWorksheetContainer").replaceChildren();
});

persistStats();
showMap();
