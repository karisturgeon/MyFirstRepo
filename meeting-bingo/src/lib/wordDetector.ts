function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/['']/g, "'")
    .replace(/[""]/g, '"')
    .replace(/[.,!?;:'"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Scans `transcript` for any of `cardWords` using word-boundary regex for
 * single words and substring matching for multi-word phrases.
 * Words already in `alreadyFilled` are skipped.
 */
export function detectWords(
  transcript: string,
  cardWords: string[],
  alreadyFilled: Set<string>
): string[] {
  const norm = normalizeText(transcript);
  const detected: string[] = [];

  for (const word of cardWords) {
    if (alreadyFilled.has(word.toLowerCase())) continue;
    const normWord = normalizeText(word);

    if (normWord.includes(' ')) {
      if (norm.includes(normWord)) detected.push(word);
    } else {
      const regex = new RegExp(`\\b${escapeRegex(normWord)}\\b`, 'i');
      if (regex.test(norm)) detected.push(word);
    }
  }

  return detected;
}

/** Canonical lowercase buzzword → list of spoken variants/abbreviations to also match. */
export const WORD_ALIASES: Record<string, string[]> = {
  // Tech / Agile
  'ci/cd': ['ci cd', 'cicd', 'continuous integration continuous delivery'],
  'mvp': ['minimum viable product'],
  'roi': ['return on investment'],
  'api': ['application programming interface'],
  'devops': ['dev ops', 'dev-ops'],
  'a/b test': ['a b test', 'ab test', 'split test'],
  'sla': ['service level agreement'],
  // Physics
  'general relativity': ['GR', 'general rel'],
  'signal-to-noise': ['signal to noise', 'SNR', 'signal noise ratio'],
  'chi-squared': ['chi squared', 'chi square'],
  'feynman diagram': ['feynman diagrams'],
  'higgs boson': ['the higgs', 'higgs field'],
  'uncertainty principle': ['heisenberg uncertainty', 'heisenberg principle'],
  'wave function': ['wavefunction'],
  'gravitational waves': ['gravitational wave', 'gravity waves'],
  'schrödinger': ['schrodinger', 'schrödinger equation', 'schrodinger equation'],
};

/**
 * Extends {@link detectWords} by also matching words via their entries in
 * {@link WORD_ALIASES}. Returns deduplicated card-cased words that were detected.
 */
export function detectWordsWithAliases(
  transcript: string,
  cardWords: string[],
  alreadyFilled: Set<string>
): string[] {
  const detected = detectWords(transcript, cardWords, alreadyFilled);
  const detectedSet = new Set(detected.map(w => w.toLowerCase()));

  for (const word of cardWords) {
    if (alreadyFilled.has(word.toLowerCase())) continue;
    if (detectedSet.has(word.toLowerCase())) continue;

    const aliases = WORD_ALIASES[word.toLowerCase()];
    if (!aliases) continue;

    const norm = normalizeText(transcript);
    for (const alias of aliases) {
      if (norm.includes(alias)) {
        detected.push(word);
        detectedSet.add(word.toLowerCase());
        break;
      }
    }
  }

  return detected;
}
