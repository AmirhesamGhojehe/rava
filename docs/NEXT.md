# Rava 0.3.0 working checkpoint

Development paused here. No publication or account change has been made. Before publishing, verify the second GitHub identity, add its handle to CODEOWNERS and confirm the founder’s decision.

## Resume

Run npm test and open Rava.html. Try lessons 2 and 3 first. Expanded traces are optional in this prototype. The trace stores the 48 most recent assignments and iteration bindings. A click selects the source line. The price example below must show the margin as 80 − 50 = 30 and the profit as 30 × 4 = 120. Replacing the later price cannot affect those values.

A learner asks why the result is 120 after changing the price. Start with this runnable program.

```rava
price = 80
cost = 50
margin = price - cost
qty = 4
profit = margin * qty
price = 100
why profit
```

## Performance snapshot

Local comparison using Node 24, Linux x64 and the public run(source) call, including parsing. The harness alternates versions and checks the result. Times are medians of 11 batches after 4 warmups. The fourth and seventh cases benefit from integer loop optimization. The others show much smaller changes. These measurements only compare two builds of Rava on one machine.

Run npm run bench or pass the path to the 0.1 copy of rava.js as the argument to node scripts/bench.js.

~~~text
Node v24.24.0 linux x64 INTEL(R) XEON(R) PLATINUM 8573C
Microseconds/run, medians of 11 batches after 4 warmups. Versions 0.1.0 → 0.3.0
profit + why       1200      12.37      12.67 0.98x
Persian + why      1200      14.36      14.37 1.00x
exact decimals      400      15.12      13.84 1.09x
integer loop          5    2086.83      41.16 50.70x
filter + sum         14     259.27     258.17 1.00x
vector + mean        10     495.46     419.95 1.18x
function loop         6    2505.13      46.20 54.22x
~~~

Eligible loops over integer ranges or lists use private registers. Unsupported instructions or integers outside the safe range fall back to the exact evaluator. Programs with why use the general evaluator. The current benchmark has no external language comparison.
