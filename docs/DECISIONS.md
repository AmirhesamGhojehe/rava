# Design decisions

Record an accepted change with its context, example, alternatives, reason, compatibility impact, decision maker and linked issue. Keep proposed work in issues or the roadmap until it is approved.

## 001 · Founder-led review

**Accepted.** Anyone can contribute. The founder retains final authority over the official language, merges and releases. The project can invite reviewers without giving them release access. See [governance](../GOVERNANCE.md).

## 002 · One interpreter for English and Persian

**Implemented in 0.1.** Keyword aliases map to the same parser and evaluator. Persian and English are not separate dialects. A paired example or regression test should catch differences.

## 003 · Reproducible explanations

**Implemented in 0.1.** The evaluator saves operand values alongside the computed result. Reassigning an input later must not rewrite earlier explanations. The [working prototype](NEXT.md) adds an optional view of recent assignments. The founder will review the design before publication.
