# RAVA engineering roadmap

**Phase 00 is complete and merged. The founder approved Phase 01 scope and acceptance criteria on 2026-12-24. Only Phase 01.1 (Reference Interpreter Audit) is authorized for execution at this milestone.** The original headings for 01–22 could not be recovered. Phases 02–22 remain proposals. Phase 01.2 and any new language semantics require separate founder authorization after review. No dates, backend, toolchain or release commitments follow from this list.

The [product roadmap](ROADMAP.md) remains the guide to learner outcomes. It covers the 0.1 baseline, 0.2 assignment traces, 0.3 local CSV tables, proposed 0.4 bilingual editing and diagnostics, and compatibility toward 1.0. Engineering phases and product versions have separate numbering. See [language notes](LANGUAGE.md), the [0.3 checkpoint](NEXT.md) and [accepted decisions](DECISIONS.md).

## Authorized work

| Phase | Objective | Evidence required to close |
| --- | --- | --- |
| 00 | Project Foundation & AI Engineering Infrastructure | Match the archive digest and tree, verify the import on remote `main`, test both Node versions, review the ten pinned sources, publish the registry and governance changes on a separate branch, verify its SHA, record CI and submit a handoff for founder review. Open a PR where permitted. |
| 01 | Language specification and invariants — scope and acceptance criteria approved; 01.1 audit submitted for independent review | Give every approved grammar, numeric, error and parity rule a runnable example or counterexample. Compare equivalent Persian and English results and locations. List undecided cases. The [reference audit](spec/REFERENCE-AUDIT.md) is evidence toward this gate; the entire phase is not yet complete. |

## Proposed phases 02–07 · Define and evaluate

| Phase | Objective | Proposed exit test |
| --- | --- | --- |
| 02 | Reference interpreter correctness | Run regression, seeded property and differential suites with limits exercised at and beyond each boundary. Explain or resolve every discrepancy. |
| 03 | Lexer, parser and diagnostics | Check Unicode normalization, spans, malformed syntax and recovery against paired bilingual fixtures with stable locations. Connect this work to the 0.4 product goal. |
| 04 | Semantic analysis and type rules | Record a founder decision after comparing candidate rules on the same corpus. Check all affected programs and document compatibility changes. |
| 05 | Intermediate representation | Specify operations and lowering. On the agreed subset, compare values, errors and observable traces against the reference interpreter. |
| 06 | Execution experiments | Run the same verified workloads for viable AST, bytecode, VM and native candidates. Record correctness, timing, memory, portability and exclusions. |
| 07 | Compiler architecture decision | Present an RFC comparing implementation languages, LLVM and other backend options, maintenance and portability costs. Record the founder's choice or deferral. |

## Proposed phases 08–15 · Build and test

| Phase | Objective | Proposed exit test |
| --- | --- | --- |
| 08 | Compiler and runtime prototype | Compile and run the approved subset end to end. Match reference outputs and errors for every program in that subset. |
| 09 | Optimization and performance | Reproduce benchmark runs with hardware, versions, inputs, warmups and variability. Validate transformations against the reference, including fallback paths. |
| 10 | Memory model and runtime safety | Document lifetime, ownership and limits. Exercise allocation failure and resource boundaries. Record sanitizer and fuzz results where relevant. |
| 11 | Concurrency and parallelism | Test the approved memory and scheduling model on repeated data workloads. Check determinism promises and investigate race reports. |
| 12 | Core standard library | Cover the approved numeric, collection, string, Unicode and error APIs with examples, boundary tests and compatibility checks. |
| 13 | Data analytics | Run reproducible CSV, missing-value, aggregation and interchange fixtures. Verify expected tables, ordering, limits and failure cases. |
| 14 | Safe I/O and interoperation | Document capabilities for files, networks and FFI. Demonstrate permitted operations and denied access for each supported boundary. |
| 15 | Developer tools | On shared sample programs, test CLI behavior, formatter stability, lint, debugging or tracing, and editor protocol integration against the approved feature set. |

## Proposed phases 16–22 · Prepare and sustain

| Phase | Objective | Proposed exit test |
| --- | --- | --- |
| 16 | Playground and education | Run offline lessons with keyboard access, narrow layouts and both writing directions. Record consented learner observations and unresolved accessibility issues. |
| 17 | Cross-platform builds and distribution | Rebuild and smoke-test packages in a documented macOS, Linux and Windows matrix. Explain any reproducibility differences. |
| 18 | Security and resilience | Review the threat model, dependencies, fuzz results and resource limits. Retest remediations and record owners for residual risks privately where needed. |
| 19 | Formal verification experiments | Select a justified critical rule or optimization. Reproduce proof checks with explicit assumptions, or record the rationale for deferral. |
| 20 | Ecosystem and community | Trial a contribution from proposal to review. Validate contributor documentation, library strategy and compatibility guidance against feedback. |
| 21 | Release candidate | Rebuild artifacts from a clean checkout, exercise migrations, review security and performance evidence and list reproducible limitations and release blockers. |
| 22 | RAVA 1.0 and sustained development | Require explicit founder release approval. Verify distributed artifacts and publish usage, support, compatibility and long-term research policies. |

## How to evaluate performance

A 10× speedup is a research goal on defined workloads. Before comparing implementations, agree on inputs, correct outputs, measurement boundaries and baselines. Preserve raw results and record negative findings. The archived 0.1 and 0.3 timings concern selected RAVA workloads on one machine. They establish no cross-language ranking.
