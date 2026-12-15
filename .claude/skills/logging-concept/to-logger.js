// Converts the console output of utils/ code to the area logger of utils/logging/debug.ts:
//   const log = logger('<area>');   log.error / log.warn / log.info / log.log / log.debug
// Run from the project root (it uses the project's own typescript package):
//   node .claude/skills/logging-concept/to-logger.js <library|script> <area> <file...>
//
// library  (helpers, e.g. utils/db/base/crud-*.ts):  console.log -> log.debug
// script   (programs, e.g. utils/db/commands/*.ts):  console.log -> log.info (what the script reports to its user),
//          except data dumps with 2+ arguments ('User 1:', user1; a trailing '\n' does not count) -> log.debug
// both:    console.warn -> log.warn, console.error -> log.error,
//          an older `const log = debugLog('<area>')` becomes logger('<area>') and its log(...) calls log.debug(...)
//
// Prints per file how many calls were converted. Files without console output and without debugLog stay unchanged.
// Don't run it on command line tools whose stdout is their result for other programs (e.g. a token printer).
const path = require('path');
const fs = require('fs');
const ts = require(path.resolve('node_modules/typescript'));

const [mode, area, ...files] = process.argv.slice(2);
if (!['library', 'script'].includes(mode) || !area || files.length === 0) {
  console.error('usage: node to-logger.js <library|script> <area> <file...>');
  process.exit(1);
}
const debugModule = path.resolve('utils/logging/debug');

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const hadDebugLog = /const log = debugLog\(/.test(text);
  if (!hadDebugLog && /\b(const|let|var|function)\s+log\b/.test(text)) {
    console.log(`${file}: skipped, it already declares an identifier "log"`);
    continue;
  }
  const edits = []; // [start, end, replacement]
  const visit = (node) => {
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      if (ts.isPropertyAccessExpression(callee) && callee.expression.getText(sf) === 'console') {
        const method = callee.name.text;
        let target;
        if (method === 'error' || method === 'warn') target = `log.${method}`;
        if (method === 'log') {
          const meaningful = node.arguments.filter((arg) => !(ts.isStringLiteral(arg) && arg.text === '\n'));
          target = mode === 'library' || meaningful.length >= 2 ? 'log.debug' : 'log.info';
        }
        if (target && node.arguments.length === 0) {
          edits.push([node.getStart(sf), node.getEnd(), `${target}('')`]);
        } else if (target) {
          edits.push([callee.getStart(sf), callee.getEnd(), target]);
        }
      } else if (hadDebugLog && ts.isIdentifier(callee) && callee.text === 'log') {
        edits.push([callee.getStart(sf), callee.getEnd(), 'log.debug']);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (edits.length === 0 && !hadDebugLog) {
    console.log(`${file}: 0`);
    continue;
  }
  let out = text;
  for (const [start, end, replacement] of edits.sort((a, b) => b[0] - a[0])) {
    out = out.slice(0, start) + replacement + out.slice(end);
  }
  if (hadDebugLog) {
    out = out
      .replace(/import \{ debugLog \} from ('[^']+');/, 'import { logger } from $1;')
      .replace(/const log = debugLog\(/, 'const log = logger(');
  } else {
    // Calls come after the imports, so the import position is unchanged by the edits above
    const imports = sf.statements.filter(ts.isImportDeclaration);
    let rel = path.relative(path.dirname(path.resolve(file)), debugModule).split(path.sep).join('/');
    if (!rel.startsWith('.')) rel = `./${rel}`;
    const header = `import { logger } from '${rel}';\n\nconst log = logger('${area}');\n`;
    if (imports.length) {
      const pos = imports[imports.length - 1].getEnd();
      out = `${out.slice(0, pos)}\n${header}${out.slice(pos)}`;
    } else {
      out = `${header}\n${out}`;
    }
  }
  fs.writeFileSync(file, out);
  console.log(`${file}: ${edits.length}`);
}
