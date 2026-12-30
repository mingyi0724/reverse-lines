import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { reverseLines } from './main.ts';

const root = dirname(fileURLToPath(import.meta.url));
const program = join(root, 'main.ts');
const directory = mkdtempSync(join(tmpdir(), 'reverse-lines-'));
let cliAvailable = true;
const cliOptions = {
  encoding: 'utf8',
  maxBuffer: 70 * 1024 * 1024,
};

function reference(input) {
  if (input.length === 0) return '';
  const lines = input.endsWith('\n') ? input.slice(0, -1).split('\n') : input.split('\n');
  return `${lines.reverse().join('\n')}\n`;
}

function runCase(name, input) {
  const file = join(directory, `${name}.txt`);
  writeFileSync(file, input, 'utf8');
  let actual;
  if (cliAvailable) {
    try {
      actual = execFileSync(process.execPath, [program, file], cliOptions);
    } catch (error) {
      if (error?.code !== 'EPERM') throw error;
      cliAvailable = false;
    }
  }
  if (!cliAvailable) {
    actual = reverseLines(readFileSync(file)).toString('utf8');
  }
  const expected = reference(input);
  assert.equal(actual, expected, name);
  console.log(`PASS ${name}`);
}

try {
  runCase('single-with-newline', 'one\n');
  runCase('single-without-newline', 'one');
  runCase('empty-file', '');
  runCase('one-empty-line', '\n');
  runCase('only-empty-lines', '\n\n\n\n');
  runCase('trailing-empty-line', 'a\n\n');
  runCase('empty-lines-middle', 'a\n\n\nb\n');
  runCase('crlf-preserved', 'x\r\ny\r\n');
  runCase('lone-cr', 'left\rmiddle\nright');
  runCase('unicode-emoji', '雪\n🦊 café\n終');
  runCase('tabs-and-spaces', '\t leading  \n  trailing\t\n');

  const large = Array.from({ length: 100_000 }, (_, index) => `line-${index}-${index % 17}`).join('\n');
  runCase('large-generated', large);

  let seed = 0x12345678;
  for (let caseNumber = 0; caseNumber < 100; caseNumber += 1) {
    const lineCount = seed % 20;
    const lines = [];
    for (let line = 0; line < lineCount; line += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const length = seed % 12;
      let value = '';
      for (let character = 0; character < length; character += 1) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const choices = ['a', 'Z', '0', '\r', ' ', '\t', 'é', '🦊'];
        value += choices[seed % choices.length];
      }
      lines.push(value);
    }
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const input = lines.join('\n') + (seed % 2 === 0 ? '\n' : '');
    runCase(`random-${caseNumber}`, input);
  }

  console.log('All tests passed');
} finally {
  rmSync(directory, { recursive: true, force: true });
}
