import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function reverseLines(input) {
  const length = input.length;

  if (length === 0) {
    return Buffer.alloc(0);
  }

  const endsWithNewline = input[length - 1] === 0x0a;
  const output = Buffer.allocUnsafe(length + (endsWithNewline ? 0 : 1));
  let sourceEnd = endsWithNewline ? length - 1 : length;
  let outputOffset = 0;

  while (true) {
    const separator = sourceEnd === 0 ? -1 : input.lastIndexOf(0x0a, sourceEnd - 1);
    const sourceStart = separator + 1;
    const lineLength = sourceEnd - sourceStart;
    input.copy(output, outputOffset, sourceStart, sourceEnd);
    outputOffset += lineLength;
    output[outputOffset] = 0x0a;
    outputOffset += 1;

    if (separator < 0) {
      break;
    }
    sourceEnd = separator;
  }

  return output;
}

function runCommandLine() {
  const args = process.argv.slice(2);
  if (args.length !== 1) {
    process.stderr.write('Usage: node main.ts <file>\n');
    process.exitCode = 1;
    return;
  }

  const output = reverseLines(fs.readFileSync(args[0]));
  if (output.length > 0) {
    process.stdout.write(output);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCommandLine();
}
