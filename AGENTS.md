# Agent notes

The live app is `index.html` plus `src/` and `styles/`. Question text, ranges, and the no-repeat cycle live in `src/generators/` and `src/tutor/adaptive.js`.

| Rule | Enforced by |
|---|---|
| zh-HK copy uses Big5-HKSCS characters, not Simplified Chinese | `python3 scripts/check_zh_hk.py`, run in `.github/workflows/check.yml` |
| A skill does not repeat a question until that skill's pool has been shown once, including after reload; the 53 − 29 sample is saved in the cycle | `node scripts/check_questions.mjs`, run in `.github/workflows/check.yml` |
| A worksheet does not repeat a question, and a pool smaller than the sheet prints short | `node scripts/check_questions.mjs`, run in `.github/workflows/check.yml` |
| Generated questions stay playable, and mastery migration still loads | `python3 scripts/test_core.py`, run in `.github/workflows/check.yml` |
