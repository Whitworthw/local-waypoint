# The Python engine

Lessons, practice problems and the interview room run Python offline, in a worker, on a small engine
of our own. It follows Python 3.15: the same results, the same error messages and the same line numbers.

## How it works

1. `course/python-parse.js` reads the code into a tree. It also words every syntax and indentation error.
2. `course/python-compile.js` turns the tree into JavaScript.
3. `course/python.js` runs that and is what the app calls: `make`, `start`, `describe`, `check` and
   `trackLines`.
4. `python-core.js`, `python-text.js`, `python-lib.js` and `python-modules.js`, with the files they
   import, are the types, built-ins and modules the code runs on.

The security policy of the page forbids eval. So in the page one worker calls `make(source)`, which gives the
program as text, and that text is the first part of the script of a second worker, which calls
`start('', { made })`. `course/python-page.js` does this. Whatever the first worker learned about the program
has to be in that text, because the two share nothing. Node tools call `start(source)`, which uses eval.

Whole numbers are JavaScript numbers up to 2 ** 53 and BigInt beyond that, so they are always exact. The
compiled code tries small numbers and lists first and calls the general function for everything else.

Line numbers come from the browser’s error stack where it has them. Safari drops lines and whole calls
from its stack, so there the compiled code keeps the current line itself. `readsLines()` tests the
browser once and picks. `trackLines(true)` forces the second way, for tests.

A function with a call in it counts how deep it is in `state.depth`, and puts the number back when it
returns. After an error, every `except`, `with` and `finally` sets it to the depth of its own function. Code of
the engine that catches an error of the learner’s code and goes on has to do the same.

Chrome closes the whole page when memory is full. Lists stop at 16.7 million items when they grow one by one and
at 33.5 million when they are made at once, and text stops at 100 million characters. Use `listOf(x)` for the
items of something that a learner gives, never `[...x]`, which has no end for an endless generator.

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
- `contextmanager`, `suppress`, `nullcontext` and `closing` from `contextlib`, and `__context__` of an error.
- The recursion limit of 1000, with the same number of calls as in Python. `sys.setrecursionlimit` changes it.
  Chrome has room for about 4,000 small calls inside each other, and fewer when they go through `sorted` with a
  key or other built-in functions. Past that a higher limit doesn’t help, and the message says so.
- Runaway lists, text and numbers end in MemoryError. The engine can’t stop an endless loop itself: the app
  ends the worker after a time limit.

## What it doesn’t

These say “isn’t supported here” and name the line: `async` and `await`, bytes, complex numbers, t-strings,
`except*`, relative imports, `\N{…}` names, metaclasses, a list subclass with its own `__getitem__`, a
loop over a range that starts beyond 2 ** 53, `eval`, `exec`, `open` and `input`. Importing any other
module lists the ones there are. A name that `from x import *` would bring in Python, but not here, says so too.

These differences are silent:

- When a generator is thrown away before its end, its `finally` doesn’t run. `close()` works as in Python.
- An error that `throw()` brings into a generator has the line of the `throw()` call when nothing catches it.
- A class whose `__init__` makes the next object of the same class goes about twice as deep as in Python.
- A loop that never ends and keeps very large objects can fill the memory before the time limit. Lists and text
  made with `*` are added up to prevent that, other objects aren’t.

## How it’s tested

- `node tests/check-python.cjs` compares about 1,600 pieces of code with the stored output of Python 3.15. It
  runs them with eval, and twice more as the page does: through `make()` in a context that can’t turn text into
  code, with line numbers from the error stack and with lines kept by the code. The Python solutions of the
  problem bank run that way too, and endless programs have to end in MemoryError. `--record` asks Python again
  and `--fuzz` compares random expressions.
- `node tests/check-judge.cjs` builds the engine the way the app does and runs right, wrong, slow and
  endless answers on it.
- When you change the parser or the compiler, compare snippets with real Python 3.15, once with
  `trackLines(false)` and once with `trackLines(true)`, and also run them on the minified build. The build
  turns modules into a plain script, so `python.js` has to keep `'use strict'` on its first line.
