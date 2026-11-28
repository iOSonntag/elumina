import type { Linter, Rule, Scope } from 'eslint';

const IMPURE_CORE_MESSAGE =
  'A core file of tsconfig.core.json is pure: its caller passes the time or the randomness in.';

// The globals the core files read today; a global a new release adds fails closed.
const allowedCoreGlobals = new Set<string>([
  'Array',
  'Intl',
  'Math',
  'Number',
  'String',
  'undefined',
]);

// A typeof in a type and the computed key of a member only a type holds are erased.
const ERASED_TYPE_NODE_TYPES = new Set<string>([
  'TSTypeQuery',
  'TSTypeLiteral',
  'TSInterfaceBody',
]);

const isValueReference = (reference: Scope.Reference): boolean => {
  // A reference of typescript-eslint says whether a value or a type alone holds it.
  if ('isValueReference' in reference) {
    return reference.isValueReference === true;
  }

  return true;
};

const collectGlobalReferences = (
  globalScope: Scope.Scope,
): Scope.Reference[] => {
  // A global the scope knows holds its references; one it does not know passes through.
  return [
    ...globalScope.through,
    ...globalScope.variables.flatMap((variable) => {
      return variable.references;
    }),
  ];
};

const pureCoreGlobalsRule: Rule.RuleModule = {
  meta: { type: 'problem', schema: [] },
  create: (context) => {
    return {
      'Program:exit': (program) => {
        const globalScope = context.sourceCode.getScope(program);

        for (const reference of collectGlobalReferences(globalScope)) {
          const identifier = reference.identifier;

          if (
            identifier.type !== 'Identifier' ||
            allowedCoreGlobals.has(identifier.name) ||
            !isValueReference(reference)
          ) {
            continue;
          }

          const erased = context.sourceCode
            .getAncestors(identifier)
            .some((ancestor) => {
              return ERASED_TYPE_NODE_TYPES.has(ancestor.type);
            });

          if (!erased) {
            context.report({
              node: identifier,
              message: `${IMPURE_CORE_MESSAGE} '${identifier.name}' is a global the allow list of tooling/eslint/pure-core.ts lacks.`,
            });
          }
        }
      },
    };
  },
};

// The places where a name is no read of the global, a named member, a named key, or a type, and the object of a named member, whose member no-restricted-properties sees.
const SEEN_POSITIONS = [
  'MemberExpression[computed=false] > Identifier.property',
  'Property[computed=false][shorthand=false] > Identifier.key',
  'TSTypeReference > Identifier.typeName',
  'TSTypeQuery > Identifier.exprName',
  'TSQualifiedName > Identifier.left',
  'MemberExpression[computed=false] > Identifier.object',
];

// An allowed global with impure members stands only where a rule sees which member it reads.
const globalReadSelectors = ['Math', 'Intl'].map((name) => {
  const exemptions = SEEN_POSITIONS.map((position) => {
    return `:not(${position})`;
  });

  return `Identifier[name='${name}']${exemptions.join('')}`;
});

const impureMembers = [
  { object: 'Math', property: 'random' },
  // A format with no date reads the clock, and its options read the time zone of the host.
  { object: 'Intl', property: 'DateTimeFormat' },
];

// Each reaches code or state past the core: a module loaded at run time, the host, the Function constructor.
const ESCAPE_SELECTORS = [
  'ImportExpression',
  "MetaProperty[meta.name='import']",
  "MemberExpression[computed=false] > Identifier.property[name='constructor']",
  "Literal[value='constructor']",
  "TemplateElement[value.cooked='constructor']",
];

// What review holds: a key computed at run time, what another module's value carries, the local time zone and the default locale, and new Error().stack.
// The imports of a core file stand in the module table of eslint.config.ts.
export const buildPureCoreBlock = (coreFiles: string[]): Linter.Config => {
  return {
    name: 'elumina/pure-core',
    files: coreFiles,
    plugins: {
      elumina: { rules: { 'pure-core-globals': pureCoreGlobalsRule } },
    },
    rules: {
      'elumina/pure-core-globals': 'error',
      'no-restricted-properties': [
        'error',
        ...impureMembers.map((member) => {
          return { ...member, message: IMPURE_CORE_MESSAGE };
        }),
      ],
      'no-restricted-syntax': [
        'error',
        ...[...globalReadSelectors, ...ESCAPE_SELECTORS].map((selector) => {
          return { selector: selector, message: IMPURE_CORE_MESSAGE };
        }),
      ],
    },
  };
};
