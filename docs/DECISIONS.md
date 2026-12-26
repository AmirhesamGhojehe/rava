# Design decisions

Record an accepted change with its context, example, alternatives, reason, compatibility impact, decision maker and linked issue. Keep proposed work in issues or the roadmap until it is approved.

## 001 · Founder-led review

**Accepted.** Anyone can contribute. The founder retains final authority over the official language, merges and releases. The project can invite reviewers without giving them release access. See [governance](../GOVERNANCE.md).

## 002 · One interpreter for English and Persian

**Implemented in 0.1.** Keyword aliases map to the same parser and evaluator. Persian and English are not separate dialects. A paired example or regression test should catch differences.

## 003 · Reproducible explanations

**Implemented in 0.1.** The evaluator saves operand values alongside the computed result. Reassigning an input later must not rewrite earlier explanations. The [working prototype](NEXT.md) adds an optional view of recent assignments. The founder will review the design before publication.

## 004 · Official repository and initial import

**Accepted by Amirhesam Ghojehe for Phase 00, 2026-12-23.** The founder selected [AmirhesamGhojehe/rava](https://github.com/AmirhesamGhojehe/rava) as the authoritative public repository. Import the verified 0.3.0 snapshot at the root of an empty `main`. Keep the foundation work on `chore/phase-00-foundation` so reviewers can compare the original files with the setup changes. Combining them would obscure the recovered baseline.

The founder retains review, merge and release authority under [governance](../GOVERNANCE.md). The initial source import changes no language behavior or licensing and authorizes no release. The later engineering phases remain proposals.


## 005 · Phase 01 scope and 01.1 audit authorization

**Accepted by Amirhesam Ghojehe on 2026-12-24.** The founder approved the Phase 01 scope and acceptance criteria in the engineering roadmap, and requested execution of Phase 01.1 only against the verified main commit 2a6d5427d64b0cd785eff1eae9a2b27bf87a9bc7. The [reference audit](spec/REFERENCE-AUDIT.md) maps current documented intent to source and tests, reproduces observations and identifies discrepancies, undecided behavior and missing coverage.

This authorization changes the project work scope only. It accepts no new grammar, numeric, Unicode, diagnostic, API or other language semantics, no architecture choice and no dependency. Keep the 0.3.0 behavior intact. All proposed decisions in the audit remain open. Submit the documentation-only branch for independent ChatGPT and founder review; no merge, release or Phase 01.2 implementation is authorized.
