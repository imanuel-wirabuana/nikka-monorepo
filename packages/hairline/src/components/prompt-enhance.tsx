// Hairline UI · prompt-enhance · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Field, fieldSurface, useFieldIds } from "./field";
import { TextMorph } from "./text-morph";
import { EASE_OUT, interactionIcon, useInteractionReducedMotion } from "./ui-interaction-motion";

/* ─────────────────────────────────────────────────────────
 * PROMPT ENHANCE: a short prompt rewritten where you wrote it
 *
 *   enhance   Enhance sits at the top of the field, so nothing the
 *             rewrite adds below can move it. While the model works,
 *             a band of dither grain scans across the prompt, which
 *             holds still and can't be edited (Esc cancels)
 *   rewrite   the old words dissolve into dither grain, then a print
 *             head runs through the new prompt in reading order: words
 *             you wrote land solid, words it added develop out of the
 *             grain and dry from a lighter tone, like wet ink. The
 *             field grows downward once, to fit the new prompt
 *   undo      the button (same width as Enhance) has become Undo, and
 *             "+18 words" opens to its left; Undo prints your original
 *             back the same way, and the field shrinks after the words
 *             have left. Typing makes the rewrite yours
 *   failed    the prompt stays as it was and the button says Try
 *             again
 * ───────────────────────────────────────────────────────── */

export interface PromptEnhanceProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue" | "onChange"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Returns the rewritten prompt. Aborted on Esc or unmount. */
  enhance: (prompt: string, signal: AbortSignal) => Promise<string>;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  minRows?: number;
  maxRows?: number;
  /** Tools on the left of a bar under the prompt (shown only with footer or action). */
  footer?: React.ReactNode;
  /** The main action on the right of that bar, e.g. Send. */
  action?: React.ReactNode;
  /** Button labels. */
  labels?: Partial<Record<"enhance" | "enhancing" | "undo" | "failed", string>>;
  ref?: React.Ref<HTMLTextAreaElement>;
  className?: string;
  textareaClassName?: string;
}

type Phase = "idle" | "writing" | "done" | "failed";

// Compact on phones (14px, tighter padding), a touch smaller again in wide layouts.
const TYPE = "px-3 py-2 text-[14px] leading-[1.5] sm:px-4 sm:py-[9px] sm:text-[13.5px] sm:leading-[1.55]";

/* Ordered dither: a 4×4 Bayer screen at 17 densities, as mask tiles. Level 0 hides a word, 16 shows it whole; the steps in
 * between are the grain it prints through. One CSS pixel per cell keeps the grain finer than the strokes of the letters. */
const CELL = 1;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const TILES = Array.from({ length: 17 }, (_, level) => {
  const side = CELL * 4;
  const dots = BAYER.map((t, i) => (t < level ? `<rect x='${(i % 4) * CELL}' y='${Math.floor(i / 4) * CELL}' width='${CELL}' height='${CELL}'/>` : "")).join("");
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${side}' height='${side}' shape-rendering='crispEdges'>${dots}</svg>`)}")`;
});
const PRINT = TILES.map((tile) => ({ maskImage: tile, WebkitMaskImage: tile }));
const DISSOLVE = [...PRINT].reverse();
// While it writes: the prompt is solid except for a band of half-density grain that scans across it.
const SCAN_BAND = "linear-gradient(90deg, #000 0%, #000 40%, transparent 46%, transparent 54%, #000 60%, #000 100%)";
const SCAN_MASK: React.CSSProperties = {
  maskImage: `${SCAN_BAND}, ${TILES[7]}`,
  WebkitMaskImage: `${SCAN_BAND}, ${TILES[7]}`,
  maskSize: "320% 100%, auto",
  WebkitMaskSize: "320% 100%, auto",
  maskRepeat: "no-repeat, repeat",
  WebkitMaskRepeat: "no-repeat, repeat",
  maskComposite: "add",
  WebkitMaskComposite: "source-over",
};
const LABELS = { enhance: "Enhance", enhancing: "Enhancing", undo: "Undo", failed: "Try again" };
const NEWLINE = "\n";
const DISSOLVE_MS = 240;
const PRINT_MS = 560;
const WET_MS = 1500;
// The print head: starts as the old words finish dissolving, then one word every 34ms.
const HEAD_START = 200;
const HEAD_STEP = 34;
const HEAD_MAX = 1100;

