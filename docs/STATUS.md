# RAVA project status

**2026-12-23 · Phase 00 · Project Foundation & AI Engineering Infrastructure**

The verified 0.3.0 source snapshot is on [main](https://github.com/AmirhesamGhojehe/rava/tree/main). [PR #1](https://github.com/AmirhesamGhojehe/rava/pull/1) contains the foundation changes for founder review. No release has been made. The [older checkpoint](NEXT.md) describes the state before import. Use this file and the [handoff](HANDOFF.md) for current delivery status.

## Evidence

| Check | Result |
| --- | --- |
| Baseline | [c2be9714](https://github.com/AmirhesamGhojehe/rava/commit/c2be9714ab9990b99febc01f7f49866601872de9), all 57 paths and file modes verified from a fresh clone |
| Linux x64, Node 22.24.0 and 24.24.0 | 106 primary tests and 43 Node tests passed per runtime. Zero failures or skips. All 15 CLI examples matched on both. |
| Documentation | 12 executable programs. 39 local links checked by `npm test` on the import and 69 on the foundation tree. |
| Offline editor | Byte-identical rebuild. Chromium 158 passed English, Persian, trace, CSV and error checks at desktop and mobile widths. |
| GitHub Actions | [Baseline](https://github.com/AmirhesamGhojehe/rava/actions/runs/51214573390) and [first PR run](https://github.com/AmirhesamGhojehe/rava/actions/runs/51215131432) passed on Node 22 and 24. Use [PR checks](https://github.com/AmirhesamGhojehe/rava/pull/1/checks) for the latest head. |
| Shared references | [Registry](ai/SKILLS.md) covers 10 upstream skills and 92 checked files. Two local installations were verified. No upstream skill code is tracked. |

## Boundaries and risks

- The founder retains final authority under [governance](../GOVERNANCE.md). At inspection, GitHub reported `main` as unprotected. The proposed CODEOWNERS entry routes review once present on the base branch. Branch rules and approval requirements remain a separate decision.
- The [CI workflow](../.github/workflows/test.yml) runs the existing Node suite and profit example on Ubuntu. The browser, secret scan and upstream registry checks were run separately. Cross-platform verification is still open.
- No change to interpreter behavior, diagnostics, architecture, product milestones, dependencies or licensing is included. The [product roadmap](ROADMAP.md) remains in effect. The [engineering roadmap](MASTER_ROADMAP.md) labels all later phases as proposals. There is no cross-language speed result.

## Next decision

Hesam should review [the Phase 00 diff](https://github.com/AmirhesamGhojehe/rava/pull/1/files) and decide whether to accept it. Keep Phase 01 on hold until a separate instruction.
