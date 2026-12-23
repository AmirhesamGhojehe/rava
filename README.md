# Rava · رَوا · 0.3.0 preview

[راهنمای فارسی](README.fa.md) · [Try the examples](examples) · [Roadmap](docs/ROADMAP.md) · [Contribute](CONTRIBUTING.md)

**What if you could ask a program why it got an answer?**

Rava is a small programming language for people learning to solve problems with data. Write a calculation in English or Persian. Use `show` for the value and `why` for the arithmetic that produced it.

```rava
price = 80
cost = 50
qty = 4
profit = (price - cost) * qty
why profit
```

The command-line interpreter prints

```text
profit = (80 - 50) × 4
       = 30 × 4
       = 120
```

Change `qty` to `7`. The two intermediate expressions change and the answer becomes `210`. The same interpreter runs this program in Persian.

```rava
قیمت = ۸۰
هزینه = ۵۰
تعداد = ۷
سود = (قیمت - هزینه) × تعداد
چرا سود
```

## Run it

**Browser.** Download [Rava.html](Rava.html) using GitHub’s download button and open the saved file in a modern browser. It works offline. The editor, help and diagnostics are in Persian. The code accepts both languages. Choose «مثال‌ها» for the examples and «برنامهٔ من» for an empty editor.

**Terminal.** Use Node.js 22 or 24 in the repository directory. There are no package dependencies to install.

```sh
node cli.js examples/01-profit.rava
node cli.js --trace examples/10-history.rava
node cli.js --csv examples/orders.csv examples/11-orders.rava
npm test
```

## Work with data

```rava
sales = [80, 120, 90, 150]
large = sales[sales >= 100]
show large
why mean(large)
```

The filter keeps `[120, 150]`. The average is `135`. Try `chart sales` to draw a bar chart. You can also write conditionals, loops, one-expression functions and checks. See the [language notes](docs/LANGUAGE.md) and [fifteen working programs](examples).

## What we want to build

A learner should be able to start with a question, write a small program, explain the answer to someone else and spot a mistake. Our first test of that idea is whether a beginner can follow a calculation across several lines.

**0.3.0 development snapshot.** Trace assignments, calculate with exact fractions, work with lists and group small tables. The last 48 bindings are available to explanations. The host chooses the CSV. Programs cannot open arbitrary files.

Open the third lesson (سود هر شهر). The editor supplies five fictional orders. The result is 44 split across Berlin (23), Hamburg (14) and Leipzig (7). Click داده‌ها to paste or select a local CSV. The code download excludes your data.

See the [checkpoint and benchmarks](docs/NEXT.md) and [decision log](docs/DECISIONS.md). This is an unpublished working build for founder review.

## Build Rava with us

Anyone can propose a change, report a confusing explanation, review a patch or submit a pull request in English or Persian. Start with [one small task](docs/START-HERE.md). Feedback from first-time programmers is especially useful.

The owner of the official repository is Rava’s founder and lead maintainer. The founder makes the final decisions about language semantics, merges into the official branch and releases. See [governance](GOVERNANCE.md) for the review process and [contributing](CONTRIBUTING.md) to run tests or make a change.

## License

Rava’s original code, examples and documentation are available under [GPL-2.0-only](LICENSE). The embedded fonts carry their own [SIL Open Font License notices](playground/fonts/OFL.txt).
