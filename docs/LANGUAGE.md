# Rava 0.3 preview language notes

Each line holds one statement. Indentation helps people read blocks. End a block with `end`. A `#` outside a string starts a comment. Names are case-sensitive and can contain letters, digits and underscores. A digit cannot start a name. Persian and Arabic-Indic digits are supported.

## Names and values

```rava
price = 80
quantity = 4
amount = price * quantity
price = 100
why amount
```

This still gives **320**. Assignment evaluates its right-hand side immediately. Editing the source in live mode runs the whole program from the beginning. An empty program produces no output. If no output statement runs, the interpreter displays the most recent assignment when one exists.

Numbers use exact fractions with a size limit. Display rounds to twelve decimal places and marks approximate values with ≈. Explicit rounding uses halves away from zero. Text must be quoted. Use `+` to join two strings. There is no implicit text-to-number conversion.

## Decisions and loops

```rava
total = 0
for amount in [80, 120, 90, 150]
    if amount >= 100
        total = total + amount
    end
end
show total
```

The result is 270. A condition must produce a boolean. Use `==` for equality and `!=` for inequality. Scalar `and` and `or` short-circuit. A loop restores the previous value of its iteration name. Other assignments remain visible after the loop.

## Lists and functions

```rava
fn net(p, c, n) = (p - c) * n
profits = net([80, 60], [50, 70], [4, 3])
check profits[1] == 120
show profits[profits < 0]
```

The final output is `[-30]`. Indexing starts at **1**. A list of booleans selects matching elements. Arithmetic and comparisons between two lists operate on pairs and require equal lengths. A scalar is applied to every element of a list.

A function has an expression body. Define it at the top level, before calling it. Arguments create local names that can shadow globals.

## Words

| English | فارسی | Meaning |
| --- | --- | --- |
| show, why | نمایش، چرا | Value or compact explanation |
| check, chart | بررسی، نمودار | Test a condition or draw bars |
| if, else, end | اگر، وگرنه، پایان | Branch or close a block |
| for, in | برای، در | Iterate over a list |
| fn | تابع | Define a function |
| true, false | درست، نادرست | Boolean literals |
| and, or, not | و، یا، نه | Boolean operations |
| sum, mean, count | جمع، میانگین، تعداد | Aggregate a list |
| min, max | کمینه، بیشینه | Find an extreme |
| round, abs | گرد، قدرمطلق | Round or take the absolute value |
| range | بازه | Inclusive integer range in either direction |

## Limits

Programs have up to 600 lines and 24,000 UTF-16 code units. Lists have at most 2,000 scalar values, charts 40 numbers, and output 250 entries. A computation budget bounds loops and calls. Explanations may be abbreviated. The limits are designed for learning exercises. The language does not provide direct file, operating system or network I/O.

## Working with CSV

Use the editor’s داده‌ها button or the CLI flag --csv examples/orders.csv. The library accepts Rava.run(source, {csv: text}) and Rava.compile(source).run({csv: text}). Every run starts with fresh state. Input belongs to the host. A string argument to csv is CSV text.

- Use UTF-8 with a header. A comma, semicolon or tab separates fields. Use doubled quotes inside quoted fields. Missing fields are rejected. A quoted empty string represents empty text.
- A column is numeric if all cells parse as decimals without padded leading zeros. Semicolon files also accept decimal commas. Use number (عدد) for explicit conversion.
- Read columns with t.price or t["unit price"]. Select rows with t[t.qty >= 5]. The call group(t.city, profit) produces key, count, sum and mean in first-seen order. Persian names include جدول and گروه. Use sort, unique or median (مرتب، یکتا، میانه) on lists.
- CSV limits are 256,000 UTF-16 code units, 2,000 rows, 32 columns and 16,000 input cells. List, output and execution limits still apply. The table preview shows at most 30 rows, each cell shortened to 80 characters. Calculations use complete values.
- The CLI accepts --trace to print assignment history, --no-opt for the general evaluator and --json for structured output.
