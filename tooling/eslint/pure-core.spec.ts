import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, test } from 'vitest';

import { buildPureCoreBlock } from './pure-core.ts';

const CORE_FILE = 'src/core.ts';

const lintCoreSource = (source: string): string[] => {
  const linter = new Linter({ configType: 'flat' });
  const messages = linter.verify(
    source,
    [
      { files: ['**/*.ts'], languageOptions: { parser: tseslint.parser } },
      buildPureCoreBlock([CORE_FILE]),
    ],
    { filename: CORE_FILE },
  );
  const fatal = messages.find((message) => {
    return message.fatal === true;
  });

  if (fatal !== undefined) {
    throw new Error(`The source does not parse: ${fatal.message}`);
  }

  return messages.map((message) => {
    return message.ruleId ?? '';
  });
};

describe('buildPureCoreBlock', () => {
  test.each([
    'const nowMs = Date.now();',
    'const today = new Date();',
    'const todayText = Date();',
    'const nowMs = globalThis.Date.now();',
    'const { now } = Date;',
    "const nowMs = Date['now']();",
    'const clock = { Date: Date };',
    'const share = Math.random();',
    'const share = globalThis.Math.random();',
    'const { random } = Math;',
    "const share = Math['random']();",
    'const id = crypto.randomUUID();',
  ])('refuses %s', (source) => {
    expect(lintCoreSource(source)).toEqual(['no-restricted-syntax']);
  });

  test.each([
    'const startMs = Date.UTC(2026, 0, 1);',
    "const startMs = Date.parse('2026-01-01');",
    'const start = new Date(0);',
    'const format = (start: Date): string => { return start.toISOString(); };',
    'type DateConstructorType = typeof Date;',
    'const radius = Math.max(Math.PI, 2);',
    "const price = new Intl.NumberFormat('de-DE').format(1);",
    'const label = { random: 1 }.random;',
  ])('passes %s', (source) => {
    expect(lintCoreSource(source)).toEqual([]);
  });
});
