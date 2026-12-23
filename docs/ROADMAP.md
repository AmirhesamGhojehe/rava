# Rava roadmap

**Goal** — make the path from a formula to an understandable working program short enough for someone’s first lesson.

We will judge progress by whether a learner can predict a result, trace a mistake and reuse a calculation on a different dataset. Versions 0.2 and 0.3 are local prototypes. Later versions are proposals. The founder chooses scope after reviewing examples and feedback.

| Stage | What a learner can do | Evidence to collect |
| --- | --- | --- |
| 0.1 · working baseline | Run a calculation, filter a list and inspect a compact explanation in an offline editor or terminal | Run all tests, nine examples and the documented programs from a clean checkout |
| 0.2 · understand the answer | Trace a value across lines, including a reassigned input | [Snapshot example](NEXT.md), paired Persian and English tests, memory bound for loops |
| 0.3 · work with small tables | Explore a local CSV, select rows and calculate a grouped summary | Reproducible sample data, explicit handling of missing values and column errors |
| 0.4 · learn in two languages | Choose a language for the editor and its diagnostics independently from the code | The same examples produce the same values and error locations in each language |
| Toward 1.0 | Share programs with confidence across releases | Written semantics, compatibility tests, migration notes and a documented release process |

## First community experiment

Ask a learner to change the quantity in the sales example, explain the resulting profit, and calculate the average of sales over 100. Invite a short report of the first confusing line. Record only examples the learner chooses to share. Use that feedback to prioritize the next change.

Large additions such as a compiler, package registry or database drivers should begin with a concrete user problem and a small, measurable experiment.
