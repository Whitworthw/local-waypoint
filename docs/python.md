# The Python engine

Lessons, practice problems and the interview room run Python offline, in a worker, on a small engine
of our own. It follows Python 3.15: the same results, the same error messages and the same line numbers.

## How it works

1. `course/python-parse.js` reads the code into a tree. It also words every syntax and indentation error.
2. `course/python-compile.js` turns the tree into JavaScript.
3. `course/python.js` runs that and is what the app calls: `start`, `describe`, `check` and `trackLines`.
4. `python-core.js`, `python-text.js`, `python-lib.js` and `python-modules.js`, with the files they
   import, are the types, built-ins and modules the code runs on.

Whole numbers are JavaScript numbers up to 2 ** 53 and BigInt beyond that, so they are always exact. The
compiled code tries small numbers and lists first and calls the general function for everything else.

Line numbers come from the browser’s error stack where it has them. Safari drops lines and whole calls
from its stack, so there the compiled code keeps the current line itself. `readsLines()` tests the
browser once and picks. `trackLines(true)` forces the second way, for tests.

## What it supports

- All the usual statements: loops with `else`, `try` with `else` and `finally`, `with`, `match`, `del`,
  `global`, `nonlocal`, `assert`, imports of the built-in modules.
- Unpacking, slices, chained comparisons, `:=`, lambdas, comprehensions, nested f-strings.
- Functions with defaults, `/`, `*`, `*args` and `**kwargs`, closures, decorators, generators with `send`,
  `throw` and `yield from`.
- Classes with inheritance, `super()`, properties, class and static methods, `__slots__`, special methods,
  dataclasses, enums and abstract classes.
- Type hints, `def first[T]`, `class Box[T]` and `type Pair = …`. Hints are not evaluated unless the code
  asks for `__annotations__`.
- Endless recursion ends in RecursionError and most runaway lists, text and numbers in MemoryError. The
  engine can’t stop an endless loop itself: the app ends the worker after a time limit.

## What it doesn’t

These say “isn’t supported here” and name the line: `async` and `await`, bytes, complex numbers, t-strings,
`except*`, relative imports, `\N{…}` names, metaclasses, a list subclass with its own `__getitem__`, a
loop over a range that starts beyond 2 ** 53, `eval`, `exec`, `open` and `input`. Importing any other
module lists the ones there are.

Two differences are silent. When a generator is thrown away before its end, its `finally` doesn’t run. And
`close()` runs the `finally` of a generator but not its `except GeneratorExit`.

## How it’s tested

- `node tests/check-judge.cjs` builds the engine the way the app does and runs right, wrong, slow and
  endless answers on it.
- When you change the parser or the compiler, compare snippets with real Python 3.15, once with
  `trackLines(false)` and once with `trackLines(true)`, and also run them on the minified build. The build
  turns modules into a plain script, so `python.js` has to keep `'use strict'` on its first line.
