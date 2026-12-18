// Hairline UI · prompt-fields · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { fieldSurface } from "./field";
import { StatusButton, type ActionStatus } from "./status-button";
import { EASE_OUT, useInteractionReducedMotion } from "./ui-interaction-motion";

/* ─────────────────────────────────────────────────────────
 * PROMPT FIELDS: a saved prompt you fill in where it stands
 *
 *   template  "Write a {tone: friendly|formal} reply to {customer}
 *             about {topic?}". {name} is a blank you type into,
 *             {name: a|b|c} a choice, a trailing ? makes it optional
 *   blank     an input inside the sentence, as wide as its words,
 *             on a hairline. Once it's filled and you move on, the
 *             line draws back from both ends and the sentence reads
 *             as plain prose again
 *   choice    the word itself is the control: click, Space or ↓
 *             rolls the next option up into its place, ↑ rolls back,
 *             a letter jumps to the option it starts; the gap eases
 *             to the new word's width
 *   send      while blanks are empty the button says how many and
 *             pressing it takes you to the first one; filled, it
 *             morphs into Send, then Sending and Sent
 *   enter     Enter in a blank moves to the next empty one, or sends
 *             once nothing is missing
 * ───────────────────────────────────────────────────────── */

export type PromptToken = { kind: "text"; text: string } | { kind: "slot"; name: string; optional: boolean; options?: string[] };

export interface PromptFieldsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSubmit" | "defaultValue"> {
  /** The prompt with {name} blanks, {name: a|b|c} choices and {name?} optional blanks. */
  template: string;
  values?: Record<string, string>;
  defaultValues?: Record<string, string>;
  onValuesChange?: (values: Record<string, string>) => void;
  /** What an empty blank says. Defaults to the blank's name. */
  placeholders?: Record<string, string>;
  /** Gets the finished prompt. A promise keeps the button pending until it settles; a throw shows Try again. */
  onSubmit?: (prompt: string, values: Record<string, string>) => unknown;
  submitLabel?: string;
  /** Tools on the left of the button row. */
  footer?: React.ReactNode;
  /** The group's accessible name, e.g. the saved prompt's title. */
  label?: string;
}

const EMPTY: Record<string, string> = {};

/** Splits a template into text and slots. */
export function parsePrompt(template: string): PromptToken[] {
  const tokens: PromptToken[] = [];
  let last = 0;
  for (const m of template.matchAll(/\{([^{}]+)\}/g)) {
    const at = m.index ?? 0;
    if (at > last) tokens.push({ kind: "text", text: template.slice(last, at) });
    const colon = m[1].indexOf(":");
    let name = (colon < 0 ? m[1] : m[1].slice(0, colon)).trim();
    const optional = name.endsWith("?");
    if (optional) name = name.slice(0, -1).trim();
    const options = colon < 0 ? [] : m[1].slice(colon + 1).split("|").map((o) => o.trim()).filter(Boolean);
    tokens.push({ kind: "slot", name, optional, options: options.length ? options : undefined });
    last = at + m[0].length;
  }
  if (last < template.length) tokens.push({ kind: "text", text: template.slice(last) });
  return tokens;
}

/** The finished prompt: blanks filled in, empty optional ones dropped with the spaces around them. */
export function fillPrompt(tokens: PromptToken[], values: Record<string, string>) {
  return tokens
    .map((t) => (t.kind === "text" ? t.text : (values[t.name] ?? t.options?.[0] ?? "").trim()))
    .join("")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ ([,.;:!?])/g, "$1")
    .trim();
}

const nameOf = (name: string) => name.replace(/[-_]+/g, " ");

/** A blank inside the sentence: an input exactly as wide as its words, on a hairline that draws back once filled. */
function Blank({
  name,
  value,
  placeholder,
  reduced,
  register,
  onChange,
  onEnter,
}: {
  name: string;
  value: string;
  placeholder: string;
  reduced: boolean;
  register: (el: HTMLInputElement | null) => void;
  onChange: (value: string) => void;
  onEnter: () => void;
}) {
  const [focused, setFocused] = React.useState(false);
  const filled = value.trim().length > 0;
  return (
    // The fill reaches 3px past the words; the negative margin gives that back so the sentence keeps its own spacing.
    <span className="relative -mx-[3px] inline-grid max-w-full align-baseline">
      {/* Sizes the input to its words (or its placeholder); never seen. */}
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre px-[3px]">
        {value || placeholder}
      </span>
      <input
        ref={register}
        data-blank={name}
        value={value}
        size={1}
        placeholder={placeholder}
        aria-label={nameOf(name)}
        autoComplete="off"
        enterKeyHint="next"
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
          e.preventDefault();
          onEnter();
        }}
        className="col-start-1 row-start-1 w-full min-w-0 rounded-[6px] bg-transparent px-[3px] text-foreground outline-none transition-colors duration-150 [font:inherit] placeholder:text-muted-foreground/75 hover:bg-muted focus:bg-muted"
      />
      <span
        aria-hidden="true"
        data-line=""
        className="pointer-events-none absolute inset-x-[3px] bottom-[0.18em] h-px origin-center"
        style={{
          background: focused ? "color-mix(in oklab, var(--foreground) 55%, transparent)" : "color-mix(in oklab, var(--foreground) 28%, transparent)",
          transform: filled && !focused ? "scaleX(0)" : "none",
          transition: reduced ? "none" : `transform 420ms ${EASE_OUT}, background-color 200ms ${EASE_OUT}`,
        }}
      />
    </span>
  );
}

