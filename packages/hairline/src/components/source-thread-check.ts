// Hairline UI · source-thread · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

/**
 * The grounding check behind <SourceThread>: which sentences of an AI answer a cited passage backs, whether each
 * cited passage is really in the source, and whether the figures in the answer are the ones the passage gives.
 * Plain string work with no DOM and no React, so the same check runs in a route handler, an eval or a test.
 */

export type SourceCitation = {
  /** Stable id for this citation. */
  id: string;
  /** The part of the answer this citation backs: one sentence, or the whole text block the API returned it with. */
  claim: string;
  /** The passage the model cited, as it returned it (`cited_text` in Claude's Citations API). */
  quote: string;
  /** Where the API said the quote starts in the source. Only used to choose between repeats of the same passage. */
  start?: number;
};

/** A number, amount or date found in a piece of text. `value` is what gets compared; `index`/`length` place it. */
export type Figure = { value: string; index: number; length: number };
export type FigureExtractor = (text: string) => Figure[];
/** A figure placed in the full answer or source text, with the characters it was read from. */
export type PlacedFigure = Figure & { text: string };

/** backed: every cited passage is in the source and agrees · mismatch: found, but a figure differs ·
 *  missing: a cited passage isn't in the source · uncited: no citation covers the sentence. */
export type GroundingStatus = "backed" | "mismatch" | "missing" | "uncited";

export type GroundedCitation = SourceCitation & {
  /** Where the claim sits in the answer text, or -1 when it isn't there. */
  claimStart: number;
  claimEnd: number;
  /** Where the quote sits in the source text, or -1 when it isn't there. */
  quoteStart: number;
  quoteEnd: number;
  /** Figures inside the quote, placed in the source text. */
  figures: PlacedFigure[];
};

export type GroundedSentence = {
  index: number;
  /** Offsets in the answer text. */
  start: number;
  end: number;
  text: string;
  status: GroundingStatus;
  /** Ids of the citations that cover this sentence, in the order they were given. */
  citations: string[];
  /** Every figure in the sentence, placed in the answer text. */
  figures: PlacedFigure[];
  /** The figures no covering passage contains. */
  offFigures: PlacedFigure[];
};

export type GroundingReport = {
  sentences: GroundedSentence[];
  citations: GroundedCitation[];
  counts: Record<GroundingStatus, number>;
};

export type GroundingOptions = {
  /** What counts as a figure. Defaults to `extractFigures`; pass your own for other units or locales. */
  figures?: FigureExtractor;
  /** Locale for sentence splitting. Defaults to the runtime's. */
  locale?: string;
};

/**
 * Pull the figures out of a sentence or a passage so the answer's can be checked against the source's.
 * Two figures match when their `value`s are equal, so `value` should be normalised (e.g. "1,000" and "1000").
 */
export function extractFigures(text: string): Figure[] {
  const out: Figure[] = [];
  FIGURE_RE.lastIndex = 0;
  for (let m = FIGURE_RE.exec(text); m; m = FIGURE_RE.exec(text)) {
    const g = m.groups ?? {};
    const at = m.index;
    // "Section 4", "§ 2.1", "clause 7" and a list number at the start of a line name a place, not an amount.
    if (REFERENCE_BEFORE.test(text.slice(Math.max(0, at - 14), at))) continue;
    if (g.num && /^(?:^|\n)\s*$/.test(text.slice(Math.max(0, at - 4), at)) && /^[.)]\s/.test(text.slice(at + m[0].length, at + m[0].length + 2))) continue;

    if (g.word) {
      // "thirty (30)" is one figure: keep the digits, which is what a model usually repeats.
      if (g.paren) {
        const start = at + m[0].lastIndexOf(g.paren);
        out.push({ value: normaliseNumber(g.paren), index: start, length: g.paren.length });
      } else {
        const ones = g.ones ? WORDS[g.ones.toLowerCase()] : 0;
        out.push({ value: String(WORDS[g.word.toLowerCase()] + ones), index: at, length: m[0].length });
      }
    } else if (g.num) {
      out.push({ value: (g.cur ?? "") + normaliseNumber(g.num) + (g.pct ? "%" : ""), index: at, length: m[0].length });
    }
  }
  return out;
}

