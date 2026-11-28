#include "tree_sitter/parser.h"

#include <stdbool.h>
#include <wctype.h>

// Reason separates statements with `;`, but many solutions leave it out at
// the end of a line. When a statement could end here and the next line
// cannot continue it, the scanner emits a zero-width separator.

enum TokenType {
  AUTOMATIC_SEMICOLON,
};

void *tree_sitter_reasonml_external_scanner_create(void) { return NULL; }
void tree_sitter_reasonml_external_scanner_destroy(void *payload) {}
unsigned tree_sitter_reasonml_external_scanner_serialize(void *payload, char *buffer) { return 0; }
void tree_sitter_reasonml_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {}

static void skip(TSLexer *lexer) { lexer->advance(lexer, true); }

static bool is_identifier_char(int32_t c) {
  return c == '_' || c == '\'' || iswalnum(c);
}

// Checks for a keyword without consuming anything that matters: the token
// has already been marked as ending before the newline.
static bool scan_word(TSLexer *lexer, const char *word) {
  for (unsigned i = 0; word[i]; i++) {
    if (lexer->lookahead != word[i]) return false;
    skip(lexer);
  }
  return !is_identifier_char(lexer->lookahead);
}

// Skips whitespace and comments. Returns true if a newline was crossed.
static bool skip_space_and_comments(TSLexer *lexer, bool *is_comment_start_only) {
  bool newline = false;
  for (;;) {
    while (iswspace(lexer->lookahead)) {
      if (lexer->lookahead == '\n') newline = true;
      skip(lexer);
    }
    if (lexer->lookahead != '/') return newline;
    skip(lexer);
    if (lexer->lookahead == '/') {
      while (lexer->lookahead != '\n' && !lexer->eof(lexer)) skip(lexer);
    } else if (lexer->lookahead == '*') {
      skip(lexer);
      for (;;) {
        if (lexer->eof(lexer)) return newline;
        if (lexer->lookahead == '*') {
          skip(lexer);
          if (lexer->lookahead == '/') {
            skip(lexer);
            break;
          }
        } else {
          if (lexer->lookahead == '\n') newline = true;
          skip(lexer);
        }
      }
    } else {
      // A lone `/` is the division operator, which continues the statement.
      *is_comment_start_only = true;
      return newline;
    }
  }
}

static bool continues_statement(TSLexer *lexer) {
  switch (lexer->lookahead) {
    case '|':
    case '.':
    case '?':
    case ':':
    case ';':
    case '=':
    case ')':
    case ']':
    case '}':
    case ',':
    case '+':
    case '*':
    case '&':
    case '<':
    case '>':
    case '@':
    case '^':
    case '%':
    case '$':
      return true;
    case '-':
      // `-` starts a negative number as often as it continues an
      // expression, but statements rarely start with one.
      return true;
    case '!':
      skip(lexer);
      return lexer->lookahead == '=';
    case 'a':
      skip(lexer);
      if (lexer->lookahead == 'n') return scan_word(lexer, "nd");
      if (lexer->lookahead == 's') {
        skip(lexer);
        if (lexer->lookahead == 'r') return scan_word(lexer, "r");
        return !is_identifier_char(lexer->lookahead);
      }
      return false;
    case 'e':
      return scan_word(lexer, "else");
    case 'l':
      skip(lexer);
      if (lexer->lookahead == 'a') return scan_word(lexer, "and");
      if (lexer->lookahead == 'o') return scan_word(lexer, "or");
      if (lexer->lookahead == 'x') return scan_word(lexer, "xor");
      if (lexer->lookahead == 's') {
        skip(lexer);
        if (lexer->lookahead == 'l') return scan_word(lexer, "l");
        if (lexer->lookahead == 'r') return scan_word(lexer, "r");
      }
      return false;
    case 'm':
      return scan_word(lexer, "mod");
    case 'o':
      return scan_word(lexer, "or");
    case 'w':
      return scan_word(lexer, "when");
    case 't':
      return scan_word(lexer, "to");
    case 'd':
      return scan_word(lexer, "downto");
    default:
      return false;
  }
}

bool tree_sitter_reasonml_external_scanner_scan(void *payload, TSLexer *lexer,
                                                const bool *valid_symbols) {
  if (!valid_symbols[AUTOMATIC_SEMICOLON]) return false;

  lexer->result_symbol = AUTOMATIC_SEMICOLON;
  lexer->mark_end(lexer);

  bool slash = false;
  bool newline = skip_space_and_comments(lexer, &slash);
  if (lexer->eof(lexer)) return true;
  if (!newline) return false;
  if (slash) return false;
  return !continues_statement(lexer);
}
