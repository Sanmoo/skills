// Removes every assertion from a test file, as the Mutation Gate Proof asks:
// each statement that calls `expect` goes, and so does whatever only those
// statements used - a binding becomes its initializer's bare evaluation, and
// an import specifier nothing references disappears. The result is formatted,
// so the deleted assertions are the only violation the file carries.
import * as prettier from "prettier";
import ts from "typescript";

function parse(text) {
  return ts.createSourceFile("test.ts", text, ts.ScriptTarget.Latest, true);
}

function removeRanges(text, ranges) {
  let out = text;
  for (const { start, end, replacement } of [...ranges].sort((a, b) => b.start - a.start)) {
    out = out.slice(0, start) + (replacement ?? "") + out.slice(end);
  }
  return out;
}

// An assertion is a statement whose expression is a chain rooted in a call to
// `expect`, awaited or not: `expect(x).toBe(y)`, `await expect(p).rejects.toThrow()`.
function isAssertion(expression) {
  let node = ts.isAwaitExpression(expression) ? expression.expression : expression;
  while (ts.isCallExpression(node) || ts.isPropertyAccessExpression(node)) {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "expect"
    ) {
      return true;
    }
    node = node.expression;
  }
  return false;
}

function assertionStatements(source) {
  const ranges = [];
  const visit = (node) => {
    if (ts.isExpressionStatement(node) && isAssertion(node.expression)) {
      ranges.push({ start: node.getFullStart(), end: node.getEnd() });
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return ranges;
}

// Whether an identifier names a property rather than reading a binding.
function namesProperty(node) {
  const parent = node.parent;
  return (
    ((ts.isPropertySignature(parent) ||
      ts.isPropertyAssignment(parent) ||
      ts.isPropertyAccessExpression(parent)) &&
      parent.name === node) ||
    (ts.isBindingElement(parent) && parent.propertyName === node)
  );
}

function references(source) {
  const counts = new Map();
  const visit = (node) => {
    if (ts.isIdentifier(node) && !namesProperty(node))
      counts.set(node.text, (counts.get(node.text) ?? 0) + 1);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return counts;
}

function boundNames(name) {
  if (ts.isIdentifier(name)) return [name.text];
  return name.elements.flatMap((element) =>
    ts.isOmittedExpression(element) ? [] : boundNames(element.name),
  );
}

function hasEffect(expression) {
  return (
    ts.isAwaitExpression(expression) ||
    ts.isCallExpression(expression) ||
    ts.isNewExpression(expression)
  );
}

// A binding inside a test function that nothing in that function reads any
// more becomes the bare evaluation of its initializer, so its effect stays.
function unusedBindings(source) {
  const ranges = [];
  const visit = (node) => {
    if (ts.isVariableStatement(node) && node.declarationList.declarations.length === 1) {
      const [declaration] = node.declarationList.declarations;
      const scope = ts.findAncestor(node.parent, (a) => ts.isFunctionLike(a));
      const counts = scope === undefined ? undefined : references(scope);
      const names = boundNames(declaration.name);
      if (counts && declaration.initializer && names.every((n) => counts.get(n) === 1)) {
        ranges.push({
          start: node.getStart(),
          end: node.getEnd(),
          replacement: hasEffect(declaration.initializer)
            ? `${declaration.initializer.getText()};`
            : "",
        });
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return ranges;
}

function unusedImports(source) {
  const counts = references(source);
  const ranges = [];
  for (const statement of source.statements) {
    const bindings = statement.importClause?.namedBindings;
    if (
      !ts.isImportDeclaration(statement) ||
      bindings === undefined ||
      !ts.isNamedImports(bindings)
    )
      continue;
    const kept = bindings.elements.filter((e) => counts.get(e.name.text) > 1);
    if (kept.length === bindings.elements.length) continue;
    ranges.push(
      kept.length === 0
        ? { start: statement.getFullStart(), end: statement.getEnd() }
        : {
            start: bindings.getStart(),
            end: bindings.getEnd(),
            replacement: `{ ${kept.map((e) => e.getText()).join(", ")} }`,
          },
    );
  }
  return ranges;
}

export async function deleteAssertions(text) {
  let out = removeRanges(text, assertionStatements(parse(text)));
  for (let round = 0; round < 10; round++) {
    const ranges = unusedBindings(parse(out));
    if (ranges.length === 0) break;
    out = removeRanges(out, ranges);
  }
  out = removeRanges(out, unusedImports(parse(out)));
  return prettier.format(out, {
    ...(await prettier.resolveConfig("test.ts")),
    parser: "typescript",
  });
}
