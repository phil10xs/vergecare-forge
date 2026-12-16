// Transcript helpers, ported verbatim from vergesnag lib/sessions.ts.
const FILLER_WORDS = new Set([
  "uh",
  "um",
  "erm",
  "er",
  "ah",
  "mm",
  "mhm",
  "hmm",
  "uh-huh",
]);

function cleanToken(raw: string): string {
  return raw.toLowerCase().replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, "");
}

export function excerptWords(text: string, maxWords: number): string {
  const words = text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  if (words.length <= maxWords) return words.join(" ");
  return `${words.slice(0, maxWords).join(" ")} …`;
}

export function condenseTranscript(text: string, maxWords = 60): string {
  const tokens = text
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0);
  const kept: string[] = [];
  let prev = "";
  for (let index = 0; index < tokens.length; index++) {
    const raw = tokens[index]!;
    const word = cleanToken(raw);
    if (
      word === "you" &&
      cleanToken(tokens[index + 1] ?? "") === "know"
    ) {
      index++;
      continue;
    }
    if (!word || FILLER_WORDS.has(word)) continue;
    if (word === prev) continue;
    prev = word;
    kept.push(raw);
  }
  return excerptWords(kept.join(" "), maxWords);
}
