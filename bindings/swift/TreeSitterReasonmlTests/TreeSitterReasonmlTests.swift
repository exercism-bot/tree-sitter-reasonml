import XCTest
import SwiftTreeSitter
import TreeSitterReasonml

final class TreeSitterReasonmlTests: XCTestCase {
    func testCanLoadGrammar() throws {
        let parser = Parser()
        let language = Language(language: tree_sitter_reasonml())
        XCTAssertNoThrow(try parser.setLanguage(language),
                         "Error loading ReasonML grammar")
    }
}
