export type EmphasisedTextPhrase = {
  text: string;
  // The page sets 'stress' in italic, and 'strong' in bold and the full ink.
  emphasis: 'none' | 'stress' | 'strong';
};
