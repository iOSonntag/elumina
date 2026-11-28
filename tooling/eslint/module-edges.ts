import type { Linter } from 'eslint';

type ModuleGrant<TModule extends string> = {
  // The keys of the table alone name the modules, so a grant to a missing one is a type error.
  module: NoInfer<TModule>;
  access: 'whole' | 'types-only';
};

type ModuleRow<TModule extends string> = {
  // File names inside the module's folder, or every file of it.
  surface: 'every-file' | string[];
  imports: ModuleGrant<TModule>[];
};

type ModuleTable<TModule extends string> = Record<TModule, ModuleRow<TModule>>;

const TABLE_NAME = 'the module table of eslint.config.ts';

const PARENT_SEGMENT_PATTERN = String.raw`(^|/)\.\.(/|$)`;

const readModuleNames = <TModule extends string>(
  table: ModuleTable<TModule>,
): TModule[] => {
  // Object.keys widens the keys of a Record to string; the table is keyed by TModule alone.
  return Object.keys(table) as TModule[];
};

const findCycleFrom = <TModule extends string>(params: {
  table: ModuleTable<TModule>;
  module: TModule;
  path: TModule[];
  finished: Set<TModule>;
}): TModule[] | null => {
  const start = params.path.indexOf(params.module);

  if (start !== -1) {
    return [...params.path.slice(start), params.module];
  }

  if (params.finished.has(params.module)) {
    return null;
  }

  for (const grant of params.table[params.module].imports) {
    const cycle = findCycleFrom({
      table: params.table,
      module: grant.module,
      path: [...params.path, params.module],
      finished: params.finished,
    });

    if (cycle !== null) {
      return cycle;
    }
  }

  params.finished.add(params.module);

  return null;
};

const findModuleCycle = <TModule extends string>(
  table: ModuleTable<TModule>,
): TModule[] | null => {
  const finished = new Set<TModule>();

  for (const module of readModuleNames(table)) {
    const cycle = findCycleFrom({
      table: table,
      module: module,
      path: [],
      finished: finished,
    });

    if (cycle !== null) {
      return cycle;
    }
  }

  return null;
};

const validateModuleTableAcyclic = <TModule extends string>(
  table: ModuleTable<TModule>,
): void => {
  const cycle = findModuleCycle(table);

  if (cycle !== null) {
    throw new Error(`${TABLE_NAME} holds a cycle: ${cycle.join(' -> ')}`);
  }
};

// A TypeScript file is imported without its extension, an .astro or a .css file with it.
const toSurfaceSpecifier = (module: string, fileName: string): string => {
  const importedName = fileName.endsWith('.ts')
    ? fileName.slice(0, -'.ts'.length)
    : fileName;

  return `@/${module}/${importedName}`;
};

const buildSurfaceSpecifiers = <TModule extends string>(
  table: ModuleTable<TModule>,
  module: TModule,
): string[] => {
  const surface = table[module].surface;

  if (surface === 'every-file') {
    return [`@/${module}/**`];
  }

  return surface.map((fileName) => {
    return toSurfaceSpecifier(module, fileName);
  });
};

const buildModuleRestrictedImports = <TModule extends string>(
  table: ModuleTable<TModule>,
  module: TModule,
): Linter.RuleEntry => {
  const grants = table[module].imports;
  // A gitignore pattern re-includes no file below a refused folder, so each granted folder is negated first.
  const grantedNegations = grants.flatMap((grant) => {
    return [
      `@/${grant.module}/`,
      ...buildSurfaceSpecifiers(table, grant.module),
    ].map((specifier) => {
      return `!${specifier}`;
    });
  });
  const typeOnlySpecifiers = grants
    .filter((grant) => {
      return grant.access === 'types-only';
    })
    .flatMap((grant) => {
      return buildSurfaceSpecifiers(table, grant.module);
    });
  const grantedModules = grants.map((grant) => {
    return grant.module;
  });
  const grantedText =
    grantedModules.length === 0 ? 'no other module' : grantedModules.join(', ');
  const patterns: Record<string, unknown>[] = [
    {
      group: ['@/**', ...grantedNegations],
      message: `${module} imports only the surface files of ${grantedText}, as ${TABLE_NAME} grants, and its own files through './'.`,
    },
    {
      regex: PARENT_SEGMENT_PATTERN,
      message: `${module} imports no path with a '..' segment: its own files through './', another module through '@/' as ${TABLE_NAME} grants.`,
    },
  ];

  if (typeOnlySpecifiers.length > 0) {
    patterns.push({
      group: typeOnlySpecifiers,
      allowTypeImports: true,
      message: `${module} imports this module for types alone, as ${TABLE_NAME} grants: write 'import type'.`,
    });
  }

  return ['error', { patterns: patterns }];
};

// Throws on a cycle of the table before it builds a block.
export const buildModuleImportBlocks = <TModule extends string>(
  table: ModuleTable<TModule>,
): Linter.Config[] => {
  validateModuleTableAcyclic(table);

  return readModuleNames(table).map((module) => {
    return {
      name: `elumina/module-edges/${module}`,
      files: [`src/${module}/**`],
      rules: {
        'no-restricted-imports': buildModuleRestrictedImports(table, module),
        // no-restricted-imports reads neither import() nor the type import('…'), so either would pass every edge.
        'no-restricted-syntax': [
          'error',
          {
            selector: 'ImportExpression',
            message: `${module} imports statically, since ${TABLE_NAME} holds no dynamic import().`,
          },
          {
            selector: 'TSImportType',
            message: `${module} names a type of another file by an import type declaration, which ${TABLE_NAME} reads.`,
          },
        ],
      },
    };
  });
};
