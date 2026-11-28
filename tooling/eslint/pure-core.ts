import type { Linter } from 'eslint';

const IMPURE_CORE_MESSAGE =
  'A core file of tsconfig.core.json is pure: its caller passes the time or the randomness in.';

// The places where a name is no read of the global: a named member, a named key, a type.
const NON_READ_POSITIONS = [
  'MemberExpression[computed=false] > Identifier.property',
  'Property[computed=false][shorthand=false] > Identifier.key',
  'TSTypeReference > Identifier.typeName',
  'TSTypeQuery > Identifier.exprName',
];

const buildGlobalReadSelector = (params: {
  namePattern: string;
  allowedPositions: string[];
}): string => {
  const exemptions = [...NON_READ_POSITIONS, ...params.allowedPositions].map(
    (position) => {
      return `:not(${position})`;
    },
  );

  return `Identifier[name=${params.namePattern}]${exemptions.join('')}`;
};

// An allow list per global, since a deny list of members leaks each spelling it does not name.
const impureGlobalReadSelectors = [
  // Any other member of Date can read the clock, and so can a call without an argument.
  buildGlobalReadSelector({
    namePattern: "'Date'",
    allowedPositions: [
      'MemberExpression[computed=false][property.name=/^(UTC|parse)$/] > Identifier.object',
      'NewExpression[arguments.length>0] > Identifier.callee',
    ],
  }),
  buildGlobalReadSelector({
    namePattern: "'Math'",
    allowedPositions: [
      "MemberExpression[computed=false]:not([property.name='random']) > Identifier.object",
    ],
  }),
  // Every global, the clock and randomness among them, is reachable through globalThis.
  buildGlobalReadSelector({
    namePattern: '/^(globalThis|crypto)$/',
    allowedPositions: [],
  }),
];

export const buildPureCoreBlock = (coreFiles: string[]): Linter.Config => {
  return {
    name: 'elumina/pure-core',
    files: coreFiles,
    rules: {
      'no-restricted-syntax': [
        'error',
        ...impureGlobalReadSelectors.map((selector) => {
          return { selector: selector, message: IMPURE_CORE_MESSAGE };
        }),
      ],
    },
  };
};