const WORDS: Record<string, number> = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40,
  fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, one: 1,
};
const TENS = "twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety";
// "one" is left out of the word list on purpose: it is far more often a pronoun than an amount.
const NUMBER_WORD = "two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|" + TENS;
const FIGURE_RE = new RegExp(
  `\\b(?<word>${NUMBER_WORD})(?:-(?<ones>one|two|three|four|five|six|seven|eight|nine)\\b)?\\b(?:\\s*\\((?<paren>\\d[\\d,]*(?:\\.\\d+)?%?)\\))?` +
    `|(?<cur>[$€£¥₹])?(?<num>\\d[\\d,]*(?:\\.\\d+)?)(?<pct>\\s?%)?`,
  "gi",
);
const REFERENCE_BEFORE = /(?:\bsections?|\bsec\.|§|\barticles?|\bclauses?|\bschedules?|\bexhibits?|\bannex|\bparts?|\bitems?|\bpage|\bp\.)\s*$/i;

/** "1,000" → "1000", "1.50" → "1.5", "30%" stays a percentage. */
function normaliseNumber(raw: string): string {
  const pct = raw.endsWith("%");
  let n = raw.replace(/[,%]/g, "");
  if (n.includes(".")) n = n.replace(/0+$/, "").replace(/\.$/, "");
  return n + (pct ? "%" : "");
}

/* ---------------------------------------------------------------------------------------------------------------- */
/* Matching text that differs only in typography                                                                    */
/* ---------------------------------------------------------------------------------------------------------------- */

type Folded = { text: string; map: number[] };

const TYPOGRAPHY: Record<string, string> = {
  "‘": "'", "’": "'", "‚": "'", "‛": "'", "′": "'",
  "“": '"', "”": '"', "„": '"', "‟": '"', "″": '"',
  "‐": "-", "‑": "-", "‒": "-", "–": "-", "—": "-", "−": "-",
  " ": " ", " ": " ", " ": " ",
};
const SPACE = /\s/;
const WORD = /[\p{L}\p{N}]/u;

/**
 * Lower-case the text, straighten quotes and dashes, and collapse runs of space, keeping for every character of the
 * result the index of the character it came from. `loose` also turns punctuation into space, so "thirty (30) days"
 * and "thirty 30 days" meet.
 */
function fold(input: string, loose: boolean): Folded {
  let text = "";
  const map: number[] = [];
  let afterSpace = true;
  for (let i = 0; i < input.length; i++) {
    let ch = input[i];
    if (ch === "­") continue;
    ch = TYPOGRAPHY[ch] ?? ch;
    if (loose && !WORD.test(ch)) ch = " ";
    if (SPACE.test(ch)) {
      if (afterSpace) continue;
      afterSpace = true;
      text += " ";
      map.push(i);
      continue;
    }
    afterSpace = false;
    const lower = ch.toLowerCase();
    text += lower.length === 1 ? lower : ch;
    map.push(i);
  }
  return { text, map };
}

// Folding a long source on every streamed token adds up; remember the last few.
const foldCache = new Map<string, Folded>();
function folded(input: string, loose: boolean): Folded {
  const key = (loose ? "1" : "0") + input;
  const hit = foldCache.get(key);
  if (hit) return hit;
  const result = fold(input, loose);
  if (foldCache.size >= 6) foldCache.delete(foldCache.keys().next().value as string);
  foldCache.set(key, result);
  return result;
}

