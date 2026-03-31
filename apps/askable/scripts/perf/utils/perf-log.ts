import fs from 'fs';

/**
 * Write one line to stderr immediately. Use instead of console.error when output may be
 * piped (e.g. `2>&1 | tee`): Node may fully buffer console.* when stderr is not a TTY.
 */
export function perfErrLine(msg: string): void {
  const line = msg.endsWith('\n') ? msg : `${msg}\n`;
  fs.writeSync(2, line);
}
