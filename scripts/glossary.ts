export type Term = {
  /** The text as an entry writes it. Matching is case-sensitive. */
  term: string;
  /** Other spellings that stand for the same term. */
  aliases?: string[];
  /** One or two plain sentences, written for a reader who has not met the term. */
  meaning: string;
  /** A page that explains the term at more length. */
  url?: string;
};

export type Piece = string | { text: string; term: Term };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Problems in the glossary list, and in the terms no summary uses. */
export function validateGlossary(list: unknown, texts: string[]): string[] {
  const errors: string[] = [];
  if (!Array.isArray(list)) return ["glossary: the file must be a list"];
  const taken = new Map<string, string>();
  const terms: Term[] = [];
  list.forEach((raw: any, i: number) => {
    const where = `glossary[${i + 1}]`;
    if (typeof raw?.term !== "string" || raw.term.trim() === "") return void errors.push(`${where}: term is required`);
    if (typeof raw?.meaning !== "string" || raw.meaning.trim() === "") errors.push(`${where} (${raw.term}): meaning is required`);
    if (raw.url !== undefined && !/^https:\/\/\S+$/.test(String(raw.url))) errors.push(`${where} (${raw.term}): url must be a full https address`);
    for (const label of [raw.term, ...(raw.aliases ?? [])]) {
      const owner = taken.get(label);
      if (owner) errors.push(`glossary: "${label}" names both ${owner} and ${raw.term}`);
      taken.set(label, raw.term);
    }
    terms.push(raw);
  });
  const used = new Set<string>();
  for (const text of texts) for (const piece of annotate(text, terms)) if (typeof piece !== "string") used.add(piece.term.term);
  for (const term of terms) if (!used.has(term.term)) errors.push(`glossary: "${term.term}" is not used by any summary`);
  return errors;
}

/**
 * Splits a text into plain pieces and the first occurrence of each glossary term.
 * A term matches whole words only. Where two terms overlap, the longer one wins.
 */
export function annotate(text: string, glossary: Term[]): Piece[] {
  const byLabel = new Map<string, Term>();
  for (const term of glossary) for (const label of [term.term, ...(term.aliases ?? [])]) byLabel.set(label, term);
  if (byLabel.size === 0) return [text];
  const labels = [...byLabel.keys()].sort((a, b) => b.length - a.length).map(escape);
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${labels.join("|")})(?![\\p{L}\\p{N}_])`, "gu");
  const pieces: Piece[] = [];
  const seen = new Set<Term>();
  let at = 0;
  for (const match of text.matchAll(pattern)) {
    const term = byLabel.get(match[0])!;
    if (seen.has(term)) continue;
    seen.add(term);
    if (match.index > at) pieces.push(text.slice(at, match.index));
    pieces.push({ text: match[0], term });
    at = match.index + match[0].length;
  }
  if (at < text.length) pieces.push(text.slice(at));
  return pieces;
}
