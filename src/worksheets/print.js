import { esc } from "../generators/utils.js";

export function worksheetHTML(questions, includeAnswers = true) {
  let html = `
    <div class="ws-header">
      <div>
        <div class="ws-title">小學數學工作紙 · Math Worksheet</div>
        <div style="font-size:10pt">Furry Red Ball Math Explorer</div>
      </div>
      <div style="font-size:12pt;font-weight:900;white-space:nowrap">
        得分 Score: ____ / ${questions.length === 1 ? 10 : 100}
      </div>
    </div>
    <div class="ws-meta-row">
      <div>姓名 Name: __________________</div>
      <div>班別 Class: __________</div>
      <div>日期 Date: ____________</div>
    </div>`;

  questions.forEach((q, index) => {
    const choices = q.printOptions
      ? `<div class="ws-mcq">${q.options.map((opt, i) =>
          `<span><span class="ws-mcq-circle"></span>${"ABCD"[i]}. ${esc(opt)}</span>`
        ).join("")}</div>`
      : "";

    let scratch = "";
    if (q.helperType === "tenframe") {
      scratch = `<div>
        <div class="ws-print-tenframe">${'<div class="ws-print-tf-cell"></div>'.repeat(10)}</div>
        <div class="ws-print-tenframe">${'<div class="ws-print-tf-cell"></div>'.repeat(10)}</div>
      </div>`;
    } else if (q.helperType === "p2_blocks" || q.helperType === "p2_groups") {
      const prompt = {
        sub: "畫十棒和一粒，表示退位。Draw tens and ones.",
        mul: "畫相同大小的組。Draw equal groups.",
        share: "先畫碟，再平均分。Draw plates, then share equally.",
        group: "圈出每組，再數組數。Circle equal groups, then count groups."
      }[q.mode] || "";
      scratch = `<div style="margin-top:5px">${esc(prompt)}</div>`;
    }

    html += `
      <div class="ws-item">
        <div class="ws-q-num">${index + 1}. ${esc(q.level)}</div>
        <div class="ws-q-zh">${esc(q.zh)}</div>
        <div class="ws-q-en">${esc(q.en)}</div>
        ${choices}
        <div class="ws-work-box">
          <div class="ws-scratchpad">
            <b>算草欄 Working Area</b>
            ${scratch}
          </div>
          <div class="ws-ans-zone">
            ${q.printOptions ? "" : '<div>橫式 Equation: <span class="ws-line"></span></div>'}
            <div>答案 Answer: <span class="ws-line"></span></div>
          </div>
        </div>
      </div>`;
  });

  if (includeAnswers) {
    html += `
      <section class="ws-answer-page">
        <div class="ws-answers-header">教師／家長答案頁 · Answer Key</div>
        <table class="ws-answer-table">
          <thead>
            <tr><th>題號</th><th>答案 Answer</th><th>解題步驟 Worked explanation</th></tr>
          </thead>
          <tbody>
            ${questions.map((q, index) => `
              <tr>
                <td>${index + 1}</td>
                <td>${esc(q.ans)}</td>
                <td>${esc(q.solutionZh)}<br>${esc(q.solutionEn)}</td>
              </tr>`).join("")}
          </tbody>
        </table>
      </section>`;
  }
  return html;
}
