# P1 Math HK · Furry Red Ball Math Explorer

Interactive, bilingual (繁中 / English) P1–P2 maths sandbox tutor for Hong Kong early-primary students — with direct-manipulation toys, guided Socratic beats, and a real printable A4 worksheet generator.

Live site: **https://furryredball.github.io/P1-Math-HK/**

## What's inside

Zero-build static web app using native ES Modules (`index.html`, `styles/`, `src/`) — no bundler required. The only external dependency is three.js r128 from cdnjs for the 3D shapes module (with a built-in SVG fallback if WebGL is unavailable).

| Island | 內容 | Focus |
|---|---|---|
| 1 | 十格陣海灣 (Make-10 Cove) | Magnetic Make-10 addition, Break-10 subtraction, missing addend |
| 2 | 應用題市集 (Story Market) | Interactive comparison bars, MTR two-step word problems, HK$50 money & change |
| 3 | 點心退位碼頭 (Borrowing & Dim Sum) | Unbundling base-10 borrowing, dim sum multiplication groups, cookie sharing & grouping |
| 4 | 🏆 奧數高峰 (Olympiad Peak) | Queue overlap painter, interactive log sawing cuts, synchronized age-difference timeline |
| 5 | 3D 立體實驗室 (3D Shape Lab) | Tap-to-count 3D solids (faces, curved surfaces, vertices, straight edges), everyday objects, and 4-solid comparison gallery |

## Features

- **Kid-first "Sunlit Playroom" UI** — glare-free alabaster paper canvas, translucent frosted top bar, 56px+ tactile touch targets, fluid pointer drag with momentum projection & rubber-banding, and an on-screen number pad so tablet keyboards never cover the workspace.
- **Guided Socratic beats & spotlighting** — new or tricky skills start with short interactive discovery beats and UI spotlights before fading into independent practice and fluent mental-math challenges.
- **No-repeat question cycle** — each skill deals every question in its pool once before any repeat. The cycle is stored in this browser (`localStorage` key `redball_seen_v1`), so a reload continues it. Printed worksheets contain distinct questions, and a skill with fewer questions than the sheet prints short.
- **Procedural Web Audio SFX** — lightweight, zero-asset tactile sound effects (with a mute toggle in the top bar).
- **Interactive 3D raycast counting** — tap faces, curved surfaces, straight edges, or vertices on rotatable three.js solids to mark and count them with rising musical tones.
- **Parent Gate & Analytics** — 1.2s press-and-hold Parent Hub with total questions done, right/wrong ratio bar, most-missed question types ranking, 16-skill Mastery Matrix (`redball_stats_v6`, auto-migrated from `redball_stats_v5`), misconception tracking, and 1-click **Targeted Weak-Skill 10-Question A4 Worksheet** printing with worked answer keys.

## Local development

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Verification

```bash
python3 scripts/check_zh_hk.py
node scripts/check_questions.mjs
python3 scripts/test_core.py
```

- `scripts/check_zh_hk.py` enforces Hong Kong Traditional Chinese (`Big5-HKSCS`) across all `.html`, `.md`, and `.js` files.
- `scripts/check_questions.mjs` fails if a skill repeats a question before its pool is used up, if a reload forgets that cycle, or if a worksheet repeats a question.
- `scripts/test_core.py` fuzzes 1,200 generated questions, Socratic beats, misconception detection, `v5 → v6` mastery migration, no-repeat cycles, and duplicate-free worksheets. It runs in JavaScriptCore when that runtime is present, otherwise in Node.

GitHub Actions runs the same three commands on every push and pull request.

---

Furry Green Pets · family learning tooling
