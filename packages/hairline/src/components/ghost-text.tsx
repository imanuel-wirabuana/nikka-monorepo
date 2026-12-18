// Hairline UI · ghost-text · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Field, fieldSurface, useFieldIds } from "./field";
import { EASE_OUT, useInteractionReducedMotion } from "./ui-interaction-motion";

/* ─────────────────────────────────────────────────────────
 * GHOST TEXT: the rest of the sentence, offered as you type
 *
 *   ask       a short pause after typing at the end of the text
 *             calls suggest(); typing again aborts it
 *   offer     the suggestion is uncovered from the caret outward,
 *             a soft edge sweeping left to right (line by line when
 *             it wraps), with a small Tab chip at its end
 *   type      typing the letters it offers walks through it; a
 *             letter it didn't offer lets it drift away
 *   accept    Tab takes all of it, ⌘→ / Ctrl+→ one word; what you
 *             took inks in from grey to full, word after word, so you
 *             see what became yours. On touch the chip says Accept
 *   other     several suggestions: ⌥] and ⌥[ (Alt on Windows)
 *             cycle them, the chip counts "2/3"
 *   dismiss   Esc, or leave the field
 *
 * The textarea is real and on top (caret, selection, IME, spell
 * check); it draws no text of its own. A copy under it draws your
 * words, the suggestion and the chip in the same type, so they sit
 * exactly where the textarea's letters would.
 * ───────────────────────────────────────────────────────── */

export type GhostSuggestion = string | string[] | null | undefined;

export interface GhostTextProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue" | "onChange"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Returns only what comes after `text`: one suggestion or several. Aborted when the text changes. */
  suggest: (text: string, signal: AbortSignal) => Promise<GhostSuggestion>;
  /** The pause after the last keystroke before asking, in ms. */
  delay?: number;
  /** Don't ask until the text has at least this many characters. */
  minChars?: number;
  /** What Tab or ⌘→ took. */
  onAccept?: (accepted: string, how: "all" | "word") => void;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  minRows?: number;
  maxRows?: number;
  /** Tools under the text on the left. */
  footer?: React.ReactNode;
  /** The main action on the right, e.g. Send. */
  action?: React.ReactNode;
  ref?: React.Ref<HTMLTextAreaElement>;
  className?: string;
  textareaClassName?: string;
}

type Ghost = { id: number; base: string; alts: string[]; index: number };

// Compact on phones (14px, tighter padding), a touch smaller again in wide layouts.
const TYPE = "px-3 py-2 text-[14px] leading-[1.5] sm:px-4 sm:py-[9px] sm:text-[13.5px] sm:leading-[1.55]";
const FADE = 14;
const subscribeNoop = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** What's still on offer: the suggestion minus whatever has been typed through since it was asked for. */
function remaining(ghost: Ghost | null, text: string) {
  if (!ghost || !text.startsWith(ghost.base)) return "";
  const alt = ghost.alts[ghost.index] ?? "";
  const typed = text.slice(ghost.base.length);
  return alt.startsWith(typed) ? alt.slice(typed.length) : "";
}

/** The next word of a suggestion, for ⌘→: what one press takes. */
export function takeWord(ghost: string): string {
  // A line break is a step of its own, so a sign-off arrives line by line ("\n\n", then "Best,").
  // Otherwise: the spaces before the next word plus the word, punctuation kept on it ("ice,", "we’ve").
  const match = /^[ \t]*\n[ \t\n]*|^[ \t]*\S+/.exec(ghost);
  return match ? match[0] : ghost;
}

