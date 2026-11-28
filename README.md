# tree-sitter-reasonml

This is a [tree-sitter](https://tree-sitter.github.io/) grammar for [ReasonML](https://reasonml.github.io/), the syntax taught on Exercism's [ReasonML track](https://exercism.org/tracks/reasonml). Exercism's representer uses it to parse students' solutions.

The grammar covers Reason 3 syntax, as written for BuckleScript:

- `let` bindings (including `let rec`, operator definitions such as `let (>>) = ...` and `let f(x) = ...`).
- Arrow functions with typed and labeled parameters, `fun` with match cases, calls, `->` and `|>` pipes and `_` placeholders.
- `if`/`else`, `switch` and `try` with guards and or-patterns, ternaries, `for` and `while` loops, references (`ref`, `^`, `:=`) and array assignment.
- Lists, arrays, tuples, records (with punning and spread), strings, quoted strings (`{|...|}`, `{j|...|j}`), characters, numbers and extensions such as `[%re "..."]`.
- Variant, record, alias and function types, exceptions, modules, module types, functors, local opens (`List.(...)`) and first-class modules.

Statements may end with `;` or with a newline. An external scanner (`src/scanner.c`) ends a statement at a newline if the next line can't continue it. A line that starts with an operator, `|`, `.`, `?`, `:`, `else` or a closing bracket continues the statement above it.

The grammar doesn't parse yet:

- JSX.
- Attributes (`[@bs.val]`) and object types.
- `let open`, `lazy`, `assert` and GADT syntax.

## Building and testing

```sh
npx tree-sitter-cli@0.25.10 generate
npx tree-sitter-cli@0.25.10 test
```

The generated `src/parser.c` is committed at ABI 15. CI regenerates it and fails if `src/` changes.

## Licence

MIT. See [LICENSE](LICENSE).
