# Phase 01.1 handoff

**2026-12-26 · Reference Interpreter Audit · Independent review requested**

[Official repository](https://github.com/AmirhesamGhojehe/rava) · [Approved baseline](https://github.com/AmirhesamGhojehe/rava/commit/2a6d5427d64b0cd785eff1eae9a2b27bf87a9bc7) · [Phase 00 handoff](https://github.com/AmirhesamGhojehe/rava/blob/2a6d5427d64b0cd785eff1eae9a2b27bf87a9bc7/docs/HANDOFF.md) · [Current status](STATUS.md)

## Scope and deliverable

Founder approval (2026-12-24) covers Phase 01 scope and acceptance criteria and execution of Phase 01.1 only. [Decision 005](DECISIONS.md#005--phase-01-scope-and-011-audit-authorization) records that authorization. The current [engineering roadmap](MASTER_ROADMAP.md) preserves the remaining phases and their proposed gates. No new language semantics or changes to the interpreter were authorized or implemented.

- Target branch: docs/phase-01-language-spec.
- Base: 2a6d5427d64b0cd785eff1eae9a2b27bf87a9bc7, tree acb03543c88ae73d18b634b253155f9726458eb6. PR #1 merged; owner and remote verified and tracked working tree clean before branching.
- The [audit](spec/REFERENCE-AUDIT.md) identifies source line ranges, existing automated assertions and coverage gaps for the tokenizer, parser, numeric model, aliases, evaluator, data operations, diagnostics, limits and speculative integer optimization. The 85 executable observation groups reproduce the findings and representative limits on both supported Node versions. They are documentation evidence, not new permanent tests or approved rules.
- Submit this branch for review only. The last commit touching this handoff is available via git log -1 --format=%H -- docs/HANDOFF.md. Use the PR checks for the exact head; the [baseline main CI](https://github.com/AmirhesamGhojehe/rava/actions/runs/51218603077) is historical evidence.

## Reproduction

From the repository root, using Node 22 or 24, no package install.

```sh
git status -sb
git log -5 --oneline
npm test
npm run start
node cli.js --trace examples/10-history.rava
node cli.js --csv examples/orders.csv examples/11-orders.rava
echo 'why (80 - 50) * 7' | node cli.js -
node scripts/build.js --check
awk '/^```js$/{p=1;next} /^```$/{p=0} p' docs/spec/REFERENCE-AUDIT.md | node
git diff --check
```

On Linux x64, Node 22.24.0 and 24.24.0 each passed 174 existing tests (106 primary and 68 Node tests including 25 registry verifier tests), zero failures/skips. All 85 manual observation groups passed on both. All 15 CLI examples matched their expected last outputs. The profit, trace, CSV and stdin smoke commands returned 120, original margin 30/profit 120, grouped 23/14/7 summing to 44, and 210. The offline HTML was rebuilt byte-identically and the existing 12 documented programs and 62 local links passed. Chromium 158 passed the existing offline browser smoke check at 1440 × 900 and 390 × 844, with no HTTP requests or page errors. The local skill lock was checked against both cached Git repositories and installed copies (92 files). The existing CI workflow and permanent suite are unchanged.

The browser smoke check is narrower than exhaustive UI validation. No separate macOS/Windows run, formal proof, code coverage measurement or external review was performed. No dependency or language bug repair was made. The project keeps the founder's decision authority and GPL-2.0-only licensing.

## Findings and review gate

| Finding | Decision or follow-up needed |
| --- | --- |
| A1 | Identifier Unicode repertoire and normalization (astral letters rejected despite broad documentation) |
| A2–A3 | Blank CSV record policy, numeric inference and conversion for mixed decimal-comma columns |
| A4 | Empty-list elementwise behavior and type/equality contracts |
| A5–A6 | Compact explanations, control dependencies, error category and position/parity contract |
| A7–A8 | Existing differential generator covers one direction/one parity; one missing-operand test does not execute the general interpreter after the default path throws |

The findings are not yet approved defects to repair or rules to preserve. Ask ChatGPT to independently review the evidence and completeness of the matrix, then ask the founder to resolve or defer semantics and authorize the next narrow specification milestone. Do not start Phase 01.2, merge, or release until explicitly instructed.
