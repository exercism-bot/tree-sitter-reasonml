; Comments and literals

(comment) @comment
(string) @string
(character) @character
(number) @number
(boolean) @boolean
(extension (attribute_id) @attribute)

; Identifiers

(value_pattern) @variable
(value_path (value_identifier) @variable)
(field_identifier) @property
(label) @label
(type_identifier) @type
(type_variable) @type
(constructor) @constructor
(module_identifier) @module
(tag) @constructor

; Functions

(let_binding
  pattern: (value_pattern) @function
  body: [(function) (fun_expression)])

(let_binding name: (value_pattern) @function)

(call_expression
  function: (value_path (value_identifier) @function.call))

(parameter (value_pattern) @variable.parameter)
(function parameter: (value_pattern) @variable.parameter)

; Operators and punctuation

(operator) @operator
(parenthesized_operator) @operator
["->" "|." ":=" "=" "=>" "..." "|" "^" "-" "-." "!" "+" "+." "?" ":" "~"] @operator

["(" ")" "[" "]" "[|" "|]" "{" "}" "[%"] @punctuation.bracket
["," "." ".[" ";"] @punctuation.delimiter

; Keywords

[
  "let" "rec" "and" "type" "module" "open" "include" "exception" "external"
  "if" "else" "switch" "try" "when" "fun" "for" "in" "to" "downto" "while"
  "as" "mutable" "with"
] @keyword

(placeholder) @variable.builtin
(wildcard_pattern) @variable.builtin