/** Words and line breaks, in order. */
const tokens = (text: string) => text.split(/(\n)|[ \t]+/).filter((t): t is string => !!t);
const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean);

/** Longest common subsequence table: dp[i][j] is the match length of a[i..] and b[j..]. */
function table(a: string[], b: string[]) {
  const dp = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  return dp;
}

type Word = { key: number; text: string };
type Leaving = Word & { x: number; y: number; batch: number };

/** Keeps the words two texts share (and their keys); everything else is new. */
function morphWords(previous: Word[], next: string[], nextKey: () => number): Word[] {
  const a = previous.map((w) => w.text);
  const dp = table(a, next);
  const out: Word[] = [];
  let i = 0;
  let j = 0;
  while (j < next.length) {
    if (i < a.length && a[i] === next[j]) {
      out.push(previous[i++]);
      j++;
    } else if (i < a.length && dp[i + 1][j] >= dp[i][j + 1]) i++;
    else out.push({ key: nextKey(), text: next[j++] });
  }
  return out;
}

/** The prompt as words that can move, leave or arrive; shown over the textarea only while it changes. */
function Words({ text, scanning, reduced, className }: { text: string; scanning: boolean; reduced: boolean; className: string }) {
  const boxRef = React.useRef<HTMLDivElement>(null);
  const seq = React.useRef(1_000_000);
  const [words, setWords] = React.useState<Word[]>(() => tokens(text).map((t, i) => ({ key: i + 1, text: t })));
  const [leaving, setLeaving] = React.useState<Leaving[]>([]);
  const shown = React.useRef(text);
  const flip = React.useRef<Map<number, { x: number; y: number }> | null>(null);
  const batch = React.useRef(0);

  // Before the new words render: note where every word is, and keep the leaving ones where they stood.
  React.useLayoutEffect(() => {
    if (text === shown.current) return;
    shown.current = text;
    const next = morphWords(words, tokens(text), () => ++seq.current);
    const box = boxRef.current;
    if (!box || reduced) {
      setWords(next);
      setLeaving([]);
      return;
    }
    // Layout offsets, not screen rects: they stay true inside a scaled or zooming parent.
    const first = new Map<number, { x: number; y: number }>();
    box.querySelectorAll<HTMLElement>("[data-k]").forEach((el) => first.set(Number(el.dataset.k), { x: el.offsetLeft, y: el.offsetTop }));
    // Every word on screen dissolves where it stands, kept ones too: the new prompt is printed fresh, so no word ever
    // travels across another.
    const id = ++batch.current;
    const gone: Leaving[] = [];
    for (const w of words) {
      const r = first.get(w.key);
      if (r && w.text !== NEWLINE) gone.push({ ...w, x: r.x, y: r.y, batch: id });
    }
    flip.current = first;
    setWords(next);
    if (gone.length) {
      setLeaving((l) => [...l, ...gone]);
      window.setTimeout(() => setLeaving((l) => l.filter((w) => w.batch !== id)), DISSOLVE_MS + 80);
    }
  }, [text, reduced, words]);

  // After: the old words dissolve into grain, then a print head runs through the new prompt in reading order. Words you
  // wrote land solid; words it added develop out of the grain and stay a step lighter for a moment, like wet ink.
  React.useLayoutEffect(() => {
    const first = flip.current;
    const box = boxRef.current;
    if (!first || !box) return;
    flip.current = null;
    box.querySelectorAll<HTMLElement>("[data-leave]:not([data-out])").forEach((el) => {
      el.dataset.out = "";
      el.animate(DISSOLVE, { duration: DISSOLVE_MS, easing: "linear", fill: "forwards" });
    });
    const els = Array.from(box.querySelectorAll<HTMLElement>("[data-k]"));
    els.forEach((el, i) => {
      el.getAnimations().forEach((a) => a.cancel());
      const at = HEAD_START + Math.min(i * HEAD_STEP, HEAD_MAX);
      if (first.has(Number(el.dataset.k))) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: at, easing: EASE_OUT, fill: "backwards" });
        return;
      }
      el.animate(PRINT, { duration: PRINT_MS, delay: at, easing: "cubic-bezier(0.3,0,0.3,1)", fill: "backwards" });
      el.animate([{ opacity: 0.55 }, { opacity: 0.55, offset: 0.45 }, { opacity: 1 }], { duration: WET_MS, delay: at, easing: "ease-out", fill: "backwards" });
    });
  }, [words]);

  // While it writes, the grain band scans across the prompt.
  React.useEffect(() => {
    const box = boxRef.current;
    if (!box || !scanning || reduced) return;
    const scan = box.animate([{ maskPosition: "100% 0, 0 0" }, { maskPosition: "0% 0, 0 0" }], { duration: 1500, iterations: Infinity, easing: "cubic-bezier(0.45,0,0.55,1)" });
    return () => scan.cancel();
  }, [scanning, reduced]);

  return (
    <div ref={boxRef} aria-hidden="true" className={`break-words ${className}`} style={scanning && !reduced ? SCAN_MASK : undefined}>
      {words.map((w, i) =>
        w.text === NEWLINE ? (
          <br key={w.key} />
        ) : (
          <React.Fragment key={w.key}>
            {i > 0 && words[i - 1].text !== NEWLINE && " "}
            <span data-k={w.key} className="inline-block">
              {w.text}
            </span>
          </React.Fragment>
        ),
      )}
      {leaving.map((w) => (
        <span key={`gone-${w.batch}-${w.key}`} data-leave="" className="pointer-events-none absolute whitespace-nowrap" style={{ left: w.x, top: w.y }}>
          {w.text}
        </span>
      ))}
    </div>
  );
}

