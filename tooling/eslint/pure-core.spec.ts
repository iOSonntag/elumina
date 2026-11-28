import { describe, expect, test } from 'vitest';

import { lintTypeScriptSource } from './lint-typescript-source.ts';
import { buildModuleImportBlocks } from './module-edges.ts';
import { buildPureCoreBlock } from './pure-core.ts';

const CORE_FILE = 'src/core/model.ts';

// With the blocks of the module table, which hold the import() of a core file.
const coreBlocks = [
  ...buildModuleImportBlocks({ core: { surface: 'every-file', imports: [] } }),
  buildPureCoreBlock([CORE_FILE]),
];

const lintCoreSource = (source: string): string[] => {
  return lintTypeScriptSource({
    source: source,
    filename: CORE_FILE,
    blocks: coreBlocks,
  });
};

const GLOBALS_RULE = 'elumina/pure-core-globals';
const SYNTAX_RULE = 'elumina/pure-core-syntax';

describe('buildPureCoreBlock', () => {
  test.each([
    ['const nowMs = Date.now();', [GLOBALS_RULE]],
    ['const today = new Date();', [GLOBALS_RULE]],
    ['const today = new Date(...[]);', [GLOBALS_RULE]],
    ['const todayText = Date();', [GLOBALS_RULE]],
    ['const startMs = Date.UTC(2026, 0, 1);', [GLOBALS_RULE]],
    ['const nowMs = globalThis.Date.now();', [GLOBALS_RULE]],
    ['const { now } = Date;', [GLOBALS_RULE]],
    ["const nowMs = Date['now']();", [GLOBALS_RULE]],
    ['const clock = { Date: Date };', [GLOBALS_RULE]],
    ['const now = Temporal.Now.instant();', [GLOBALS_RULE]],
    ["const nowMs = Function('return Date.now()')();", [GLOBALS_RULE]],
    ['const id = crypto.randomUUID();', [GLOBALS_RULE]],
    ['const share = globalThis.Math.random();', [GLOBALS_RULE]],
    [
      'declare const Date: DateConstructor; const nowMs = Date.now();',
      [GLOBALS_RULE],
    ],
    [
      'declare function readClock(): number; const nowMs = readClock();',
      [GLOBALS_RULE],
    ],
    ['const share = Math.random();', ['no-restricted-properties']],
    ['const { random } = Math;', [SYNTAX_RULE, 'no-restricted-properties']],
    [
      "const share = Math['random']();",
      [SYNTAX_RULE, 'no-restricted-properties'],
    ],
    [
      "const todayText = new Intl.DateTimeFormat('de-DE').format();",
      ['no-restricted-properties'],
    ],
    ["const price = await import('./price');", ['no-restricted-syntax']],
    ['const url = import.meta.url;', [SYNTAX_RULE]],
    ['const make = (() => {}).constructor;', [SYNTAX_RULE]],
    ["const make = Number['constructor'];", [SYNTAX_RULE]],
    [
      "const make = Reflect.get(Number, 'constructor');",
      [GLOBALS_RULE, SYNTAX_RULE],
    ],
  ])('refuses %s', (source, ruleIds) => {
    expect(lintCoreSource(source).toSorted()).toEqual(ruleIds);
  });

  test.each([
    'const radius = Math.max(Math.PI, 2);',
    "const price = new Intl.NumberFormat('de-DE').format(1);",
    'type PriceOptions = Intl.NumberFormatOptions;',
    "const text = String(Number.parseFloat('1.5'));",
    'const items = Array.from([1]);',
    'const missing = undefined;',
    'const label = { random: 1 }.random;',
    'const format = (start: Date): string => { return start.toISOString(); };',
    'type DateConstructorType = typeof Date;',
    'type Iterable = { [Symbol.iterator]: () => number };',
    'declare const brand: unique symbol; type Branded = { [brand]: true };',
  ])('passes %s', (source) => {
    expect(lintCoreSource(source)).toEqual([]);
  });
});
