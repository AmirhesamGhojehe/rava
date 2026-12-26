# Phase 01.1 — Reference interpreter audit

**Audit begun 2026-12-24 · Verification completed 2026-12-26 · RAVA 0.3.0 · Evidence for independent review**

## Scope and provenance

Amirhesam Ghojehe approved the Phase 01 scope and acceptance criteria on 2026-12-24 and authorized only the 01.1 reference audit. This document describes the existing implementation and tests. Approval of the audit scope does not approve any new language semantics, grammar, error contract, implementation, dependency, API stability promise, or compatibility break. All proposals below remain undecided. No repairs, schema changes, new automated test files, or Phase 01.2 work are included.

The audited reference is [main at 2a6d5427d64b0cd785eff1eae9a2b27bf87a9bc7](https://github.com/AmirhesamGhojehe/rava/commit/2a6d5427d64b0cd785eff1eae9a2b27bf87a9bc7), tree `acb03543c88ae73d18b634b253155f9726458eb6`. The authenticated owner and login both matched `AmirhesamGhojehe` (repository ID 1507893384). [Phase 00 PR #1](https://github.com/AmirhesamGhojehe/rava/pull/1) is merged, its [main CI](https://github.com/AmirhesamGhojehe/rava/actions/runs/51218603077) passed, and the local working tree and remote main matched before creating `docs/phase-01-language-spec`. The interpreter, CLI, existing language tests, examples, browser sources, generated HTML and package manifest match the [original 0.3.0 import](https://github.com/AmirhesamGhojehe/rava/commit/c2be9714ab9990b99febc01f7f49866601872de9).

Sources of documented intent are [LANGUAGE.md](../LANGUAGE.md), [English README](../../README.md), [Persian README](../../README.fa.md), [decisions 001–004](../DECISIONS.md) and [product roadmap](../ROADMAP.md). The roadmap's 0.4 language-selector and error-parity goals remain future goals. The [engineering roadmap](../MASTER_ROADMAP.md) defines the approved Phase 01 exit criteria. The local [skill registry and lock](../ai/SKILLS.md) were read and all 92 locked files plus both locally installed scopes were reverified with the existing local Git objects. The property-based testing guidance was used to assess the existing differential oracle and generator. No external reviewer, plugin workflow, new dependency or toolchain was invoked.

### Evidence conventions

Line ranges below refer to the unchanged audited tree. Short names link to the files at that tree's layout.

| Key | File |
| --- | --- |
| L | [docs/LANGUAGE.md](../LANGUAGE.md) |
| E | [README.md](../../README.md) |
| FA | [README.fa.md](../../README.fa.md) |
| R | [rava.js](../../rava.js) |
| C | [engine/csv.js](../../engine/csv.js) |
| I | [engine/integers.js](../../engine/integers.js) |
| CLI | [cli.js](../../cli.js) |
| UI | [playground/template.html](../../playground/template.html) |
| T | [test.js](../../test.js) |
| D | [tests/data.test.js](../../tests/data.test.js) |
| H | [tests/history.test.js](../../tests/history.test.js) |
| F | [tests/fast.test.js](../../tests/fast.test.js) |

**Documented** denotes a rule in existing language notes or learner documentation. **Observed** means source inspection and/or explicitly identified executable evidence at the pinned revision. **Discrepancy** concerns a documented expectation or a verified weakness in existing test evidence. **Undecided** denotes behavior needing a founder decision before normative wording. A missing test is not evidence that the implementation is incorrect. Coverage below is per rule/example, not measured statement or branch coverage. No blanket correctness/security claim follows from a passing suite.

## 1. Implementation inventory and observed grammar

The tokenizer and parser are in R:9–162. The exact numeric model and scalar operations are in R:164–287. History and explanation handling are in R:288–355. Compilation and execution share a parsed AST (R:356–629). CSV text parsing is C:4–76 and table operations R:204–237, 392–432. The speculative integer-loop path is I:9–105 and R:353–369, 583–617. CLI and browser are hosts; the language evaluator has no file/network API. This is a description of the current architecture; it introduces no intermediate representation or backend choice.

### Tokenizer and parser (observed, non-normative)

- Source is a JS string, checked against the UTF-16 length limit before CRLF/CR normalization. Split on LF; tokenize one physical normalized line at a time. Whitespace is ignored, including leading indentation; comments start at # outside quoted text. Blank/comment lines still count toward the line limit.
- Numbers start with ASCII, Persian or Arabic-Indic digits and may have one dot or Arabic decimal separator followed by at least one digit. Mixed digit sets are accepted. Signs are unary operators; no exponent, leading-dot or trailing-dot literal syntax. No hex, remainder or exponentiation operator is recognized.
- Names start with a BMP Unicode letter or underscore, then BMP letters, marks, numeric characters, underscore or ZWNJ. NFC and Arabic kaf/yeh normalization are applied before case-sensitive lookup. Astral-plane letters fail because scanning indexes UTF-16 code units (finding A1). Identifier digit forms are not normalized by the numeric-literal rule. Text content is not normalized.
- Text delimiters are single/double ASCII quotes, «», “” and ‘’. Backslash n and t become newline/tab; other escaped characters lose their backslash. Quotes must close on the same physical line. Unknown escape handling is observed, not approved.
- Operators: assignment = (also fullwidth ＝); +, -, *, /; ==, !=, <, >, <=, >=; parentheses, brackets, comma and dot. ×, ÷, −, ،, ≤, ≥, ≠ map to their ASCII tokens. Tokens carry one-based row/column and a zero-based exclusive end offset within the line.
- Keywords canonicalize before parsing. Builtin names remain identifier tokens and are resolved during calls. Reserved keywords cannot be used as variables or parameters. Column access after dot accepts an identifier or keyword and uses the original normalized spelling, including a Persian keyword header.

The following notation summarizes observed parser shapes, not a normative grammar. Each statement/header and closing marker consumes its own line. Expression parsing uses precedence climbing, and the entire program parses before any evaluation.

~~~text
program    = zero or more statement lines
statement  = name "=" expr | "show" expr | "why" expr | "check" expr
           | "chart" expr | expr | function | if-block | for-block
function   = "fn" name "(" [name ("," name)*] ")" "=" expr
if-block   = "if" expr newline statements ["else" newline statements] "end"
for-block  = "for" name "in" expr newline statements "end"
primary    = number | text | boolean | name | name "(" [expr ("," expr)*] ")"
           | "(" expr ")" | "[" [expr ("," expr)*] "]"
postfix    = primary followed by zero or more "." field or "[" expr "]"
unary      = ("+" | "-" | "not") expr-at-defined-precedence
~~~

Functions are top-level only. Blocks require explicit end; else must belong to the innermost open if and occur once. Empty blocks/lists/argument lists are accepted where applicable; trailing commas and multiline expressions are rejected. Calls are only on an identifier, not arbitrary expressions. Postfix operations bind tightly. Binary levels from low to high are or, and, equality and ordered comparisons (one level), +/-, */. All are left associative. Numeric unary signs parse their operand above multiplication; not parses its operand starting at the comparison level, so not 1 == 2 means not (1 == 2). There is no special chained-comparison semantics.

### Values, evaluator and data (observed)

- Values are reduced rationals Q (BigInt numerator/positive denominator), JS string, boolean, flat array of scalar values, and an internal Table (names plus Map of columns). Scalars have no implicit text/numeric coercion. Equality compares exact rational values or strict scalar identity; different scalar types compare unequal. Ordered comparisons and arithmetic demand numbers except string + string. Table equality/arithmetic is rejected.
- Exact arithmetic is kept until display; rational reduction precedes the numerator/denominator bound. Formatting uses up to 12 digits after the decimal point, strips trailing zeros and prefixes approximate values with '≈ '. Ties round away from zero; round accepts an integer precision 0–12 (default 0); abs/round can map lists. Chart entries include exact formatted text and a host Number approximation for rendering. There are no independent integer/decimal types exposed in the language.
- Global bindings store evaluated values; assignment does not preserve a live formula. A new execution creates fresh globals/functions/output/history/budget, including repeated calls to a compiled object. A bare expression emits a show entry; if no entry exists, the last executed assignment is shown when present. Successful check emits a true check entry (CLI renders a tick); false/non-boolean check fails. Chart requires a nonempty numeric list.
- Functions define one expression, require distinct parameter names, exact arity, top-level definition before use and no duplicate/builtin function names. Parameters shadow globals; callee sees its own parameters and current globals, not caller locals. Variable and function namespaces are separate; forward references inside a function body are resolved when the body runs. Recursion is bounded. Argument evaluation is eager before arity resolution.
- Conditions require a boolean. Scalar and/or evaluate the right operand only if necessary. not, unary +/-, scalar/list arithmetic and comparisons map over arrays; two array operands must have equal lengths. Indexing uses exact integer 1..length, a same-length boolean array filters, nested lists/tables in lists fail. An empty list skips per-element operations and checks (A4). No indexed assignment or mutating collection API exists.
- For evaluates its iterable once; it must be a list. A temporary global iteration binding is saved/restored (or removed if absent), while other assignments persist; the most recent executed assignment remains the implicit-output candidate even if its binding was the iterator. If branches are selected at runtime, but both parse beforehand.
- Range is inclusive in either direction, singleton if endpoints equal, with exact integer endpoints. Count accepts list/table; sum([]) = 0, count([]) = 0; mean/min/max/median of an empty list fail. Min/max/sort/median require numbers; sort returns a sorted copy, median averages the two middle entries for even length. Unique uses type-aware keys and first occurrence order; grouping uses exact numeric values and type-aware keys in insertion order. Number converts numeric scalars, decimal text or a flat list of these, allowing leading zero padding and trimming outer whitespace; explicit conversion omits the CSV separator context (A3).
- CSV accepts zero or one argument: supplied host text or the string value itself. CLI TextDecoder enforces UTF-8 for files/stdin; library takes UTF-16 JS strings. BOM stripped, CRLF/CR normalized, separator chosen by highest frequency outside quotes in the first nonempty physical record (ties comma, semicolon, tab). Double quotes/doubled quotes supported, unquoted fields trimmed, quoted fields preserved, blank physical records skipped, unquoted empty data cells rejected, quoted empty accepted. Header names trimmed/normalized, nonempty, unique, limited. Header-only input is accepted; empty/whitespace input rejected. All cells in a column must convert for automatic numeric inference; a zero-padded digit pattern preserves the whole column as strings. Quoting does not force text type. Semicolon mode accepts decimal commas. A CSV call consumes part of the step budget; column lists also obey list text limits.
- Table projection via dot or string key uses normalized header matching. A boolean mask equal to row count filters rows, including empty results with original columns. group(keys, values) requires equal lengths and numeric values; emits key,count,sum,mean columns in first-seen key order. count(table) is row count. The table preview uses at most 30 rows, each rendered cell truncated to 80 UTF-16 code units; plain textual preview replaces control characters, structured preview keeps them. Full underlying values remain available for calculations. Distinct typed keys can look identical in displayed table cells.
- why uses captured operand summaries, bounded proof text and a rolling ring of 48 assignment and loop-binding records. Only reachable recorded data dependencies are emitted in execution order; evicted records flag truncated. It is not a full control-dependency trace (A5). A syntactic why anywhere causes proof mode and disables fast loops even if never reached. trace:false suppresses history, not compact explanation or this optimization gate.

### Complete alias inventory (observed)

Source R:10–21, 22–23, 58–70, 433–511. All documented aliases are present; the extra ZWNJ spelling is also accepted.

| English | Persian |
| --- | --- |
| show / why / check / chart | نمایش / چرا / بررسی / نمودار |
| if / else / end | اگر / وگرنه / پایان |
| for / in / fn | برای / در / تابع |
| true / false / and / or / not | درست / نادرست / و / یا / نه |
| sum / mean / min / max / count | جمع / میانگین / کمینه / بیشینه / تعداد |
| abs / round / range | قدرمطلق (also قدر‌مطلق) / گرد / بازه |
| csv / group / median / unique / sort / number | جدول / گروه / میانه / یکتا / مرتب / عدد |

One parser/evaluator implements both spellings; scripts may mix languages. Text values, identifiers and labels are not translated. Builtins are case sensitive. Existing diagnostics are Persian for either source language; error positions follow actual token spelling, so equivalent programs may have different absolute columns. The audit's paired reproduction below checks values, output kinds and lines plus the operator-relative division-by-zero location. It does not assert identical localized messages for all possible inputs.

## 2. Rule-to-source-to-test coverage matrix

Each row identifies current documented rule(s) and existing tests where available. P means directly exercised examples exist but gaps remain, G means no dedicated automated rule assertion was found in the reviewed suite. The manual probes in section 5 supplement this coverage and do not silently become part of npm test.

| Topic | Documented rule / observed behavior | Source | Current executable evidence | Coverage / gap |
| --- | --- | --- | --- | --- |
| Line grammar, whitespace, comments | L:3; FA:52,74,117. One statement line, optional indentation, explicit end; CR/CRLF normalization | R:30–36,79–94,131–162 | T:29–31,51–56,60–61,70–74,93–94,120; docs-test language examples | P; token count/depth and bare/multiline syntax boundaries |
| Identifier and normalization | L:3; FA:117. Case sensitive letters/digits/underscore; observed NFC/kaf/yeh/ZWNJ | R:22–23,62–68,94 | T:33–36,92,95; D:60–64 | P; A1 astral letters, normalization collisions, combining marks, identifier digits, keywords |
| Numeric tokens / signs | L:3,17; FA:117,121. Both digit sets and decimal spelling | R:51–60,69–78,104–107,180–184 | T:17–28,32,62–64,90,119 | P; malformed decimals, literal length exact boundary, mixed glyph/identifier cases |
| Quoted strings | L:3,17; FA:117; observed five delimiter pairs and escapes | R:37–49,265–268,518–520 | T:29–31,34,74,85; D:28–31 (CSV quoting is separate) | P; unknown escapes, smart quotes, empty string and 4000-unit edge |
| Operators and grammar | FA:117; observed precedence, associativity, postfix and unary restrictions | R:69–78,95–129 | T:17–21,43–50,63,73,93,120 | P; comparison chaining, +/- unary, not depth/postfix ambiguity; no explicit AST/token snapshot |
| Blocks and boolean semantics | L:31; FA:74. Explicit nesting, scalar short circuit; loop restore | R:133–160,551–557,583–617 | T:48–56,65,69–72,88; H:33–36; F:12–15 | P; duplicate else, empty blocks, skipped malformed branch, restore absent iterator, assignment to iterator |
| Exact fraction arithmetic | L:17; FA:121. Rational operations with no implicit numeric conversion | R:164–195,242–287 | T:22–28,62–64,67–68,85,119 | P; reduction/bounds, negative approx zero and mixed types; no independent rational oracle |
| Display and rounding | L:17; FA:121,124. Twelve decimals, marker, ties away | R:185–202,483–491,568–581 | T:24–28,84,119; D:78–81 | P; round precision 0/12/error, tiny negatives, huge denominators, chart Number representation |
| Assignment and state | L:15; E:19–25; FA:52. Eager assignment, implicit last, fresh evaluation | R:356–370,386–391,603–627 | T:17–18,60–61,96–98,116; H:42–62; F:16–18; D:47–51 | P; no-assignment empty result, implicit output after iterator restoration, error atomicity |
| Functions and namespaces | L:44; FA:96. Top-level expression, parameters shadow globals | R:144–151,433–446,583–589 | T:57–59,66,80,86–87,121; H:24–28; F:19–25,56–59 | P; namespace collision, duplicate definitions, runtime forward resolution, exact depth/arity |
| Lists and broadcasting | L:42,64; FA:86,123. 1-based selection, boolean filter, equal lengths, flat scalar list | R:375–385,529–566 | T:43–48,75,77,81–83,91,117–118; D:69–77 | P; empty broadcast A4, scalar/list mixed-type equality, vector boolean and shape, negative/fraction index |
| Builtin aggregates/range | L:57–60,72; FA:111–115. Inclusive range, sum/mean/count,min,max, abs/round/median/sort/unique/number | R:433–511 | T:25–28,36–42,77,79,84,117–119; D:40–46,78–92 | P; empty min/max/sort/unique, all arity/type cases, stable distinct order, number syntax |
| Persian/English parity | L:50–60,72; E:25–33; FA:100–117; decision 002 | R:10–23,58–70,445–446 | T:32–36,53–54,59,63; D:32–36; H:20–23; F:19–21 | P; full alias-pair and mixed-language errors absent; manual pair in section 5 |
| CSV host boundary & encoding | L:68–70,74; E:63; FA:123. Host passes text; UTF-8 CLI, no guest file API | CLI:10–46; R:399–405,449–453; C:16–20 | D:47–56; T:104–115 | P; CLI invalid UTF-8, max bytes, --json error, argument combinations not exhaustively tested |
| CSV separators / quoting / headers | L:70–71. Header required, comma/semicolon/tab, quotes, missing fields | C:4–75; R:22,224–237 | D:28–46,60–68 | P; separator ties, all blank record policy A2, header-only inputs, quotes and mixed inference A3 |
| CSV/type inference and conversion | L:71–72. All cells numeric, padded zeros text, explicit number | C:71–75; R:224–237,456–458 | D:40–46,65–68,73–77 | P; quoted numbers, mixed columns with decimal commas A3, normalized headers |
| Tables and filtering | L:72. Dot/key and row mask; full results | R:204–223,392–412,525–544 | D:11–21,37–39,57–59,69–77,82–87 | P; keyword dot header, projection normalization, non-boolean/empty masks |
| Group/statistics/order | L:72. key/count/sum/mean first-seen | R:238–245,413–432,460–475 | D:22–27,78–92 | P; empty group, bool key, display collisions of string vs number |
| Output and diagnostics | L:64,74; FA:96,124. show/why/check/chart, error on false check | R:24–29,307–320,371–374,568–581; CLI:47–78; UI:394–418 | T:67–98,104–116; D:57–77; F:35–42,51–55,60–67 | P; no stable error codes, most tests assert message fragment/row, offset convention A6 |
| History & proof | E:7,63; FA:13,52,124; decision 003. Frozen operands, rolling 48 records | R:288–306,321–355,364–369,568–627 | H:7–62; T:96–97,116 | P; control dependencies A5, approximation text, truncation per field and proof parity |
| Program / parser limits | L:64,FA:122 and implementation-only name/token/depth caps | R:9,59,65,79–96,141 | T:70–74,90,94,120 | G for char/line exact, identifier length, token/depth/block boundaries |
| Numeric / evaluator / collection limits | L:17,64; FA:122–123 | R:9,165–178,371–385,441,479,486,513–520 | T:77,84,87–91; F:26–42,60–67 | P; exact fraction, step budget edge, expression/call depths, aggregate text |
| Chart/output/history bounds | L:64; E:63; FA:122–124 | R:9,321–350,568–581 | T:78,89; H:46–54 | P; chart 1/40/41, 250/251, 44k text boundary |
| CSV and preview bounds | L:73; FA:123 | C:16–19,50–67; R:213–223,375–385,399–411 | D:82–87 | P; exact CSV char/column/cell/row boundaries, 80-unit preview, total column strings |
| Optimization and fallback | L:74; checkpoint describes private registers | R:353–369,583–617; I:9–105 | F:12–67 (12 tests; 200 generated programs inside one) | P; A7/A8 oracle weaknesses, thresholds, unsupported shapes, failure location, large exact results |
| Documentation integration | E, FA, L executable examples | scripts/docs-test.js:7–31; package.json | 12 programs plus local links; T:99–103 runs all 15 examples; 25 registry tests are infrastructure | P; nested audit document excluded by current docs-test glob; manual executable section below |

## 3. Resource limits and optimization

The limits are observed with UTF-16 units for strings, not Unicode scalar counts. Multiple limits can interact, so a stated maximum is not a guarantee of success for every input at that size.

| Boundary | Actual check and location | Existing / audit evidence |
| --- | --- | --- |
| Program 24,000 units; 600 normalized physical lines | R:9,79–82; trailing LF counts an empty line | Manual 24,000/24,001 and 600/601 via comments/blank lines |
| Numeric literal and normalized identifier <=80 units | R:58–65 | T rejects 90 digits; manual 80/81 for both |
| Per-line noncomment tokens <=420 | R:85–87 | Manual literal list of 209 members (420 tokens) succeeds; 210 (422) fails |
| Parse depth <=56; blocks <=32 | R:95–96,140–143 | Manual nested parentheses 56/57 and blocks 32/33 |
| Reduced abs(numerator), denominator < 10^120 | R:165–178 | Manual 10^119 vs 10^120 (numerator and denominator) |
| Strings <=4000 units; list <=2000 scalars with <=24,000 total string units | R:9,265–267,375–385,518–520; range R:479 | T range-over/nested-list errors; manual 4000/4001, range 2000/2001 and CSV column 24k/28k |
| Evaluation level <=96; at most 32 active user calls | R:439–443,513–515 | T:87 recursion; manual 97/98-term left chain and 32/33-deep function chain |
| 80,000 charged steps | R:370–385,401,410,416,463–467,493,514,585,610; I:31–89 | T:88, F:38–42,60–67; exact boundary depends on operation mix |
| Chart 1..40 numbers; output <=250 entries and <=44,000 text units | R:568–579 | T:78,89; manual 40/41, 250/251, 44,000/48,000 and zero chart |
| History ring 48 bindings (including loop iteration bindings) | R:323–350 | H:46–54; history text and proof summaries clipped (R:203,246–249,302,333) |
| CSV <=256,000 units, <=2000 data rows, <=32 columns, <=16,000 input data cells, header <=80, cell <=4000 | C:16–19,49–67; R:399–404 | D:82–87; manual 256000/256001, 32/33, 16000/16032, 24k/28k combined text |
| Preview <=30 rows, cell render <=80; control chars sanitized in plain text | R:213–223 | D:82–87; manual 81-character cell clipped, structured/plain difference |

The general executor charges a statement, expression evaluation (variable assignment/why shortcut may avoid expression charge), iterations and selected collection/CSV operations. Budget failure is a RavaError at the charged location. This is an implementation counter, not a specified wall-clock/memory quota.

**Optimization.** In no-why programs unless optimize:false, R:592 calls I:tryLoop with globals/functions and remaining budget. The eligible loop is straight-line assignments excluding reassignment of the iterator, over a list variable or a two-bound range call with safe integer literal/variable/unary-minus bounds. It requires 16..2000 iterations and enough budget. Expressions can lower constant/variable safe integers, unary minus, + - *, and eligible user calls; lowering is limited to 512 nodes, depth 96 and 32 nested calls (I:38–77). Private Float64 registers perform only safe-integer steps; type/undefined/overflow/unsupported expression/budget cases return null and run the original evaluator without committed writes or charges. On success it commits resulting BigInt Q globals and the last assignment, charging the computed cost. The loop variable is restored by preserving its old global binding. Statistics expose optimizedLoops; --no-opt sets optimize:false; trace:false alone does not enable optimization of a why program. Output and errors should be invariant across optimized/reference execution as a future contract candidate, not an assertion of exhaustive equivalence.

The existing 12 F tests include explicit ascending/descending bounds, alias/implicit output, Persian code, function scope, late overflow/type fallback, fractions/division/why fallback, budget diagnostics and a 200-case deterministic differential loop. F:5–10 compares full output objects and asserts optimized-loop count when it returns. A7/A8 below identify actual limitations of that evidence. Manual comparisons for 15/16 iterations, unreachable why, overflow, source-list rebinding and error paths matched on both Node versions. No cross-language speed result or optimization change is proposed.

## 4. Findings and decisions requiring review

These are audit findings, not authorized changes. Ranking is by relevance to Phase 01 specification/retest work; it is not a security rating.

| ID | Classification / priority | Evidence and impact | Decision or proposed follow-up |
| --- | --- | --- | --- |
| A1 | Documented-rule discrepancy · high | L:3 says names may contain letters. R:30–68 iterates UTF-16 units; an astral Unicode letter such as U+10400 at the start fails at line 1 column 1, reporting a lone surrogate. BMP letters, NFC and kaf/yeh normalization work. No existing test defines the supported alphabet precisely. | Decide BMP-only vs full Unicode code-point identifiers, normalization and column convention. Document intended repertoire before lexer changes. |
| A2 | Documentation ambiguity · medium | L:70 rejects missing fields; C:23–25 skips blank physical records. Host CSV 'x\n1\n\n2\n' yields two rows, whereas 'a,b\n1,\n' raises an empty-cell error. Header-only table accepted. | Decide blank-record/header-only handling and whether blank lines count as missing data. Retain distinction between quoted empty and missing cells. |
| A3 | Documentation/behavior gap · medium | L:71 says semicolon CSV accepts decimal commas and number converts explicitly. C:71–75 and R:224–237,456–458 only enable comma conversion in inference. A mixed column '1,2' and '001' stays text; number(t.x) then rejects '1,2'. Quoted numeric text may infer numeric regardless of quotes. | Decide inference policy, leading-zero identifiers, quoted numeric fields and explicit decimal syntax. Specify conversion independent of hidden host context. |
| A4 | Undecided evaluation semantics · medium | R:259–287,561–565 maps elementwise; empty list means no scalar evaluation. [] / 0 and [] + "invalid" both return []. Mixed scalar equality returns false, vector equality yields a boolean list; and/or requires scalar booleans. | Define empty broadcasting, scalar validation, scalar vs vector equality and type errors before expanding coverage. |
| A5 | Undecided explanation contract · medium | R:321–350,591–620 records data reads. In 'x=1; if x>0; y=10; ...; why y' (separate lines), y is recorded but the condition's x is absent; the compact proof of (1/3)*3 can show an approximate decimal operand and exact answer 1. Existing docs call proofs summaries. | Decide whether why promises data-only vs control dependencies, and how approximation indicators, truncation and assignment locations should be explained. Do not equate compact proof with formal proof. |
| A6 | Undecided diagnostics/API · medium | R:24–29,88,124,529–544 and CLI:71–77: RavaError has message,line,column,hint in Persian, no stable code/range. show 1/0 at (1,7) vs نمایش ۱/۰ at (1,8) points to equivalent slash tokens. show [1][2] reports base start (1,6). Unknown astral character shows a surrogate. | Define row/column units, span anchors, stable error categories and language-selection expectations. Equal meaning and equivalent token location are distinct from equal integer columns. 0.4 localization remains pending. |
| A7 | Existing generated-test coverage weakness · medium | F:43–50 consumes four LCG values per sample. With seed 341598 and the low-bit modulo 2 test, all 200 generated intervals ascend; k is always odd (-5,-3,-1,1,3). All 200 tuples are distinct. Explicit examples in F:12–15 do exercise descending. | In a later approved test milestone diversify direction and parity, cover threshold, sign, safe-integer edges, nested scopes and function call depth. Use independent exact numeric expectations as well as differential outputs. |
| A8 | Existing error-oracle weakness · high for coverage evidence | F:35–37 calls compare inside assert.throws; compare's first R.run throws before the general run at F:8. Thus that specific test checks default-mode line/column only. F:38–42,51–55,60–67 explicitly check both paths. Manual O error probes compare both independently. | Add symmetric error-result comparison (kind/message/line/column/hint) and verify that fallback actually occurred in a later authorized milestone. No production bug established by this test weakness. |

Additional choices to resolve as part of the specification:

- Literal syntax (.5, 1., 1e3), supported escape sequences and comparison chaining. Current left associative '1==1==true' returns true, while '1<2<3' errors on a boolean ordered comparison. Decide whether to retain or reject such chains.
- Names with Persian/ASCII identifier digits, NFC and kaf/yeh collisions, distinct function/variable namespaces, builtin-name variable assignments, function resolution/redefinition timing, mixed-language keyword usage, and loop iterator assignment/last implicit output.
- Numeric bound after reduction, explicit round precision, approximate zero sign and chart rendering approximations; decide whether size and budget limits are normative or implementation-specific. Avoid promising all valid-looking data sets fit overlapping limits.
- CSV separator ties, exact header normalization, type inference/cell whitespace, empty results, typed group keys and how preview represents them; define error policy without adding arbitrary I/O.
- Whether output entry shape, check success output, compact history API, disable-trace behavior, optimization equivalence and compile/run compatibility are language/API guarantees.

No new semantics are selected here. The proposed next step, only after independent ChatGPT and founder review of this audit, is to agree a decision list and specification scope for 01.2, including positive/negative bilingual examples and a diagnostic location convention. Phase 01 is not finished; later rule acceptance and new tests belong to separate authorization.

## 5. Reproduce the audit observations

From the repository root, run the existing `npm test` suite, then execute the single JS block below with either Node 22 or 24. It uses only the existing public library, Node assert and in-memory fictional data. It pins the observed behavior (including ambiguous cases) for review and does not declare it correct or add assertions to CI. The current docs-test runner only loads root and direct docs/*.md, so run this block explicitly:

~~~sh
awk '/^```js$/{p=1;next} /^```$/{p=0} p' docs/spec/REFERENCE-AUDIT.md | node
~~~

```js
'use strict';
const assert = require('node:assert/strict');
const R = require('./rava.js');
let count = 0;
const observation = (name, f) => {
  try { f(); count++; }
  catch (error) { console.error(name); throw error; }
};
const text = (src, options) => R.run(src, options).map(x => x.text);
const value = (name, src, expected, options) =>
  observation(name, () => assert.deepEqual(text(src, options), expected));
const bad = (name, src, pattern, line, col, options) =>
  observation(name, () => assert.throws(() => R.run(src, options),
    e => e instanceof R.RavaError && pattern.test(e.message) &&
      (line === undefined || e.line === line) &&
      (col === undefined || e.column === col)));

value('normalized names, preserved string/case', 'كلي=۲\nshow کلی\nshow "كلي"\nName=1\nname=2\nshow Name+name', ['2','كلي','3']);
value('NFC name vs text', 'e\u0301=3\nshow é\nshow "e\u0301" == "é"', ['3','false']);
bad('A1 astral letter', '\u{10400}=1', /علامت/, 1, 1);
value('quote escapes and comments', String.raw`show 'a\q' # comment
show «#hi»
show “x”
show ‘z’`, ['aq','#hi','x','z']);
bad('leading point', 'show .5', /مقدار/, 1, 6);
bad('trailing point', 'show 1.', /ممیز/, 1, 7);
bad('exponent', 'show 1e3', /اضافه/, 1, 7);
bad('trailing comma', 'show [1,2,]', /مقدار/, 1, 11);
value('indent does not define blocks', 'if true\nshow 1\n  end', ['1']);
value('precedence, left associative comparison', 'show not 1 == 2 and false\nshow 8/4*2\nshow 1==1==true', ['false','4','true']);
bad('chained ordered comparison', 'show 1<2<3', /عدد/, 1, 9);
bad('syntax in an untaken branch', 'if false\nshow (\nend', /کامل/, 2, 7);
value('A4 empty broadcast', 'show [] + "invalid"\nshow [] / 0\nshow [] == true', ['[]','[]','[]']);
value('type-aware equality', 'show 1=="1"\nshow true==1\nshow [1,"x"]==[1,2]', ['false','false','[true, false]']);
bad('scalar-only and', 'show [true,false] and true', /شرط/, 1, 19);
bad('selection anchor', 'show [1][2]', /شماره/, 1, 6);
value('implicit last assignment', 'x=2\nif false\ny=9\nend', ['2']);
value('iterator implicit last assignment', 'x=9\nfor x in [1,2]\nx=x+1\nend', ['3']);
value('function sees current globals, not caller locals', 'x=5\nfn f(y)=x+y\nfn g(x)=f(x)\nx=10\nshow g(2)', ['12']);
bad('definition timing', 'show f(1)\nfn f(n)=n', /تعریف/, 1, 6);
value('variable and function names separate', 'sum=10\nshow sum\nshow sum([1,2])', ['10','3']);
value('exact numbers and approximation', 'show 1/(-3)\nshow 1/10000000000000\nshow -1/10000000000000\nshow round(-2.5)\nshow 0.1+0.2==0.3', ['≈ -0.333333333333','≈ 0','≈ 0','-3','true']);
value('A2 blank rows', 't=csv()\nshow count(t)\nshow t.x', ['2','[1, 2]'], {csv:'x\n1\n\n2\n'});
observation('header only', () => assert.equal(R.run('show csv()', {csv:'x,y\n'})[0].table.total, 0));
bad('missing cell', 'show count(csv())', /خالی/, 1, 12, {csv:'a,b\n1,\n'});
value('quoted numeric and mixed types', 't=csv()\nshow t.x\nshow t.y\nshow t.z', ['[1, 2]','["001", "2"]','["", "3"]'], {csv:'x,y,z\n"1",001,""\n2,2,3'});
value('A3 semicolon inference succeeds', 't=csv()\nshow number(t.x)', ['[1.2, 1.3]'], {csv:'x;y\n1,2;foo\n1,3;bar'});
value('A3 mixed column remains text', 't=csv()\nshow t.x', ['["1,2", "001"]'], {csv:'x;y\n1,2;foo\n001;bar'});
bad('A3 explicit comma conversion fails', 't=csv()\nshow number(t.x)', /تبدیل/, 2, 6, {csv:'x;y\n1,2;foo\n001;bar'});
value('keyword and spaced headers', 't=csv()\nshow t.نمایش\nshow t.if\nshow t["net sales"]', ['[1]','[2]','[3]'], {csv:'نمایش,if,net sales\n1,2,3'});
observation('group typed keys and preview', () => {
  const g=R.run('show group([2,"2",2,false],[1,2,3,4])')[0].table;
  assert.deepEqual(g.rows,[['2','2','4','2'],['2','1','2','2'],['false','1','4','4']]);
  assert.equal(g.total,3);
  assert.equal(R.run('show csv()', {csv:'x\n'+'a'.repeat(81)})[0].table.rows[0][0], 'a'.repeat(79)+'…');
});
observation('A5 why data dependencies and approximate proof', () => {
  const p=R.run('x=1/3\ny=x*3\nwhy y')[0];
  assert.equal(p.text,'1'); assert.deepEqual(p.steps,['≈ 0.333333333333 × 3']);
  const c=R.run('x=1\nif x>0\ny=10\nelse\ny=20\nend\nwhy y')[0];
  assert.equal(c.text,'10'); assert.deepEqual(c.history.map(h=>h.name),['y']);
});
bad('A6 English slash', 'show 1/0', /صفر/, 1, 7);
bad('A6 Persian slash', 'نمایش ۱/۰', /صفر/, 1, 8);
observation('full keyword and builtin alias parity', () => {
  const en=[
    'fn twice(n)=n*2','s=0','for i in range(1,3)','if i>1',
    's=s+twice(i)','else','s=s+1','end','end','show s','why s',
    'check true and not false or false','chart [1,2]','show sum([1,2])',
    'show mean([1,2])','show min([1,2])','show max([1,2])','show count([1,2])',
    'show abs(-2)','show abs(-3)','show round(2.5)','t=csv()',
    'show group(t.x,t.y)','show median([1,2])','show unique([2,1,2])',
    'show sort([2,1])','show number("001")'
  ].join('\n');
  const fa=[
    'تابع twice(n)=n×۲','s=۰','برای i در بازه(۱،۳)','اگر i>۱',
    's=s+twice(i)','وگرنه','s=s+۱','پایان','پایان','نمایش s','چرا s',
    'بررسی درست و نه نادرست یا نادرست','نمودار [۱،۲]','نمایش جمع([۱،۲])',
    'نمایش میانگین([۱،۲])','نمایش کمینه([۱،۲])','نمایش بیشینه([۱،۲])','نمایش تعداد([۱،۲])',
    'نمایش قدرمطلق(−۲)','نمایش قدر‌مطلق(−۳)','نمایش گرد(۲٫۵)','t=جدول()',
    'نمایش گروه(t.x،t.y)','نمایش میانه([۱،۲])','نمایش یکتا([۲،۱،۲])',
    'نمایش مرتب([۲،۱])','نمایش عدد("۰۰۱")'
  ].join('\n');
  const options={csv:'x,y\nA,1\nA,2\nB,3'};
  const shape=src=>R.run(src,options).map(({kind,text,line,table,values})=>({kind,text,line,table,values}));
  assert.deepEqual(shape(en),shape(fa));
  assert.equal(shape(en)[0].text,'11');
});
value('mixed scripts', 'برای i in range(۱,3)\nshow i\nend', ['1','2','3']);
value('limit lines', '\n'.repeat(599), []);
bad('over lines', '\n'.repeat(600), /۶۰۰/, 1, 1);
value('limit chars', '#'+'x'.repeat(23999), []);
bad('over chars', '#'+'x'.repeat(24000), /۲۴۰۰۰/, 1, 1);
value('limit name', 'x'.repeat(80)+'=1', ['1']);
bad('over name', 'x'.repeat(81)+'=1', /نام/, 1, 1);
value('limit literal', 'show '+'1'.repeat(80), ['1'.repeat(80)]);
bad('over literal', 'show '+'1'.repeat(81), /بزرگ/, 1, 6);
observation('420/422 tokens', () => {
  const src=n=>'show ['+Array(n).fill('1').join(',')+']';
  assert.equal(R.scan(src(209),1).length,420);
  assert.equal(text(src(209))[0].split(',').length,209);
  assert.throws(()=>R.run(src(210)),e=>e instanceof R.RavaError&&/خط طولانی/.test(e.message));
});
value('parse depth 56','show '+'('.repeat(56)+'1'+')'.repeat(56),['1']);
bad('parse depth 57','show '+'('.repeat(57)+'1'+')'.repeat(57),/تو در تو/);
value('32 blocks','if true\n'.repeat(32)+'show 1\n'+'end\n'.repeat(32),['1']);
bad('33 blocks','if true\n'.repeat(33)+'show 1\n'+'end\n'.repeat(33),/بلوک/,33,1);
value('eval depth 96','show '+Array(97).fill('1').join('+'),['97']);
bad('eval depth 97','show '+Array(98).fill('1').join('+'),/تو در تو/,1,6);
const chains=n=>Array.from({length:n},(_,i)=>'fn f'+i+'()='+ (i===n-1?'1':'f'+(i+1)+'()')).join('\n')+'\nshow f0()';
value('32 user calls',chains(32),['1']);
bad('33 user calls',chains(33),/فراخوانی/,32,10);
const big='1'+'0'.repeat(79),pow=n=>'1'+'0'.repeat(n);
value('numerator 10^119','show '+big+' * '+pow(40),[pow(119)]);
bad('numerator 10^120','show '+big+' * '+pow(41),/بزرگ/);
value('denominator 10^119','show 1/'+big+'/'+pow(40),['≈ 0']);
bad('denominator 10^120','show 1/'+big+'/'+pow(41),/بزرگ/);
value('string limit','show "'+'x'.repeat(4000)+'"',['x'.repeat(4000)]);
bad('string over','show "'+'x'.repeat(4001)+'"',/۴۰۰۰/);
value('range limit','show count(range(1,2000))',['2000']);
bad('range over','show count(range(1,2001))',/۲۰۰۰/);
observation('chart limit 40',()=>assert.equal(R.run('chart range(1,40)')[0].values.length,40));
bad('chart over','chart range(1,41)',/۴۰/);
bad('chart empty','chart []',/۴۰/);
observation('250 outputs',()=>assert.equal(R.run('for i in range(1,250)\nshow i\nend').length,250));
bad('251 outputs','for i in range(1,251)\nshow i\nend',/خروجی/,2,1);
observation('44,000 text units',()=>assert.equal(text('x="'+'a'.repeat(4000)+'"\nfor i in range(1,11)\nshow x\nend').join('').length,44000));
bad('48,000 text units','x="'+'a'.repeat(4000)+'"\nfor i in range(1,12)\nshow x\nend',/خروجی/,3,1);
const csvSize=n=>'x\n1'+'\n'.repeat(n-3);
value('CSV chars limit','show count(csv())',['1'],{csv:csvSize(256000)});
bad('CSV chars over','show count(csv())',/حجم/,1,12,{csv:csvSize(256001)});
const csvGrid=(cols,rows)=>Array.from({length:cols},(_,i)=>'c'+i).join(',')+'\n'+Array(rows).fill(Array(cols).fill('1').join(',')).join('\n');
value('CSV columns limit','show count(csv())',['1'],{csv:csvGrid(32,1)});
bad('CSV columns over','show count(csv())',/۳۲/,1,12,{csv:csvGrid(33,1)});
value('CSV cells limit','show count(csv())',['500'],{csv:csvGrid(32,500)});
bad('CSV cells over','show count(csv())',/۱۶۰۰۰/,1,12,{csv:csvGrid(32,501)});
value('CSV column 24k text','show count(csv())',['6'],{csv:'x\n'+Array(6).fill('x'.repeat(4000)).join('\n')});
bad('CSV column 28k text','show count(csv())',/مجموع متن/,1,12,{csv:'x\n'+Array(7).fill('x'.repeat(4000)).join('\n')});

const loop = n=>'s=0\nfor i in range(1,'+n+')\ns=s+i\nend\nshow s';
const outcome=(src,optimize,stats)=>{
  try {return {outputs:R.run(src,{optimize,stats})};}
  catch(e){assert.ok(e instanceof R.RavaError);return {error:[e.name,e.line,e.column,e.message,e.hint]};}
};
const differential=(name,src,loops,expected,errorLocation)=>{
  observation(name,()=>{
    const stats={};
    const a=outcome(src,true,stats),b=outcome(src,false,{});
    assert.deepEqual(a,b);assert.equal(stats.optimizedLoops,loops);
    if(expected!==undefined)assert.deepEqual(a.outputs.map(o=>o.text),expected);
    else assert.deepEqual(a.error.slice(1,3),errorLocation);
  });
};
differential('15 iteration threshold',loop(15),0,['120']);
differential('16 iteration threshold',loop(16),1,['136']);
differential('unreachable why disables fast path', 's=0\nfor i in range(1,16)\ns=s+i\nend\nif false\nwhy s\nend\nshow s',0,['136']);
differential('safe integer overflow fallback','s=9007199254740991\nfor i in range(1,16)\ns=s+1\nend\nshow s',0,['9007199254741007']);
differential('source variable rebound','a=range(1,20)\ns=0\nfor i in a\ns=s+i\na=0\nend\nshow s\nshow a',1,['210','0']);
differential('A8 missing operand','for i in range(1,20)\ns=s+1\nend',0,undefined,[2,3]);
differential('budget exhaustion','s=0\nfor i in range(1,2000)\n'+'s=s+i\n'.repeat(12)+'end\nshow s',0,undefined,[11,3]);
differential('mixed-language fast path','s=0\nبرای i در بازه(1,16)\ns=s+i\nپایان\nshow s',1,['136']);
observation('A7 reproduce original generator distribution (not a new generator)',()=>{
  let seed=341598,ascending=0,descending=0;
  const ks=new Set(),tuples=new Set();
  const rand=limit=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%limit;};
  for(let n=0;n<200;n++){
    const a=rand(41)-20,b=a+(rand(2)?-1:1)*(16+rand(100)),k=rand(10)-5;
    if(a<=b)ascending++;else descending++;
    ks.add(k);tuples.add([a,b,k].join(','));
  }
  assert.deepEqual([ascending,descending,tuples.size],[200,0,200]);
  assert.deepEqual([...ks].sort((a,b)=>a-b),[-5,-3,-1,1,3]);
});
console.log(count+' reference audit observations reproduced');
```

Expected summary: **85 reference audit observations reproduced**. This counts assertion groups, many of which execute multiple programs or compare full outputs. These groups are separate from the existing 174 tests per runtime. A failure during reproduction means the observation or environment needs investigation; it is not permission to change semantics.