/** Find `needle` in `haystack`, ignoring typography (and, failing that, punctuation). Returns offsets in `haystack`. */
export function findPassage(haystack: string, needle: string, near?: number): [number, number] | null {
  for (const loose of [false, true]) {
    const hay = folded(haystack, loose);
    const n = fold(needle, loose).text.trim();
    if (n.length < 2) continue;
    let best = -1;
    let bestDistance = Infinity;
    for (let at = hay.text.indexOf(n); at !== -1; at = hay.text.indexOf(n, at + 1)) {
      if (near == null) {
        best = at;
        break;
      }
      const distance = Math.abs(hay.map[at] - near);
      if (distance < bestDistance) {
        best = at;
        bestDistance = distance;
      }
    }
    if (best >= 0) return [hay.map[best], hay.map[best + n.length - 1] + 1];
  }
  return null;
}

/** Sentence spans of `text`, trimmed, skipping any without a letter or digit. Line breaks always end a sentence. */
export function splitSentences(text: string, locale?: string): { start: number; end: number }[] {
  const spans: { start: number; end: number }[] = [];
  const push = (from: number, to: number) => {
    let start = from;
    let end = to;
    while (start < end && SPACE.test(text[start])) start++;
    while (end > start && SPACE.test(text[end - 1])) end--;
    if (end > start && WORD.test(text.slice(start, end))) spans.push({ start, end });
  };
  const Segmenter = typeof Intl !== "undefined" ? Intl.Segmenter : undefined;
  if (Segmenter) {
    for (const part of new Segmenter(locale, { granularity: "sentence" }).segment(text)) {
      // Some engines don't end a sentence at a bare line break; split there too.
      let from = part.index;
      const end = part.index + part.segment.length;
      for (let i = from; i < end; i++) {
        if (text[i] === "\n") {
          push(from, i);
          from = i + 1;
        }
      }
      push(from, end);
    }
  } else {
    for (const match of text.matchAll(/[^.!?\n]+(?:[.!?]+["')\]]*|\n|$)/g)) push(match.index, match.index + match[0].length);
  }
  return spans;
}

/* ---------------------------------------------------------------------------------------------------------------- */
/* The check                                                                                                         */
/* ---------------------------------------------------------------------------------------------------------------- */

/** Figures found in `part` (which starts at `by` in the full text), moved into the full text's coordinates. */
const place = (figures: Figure[], part: string, by: number): PlacedFigure[] =>
  figures.map((figure) => ({ ...figure, index: figure.index + by, text: part.slice(figure.index, figure.index + figure.length) }));

export function checkGrounding(
  answer: string,
  source: string,
  citations: readonly SourceCitation[],
  options: GroundingOptions = {},
): GroundingReport {
  const figuresOf = options.figures ?? extractFigures;

  const grounded: GroundedCitation[] = citations.map((citation) => {
    const claim = findPassage(answer, citation.claim);
    const quote = findPassage(source, citation.quote, citation.start);
    return {
      ...citation,
      claimStart: claim ? claim[0] : -1,
      claimEnd: claim ? claim[1] : -1,
      quoteStart: quote ? quote[0] : -1,
      quoteEnd: quote ? quote[1] : -1,
      figures: quote ? place(figuresOf(source.slice(quote[0], quote[1])), source.slice(quote[0], quote[1]), quote[0]) : [],
    };
  });

  const counts: Record<GroundingStatus, number> = { backed: 0, mismatch: 0, missing: 0, uncited: 0 };
  const sentences = splitSentences(answer, options.locale).map(({ start, end }, index): GroundedSentence => {
    const covering = grounded.filter((c) => c.claimStart >= 0 && c.claimStart < end && c.claimEnd > start);
    const text = answer.slice(start, end);
    const figures = place(figuresOf(text), text, start);
    let status: GroundingStatus = "uncited";
    let offFigures: PlacedFigure[] = [];
    if (covering.length) {
      if (covering.some((c) => c.quoteStart < 0)) status = "missing";
      else {
        const backed = new Set(covering.flatMap((c) => c.figures.map((f) => f.value)));
        offFigures = figures.filter((f) => !backed.has(f.value));
        status = offFigures.length ? "mismatch" : "backed";
      }
    }
    counts[status]++;
    return { index, start, end, text, status, citations: covering.map((c) => c.id), figures, offFigures };
  });

  return { sentences, citations: grounded, counts };
}
