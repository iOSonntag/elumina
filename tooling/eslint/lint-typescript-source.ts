import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';

// Returns the rule id of each message; throws where the source would lint nothing.
export const lintTypeScriptSource = (params: {
  source: string;
  filename: string;
  blocks: Linter.Config[];
}): string[] => {
  const linter = new Linter({ configType: 'flat' });
  const messages = linter.verify(
    params.source,
    [
      { files: ['**/*.ts'], languageOptions: { parser: tseslint.parser } },
      ...params.blocks,
    ],
    { filename: params.filename },
  );

  return messages.map((message) => {
    // A fatal message is a source that does not parse; a message of no rule is a path no block lints.
    if (message.fatal === true || message.ruleId === null) {
      throw new Error(`${params.filename} lints nothing: ${message.message}`);
    }

    return message.ruleId;
  });
};
