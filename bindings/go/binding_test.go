package tree_sitter_reasonml_test

import (
	"testing"

	tree_sitter "github.com/tree-sitter/go-tree-sitter"
	tree_sitter_reasonml "github.com/exercism/tree-sitter-reasonml/bindings/go"
)

func TestCanLoadGrammar(t *testing.T) {
	language := tree_sitter.NewLanguage(tree_sitter_reasonml.Language())
	if language == nil {
		t.Errorf("Error loading ReasonML grammar")
	}
}
