import { describe, expect, test } from 'vitest';

import { lintTypeScriptSource } from './lint-typescript-source.ts';

describe('lintTypeScriptSource', () => {
  test('throws on a source that does not parse', () => {
    expect(() => {
      return lintTypeScriptSource({
        source: 'const = 1;',
        filename: 'src/core.ts',
        blocks: [],
      });
    }).toThrow('src/core.ts lints nothing');
  });

  test('throws on a path no block lints', () => {
    expect(() => {
      return lintTypeScriptSource({
        source: 'const one = 1;',
        filename: 'src/core.ts',
        blocks: [{ ignores: ['src/**'] }],
      });
    }).toThrow('src/core.ts lints nothing');
  });

  test('returns the rule id of each message', () => {
    expect(
      lintTypeScriptSource({
        source: 'debugger;',
        filename: 'src/core.ts',
        blocks: [{ rules: { 'no-debugger': 'error' } }],
      }),
    ).toEqual(['no-debugger']);
  });
});
