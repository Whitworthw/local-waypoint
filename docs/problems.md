# Coding problems

The problems are plain data in `course/bank/`. `node scripts/bank.cjs` checks all of them with Node and with `python3`. Add a file name to check one file, or `--id some-id` for one problem.

| Field     | Meaning                                                                                                                                                                     |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`      | Permanent, because progress is saved under it. Lowercase words with hyphens.                                                                                                |
| `pattern` | An id from `patterns` in `course/bank/index.js`.                                                                                                                            |
| `level`   | 1 warm-up, 2 standard, 3 hard. `minutes` is the time an interview would give: about 10 to 15, 20 to 25 or 30 to 40.                                                         |
| `fn`      | JavaScript name in camelCase. Python uses the same name in snake_case, and so do its parameters.                                                                            |
| `params`  | `[name, type]` pairs. Types: `number`, `string`, `boolean`, `tree`, `list` and arrays of them, such as `string[][]`.                                                        |
| `out`     | The type of the result.                                                                                                                                                     |
| `prompt`  | One to four short paragraphs. Code goes in backticks.                                                                                                                       |
| `cases`   | `[args, expected, why?]`. A tree is a list in level order with `null` for a missing child. A linked list is an array. The first `show` cases are the examples learners see. |
| `compare` | Leave it out for an exact match. `order` ignores the order of the outer list, `deep` also ignores the order inside each item, `close` allows a difference of 0.00001.       |
| `valid`   | For tasks with several right answers: a JavaScript function as text, `(out, args, expected) => boolean`. It gets plain data.                                                |
| `big`     | A JavaScript function as text that returns the arguments of a large case. The sample solution provides the expected answer. A slow solution should take several seconds.    |
| `ask`     | `[question, answer, useful]`: what a candidate could ask first. Two to four useful ones and one that doesn’t help.                                                          |
| `hints`   | Exactly three: a nudge, the idea, the steps. None of them is code.                                                                                                          |
| `js`,`py` | Sample solutions that a strong candidate would write in an interview.                                                                                                       |
| `cost`    | `time`, `space` and one sentence that says why.                                                                                                                             |
| `follow`  | A follow-up question and a short spoken answer.                                                                                                                             |

A problem about a class has `cls` and `methods` instead of `fn`, `params` and `out`. `methods` lists `[name, params, out]` and starts with `constructor`. In `cases`, the arguments are the calls, such as `[['constructor', 2], ['put', 1, 5], ['get', 1]]`, and the expected value is the list of results, with `null` for a call that returns nothing.

## A second opinion

`tests/check-bank.cjs` solves every problem again in a slow, simple way, written from the prompt alone, and compares it with the samples in JavaScript and in the app’s own Python on random input. A new problem needs an entry there: a function that makes small random arguments, and the slow solution. `--rounds 3000` tries harder, and `--id some-id` checks one problem.

If the two disagree, the prompt is unclear, a case is wrong or a solution is wrong. Fix that before you change the slow solution.

- State every limit, tie-break and order that the result depends on. If several answers are right, use `compare` or `valid`.
- Take new examples. A familiar task with the examples from a well-known site isn’t an original one.
- Keep `big` under about 300 ms in the app’s Python, which is slower than Node, and make sure that the slow way needs more than the 2.5 seconds that JavaScript gets. That isn’t possible everywhere: trees have at most 500 levels so that recursion works, and most linked lists can be solved with an array.
