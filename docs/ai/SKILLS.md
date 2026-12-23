# RAVA skill registry

Use [SKILLS.lock.json](SKILLS.lock.json) to select the same upstream files in Codex and ChatGPT. For each entry, read `repository`, `commit`, `path`, `scope` and every listed blob. A reviewer can open `<repository>/blob/<commit>/<path>/SKILL.md` and inspect the companion files at that same revision. Never substitute the current default branch. The lock records what this checkout verified on 2026-12-23. Each environment manages its own installation.

## Sources and boundaries

| Key | Source revision | Notice | Files checked |
| --- | --- | --- | --- |
| T | [trailofbits/skills](https://github.com/trailofbits/skills/tree/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5) at `c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5` | [CC BY-SA 4.0](https://github.com/trailofbits/skills/blob/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/LICENSE), Trail of Bits | 85 in nine scopes plus the root license |
| O | [openai/skills](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431) at `49f948faa9258a0c61caceaf225e179651397431` | [Apache 2.0](https://github.com/openai/skills/blob/49f948faa9258a0c61caceaf225e179651397431/skills/.curated/gh-fix-ci/LICENSE.txt) in the skill directory | 6 including its license |

The 92 Git blobs include support files. We compared the complete path sets in each declared scope and recomputed every blob ID. The review covered entry points, scripts, references, metadata, prerequisites and access. It establishes source identity and suitability for the stated use. It provides no general permission to execute commands. Keep upstream copies and notices outside the tracked GPL-2.0-only project. Revisit licensing, attribution, assets and compatibility before any redistribution.

## Selection for this checkout

None of the ten was initially installed here. Two project-local copies were verified after installation. No global installation or change to the user's computer was made. ChatGPT installation and automatic discovery in other sessions remain unverified.

| Candidate | Pin and files | Use and limits | Disposition |
| --- | --- | --- | --- |
| [property-based-testing](https://github.com/trailofbits/skills/tree/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/plugins/property-based-testing/skills/property-based-testing) | T · 9 | Review generated inputs against an independent oracle such as the general evaluator. The current JS suite already uses reproducible samples. Introducing fast-check would need a dependency decision. | Installed locally for guidance |
| [open-sourcing](https://github.com/trailofbits/skills/tree/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/plugins/open-sourcing/skills/open-sourcing) | T · 11 | Import checklist. Reviewed both Bash helpers before use. They inspect Git metadata and filenames through Git and grep. RAVA retains its license and founder-led release policy. | Installed locally for readiness checks only |
| [differential-review](https://github.com/trailofbits/skills/tree/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/plugins/differential-review/skills/differential-review) | T · 7 | Future code diffs need history and tests. Named agent integrations are outside this pin's file scope. Keep sensitive reports private. | Reference only |
| [spec-to-code-compliance](https://github.com/trailofbits/skills/tree/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/plugins/spec-to-code-compliance/skills/spec-to-code-compliance) | T · 7 | Future specification review. Requires a plugin workflow and checker agent beyond the locked directory. | Standalone entry incompatible |
| [regression-hunt](https://github.com/trailofbits/skills/tree/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/plugins/regression-hunt) | T · 28 | Reproducible before/after investigations need independent agents and a separate evidence directory. See the review below. | Incompatible here, no campaign run |
| [second-opinion](https://github.com/trailofbits/skills/tree/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/plugins/second-opinion/skills/second-opinion) | T · 8 | Requires an external CLI and authenticated provider. Obtain explicit founder approval for the specific provider and scope. Never transmit private or uncommitted code. | Approval required, no external review |
| [gh-fix-ci](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431/skills/.curated/gh-fix-ci) | O · 6 | Its Python helper reads PR checks and logs via Git and authenticated `gh`. The local CLI lacks a login. The GitHub connection can report runs separately. Minimize log disclosure and obtain explicit approval before applying any fix plan. | Blocked for local use, no helper run |
| [address-sanitizer](https://github.com/trailofbits/skills/tree/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/plugins/testing-handbook-skills/skills/address-sanitizer) | T · 3 | Instrument native or unsafe FFI targets with a supported compiler and runtime in an isolated test build. | Deferred until such a target exists |
| [cargo-fuzz](https://github.com/trailofbits/skills/tree/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/plugins/testing-handbook-skills/skills/cargo-fuzz) | T · 3 | Requires a Rust crate, nightly Cargo tooling, a bounded campaign and local artifact storage. | Deferred until Rust is in scope |
| [writing-lean-proofs](https://github.com/trailofbits/skills/tree/c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5/plugins/writing-lean-proofs/skills/writing-lean-proofs) | T · 9 | Formal work would require a pinned Lean 4 and Lake project with explicit proof assumptions. | Deferred until founder approval |

### Regression plugin review

The complete `plugins/regression-hunt` v1.2.0 scope includes a coordinator plus six companion skills, the manifest, docs, examples, `references/evidence.md`, five Python helpers, tests and packaging files. All 56 local Markdown references resolved within this scope. The coordinator uses sibling skills, `../../docs`, `../../references` and `../../scripts`. Installing just the coordinator breaks those paths.

The helpers export Git revisions, seal evidence, bind host records, lock a registry and render reports. They require Python 3.13 or higher, uv, Git supporting `check-attr --source`, POSIX file locks and a writable evidence directory outside the plugin. This environment's default Python was 3.12.16. Reproduction, replay and adjudication also require separate authorized agents and execution records. We inspected the plugin statically. Its tests and helpers were not executed.

## Reproduce the checks

Use a fresh shell from the repository root with Git and Node 22 or 24. Review the lock and [verification script](../../scripts/verify-skills.js) before running them. The fetches below download public revisions into new bare repositories, with no checkout of upstream code. The verifier reads local objects and checks regular files, path sets, entry points and blob IDs.

```sh
set -eu
work="$(mktemp -d)"
tob=c8b882174a4a67ef0ff56ea9eb1f02fd62e764e5
oai=49f948faa9258a0c61caceaf225e179651397431
git init -q --bare "$work/trail.git"
git init -q --bare "$work/openai.git"
git -C "$work/trail.git" fetch --no-tags --depth=1 https://github.com/trailofbits/skills.git "$tob"
git -C "$work/openai.git" fetch --no-tags --depth=1 https://github.com/openai/skills.git "$oai"
node scripts/verify-skills.js "$work/trail.git" "$work/openai.git"
```

Expect 10 skills and 92 files. Stop on any mismatch. Review the files and upstream licenses before installing. Where the Codex installer is available, continue in the same shell for the two local selections only. Use a fresh checkout with no existing `.agents` directory. Preserve any pre-existing installation and compare its files separately.

```sh
installer="${CODEX_HOME:-$HOME/.codex}/skills/.system/skill-installer/scripts/install-skill-from-github.py"
test -f "$installer"
test ! -e .agents
test ! -L .agents
python3 "$installer" --repo trailofbits/skills --ref "$tob" --method download \
  --path plugins/property-based-testing/skills/property-based-testing \
         plugins/open-sourcing/skills/open-sourcing --dest "$work/skills"
node scripts/verify-skills.js "$work/trail.git" "$work/openai.git" "$work/skills"
printf '\n/.agents/skills/\n/.agents/NOTICE.md\n/.agents/LICENSE.trailofbits\n' >> "$(git rev-parse --git-path info/exclude)"
mkdir .agents
git -C "$work/trail.git" show "$tob:LICENSE" > .agents/LICENSE.trailofbits
printf '%s\n' 'Trail of Bits, property-based-testing and open-sourcing, unmodified' \
  "https://github.com/trailofbits/skills/tree/$tob/plugins" \
  'CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/' > .agents/NOTICE.md
mv "$work/skills" .agents/skills
node scripts/verify-skills.js "$work/trail.git" "$work/openai.git" .agents/skills
git status --short
```

Check discovery on the next Codex turn. If project-local skills are unsupported, keep this document and the locked upstream versions as references. An installation does not approve provider access, global activation, toolchain changes or execution of scripts. Ask the founder before materially expanding the stack. For any proposed addition, record exact URL, revision, purpose, fit, license, risks, access and installation status. Review the diff and recheck all files on every pin update.

## Proposed RAVA-specific skills

These are plans, with no generated stubs. The last two are reconstruction proposals. At the relevant approved milestone, give each skill a focused `SKILL.md`, positive and negative verification examples, and only the resources and reviewed helpers it needs. Validate the trigger, output and limits before activation.

| Candidate | Earliest proposed need | Scope and example of verification |
| --- | --- | --- |
| rava-language-design | 01 | Review a rule using equivalent bilingual programs and an ambiguous case. |
| rava-compiler-engineering | 05 | Check lowering against the interpreter on an accepted and a rejected input. |
| rava-llvm-engineering | 07, conditional | Compare a proposed LLVM target with reference results and reject unsupported features. |
| rava-memory-management | 10 | Trace ownership and show that a resource-limit failure leaves the runtime usable. |
| rava-performance-benchmarking | 06 | Reproduce medians on fixed inputs and flag a faster but incorrect output. |
| rava-security-audit | 14 or 18 | Review a capability boundary with one permitted and one denied operation. |
| rava-automated-testing | 02 | Replay a fixed seed and demonstrate that a known failing fixture is detected. |
| rava-formal-verification | 19, conditional | Check one approved claim and reject a proof with a missing assumption. |
| rava-documentation | 01 | Run a documented example and flag an incorrect expected answer. |
| rava-code-review | 02 | Identify observable behavior changes in a diff and distinguish a comment-only change. |
| rava-release-engineering | 17 or 21 | Compare clean builds and catch an omitted notice in a dry run. |
| rava-localization-unicode | 03 | Check bidirectional text and compare valid and malformed diagnostic spans. |