export function GhostText({
  value,
  defaultValue = "",
  onValueChange,
  suggest,
  delay = 350,
  minChars = 1,
  onAccept,
  label,
  hint,
  minRows = 3,
  maxRows = 10,
  footer,
  action,
  ref,
  id,
  className = "",
  textareaClassName = "",
  disabled,
  placeholder,
  onKeyDown,
  onFocus,
  onBlur,
  onSelect,
  onScroll,
  ...props
}: GhostTextProps) {
  const reduced = useInteractionReducedMotion();
  const ids = useFieldIds(id);
  const mac = React.useSyncExternalStore(subscribeNoop, isMac, () => true);
  const [own, setOwn] = React.useState(defaultValue);
  const text = value ?? own;

  const area = React.useRef<HTMLTextAreaElement>(null);
  const clip = React.useRef<HTMLDivElement>(null);
  const copy = React.useRef<HTMLDivElement>(null);
  const chip = React.useRef<HTMLSpanElement>(null);
  const seq = React.useRef(0);

  const [ghost, setGhost] = React.useState<Ghost | null>(null);
  const [focused, setFocused] = React.useState(false);
  const [atEnd, setAtEnd] = React.useState(true);
  const [dismissed, setDismissed] = React.useState(false);
  const [leaving, setLeaving] = React.useState<{ key: number; text: string } | null>(null);
  const [ink, setInk] = React.useState<{ key: number; from: number; to: number } | null>(null);
  const [height, setHeight] = React.useState<number | null>(null);
  const [chipBox, setChipBox] = React.useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [chipHover, setChipHover] = React.useState(false);
  const [announce, setAnnounce] = React.useState("");

  const offered = remaining(ghost, text);
  const showing = focused && atEnd && !dismissed && offered.length > 0;
  const many = ghost && ghost.alts.length > 1 ? ghost.alts.length : 0;

  const latest = React.useRef({ suggest, text, offered });
  React.useLayoutEffect(() => {
    latest.current = { suggest, text, offered };
  });

  const setText = (next: string) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const readCaret = () => {
    const el = area.current;
    if (!el) return;
    const end = el.selectionStart === el.selectionEnd && el.selectionEnd === el.value.length;
    setAtEnd((a) => (a === end ? a : end));
  };

  // Ask after a pause, only at the end of the text and only when nothing still fits what's typed.
  React.useEffect(() => {
    if (!focused || !atEnd || dismissed || disabled || text.trim().length < minChars) return;
    if (remaining(ghost, text)) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      latest.current
        .suggest(text, controller.signal)
        .then((result) => {
          if (controller.signal.aborted || latest.current.text !== text) return;
          const alts = (Array.isArray(result) ? result : [result]).filter((s): s is string => typeof s === "string" && s.length > 0);
          setGhost(alts.length ? { id: ++seq.current, base: text, alts, index: 0 } : null);
        })
        .catch(() => {
          // A failed or aborted suggestion simply doesn't show.
        });
    }, delay);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [text, focused, atEnd, dismissed, disabled, minChars, delay, ghost]);

  // Tell screen readers once a suggestion has settled, not on every letter typed through it.
  const shownId = showing && ghost ? `${ghost.id}:${ghost.index}` : "";
  React.useEffect(() => {
    if (!shownId) return;
    // Read once per suggestion: the words shrinking as you type through them isn't news.
    const timer = window.setTimeout(() => setAnnounce(`Suggestion: ${latest.current.offered.trim().replace(/[.!?…]+$/, "")}. Press Tab to accept.`), 600);
    return () => window.clearTimeout(timer);
  }, [shownId]);

  // The ink settles, then the words are plain text again.
  React.useEffect(() => {
    if (!ink) return;
    const timer = window.setTimeout(() => setInk((i) => (i?.key === ink.key ? null : i)), 900);
    return () => window.clearTimeout(timer);
  }, [ink]);

  // Height from the copy (your words and the suggestion), in whole lines between minRows and maxRows.
  React.useLayoutEffect(() => {
    const el = copy.current;
    if (!el) return;
    const measure = () => {
      const style = getComputedStyle(el);
      const line = parseFloat(style.lineHeight) || 21;
      const pad = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const next = Math.round(Math.min(maxRows * line + pad, Math.max(minRows * line + pad, el.offsetHeight)));
      setHeight((h) => (h === next ? h : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [minRows, maxRows]);

  // The copy follows the textarea's scroll; lines fade at the edges instead of being sliced.
  const follow = React.useCallback(() => {
    const el = area.current;
    const c = copy.current;
    const k = clip.current;
    if (!el || !c || !k) return;
    c.style.transform = `translateY(${-el.scrollTop}px)`;
    const max = el.scrollHeight - el.clientHeight;
    const top = max > 1 ? Math.min(FADE, el.scrollTop) : 0;
    const bottom = max > 1 ? Math.min(FADE, max - el.scrollTop) : 0;
    const mask = top || bottom ? `linear-gradient(to bottom, transparent 0, #000 ${top}px, #000 calc(100% - ${bottom}px), transparent 100%)` : "";
    k.style.maskImage = mask;
    k.style.webkitMaskImage = mask;
  }, []);

  // Where the chip landed in the copy, so a real button can sit on top of it (again on every scroll).
  const placeChip = React.useCallback(() => {
    const c = chip.current;
    const el = area.current;
    if (!c || !el || !c.isConnected) {
      setChipBox((b) => (b === null ? b : null));
      return;
    }
    const next = { x: c.offsetLeft, y: c.offsetTop - el.scrollTop, w: c.offsetWidth, h: c.offsetHeight };
    setChipBox((b) => (b && b.x === next.x && b.y === next.y && b.w === next.w && b.h === next.h ? b : next));
  }, []);

  React.useLayoutEffect(() => {
    follow();
    placeChip();
  }, [follow, placeChip, showing, offered, text, height, many]);

  const take = (piece: string, how: "all" | "word") => {
    if (!piece) return;
    const next = text + piece;
    setInk({ key: ++seq.current, from: text.length, to: next.length });
    setText(next);
    onAccept?.(piece, how);
    requestAnimationFrame(() => {
      const el = area.current;
      if (!el) return;
      el.setSelectionRange(next.length, next.length);
      // Keep the caret in view when the accepted words ran onto a new line.
      el.scrollTop = el.scrollHeight;
      readCaret();
      follow();
    });
  };

  const drop = () => {
    if (offered) setLeaving({ key: ++seq.current, text: offered });
    setGhost(null);
  };

  const cycle = (step: 1 | -1) => {
    if (!ghost || ghost.alts.length < 2) return false;
    const typed = text.slice(ghost.base.length);
    for (let n = 1; n < ghost.alts.length; n++) {
      const index = (ghost.index + step * n + ghost.alts.length) % ghost.alts.length;
      if (ghost.alts[index].startsWith(typed) && ghost.alts[index].length > typed.length) {
        setGhost({ ...ghost, index });
        return true;
      }
    }
    return false;
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.nativeEvent.isComposing || !showing) return;
    if (e.key === "Tab" && !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      take(offered, "all");
    } else if (e.key === "ArrowRight" && (mac ? e.metaKey : e.ctrlKey) && !e.shiftKey) {
      e.preventDefault();
      take(takeWord(offered), "word");
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      drop();
      setDismissed(true);
    } else if (e.altKey && (e.code === "BracketRight" || e.code === "BracketLeft")) {
      if (cycle(e.code === "BracketRight" ? 1 : -1)) e.preventDefault();
    }
  };

  const handleChange = (next: string) => {
    // A letter the suggestion didn't offer: it drifts away rather than vanishing.
    if (offered && !remaining(ghost, next) && next.length >= text.length && !(next === text + offered)) {
      setLeaving({ key: ++seq.current, text: offered });
    }
    setDismissed(false);
    setText(next);
  };

  const setRefs = (el: HTMLTextAreaElement | null) => {
    area.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) (ref as React.RefObject<HTMLTextAreaElement | null>).current = el;
  };

  // The words the last accept added, one span each so they ink in one after another.
  const inkOk = ink && ink.to <= text.length;
  const head = inkOk ? text.slice(0, ink.from) : text;
  const inked = inkOk ? text.slice(ink.from, ink.to) : "";
  const tail = inkOk ? text.slice(ink.to) : "";

  return (
    <Field id={ids.id} label={label} hint={hint} className={className}>
      <div className={`${fieldSurface({ disabled, round: false })} flex-col items-stretch`}>
        <div className="relative">
          {/* The copy that draws the text: your words, the suggestion, the chip. */}
          <div ref={clip} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-clip rounded-t-[14px]">
            <div ref={copy} className={`relative whitespace-pre-wrap break-words text-foreground ${TYPE} ${textareaClassName}`}>
              {head}
              {inkOk && (
                <span
                  key={ink.key}
                  ref={(el) => {
                    if (!el || reduced || el.dataset.inked) return;
                    el.dataset.inked = "";
                    let i = 0;
                    el.querySelectorAll<HTMLElement>("[data-w]").forEach((w) => {
                      w.animate([{ opacity: 0.42 }, { opacity: 1 }], { duration: 340, delay: Math.min(i++ * 26, 320), easing: EASE_OUT, fill: "backwards" });
                    });
                  }}
                >
                  {inked.split(/(\s+)/).map((part, i) => (/\S/.test(part) ? <span key={i} data-w="">{part}</span> : part))}
                </span>
              )}
              {tail}
              {showing && ghost && (
                <span
                  key={`${ghost.id}:${ghost.index}`}
                  ref={(el) => {
                    if (!el || reduced || el.dataset.shown) return;
                    el.dataset.shown = "";
                    // The suggestion is uncovered from the caret outward by a soft edge.
                    el.animate([{ maskPosition: "100% 0" }, { maskPosition: "0% 0" }], { duration: 460, easing: EASE_OUT, fill: "backwards" });
                  }}
                  className="text-foreground/40 [mask-image:linear-gradient(90deg,#000_45%,transparent_55%)] [mask-position:0%_0] [mask-repeat:no-repeat] [mask-size:250%_100%]"
                >
                  {offered}
                </span>
              )}
              {!showing && leaving && (
                <span
                  key={leaving.key}
                  ref={(el) => {
                    if (!el || el.dataset.out) return;
                    el.dataset.out = "";
                    const done = () => setLeaving((l) => (l?.key === leaving.key ? null : l));
                    if (reduced) return void window.setTimeout(done, 0);
                    el.animate(
                      [
                        { opacity: 0.4, filter: "blur(0px)" },
                        { opacity: 0, filter: "blur(3px)" },
                      ],
                      { duration: 200, easing: EASE_OUT, fill: "forwards" },
                    ).onfinish = done;
                  }}
                  className="text-foreground"
                  style={{ opacity: 0.4 }}
                >
                  {leaving.text}
                </span>
              )}
              {showing && ghost && (
                <span
                  key={`chip-${ghost.id}`}
                  ref={(el) => {
                    chip.current = el;
                    if (!el) return;
                    if (reduced || el.dataset.shown) return;
                    el.dataset.shown = "";
                    el.animate(
                      [
                        { opacity: 0, transform: "translateX(-4px)" },
                        { opacity: 1, transform: "none" },
                      ],
                      { duration: 260, delay: 240, easing: EASE_OUT, fill: "backwards" },
                    );
                  }}
                  className={`ml-1.5 inline-flex h-[18px] -translate-y-px items-center gap-1 rounded-[5px] px-1.5 align-middle font-mono text-[10.5px] leading-none whitespace-nowrap text-muted-foreground transition-colors duration-150 ${
                    chipHover ? "bg-accent text-foreground" : "bg-muted"
                  }`}
                >
                  <span className="[@media(pointer:coarse)]:hidden">Tab</span>
                  <span className="hidden font-sans text-[11px] [@media(pointer:coarse)]:inline">Accept</span>
                  {many > 0 && (
                    <span className="text-muted-foreground/70 tabular-nums">
                      {ghost.index + 1}/{many}
                    </span>
                  )}
                </span>
              )}
              {"​"}
            </div>
          </div>

          <textarea
            ref={setRefs}
            id={ids.id}
            value={text}
            disabled={disabled}
            placeholder={placeholder}
            aria-describedby={[hint ? ids.hint : null, `${ids.id}-keys`].filter(Boolean).join(" ")}
            aria-keyshortcuts={showing ? `Tab ${mac ? "Meta" : "Control"}+ArrowRight Escape` : undefined}
            onChange={(e) => {
              handleChange(e.target.value);
              readCaret();
            }}
            onKeyDown={handleKey}
            onSelect={(e) => {
              readCaret();
              onSelect?.(e);
            }}
            onKeyUp={readCaret}
            onMouseUp={readCaret}
            onFocus={(e) => {
              setFocused(true);
              readCaret();
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              setChipHover(false);
              onBlur?.(e);
            }}
            onScroll={(e) => {
              follow();
              placeChip();
              onScroll?.(e);
            }}
            style={{ height: height ?? undefined, transition: reduced ? "none" : `height 260ms ${EASE_OUT}` }}
            className={`relative block w-full resize-none bg-transparent text-transparent caret-foreground outline-none placeholder:text-muted-foreground/70 selection:bg-[color-mix(in_oklab,var(--foreground)_16%,transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${TYPE} ${textareaClassName}`}
            {...props}
          />

          {/* A real button over the chip, for the mouse and for touch. It never takes focus from the text. */}
          {chipBox && (
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onPointerDown={(e) => e.preventDefault()}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => take(offered, "all")}
              onPointerEnter={(e) => e.pointerType === "mouse" && setChipHover(true)}
              onPointerLeave={() => setChipHover(false)}
              className="absolute cursor-pointer rounded-[5px]"
              style={{ left: chipBox.x - 3, top: chipBox.y - 4, width: chipBox.w + 6, height: chipBox.h + 8 }}
            />
          )}
        </div>

        {(footer || action) && (
          <div className="flex min-h-10 items-center gap-2 px-2 pb-2">
            <div className="flex min-w-0 flex-1 items-center gap-1">{footer}</div>
            {action}
          </div>
        )}
      </div>
      <p id={`${ids.id}-keys`} className="sr-only">
        Suggestions appear as you type. Tab accepts one, {mac ? "Command" : "Control"} Right Arrow accepts its next word, Escape dismisses it.
      </p>
      <p role="status" aria-live="polite" className="sr-only">
        {showing ? announce : ""}
      </p>
    </Field>
  );
}

export default GhostText;