/** A choice inside the sentence: the word is the control, and the next option rolls into its place. */
function Choice({
  name,
  options,
  value,
  reduced,
  onChange,
}: {
  name: string;
  options: string[];
  value: string;
  reduced: boolean;
  onChange: (value: string) => void;
}) {
  const index = Math.max(0, options.indexOf(value));
  const measure = React.useRef<HTMLSpanElement>(null);
  const [widths, setWidths] = React.useState<number[]>([]);
  const [roll, setRoll] = React.useState<{ key: number; from: string; dir: 1 | -1 } | null>(null);
  const seq = React.useRef(0);
  const dir = React.useRef<1 | -1>(1);
  const key = options.join("|");

  React.useLayoutEffect(() => {
    const el = measure.current;
    if (!el) return;
    const read = () => {
      const next = Array.from(el.children).map((c) => (c as HTMLElement).offsetWidth);
      setWidths((w) => (w.length === next.length && w.every((v, i) => v === next[i]) ? w : next));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [key]);

  const go = (next: number, d: 1 | -1) => {
    if (next === index || next < 0 || next >= options.length) return;
    dir.current = d;
    if (!reduced) setRoll({ key: ++seq.current, from: options[index], dir: d });
    onChange(options[next]);
  };
  const step = (d: 1 | -1) => go((index + d + options.length) % options.length, d);

  const onKey = (e: React.KeyboardEvent) => {
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowRight" || k === " " || k === "Enter") step(1);
    else if (k === "ArrowUp" || k === "ArrowLeft") step(-1);
    else if (k === "Home") go(0, -1);
    else if (k === "End") go(options.length - 1, 1);
    else if (k.length === 1 && /\S/.test(k)) {
      // Type-ahead: the next option after this one that starts with the letter.
      const lower = k.toLowerCase();
      for (let n = 1; n <= options.length; n++) {
        const i = (index + n) % options.length;
        if (options[i].toLowerCase().startsWith(lower)) {
          go(i, i > index ? 1 : -1);
          break;
        }
      }
    } else return;
    e.preventDefault();
  };

  return (
    <span
      role="spinbutton"
      tabIndex={0}
      data-choice={name}
      aria-label={nameOf(name)}
      aria-valuemin={0}
      aria-valuemax={options.length - 1}
      aria-valuenow={index}
      aria-valuetext={options[index]}
      onClick={() => step(1)}
      onKeyDown={onKey}
      className="relative -mx-[3px] inline-flex cursor-pointer items-baseline gap-[3px] rounded-[6px] px-[3px] align-baseline outline-none transition-colors duration-150 select-none hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      <span
        className="relative inline-block whitespace-nowrap [clip-path:inset(0_-3px)]"
        style={{ width: widths[index] || undefined, transition: reduced || !widths.length ? "none" : `width 320ms ${EASE_OUT}` }}
      >
        <span
          key={options[index]}
          className="inline-block"
          ref={(el) => {
            if (!el || reduced || el.dataset.in || !roll) return;
            el.dataset.in = "";
            el.animate(
              [
                { transform: `translateY(${dir.current * 0.6}em)`, opacity: 0, filter: "blur(3px)" },
                { transform: "none", opacity: 1, filter: "blur(0px)" },
              ],
              { duration: 340, easing: EASE_OUT },
            );
          }}
        >
          {options[index]}
        </span>
        {roll && (
          <span
            key={roll.key}
            aria-hidden="true"
            className="absolute top-0 left-0 inline-block"
            ref={(el) => {
              if (!el || el.dataset.out) return;
              el.dataset.out = "";
              el.animate(
                [
                  { transform: "none", opacity: 1, filter: "blur(0px)" },
                  { transform: `translateY(${-roll.dir * 0.6}em)`, opacity: 0, filter: "blur(3px)" },
                ],
                { duration: 240, easing: EASE_OUT, fill: "forwards" },
              ).onfinish = () => setRoll((r) => (r?.key === roll.key ? null : r));
            }}
          >
            {roll.from}
          </span>
        )}
      </span>
      {/* Says "this word turns": a small up-and-down mark after it. */}
      <svg aria-hidden="true" viewBox="0 0 8 12" className="h-[0.62em] w-[0.42em] shrink-0 self-center text-muted-foreground">
        <path d="M1.5 4.5 4 2l2.5 2.5M1.5 7.5 4 10l2.5-2.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span ref={measure} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 flex">
        {options.map((o) => (
          <span key={o} className="whitespace-nowrap">
            {o}
          </span>
        ))}
      </span>
    </span>
  );
}

export function PromptFields({
  template,
  values,
  defaultValues = EMPTY,
  onValuesChange,
  placeholders = EMPTY,
  onSubmit,
  submitLabel = "Send",
  footer,
  label,
  className = "",
  ...props
}: PromptFieldsProps) {
  const reduced = useInteractionReducedMotion();
  const tokens = React.useMemo(() => parsePrompt(template), [template]);
  const [own, setOwn] = React.useState(defaultValues);
  const vals = values ?? own;
  const [status, setStatus] = React.useState<ActionStatus>("idle");
  const blanks = React.useRef(new Map<string, HTMLInputElement>());

  const set = (name: string, v: string) => {
    const next = { ...vals, [name]: v };
    if (values === undefined) setOwn(next);
    onValuesChange?.(next);
    if (status === "error") setStatus("idle");
  };

  // Blanks still to fill, in the order they read (a name used twice counts once).
  const missing = React.useMemo(() => {
    const seen = new Set<string>();
    return tokens.filter((t): t is Extract<PromptToken, { kind: "slot" }> => {
      if (t.kind !== "slot" || t.options || t.optional || seen.has(t.name)) return false;
      seen.add(t.name);
      return !(vals[t.name] ?? "").trim();
    });
  }, [tokens, vals]);

  const focusBlank = (name: string, flash: boolean) => {
    const el = blanks.current.get(name);
    if (!el) return;
    el.focus();
    const line = el.parentElement?.querySelector<HTMLElement>("[data-line]");
    if (flash && line && !reduced)
      line.animate(
        [{ backgroundColor: "var(--foreground)", transform: "scaleY(2)" }, { backgroundColor: "var(--foreground)", transform: "scaleY(2)", offset: 0.4 }, {}],
        { duration: 900, easing: EASE_OUT },
      );
  };

  const submit = async () => {
    if (missing.length) {
      focusBlank(missing[0].name, true);
      return;
    }
    if (!onSubmit || status === "pending") return;
    const prompt = fillPrompt(tokens, vals);
    setStatus("pending");
    try {
      await onSubmit(prompt, { ...Object.fromEntries(tokens.flatMap((t) => (t.kind === "slot" && t.options ? [[t.name, t.options[0]]] : []))), ...vals });
      setStatus("success");
    } catch {
      setStatus("error");
    }
  };

  // Enter in a blank: on to the next empty one after it, or send once nothing is missing.
  const next = (from: string) => {
    if (!missing.length) return void submit();
    const order = tokens.flatMap((t) => (t.kind === "slot" && !t.options ? [t.name] : []));
    const after = order.slice(order.indexOf(from) + 1).concat(order);
    const target = after.find((n) => missing.some((m) => m.name === n)) ?? missing[0].name;
    focusBlank(target, false);
  };

  const ready = missing.length === 0;
  const idleLabel = ready ? submitLabel : `Fill ${missing.length} blank${missing.length === 1 ? "" : "s"}`;
  const seen = new Set<string>();

  return (
    <div role="group" aria-label={label} className={`${fieldSurface({ round: false })} flex-col items-stretch ${className}`} {...props}>
      <p className="px-3 pt-2.5 pb-0.5 text-[14px] leading-[1.95] whitespace-pre-wrap text-foreground sm:pt-3 sm:pb-1 sm:text-[15px]">
        {tokens.map((t, i) => {
          if (t.kind === "text") return <React.Fragment key={i}>{t.text}</React.Fragment>;
          // A name used twice is one value: only its first appearance registers for focus.
          const first = !seen.has(t.name);
          seen.add(t.name);
          if (t.options)
            return (
              <Choice
                key={i}
                name={t.name}
                options={t.options}
                value={vals[t.name] ?? t.options[0]}
                reduced={reduced}
                onChange={(v) => set(t.name, v)}
              />
            );
          return (
            <Blank
              key={i}
              name={t.name}
              value={vals[t.name] ?? ""}
              placeholder={placeholders[t.name] ?? (t.optional ? `${nameOf(t.name)} (optional)` : nameOf(t.name))}
              reduced={reduced}
              register={(el) => {
                if (!first) return;
                if (el) blanks.current.set(t.name, el);
                else blanks.current.delete(t.name);
              }}
              onChange={(v) => set(t.name, v)}
              onEnter={() => next(t.name)}
            />
          );
        })}
      </p>
      <div className="flex min-h-10 items-center gap-2 px-2 pb-2 sm:min-h-11">
        <div className="flex min-w-0 flex-1 items-center gap-1">{footer}</div>
        <StatusButton
          type="button"
          size="sm"
          variant={ready ? "primary" : "ghost"}
          status={status}
          labels={{ idle: idleLabel, pending: "Sending", success: "Sent", error: "Try again" }}
          icon={
            ready ? (
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M8 12.5v-9M4 7l4-4 4 4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : undefined
          }
          onReset={() => setStatus("idle")}
          onClick={submit}
        />
      </div>
    </div>
  );
}

export default PromptFields;