function Sparkle() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-3.5">
      <path d="M8 2.5 9.3 6.7 13.5 8 9.3 9.3 8 13.5 6.7 9.3 2.5 8 6.7 6.7Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

function UndoGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-3.5">
      <path d="M5.5 4 3 6.5 5.5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3.5 6.5h6a3.25 3.25 0 0 1 0 6.5H7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function PromptEnhance({
  value,
  defaultValue = "",
  onValueChange,
  enhance,
  label,
  hint,
  minRows = 2,
  maxRows = 10,
  footer,
  action,
  labels,
  ref,
  id,
  className = "",
  textareaClassName = "",
  disabled,
  placeholder = "Describe what you want",
  onKeyDown,
  onPointerDown,
  ...props
}: PromptEnhanceProps) {
  const reduced = useInteractionReducedMotion();
  const ids = useFieldIds(id);
  const copy = { ...LABELS, ...labels };
  const [own, setOwn] = React.useState(defaultValue);
  const text = value ?? own;

  const area = React.useRef<HTMLTextAreaElement>(null);
  const mirror = React.useRef<HTMLDivElement>(null);
  const controller = React.useRef<AbortController | null>(null);
  const timers = React.useRef(new Set<number>());
  const controllers = React.useRef(new Set<AbortController>());

  const [phase, setPhase] = React.useState<Phase>("idle");
  const [overlay, setOverlay] = React.useState<string | null>(null);
  const [before, setBefore] = React.useState<{ original: string; rewrite: string } | null>(null);
  // The field grows at once (the print needs the room) but shrinks only after the words have left.
  const [size, setSize] = React.useState<{ height: number | null; shrinking: boolean }>({ height: null, shrinking: false });
  const [said, setSaid] = React.useState("");

  // Typing over the rewrite makes it yours: Undo goes, Enhance comes back.
  const undoable = phase === "done" && before !== null && text === before.rewrite;
  const mode: "enhance" | "enhancing" | "undo" | "failed" = phase === "writing" ? "enhancing" : undoable ? "undo" : phase === "failed" ? "failed" : "enhance";

  const setText = (next: string) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const later = (fn: () => void, ms: number) => {
    const t = window.setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  };
  const clearLater = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.clear();
  };

  React.useEffect(() => {
    const pending = timers.current;
    const requests = controllers.current;
    return () => {
      requests.forEach((c) => c.abort());
      pending.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  // Height from a hidden copy of the text, in whole lines between minRows and maxRows.
  React.useLayoutEffect(() => {
    const el = mirror.current;
    if (!el) return;
    const measure = () => {
      const style = getComputedStyle(el);
      const line = parseFloat(style.lineHeight) || 21;
      const pad = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const next = Math.round(Math.min(maxRows * line + pad, Math.max(minRows * line + pad, el.offsetHeight)));
      setSize((p) => (p.height === next ? p : { height: next, shrinking: p.height !== null && next < p.height }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [minRows, maxRows]);

  // Plays the change over the textarea: show `from`, morph to `to`, then hand back to the textarea once the glow is done.
  const play = (from: string, to: string, hold: number) => {
    clearLater();
    if (reduced) {
      setOverlay(null);
      return;
    }
    setOverlay(from);
    requestAnimationFrame(() => requestAnimationFrame(() => setOverlay(to)));
    later(() => setOverlay(null), hold);
  };

  const run = () => {
    const prompt = text;
    if (!prompt.trim() || disabled) return;
    controller.current?.abort();
    const c = new AbortController();
    controller.current = c;
    controllers.current.add(c);
    clearLater();
    setOverlay(prompt);
    setPhase("writing");
    setSaid("Enhancing your prompt");
    enhance(prompt, c.signal)
      .then((rewrite) => {
        if (c.signal.aborted) return;
        setText(rewrite);
        setBefore({ original: prompt, rewrite });
        setPhase("done");
        const added = wordsIn(rewrite).length - table(wordsIn(prompt), wordsIn(rewrite))[0][0];
        setSaid(`Prompt enhanced, ${added} words added. Undo is available.`);
        if (reduced) setOverlay(null);
        else {
          setOverlay(rewrite);
          later(() => setOverlay(null), HEAD_START + Math.min(tokens(rewrite).length * HEAD_STEP, HEAD_MAX) + WET_MS);
        }
      })
      .catch(() => {
        if (c.signal.aborted) return;
        setOverlay(null);
        setPhase("failed");
        setSaid("Couldn’t enhance it. Your prompt is unchanged.");
      })
      .finally(() => controllers.current.delete(c));
  };

  const cancel = () => {
    controller.current?.abort();
    setOverlay(null);
    setPhase("idle");
    setSaid("");
  };

  const undo = () => {
    if (!before) return;
    setText(before.original);
    setPhase("idle");
    setSaid("Back to what you wrote");
    play(before.rewrite, before.original, HEAD_START + Math.min(tokens(before.original).length * HEAD_STEP, HEAD_MAX) + WET_MS);
    setBefore(null);
    requestAnimationFrame(() => area.current?.focus());
  };

  const press = () => {
    if (mode === "enhancing") return;
    if (mode === "undo") undo();
    else run();
  };

  // Anything the person does in the field ends the show: the real text takes over at once.
  const settle = () => {
    if (phase === "writing" || overlay === null) return;
    clearLater();
    setOverlay(null);
  };

  const setRefs = (el: HTMLTextAreaElement | null) => {
    area.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) (ref as React.RefObject<HTMLTextAreaElement | null>).current = el;
  };

  const added = undoable && before ? wordsIn(before.rewrite).length - table(wordsIn(before.original), wordsIn(before.rewrite))[0][0] : 0;
  // Keep the last count while "+18 words" folds away, so it never reads "+0" on its way out.
  const [keptAdded, setKeptAdded] = React.useState(0);
  if (undoable && added !== keptAdded) setKeptAdded(added);
  const empty = !text.trim();
  const icon = (on: boolean) => ({ ...interactionIcon(on, reduced), position: "absolute" as const, inset: 0, display: "grid", placeItems: "center" });

  return (
    <Field
      id={ids.id}
      label={label}
      hint={hint}
      className={className}
      aside={
        // Enhance lives above the prompt: the rewrite grows the field downward, away from the hand that pressed it.
        <span className="-my-1.5 flex items-center justify-end">
          {/* "+18 words" opens to the left, so the button itself never moves. */}
          <span
            aria-hidden="true"
            className="grid"
            style={{
              gridTemplateColumns: undoable ? "1fr" : "0fr",
              opacity: undoable ? 1 : 0,
              filter: undoable || reduced ? "none" : "blur(3px)",
              transition: reduced ? "none" : `grid-template-columns 380ms ${EASE_OUT}, opacity 260ms ${EASE_OUT}, filter 260ms ${EASE_OUT}`,
            }}
          >
            <span className="min-w-0 overflow-hidden whitespace-nowrap text-[12px] tabular-nums text-muted-foreground [clip-path:inset(-4px_-2px)]">
              <span className="pr-1.5">+{Math.max(0, keptAdded)} words</span>
            </span>
          </span>
          <button
            type="button"
            onClick={press}
            aria-disabled={(mode === "enhance" && empty) || mode === "enhancing" || disabled || undefined}
            className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-medium transition-[background-color,color,opacity] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring/40 aria-disabled:cursor-default ${
              mode === "failed"
                ? "text-red-600 hover:bg-red-500/10 dark:text-red-400"
                : mode === "enhance" && empty
                  ? "text-muted-foreground opacity-50"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            <span className="relative size-3.5 shrink-0">
              <span style={icon(mode === "enhance" || mode === "failed")}>
                <Sparkle />
              </span>
              <span style={icon(mode === "enhancing")}>
                <span className={`size-3 rounded-full border-[1.5px] border-current/30 border-t-current ${mode === "enhancing" ? "animate-spin motion-reduce:animate-none" : ""}`} />
              </span>
              <span style={icon(mode === "undo")}>
                <UndoGlyph />
              </span>
            </span>
            {/* As wide as its longest label, so Enhance, Enhancing and Undo all fill the same pill. */}
            <span className="grid text-left">
              {Object.values(copy).map((word) => (
                <span key={word} aria-hidden="true" className="invisible [grid-area:1/1]">
                  {word}
                </span>
              ))}
              <span className="[grid-area:1/1]">
                <TextMorph>{copy[mode]}</TextMorph>
              </span>
            </span>
          </button>
        </span>
      }
    >
      <div className={`${fieldSurface({ disabled, round: false })} flex-col items-stretch`}>
        <div className="relative overflow-clip rounded-[14px]">
          <div ref={mirror} aria-hidden="true" className={`pointer-events-none invisible absolute inset-x-0 top-0 whitespace-pre-wrap break-words ${TYPE} ${textareaClassName}`}>
            {text + "\u200b"}
          </div>
          {overlay !== null && (
            <Words
              text={overlay}
              scanning={phase === "writing"}
              reduced={reduced}
              className={`pointer-events-none absolute inset-x-0 top-0 text-foreground ${TYPE} ${textareaClassName}`}
            />
          )}
          <textarea
            ref={setRefs}
            id={ids.id}
            value={text}
            disabled={disabled}
            readOnly={phase === "writing"}
            placeholder={placeholder}
            aria-busy={phase === "writing" || undefined}
            aria-describedby={hint ? ids.hint : undefined}
            onChange={(e) => {
              settle();
              setText(e.target.value);
              if (phase === "failed") setPhase("idle");
            }}
            onKeyDown={(e) => {
              onKeyDown?.(e);
              if (e.key === "Escape" && phase === "writing") {
                e.preventDefault();
                cancel();
                return;
              }
              settle();
            }}
            onPointerDown={(e) => {
              settle();
              onPointerDown?.(e);
            }}
            style={{
              height: size.height ?? undefined,
              transition: reduced ? "none" : `height ${size.shrinking ? `420ms ${EASE_OUT} 300ms` : `520ms ${EASE_OUT}`}`,
            }}
            className={`relative block w-full resize-none bg-transparent outline-none placeholder:text-muted-foreground/70 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              overlay !== null ? "text-transparent caret-transparent" : "text-foreground"
            } ${TYPE} ${textareaClassName}`}
            {...props}
          />
        </div>

        {(footer || action) && (
          <div className="flex min-h-10 items-center gap-2 px-2 pb-2">
            <div className="flex min-w-0 flex-1 items-center gap-1">{footer}</div>
            {action}
          </div>
        )}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {said}
      </p>
    </Field>
  );
}

export default PromptEnhance;
