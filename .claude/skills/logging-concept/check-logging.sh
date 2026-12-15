#!/bin/bash
# Reports code that does not follow the logging concept. Run from the project root:
#   bash .claude/skills/logging-concept/check-logging.sh
# Exit code 0: nothing found, 1: findings (listed per rule).

found=0
report() {
    local title="$1" hits="$2"
    if [ -n "$hits" ]; then
        echo "✗ $title"
        echo "$hits" | sed 's/^/    /'
        found=1
    fi
}
src() { grep -rnE "$1" src --include=*.ts 2>/dev/null; }

report "CustomLogger injected or provided (classes use new AppLogger(<Class>.name), only main.ts creates CustomLogger)" \
    "$(src 'CustomLogger' | grep -vE '^src/main\.ts:|(custom|area)-logger\.spec\.ts:')"

report "Nest's Logger used directly (use AppLogger from utils/logging/custom.logger.ts, it has info())" \
    "$(src 'new Logger\(' | grep -vE '\.spec\.ts:')"

report "Hand-written file prefixes in log messages (the context shows the class)" \
    "$(src "logger\.(log|debug|warn|error|verbose|fatal)\(['\`\"][a-z-]+\.[a-z]+\.ts:")"

report "Error object passed as 2nd argument of logger.error (Nest expects a stack string: error.stack)" \
    "$(src 'logger\.error\([^;]*,\s*(error|err|e|exception)\s*\)')"

report "Object concatenated into a log message (prints [object Object], use JSON.stringify)" \
    "$(src "logger\.\w+\(.*\+ *(\w*Dto|\w*Data|payload|user|product|purchase)\b *\)?;" | grep -v 'JSON.stringify')"

report "console.log in server code (use Nest's Logger)" \
    "$(src 'console\.log\(' | grep -vE '\.spec\.ts:|openapi-export\.ts:|^\S+:\s*//')"

# console calls in code (comments don't count), except utils/logging and command line tools whose stdout is their
# result for other programs
CLI_TOOLS='utils/auth/create-access-token.ts utils/encryption/encryption.service.ts'
utils_console=$(node -e '
  const ts = require(require("path").resolve("node_modules/typescript"));
  const fs = require("fs");
  const [skip, ...files] = process.argv.slice(1);
  for (const file of files) {
    if (file.startsWith("utils/logging/") || skip.split(" ").includes(file)) continue;
    const sf = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
    const visit = (n) => {
      if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.expression.getText(sf) === "console") {
        console.log(`${file}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}: ${n.getText(sf).split("\n")[0].slice(0, 100)}`);
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }' "$CLI_TOOLS" $(find utils -name '*.ts' 2>/dev/null))
report "console calls in utils/ (use logger(area) from utils/logging/debug.ts: error, warn, info, log, debug)" "$utils_console"

# The server must not block on its log file; the utils/ scripts (debug.ts) append synchronously on purpose,
# they are short-lived and may end with process.exit
report "Synchronous file logging in the server" \
    "$(grep -rn 'appendFileSync' src utils --include=*.ts 2>/dev/null | grep -v '^utils/logging/debug\.ts:')"

report "Obsolete logger files" \
    "$(ls utils/logging/logger.service.ts utils/logging/std.logger.tss 2>/dev/null)"

[ -f utils/logging/custom.logger.ts ] && ! grep -q 'printMessages' utils/logging/custom.logger.ts &&
    report "utils/logging/custom.logger.ts is the old file-only logger" "utils/logging/custom.logger.ts"
[ -f utils/logging/custom.logger.ts ] && grep -q 'printMessages' utils/logging/custom.logger.ts && ! grep -q 'class AppLogger' utils/logging/custom.logger.ts &&
    report "utils/logging/custom.logger.ts has no info level / AppLogger yet (copy it from the skill folder)" "utils/logging/custom.logger.ts"
[ -f utils/logging/debug.ts ] || report "utils/logging/debug.ts is missing" "utils/logging/debug.ts"
[ -f utils/logging/debug.ts ] && ! grep -q 'export function logger' utils/logging/debug.ts &&
    report "utils/logging/debug.ts has only debugLog, not the leveled logger(area) (copy it from the skill folder)" "utils/logging/debug.ts"

[ $found -eq 0 ] && echo "✓ Logging follows the concept"
exit $found
