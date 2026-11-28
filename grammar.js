/**
 * @file Tree-sitter grammar for ReasonML, used by Exercism's representer
 * @author Exercism
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const PREC = {
  arrow: 1,
  ternary: 2,
  assign: 3,
  or: 4,
  and: 5,
  compare: 6,
  concat: 7,
  add: 8,
  mult: 9,
  power: 10,
  unary: 11,
  pipe: 12,
  call: 13,
  member: 14,
};

const OP_CHAR = /[!$%&*+\-./:<=>?@^|~]/.source;

const commaSep1 = (rule) => seq(rule, repeat(seq(',', rule)), optional(','));
const commaSep = (rule) => optional(commaSep1(rule));

// Reason separates statements with `;`. Students often leave the `;` out at
// the end of a line, so the external scanner inserts one at a newline when
// the next line cannot continue the current statement.
const sepBy1 = ($, rule) =>
  seq(rule, repeat(seq($._separator, rule)), optional($._separator));

const sepByAnd = (rule) => seq(rule, repeat(seq('and', rule)));

module.exports = grammar({
  name: 'reasonml',

  externals: ($) => [$._automatic_semicolon],

  extras: ($) => [/\s/, $.comment],

  word: ($) => $.value_identifier,

  supertypes: ($) => [$._expression, $._pattern, $._type],

  inline: ($) => [$._separator],

  conflicts: ($) => [
    [$.value_path, $.function],
    [$._type, $.function_type],
    [$.tuple_type, $.function_type],
    [$.parenthesized_type, $.function_type],
    [$.functor, $.functor_application],
    [$.parameter, $.typed_pattern],
    [$.unit, $.parameters],
    [$.module_path, $.constructor_path],
    [$.signed_number, $._literal],
    [$.array, $.array_pattern],
    [$.list, $.list_pattern],
    [$.record_field, $.record_pattern_field],
    [$.value_path, $._record_field_name],
    [$.parameter, $.parenthesized_pattern],
    [$.parameter, $.tuple_pattern],
    [$.unit, $.unit_pattern],
    [$.unit, $.parameters, $.unit_pattern],
    [$._simple_expression, $._simple_pattern],
    [$.value_path, $._simple_pattern],
    [$._literal_pattern, $._literal],
    [$.polymorphic_variant, $.polymorphic_variant_pattern],
    [$.placeholder, $.wildcard_pattern],
  ],

  rules: {
    source_file: ($) => optional(sepBy1($, $._structure_item)),

    _separator: ($) => choice(';', $._automatic_semicolon),

    _structure_item: ($) =>
      choice(
        $.let_declaration,
        $.type_declaration,
        $.module_declaration,
        $.module_type_declaration,
        $.open_statement,
        $.include_statement,
        $.exception_declaration,
        $.external_declaration,
        $._expression,
      ),

    // Declarations

    let_declaration: ($) => seq('let', optional('rec'), sepByAnd($.let_binding)),

    let_binding: ($) =>
      seq(
        choice(
          field('pattern', $._pattern),
          // `let f(x, y) = ...`
          seq(
            field('name', alias($.value_identifier, $.value_pattern)),
            field('parameters', $.parameters),
          ),
        ),
        optional(seq(':', field('type', $._type))),
        '=',
        field('body', $._expression),
      ),

    type_declaration: ($) => seq('type', optional('rec'), sepByAnd($.type_binding)),

    type_binding: ($) =>
      seq(
        field('name', $._type_name),
        optional(field('parameters', $.type_parameters)),
        optional(
          seq(
            choice('=', '+='),
            field('body', choice($._type, $.variant_type, $.record_type)),
          ),
        ),
      ),

    _type_name: ($) =>
      choice(
        alias($.value_identifier, $.type_identifier),
        seq($.module_path, '.', alias($.value_identifier, $.type_identifier)),
      ),

    type_parameters: ($) => seq('(', commaSep1(choice($.type_variable, '_')), ')'),

    variant_type: ($) =>
      prec.right(
        choice(
          seq($.variant_declaration, repeat1(seq('|', $.variant_declaration))),
          repeat1(seq('|', $.variant_declaration)),
        ),
      ),

    variant_declaration: ($) =>
      prec.right(
        seq(
          alias($._upper_identifier, $.constructor),
          optional(choice($.variant_parameters, $.record_type)),
          optional(seq(':', $._type)),
        ),
      ),

    variant_parameters: ($) => seq('(', commaSep($._type), ')'),

    record_type: ($) => seq('{', commaSep($.record_type_field), '}'),

    record_type_field: ($) =>
      seq(
        optional('mutable'),
        alias($.value_identifier, $.field_identifier),
        optional('?'),
        ':',
        $._type,
      ),

    exception_declaration: ($) =>
      seq(
        'exception',
        alias($._upper_identifier, $.constructor),
        optional($.variant_parameters),
        optional(seq('=', $.constructor_path)),
      ),

    external_declaration: ($) =>
      seq(
        'external',
        alias($.value_identifier, $.value_pattern),
        ':',
        $._type,
        '=',
        repeat1($.string),
      ),

    open_statement: ($) => seq('open', optional('!'), $.module_path),

    include_statement: ($) => seq('include', $.module_expression),

    module_declaration: ($) =>
      seq(
        'module',
        optional('rec'),
        field('name', alias($._upper_identifier, $.module_identifier)),
        optional(seq(':', $.module_type)),
        '=',
        field('body', $.module_expression),
      ),

    module_type_declaration: ($) =>
      seq(
        'module',
        'type',
        field('name', alias($._upper_identifier, $.module_identifier)),
        optional(seq('=', field('body', $.module_type))),
      ),

    module_expression: ($) =>
      choice(
        $.module_path,
        $.structure,
        $.functor,
        $.functor_application,
        seq('(', $.module_expression, ')'),
      ),

    structure: ($) => seq('{', optional(sepBy1($, $._structure_item)), '}'),

    functor: ($) =>
      seq(
        '(',
        commaSep(
          seq(
            alias($._upper_identifier, $.module_identifier),
            optional(seq(':', $.module_type)),
          ),
        ),
        ')',
        optional(seq(':', $.module_type)),
        '=>',
        $.module_expression,
      ),

    functor_application: ($) =>
      prec.left(seq($.module_expression, '(', commaSep($.module_expression), ')')),

    module_type: ($) =>
      choice(
        $.module_path,
        $.signature,
        prec.left(seq($.module_type, 'with', 'type', $._type_name, '=', $._type)),
      ),

    signature: ($) => seq('{', optional(sepBy1($, $._signature_item)), '}'),

    _signature_item: ($) =>
      choice(
        $.value_specification,
        $.type_declaration,
        $.module_declaration,
        $.module_type_declaration,
        $.open_statement,
        $.include_statement,
        $.exception_declaration,
        $.external_declaration,
      ),

    value_specification: ($) =>
      seq('let', alias($.value_identifier, $.value_pattern), ':', $._type),

    // Blocks

    block: ($) => seq('{', optional($._statement_list), '}'),

    _statement_list: ($) => sepBy1($, $._statement),

    _statement: ($) =>
      choice(
        $.let_declaration,
        $.type_declaration,
        $.module_declaration,
        $.open_statement,
        $.exception_declaration,
        $._expression,
      ),

    // Expressions

    _expression: ($) =>
      choice(
        $._simple_expression,
        $.function,
        $.fun_expression,
        $.ternary_expression,
        $.binary_expression,
        $.unary_expression,
        $.assignment_expression,
        $.if_expression,
        $.switch_expression,
        $.try_expression,
        $.for_expression,
        $.while_expression,
      ),

    _simple_expression: ($) =>
      choice(
        $.value_path,
        $._literal,
        $.constructor_path,
        $.constructor_expression,
        $.polymorphic_variant,
        $.unit,
        $.tuple,
        $.parenthesized_expression,
        $.typed_expression,
        $.parenthesized_operator,
        $.list,
        $.array,
        $.record,
        $.block,
        $.call_expression,
        $.field_expression,
        $.index_expression,
        $.string_index_expression,
        $.dereference_expression,
        $.pipe_expression,
        $.local_open,
        $.extension,
        $.first_class_module,
        $.placeholder,
      ),

    placeholder: (_) => '_',

    value_path: ($) => seq(optional(seq($.module_path, '.')), $.value_identifier),

    module_path: ($) =>
      choice(
        prec(1, alias($._upper_identifier, $.module_identifier)),
        seq($.module_path, '.', alias($._upper_identifier, $.module_identifier)),
      ),

    constructor_path: ($) =>
      seq(optional(seq($.module_path, '.')), alias($._upper_identifier, $.constructor)),

    constructor_expression: ($) =>
      prec(
        PREC.call,
        seq(
          $.constructor_path,
          choice(seq('(', commaSep1($._expression), ')'), $.unit, $.record),
        ),
      ),

    polymorphic_variant: ($) =>
      prec.right(
        seq(
          alias(/`[A-Za-z_][A-Za-z0-9_']*/, $.tag),
          optional(seq('(', commaSep1($._expression), ')')),
        ),
      ),

    unit: (_) => seq('(', ')'),

    tuple: ($) => seq('(', $._expression, ',', commaSep1($._expression), ')'),

    parenthesized_expression: ($) => seq('(', $._expression, ')'),

    typed_expression: ($) => seq('(', $._expression, ':', $._type, ')'),

    parenthesized_operator: (_) =>
      token(
        seq(
          '(',
          /\s*/,
          choice(
            new RegExp(`[!$%&*+\\-/:<=>?@^|~]${OP_CHAR}*`),
            'mod', 'land', 'lor', 'lxor', 'lsl', 'lsr', 'asr', 'or',
          ),
          /\s*/,
          ')',
        ),
      ),

    list: ($) => seq('[', commaSep(choice($._expression, $.spread)), ']'),

    array: ($) => seq('[|', commaSep(choice($._expression, $.spread)), '|]'),

    spread: ($) => seq('...', $._expression),

    record: ($) =>
      seq(
        '{',
        choice(
          seq($.spread, ',', commaSep1($.record_field)),
          seq($.record_field, ',', commaSep($.record_field)),
          alias($._record_field_with_value, $.record_field),
        ),
        '}',
      ),

    record_field: ($) => choice($._record_field_with_value, $._record_field_name),

    _record_field_with_value: ($) => seq($._record_field_name, ':', $._expression),

    _record_field_name: ($) =>
      seq(
        optional(seq($.module_path, '.')),
        alias($.value_identifier, $.field_identifier),
      ),

    call_expression: ($) =>
      prec(
        PREC.call,
        seq(field('function', $._simple_expression), field('arguments', $.arguments)),
      ),

    arguments: ($) =>
      seq('(', commaSep(choice($._expression, $.labeled_argument)), ')'),

    labeled_argument: ($) =>
      seq(
        '~',
        alias($.value_identifier, $.label),
        optional(
          choice(
            seq('=', optional('?'), $._expression),
            seq(':', $._type),
            '?',
          ),
        ),
      ),

    // `Js.String.trim` also reads as the field `trim` of a constructor
    // `Js.String`. The negative dynamic precedence picks the value path.
    field_expression: ($) =>
      prec.dynamic(-1, prec(
        PREC.member,
        seq(
          field('record', $._simple_expression),
          '.',
          optional(seq($.module_path, '.')),
          field('field', alias($.value_identifier, $.field_identifier)),
        ),
      )),

    index_expression: ($) =>
      prec(PREC.member, seq($._simple_expression, '[', $._expression, ']')),

    string_index_expression: ($) =>
      prec(PREC.member, seq($._simple_expression, '.[', $._expression, ']')),

    dereference_expression: ($) => prec(PREC.member, seq($._simple_expression, '^')),

    pipe_expression: ($) =>
      prec.left(
        PREC.pipe,
        seq($._simple_expression, choice('->', '|.'), $._simple_expression),
      ),

    local_open: ($) =>
      prec(
        PREC.member,
        seq(
          $.module_path,
          '.',
          choice(seq('(', $._expression, ')'), $.list, $.array, $.record),
        ),
      ),

    first_class_module: ($) =>
      seq('(', 'module', $.module_expression, optional(seq(':', $.module_type)), ')'),

    extension: ($) => seq('[%', $.attribute_id, optional($._expression), ']'),

    attribute_id: (_) => /[A-Za-z_][A-Za-z0-9_']*(\.[A-Za-z_][A-Za-z0-9_']*)*/,

    function: ($) =>
      choice(
        prec.right(
          PREC.arrow,
          seq(
            field('parameters', $.parameters),
            optional(seq(':', field('return_type', $._simple_type))),
            '=>',
            field('body', $._expression),
          ),
        ),
        // A bare `x =>` keeps no precedence, so that in `| p when a == x => e`
        // the guard can end before the `=>`.
        seq(
          field('parameter', choice(alias($.value_identifier, $.value_pattern), $.wildcard_pattern)),
          prec.right(PREC.arrow, seq('=>', field('body', $._expression))),
        ),
      ),

    parameters: ($) => seq('(', commaSep($.parameter), ')'),

    parameter: ($) =>
      choice(
        $._pattern,
        seq($._pattern, ':', $._type),
        $.labeled_parameter,
      ),

    labeled_parameter: ($) =>
      seq(
        '~',
        alias($.value_identifier, $.label),
        optional(seq('as', $._pattern)),
        optional(seq(':', $._type)),
        optional(choice(seq('=', $._expression), seq('=', '?'), '?')),
      ),

    fun_expression: ($) =>
      prec.right(PREC.arrow, seq('fun', repeat1(alias($.fun_case, $.match_case)))),

    fun_case: ($) =>
      prec.right(
        seq(
          '|',
          field('pattern', $._pattern),
          optional(seq('when', field('guard', $._expression))),
          '=>',
          field('body', $._expression),
        ),
      ),

    ternary_expression: ($) =>
      prec.right(
        PREC.ternary,
        seq(
          field('condition', $._expression),
          '?',
          field('consequence', $._expression),
          ':',
          field('alternative', $._expression),
        ),
      ),

    assignment_expression: ($) =>
      prec.right(
        PREC.assign,
        seq(field('left', $._expression), choice(':=', '='), field('right', $._expression)),
      ),

    unary_expression: ($) =>
      prec(
        PREC.unary,
        seq(choice('-', '-.', '!', '+', '+.'), field('operand', $._expression)),
      ),

    binary_expression: ($) => {
      const table = [
        [prec.right, PREC.or, choice('||', 'or')],
        [prec.right, PREC.and, choice('&&', '&')],
        [
          prec.left,
          PREC.compare,
          choice(
            '==', '!=', '===', '!==', '<', '>', '<=', '>=', '|>',
            // Custom operators such as `>>` and `<=>`. `=>` is left out, so
            // that it always ends a parameter list.
            token(new RegExp(`[<>|&$]${OP_CHAR}+`)),
            token(new RegExp(`=[!$%&*+\\-./:<=?@^|~]${OP_CHAR}*`)),
            token(new RegExp(`=>${OP_CHAR}+`)),
            token(new RegExp(`!=${OP_CHAR}+`)),
          ),
        ],
        [prec.right, PREC.concat, choice('++', '@', token(new RegExp(`@${OP_CHAR}+`)))],
        [prec.left, PREC.add, choice('+', '-', '+.', '-.')],
        [prec.left, PREC.mult, choice('*', '/', '*.', '/.', '%', 'mod', 'land', 'lor', 'lxor')],
        [prec.right, PREC.power, choice('**', 'lsl', 'lsr', 'asr')],
      ];
      return choice(
        ...table.map(([assoc, p, op]) =>
          // @ts-ignore
          assoc(
            p,
            seq(
              field('left', $._expression),
              field('operator', alias(op, $.operator)),
              field('right', $._expression),
            ),
          ),
        ),
      );
    },

    if_expression: ($) =>
      prec.right(
        seq(
          'if',
          field('condition', $._simple_expression),
          field('consequence', $.block),
          optional(seq('else', field('alternative', choice($.if_expression, $.block)))),
        ),
      ),

    switch_expression: ($) =>
      seq('switch', field('value', $._simple_expression), '{', repeat1($.match_case), '}'),

    try_expression: ($) =>
      seq('try', field('body', $._simple_expression), '{', repeat1($.match_case), '}'),

    match_case: ($) =>
      seq(
        '|',
        field('pattern', $._pattern),
        optional(seq('when', field('guard', $._expression))),
        '=>',
        field('body', alias($._statement_list, $.sequence)),
      ),

    for_expression: ($) =>
      seq(
        'for',
        '(',
        field('variable', $._pattern),
        'in',
        field('from', $._expression),
        choice('to', 'downto'),
        field('to', $._expression),
        ')',
        field('body', $.block),
      ),

    while_expression: ($) =>
      seq('while', field('condition', $._simple_expression), field('body', $.block)),

    // Patterns

    _pattern: ($) =>
      choice(
        $._simple_pattern,
        $.or_pattern,
        $.alias_pattern,
        $.exception_pattern,
        $.range_pattern,
      ),

    _simple_pattern: ($) =>
      choice(
        alias($.value_identifier, $.value_pattern),
        $.wildcard_pattern,
        $._literal_pattern,
        $.constructor_path,
        $.constructor_pattern,
        $.polymorphic_variant_pattern,
        $.unit_pattern,
        $.tuple_pattern,
        $.parenthesized_pattern,
        $.typed_pattern,
        $.list_pattern,
        $.array_pattern,
        $.record_pattern,
        $.parenthesized_operator,
        $.first_class_module,
      ),

    _literal_pattern: ($) =>
      choice($.number, $.signed_number, $.string, $.character, $.boolean),

    signed_number: ($) => seq(choice('-', '+'), $.number),

    constructor_pattern: ($) =>
      seq(
        $.constructor_path,
        choice(seq('(', commaSep1($._pattern), ')'), $.unit_pattern, $.record_pattern),
      ),

    polymorphic_variant_pattern: ($) =>
      prec.right(
        seq(
          alias(/`[A-Za-z_][A-Za-z0-9_']*/, $.tag),
          optional(seq('(', commaSep1($._pattern), ')')),
        ),
      ),

    wildcard_pattern: (_) => '_',

    unit_pattern: (_) => seq('(', ')'),

    tuple_pattern: ($) => seq('(', $._pattern, ',', commaSep1($._pattern), ')'),

    parenthesized_pattern: ($) => seq('(', $._pattern, ')'),

    typed_pattern: ($) => seq('(', $._pattern, ':', $._type, ')'),

    list_pattern: ($) => seq('[', commaSep(choice($._pattern, $.spread_pattern)), ']'),

    array_pattern: ($) => seq('[|', commaSep($._pattern), '|]'),

    spread_pattern: ($) => seq('...', $._pattern),

    record_pattern: ($) =>
      seq(
        '{',
        commaSep1(choice($.record_pattern_field, $.wildcard_pattern)),
        '}',
      ),

    record_pattern_field: ($) =>
      seq($._record_field_name, optional(seq(':', $._pattern))),

    or_pattern: ($) => prec.left(seq($._pattern, '|', $._pattern)),

    alias_pattern: ($) =>
      prec.left(seq($._pattern, 'as', alias($.value_identifier, $.value_pattern))),

    exception_pattern: ($) => prec.right(seq('exception', $._pattern)),

    range_pattern: ($) => seq($.character, '..', $.character),

    // Types

    _type: ($) => choice($._simple_type, $.function_type),

    _simple_type: ($) =>
      choice(
        $.type_constructor_path,
        $.type_variable,
        $.tuple_type,
        $.applied_type,
        $.polymorphic_variant_type,
        alias('_', $.wildcard_type),
        $.parenthesized_type,
      ),

    parenthesized_type: ($) => seq('(', $._type, ')'),

    type_constructor_path: ($) => $._type_name,

    applied_type: ($) => seq($.type_constructor_path, '(', commaSep1($._type), ')'),

    tuple_type: ($) => seq('(', $._type, ',', commaSep1($._type), ')'),

    function_type: ($) =>
      prec.right(
        seq(
          choice(
            $._simple_type,
            seq('(', ')'),
            seq('(', commaSep1(choice($._type, $.labeled_type)), ')'),
          ),
          '=>',
          $._type,
        ),
      ),

    labeled_type: ($) =>
      seq('~', alias($.value_identifier, $.label), ':', $._type, optional(seq('=', '?'))),

    polymorphic_variant_type: ($) =>
      seq(
        '[',
        optional(choice('>', '<')),
        optional('|'),
        commaSep(
          seq(
            alias(/`[A-Za-z_][A-Za-z0-9_']*/, $.tag),
            optional(seq('(', commaSep1($._type), ')')),
          ),
        ),
        ']',
      ),

    // Literals

    _literal: ($) => choice($.number, $.string, $.character, $.boolean),

    boolean: (_) => choice('true', 'false'),

    number: (_) =>
      token(
        choice(
          /0[xX][0-9a-fA-F_]+[lLn]?/,
          /0[oO][0-7_]+[lLn]?/,
          /0[bB][01_]+[lLn]?/,
          /[0-9][0-9_]*(\.[0-9_]*)?([eE][+-]?[0-9][0-9_]*)?[lLn]?/,
        ),
      ),

    character: (_) =>
      token(
        seq(
          "'",
          choice(
            /[^'\\\n]/,
            /\\[\\'"ntbr ]/,
            /\\[0-9]{3}/,
            /\\x[0-9a-fA-F]{2}/,
            /\\o[0-7]{3}/,
          ),
          "'",
        ),
      ),

    string: (_) =>
      choice(
        token(seq('"', repeat(choice(/[^"\\]+/, /\\(.|\n)/)), '"')),
        token(seq('{|', /([^|]|\|[^}])*/, '|}')),
        token(seq('{j|', /([^|]|\|[^j]|\|j[^}])*/, '|j}')),
        token(seq('{js|', /([^|]|\|[^j]|\|j[^s]|\|js[^}])*/, '|js}')),
      ),

    type_variable: (_) => /'[a-z_][a-zA-Z0-9_]*/,

    value_identifier: (_) => /[a-z_][a-zA-Z0-9_']*/,

    _upper_identifier: (_) => /[A-Z][a-zA-Z0-9_']*/,

    comment: (_) =>
      token(
        choice(
          seq('//', /[^\n]*/),
          seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
        ),
      ),
  },
});
