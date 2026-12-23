# Phase 00 handoff

**Initial evidence captured 2026-12-23 01:08 UTC · Follow-up 2026-12-23 · Founder review requested**

[Official repository](https://github.com/AmirhesamGhojehe/rava) · [PR #1](https://github.com/AmirhesamGhojehe/rava/pull/1) · [PR commits](https://github.com/AmirhesamGhojehe/rava/pull/1/commits) · [Latest checks](https://github.com/AmirhesamGhojehe/rava/pull/1/checks)

## Decision requested

Amirhesam Ghojehe (Hesam) should review the foundation changes on `chore/phase-00-foundation` against `main`. After the independent ChatGPT review reported by the founder, the requested verifier regression tests were added. Only the founder decides whether to merge. This handoff requests no tag, release, toolchain choice or Phase 01 implementation.

## Import and provenance

GitHub reported an empty public repository with default branch `main` and no refs. The authenticated login and owner both matched `AmirhesamGhojehe`. An initial integration write was denied. Access was rechecked after the founder enabled the connector for this repository. Only the verified account was used.

| Evidence | Value |
| --- | --- |
| Input | `Rava-0.3.0.zip`, SHA-256 `1a4419f1c00ac9aa4c3957fa1b3b75fbb4b844874a9907af833f61cb912a2605` |
| Source checkpoint recorded by Git archive | `3368d84e71617007dffd90b092ff7bc31750aade` |
| Empty-repository initialization | [1346d8ab](https://github.com/AmirhesamGhojehe/rava/commit/1346d8ab24269b2e184ba67d575888ccf2c62d7f) added the original workflow alone. This bootstrap skipped CI because no interpreter or tests existed yet. |
| Full import on main | [c2be9714ab9990b99febc01f7f49866601872de9](https://github.com/AmirhesamGhojehe/rava/commit/c2be9714ab9990b99febc01f7f49866601872de9) · `chore: import verified RAVA 0.3.0 baseline` |
| Git tree | `22d4162a55b3978e27b0f4b9c01c080f318773c2` · all 57 files directly under the repository root with original modes, including executable `cli.js` |
| Standalone editor SHA-256 | `f67a4b25c3ba7bc5764baa5a7875d15786c08421da1ee49cfa961cddb107752f` |

The GitHub connection required a single-file first commit before it could accept a Git tree. The complete import and subsequent updates used verified trees and fast-forward ref updates. A fresh public clone confirmed the import and both test runs. No previous development history, secrets, datasets beyond the fictional example or setup archives were published.

## Branch changes

| Verified commit | Change |
| --- | --- |
| [3314aff7](https://github.com/AmirhesamGhojehe/rava/commit/3314aff77cf12a73a38b85d3af6544668bddc5c2) | Set [CODEOWNERS](../.github/CODEOWNERS) to the founder, added [operating rules](../AGENTS.md) and appended decision 004 to the [existing log](DECISIONS.md). |
| [aae1177d](https://github.com/AmirhesamGhojehe/rava/commit/aae1177d523d14a4002a11d9e1d92f292003e303) | Added [phase gates](MASTER_ROADMAP.md) alongside the archived product plan. |
| [22dc94da](https://github.com/AmirhesamGhojehe/rava/commit/22dc94dabac1938da4bb4cec061222b7e15af94e) | Added the [registry](ai/SKILLS.md), [lock](ai/SKILLS.lock.json) and [local verification command](../scripts/verify-skills.js). |
| [4cc98f67](https://github.com/AmirhesamGhojehe/rava/commit/4cc98f67dd3edbe3a73a697c099a73b0aa35b468) | Original handoff and status. |
| Final test follow-up | [Permanent verifier tests](../tests/verify-skills.test.js), status and handoff update. Run `git log -1 --format=%H -- docs/HANDOFF.md` on the PR branch to resolve the follow-up commit. |

## Reproduction and results

Run from a clean checkout on Node 22 or 24, with no npm install. The [registry instructions](ai/SKILLS.md) describe the separate check for upstream objects.

```sh
git status -sb
git rev-parse 'main^{tree}'
npm test
npm run start
node cli.js examples/01-profit.rava
node cli.js --trace examples/10-history.rava
node cli.js --csv examples/orders.csv examples/11-orders.rava
echo 'why (80 - 50) * 7' | node cli.js -
npm run build
node scripts/build.js --check
git diff --exit-code -- Rava.html
git diff --check main...HEAD
```

- **Runtime.** On Linux x64, Node 22.24.0 and 24.24.0 each passed 106 primary and 43 Node tests, with 0 failures and 0 skips. The documentation checks ran 12 programs. The import checked 39 local links and the foundation checked 69. A separate recursive check included nested skill and font documentation.
- **Examples.** All 15 CLI programs matched expected results, with the supplied CSV for 11, 12 and 15. Start and example 01 printed 120. The trace kept the original margin 30 and profit 120. Grouped sums were Berlin 23, Hamburg 14 and Leipzig 7, totaling 44. Standard input produced 210.
- **Browser.** Chromium 158.0.8127.0 ran the local file offline at 1440 × 900 and 390 × 844. Editing quantity changed 120 to 210. Clicking a history item selected line 3. Editing the first CSV quantity changed 44 to 47.5. The Persian program returned 120 and division by zero showed a Persian diagnostic. There were no page errors or HTTP requests. An unavailable system browser was replaced with an isolated test binary outside the project.
- **CI.** [Main run](https://github.com/AmirhesamGhojehe/rava/actions/runs/51214573390) and [PR run on 22dc94da](https://github.com/AmirhesamGhojehe/rava/actions/runs/51215131432) each passed both jobs. The workflow retains read-only contents access, pinned action commits, disabled checkout credential persistence and a five-minute timeout. Check the latest PR head before merging.
- **Safety and licensing.** Gitleaks 8.30.1 and a separate path and content review found no credential matches in the reviewed history. These checks do not guarantee absence of sensitive content. GPL-2.0-only, all four font files, the SIL OFL 1.1 notice and its embedded copy are preserved.
- **Skills.** Verified 91 files across ten scopes plus one root license. Both Node versions accepted the complete sources and installed copies. They rejected altered blob IDs, incomplete scope, an incorrect entry point, extra files, symlinks and modified local content. The installer walkthrough also passed in a disposable checkout. No external review was invoked.
- **Benchmark smoke check.** `npm run bench` completed all seven workloads on Node 24.24.0. Only 0.3.0 was timed. No performance target or cross-language comparison was tested.

## Final regression-test follow-up

The founder requested permanent, offline tests of the existing verifier before merging PR #1. The new suite calls the unmodified CLI as a child process with temporary copies of the script, synthetic lock, two local Git repositories and an installed skill directory. Each test has its own fixture, removed on completion. Git uses an isolated configuration and identity, no remotes, empty init templates, disabled transports and disabled lazy fetching. No upstream files, credentials, actual installed skills or network requests are needed.

The 25 cases include three successful checks and 22 rejection cases. They exercise pinned revisions, malformed and inconsistent locks, unavailable commits, duplicate paths, incorrect hashes, changed scope membership, modified/missing/extra files in Git and installed directories, and symbolic links in Git and installed file, directory and skill-root positions. The tests verify process exit codes and diagnostics. They check the verifier's existing contract without changing its behavior or claiming full schema validation.

```sh
node --test tests/verify-skills.test.js
npm test
npm run start
git diff --check
```

On Linux x64, Node 22.24.0 and 24.24.0 each passed 106 primary and 68 Node tests (174 total), including all 25 new cases, with zero failures or skips. The build check, 12 documented programs and 70 local links passed. The existing `tests/*.test.js` glob already includes the suite, so package scripts, dependencies and the GitHub Actions workflow remain unchanged. Actual filesystem symlink tests require a filesystem and OS account that can create symlinks. No separate macOS or Windows run was performed.

The [original handoff CI](https://github.com/AmirhesamGhojehe/rava/actions/runs/51215496056) passed both Node jobs. Verify the updated commit using [latest PR checks](https://github.com/AmirhesamGhojehe/rava/pull/1/checks) before the founder accepts the follow-up. No repository settings, merge, release or Phase 01 work is authorized by this change.

## Review checklist

| State | Item |
| --- | --- |
| DONE | Verify owner, target, original archive, baseline tree, remote SHA and clean-clone results. |
| DONE | Validate the CI matrix, product files, original decisions and ownership change. |
| DONE | Review ten pins, install two appropriate local skills, keep notices and document the other eight dispositions. |
| DONE | Submit the foundation branch and PR with reproducible evidence for founder review. |
| DONE | Add permanent offline verifier regressions and pass the full local Node 22/24 matrix. |
| PROPOSED | Phases 01–22 and twelve project skills, including two reconstructed proposals. No stubs or new toolchains were added. |

Open limits include an unprotected main branch, local-only skill discovery, the independent-agent and Python requirements of the regression plugin, and no authenticated local GitHub CLI. The GitHub connection handled repository writes and CI inspection. See [status](STATUS.md) for the review gate.
