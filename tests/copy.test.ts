import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const BANNED = /\b(graphql|manifest|json|dom|byok|dry-run|circuit breaker)\b/i;
const SKIP_ATTRIBUTES = new Set([
  'className', 'href', 'src', 'id', 'type', 'role', 'target', 'rel', 'htmlFor', 'accept',
  'autoComplete', 'aria-controls', 'data-testid', 'min', 'max', 'step',
]);

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx$/.test(entry.name) ? [path] : [];
  });
}

function visibleStrings(path: string): { text: string; line: number }[] {
  const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: { text: string; line: number }[] = [];
  const add = (text: string, node: ts.Node) => {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    found.push({ text: clean, line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1 });
  };

  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return;
    if (ts.isJsxText(node)) add(node.getText(source), node);
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const parent = node.parent;
      if (ts.isJsxAttribute(parent) && SKIP_ATTRIBUTES.has(parent.name.getText(source))) return;
      if (/^(?:application\/json|\/[a-z0-9-]+\.json)$/i.test(node.text)) return;
      add(node.text, node);
    }
    if (ts.isTemplateExpression(node)) {
      const text = [node.head.text, ...node.templateSpans.map(span => span.literal.text)].join(' ');
      if (!/\.json/i.test(text)) add(text, node);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe('user-facing copy', () => {
  const files = [
    ...sourceFiles('entrypoints/sidepanel'),
    ...sourceFiles('web/src/components/bonsai'),
    ...sourceFiles('web/src/pages'),
    'web/src/App.tsx',
  ];

  it('has no developer words or em dashes in visible strings', () => {
    const failures: string[] = [];
    for (const file of files) {
      for (const string of visibleStrings(file)) {
        if (BANNED.test(string.text) || string.text.includes('\u2014')) {
          failures.push(`${file}:${string.line}: ${string.text}`);
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
