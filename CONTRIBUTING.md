# Contributing to Rava

English and Persian are welcome. **برای شروع می‌توانی فقط یک مثال کوتاه و نتیجه‌ای که انتظار داشتی بفرستی.** [راهنمای فارسی](README.fa.md)

You can contribute before you understand the interpreter. If an explanation surprised you, send us the smallest program that shows the problem, what you expected, and the actual output. Use fictional data.

## Pick a first task

See [three starter tasks](docs/START-HERE.md). Check existing issues and mention what you intend to change. To propose syntax or an incompatible change, open a language proposal with a before-and-after program and its trade-offs. Wait for design feedback before a large implementation.

## Make one change

1. Fork the repository. Clone your fork and create a topic branch, for example `git switch -c docs/first-list`.
2. Run `npm test` with Node.js 22 or 24. No installation step is required.
3. Add a regression test for behavior changes. For an example, add the source to `examples/`, an entry to `playground/lessons.json` before the scratch lesson and an expectation to `test.js`.
4. Edit source files. Rebuild the offline editor with `npm run build` after changing the interpreter, examples, template or lesson list. Include the regenerated file. Do not edit the generated HTML by hand.
5. Run `npm test` and `git diff --check`. If you touched the editor, try a Persian program, an English program and one invalid line at a narrow screen size.
6. Push the topic branch to your fork and open a pull request against `main`. Explain the problem, include a short example, and report which checks you ran. One logical change per request keeps review quick.

## Where the code lives

| File | Purpose |
| --- | --- |
| [rava.js](rava.js) | Tokenizer, parser, numeric model, evaluator and explanation records |
| [cli.js](cli.js) | UTF-8 input and terminal output |
| [test.js](test.js) | Interpreter, example and CLI regression tests |
| [playground/template.html](playground/template.html) | Offline editor UI and embedded help |
| [scripts/build.js](scripts/build.js) | Reproducible, offline HTML build |
| [scripts/docs-test.js](scripts/docs-test.js) | Executable documentation checks |

## How we review

Reproduce the problem first. Check that the example reads naturally, existing programs keep their meaning, diagnostics explain a fix and both writing directions remain usable. Identify uncertainty. Credit the people who contributed. Critique the program or idea without attacking the author. Harassment, insults and sharing private information are unacceptable.

If a report concerns a vulnerability, follow [private reporting guidance](SECURITY.md). For decision rights and feedback, read [Governance](GOVERNANCE.md).
