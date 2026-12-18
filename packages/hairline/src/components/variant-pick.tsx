// Hairline UI · variant-pick · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

/* ─────────────────────────────────────────────────────────
 * VARIANT PICK: keep one generation, let the rest go
 *
 * Two to four takes from one prompt, side by side. Pick one and
 * your onPick saves the choice (the picker waits for it); then
 * the takes you didn't keep blow away in their own colours and
 * the one you kept grows into the space they left. Choose again
 * plays it back: the winner returns to its place and the others
 * gather back. Arrow keys move between takes, Enter keeps one.
 * ───────────────────────────────────────────────────────── */

import * as React from "react";
import { Check, LoaderCircle, RotateCcw } from "lucide-react";
import { isAway, playAway, undoAway, type GrainStyle } from "./image-grains";

export interface VariantImage {
  id: string;
  src: string;
  alt: string;
}

export interface VariantPickProps {
  /** Two to four takes. */
  images: VariantImage[];
  /** The kept take's id (controlled), or null for none. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string | null) => void;
  /** Save the choice; the picker waits for it, and stays open with a message if it throws. */
  onPick?: (id: string) => Promise<unknown> | void;
  /** How the takes you didn't keep leave. */
  away?: GrainStyle;
  crossOrigin?: "anonymous" | "use-credentials";
  labels?: { hint?: string; kept?: string; again?: string; failed?: string };
  className?: string;
}

type Phase = "idle" | "saving" | "going" | "kept" | "returning";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const GROW = 520;

const reducedQuery = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (onChange: () => void) => {
  const query = window.matchMedia(reducedQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const useReducedMotion = () => React.useSyncExternalStore(subscribeReduced, () => window.matchMedia(reducedQuery).matches, () => false);

/** Where the winner sits when it fills the grid: as large as fits, centred, measured from layout (transforms ignored). */
function fillTransform(tile: HTMLElement, grid: HTMLElement) {
  const s = Math.min(grid.clientWidth / tile.offsetWidth, grid.clientHeight / tile.offsetHeight);
  const x = (grid.clientWidth - tile.offsetWidth * s) / 2 - tile.offsetLeft;
  const y = (grid.clientHeight - tile.offsetHeight * s) / 2 - tile.offsetTop;
  return `translate(${x}px, ${y}px) scale(${s})`;
}

export function VariantPick({ images, value, defaultValue = null, onValueChange, onPick, away = "sand", crossOrigin, labels, className = "" }: VariantPickProps) {
  const reduced = useReducedMotion();
  const [own, setOwn] = React.useState<string | null>(defaultValue);
  const kept = value !== undefined ? value : own;
  const [phase, setPhase] = React.useState<Phase>(kept ? "kept" : "idle");
  const [saving, setSaving] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const grid = React.useRef<HTMLDivElement>(null);
  const tiles = React.useRef(new Map<string, HTMLElement>());
  const applied = React.useRef<string | null>(null);
  const mountedSet = React.useRef<string | null>(null);
  const list = images.slice(0, 4);

  // A new set of takes starts fresh.
  const setKey = list.map((i) => i.id).join("|");
  const [seenKey, setSeenKey] = React.useState(setKey);
  if (setKey !== seenKey) {
    setSeenKey(setKey);
    setPhase(kept && list.some((i) => i.id === kept) ? "kept" : "idle");
  }

  // Place an initially kept take before first paint (mount or a new set) without playing the removal.
  React.useLayoutEffect(() => {
    if (mountedSet.current === setKey) return;
    mountedSet.current = setKey;
    const valid = kept && list.some((i) => i.id === kept) ? kept : null;
    applied.current = valid;
    const box = grid.current;
    if (!valid || !box) return;
    const winner = tiles.current.get(valid);
    if (winner) {
      winner.style.zIndex = "1";
      winner.style.transition = "none";
      winner.style.transform = fillTransform(winner, box);
    }
    for (const item of list) {
      if (item.id === valid) continue;
      const el = tiles.current.get(item.id);
      if (el) el.style.visibility = "hidden";
    }
  }, [kept, list, setKey]);

  // Keep a kept winner fitted if the grid resizes (ignore the observer's initial firing so the grow transition stays intact).
  React.useEffect(() => {
    if (phase !== "kept" || !kept) return;
    const box = grid.current;
    const winner = tiles.current.get(kept);
    if (!box || !winner) return;
    let lastW = box.clientWidth;
    let lastH = box.clientHeight;
    const ro = new ResizeObserver(() => {
      if (box.clientWidth === lastW && box.clientHeight === lastH) return;
      lastW = box.clientWidth;
      lastH = box.clientHeight;
      winner.style.transition = "none";
      winner.style.transform = fillTransform(winner, box);
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [phase, kept]);

  // Plays whatever changed: keeping one, or choosing again.
  React.useEffect(() => {
    const from = applied.current;
    if (from === kept) return;
    applied.current = kept;
    const box = grid.current;
    let live = true;
    const others = (id: string) => list.filter((i) => i.id !== id).map((i) => tiles.current.get(i.id) ?? null);
    const restore = (el: HTMLElement | null) => {
      if (!el) return Promise.resolve(false);
      if (isAway(el)) return undoAway(el);
      if (el.style.visibility === "hidden") {
        el.style.visibility = "";
        if (reduced) return Promise.resolve(true);
        const anim = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: GROW, easing: EASE });
        return anim.finished.then(() => true, () => true);
      }
      return Promise.resolve(false);
    };
    const run = async () => {
      if (from) {
        const winner = tiles.current.get(from);
        if (live) setPhase("returning");
        if (winner) {
          winner.style.transition = reduced ? "none" : `transform ${GROW}ms ${EASE}`;
          winner.style.transform = "";
        }
        await Promise.all(others(from).map(restore));
        if (winner) winner.style.zIndex = "";
      }
      if (kept) {
        if (live) setPhase("going");
        await Promise.all(others(kept).map((el) => playAway(el, away)));
        const winner = tiles.current.get(kept);
        if (winner && box && live) {
          winner.style.zIndex = "1";
          winner.style.transition = reduced ? "none" : `transform ${GROW}ms ${EASE}`;
          winner.style.transform = fillTransform(winner, box);
        }
      }
      if (live) setPhase(kept ? "kept" : "idle");
    };
    run();
    return () => {
      live = false;
    };
    // `list` follows `setKey`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kept, away, reduced, setKey]);

  const choose = async (id: string) => {
    if (phase !== "idle") return;
    setError(null);
    if (onPick) {
      setSaving(id);
      setPhase("saving");
      try {
        await onPick(id);
      } catch (e) {
        setSaving(null);
        setPhase("idle");
        setError(e instanceof Error && e.message ? e.message : labels?.failed ?? "That choice wasn’t saved. Try again.");
        return;
      }
      setSaving(null);
    }
    if (value === undefined) setOwn(id);
    onValueChange?.(id);
  };
  const again = () => {
    if (phase !== "kept") return;
    if (value === undefined) setOwn(null);
    onValueChange?.(null);
  };

  const move = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const cols = 2;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols, Home: -index, End: list.length - 1 - index }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = list[Math.min(list.length - 1, Math.max(0, index + step))];
    tiles.current.get(next.id)?.focus();
  };

  const keptImage = list.find((i) => i.id === kept);
  return (
    <div className={`flex [:where(&)]:w-full flex-col gap-3 ${className}`}>
      <div ref={grid} role="group" aria-label={labels?.hint ?? "Pick the one to keep"} className="relative grid grid-cols-2 gap-2">
        {list.map((image, index) => {
          const isKept = kept === image.id;
          const busy = saving === image.id;
          return (
            <button
              key={image.id}
              ref={(el) => {
                if (el) tiles.current.set(image.id, el);
                else tiles.current.delete(image.id);
              }}
              type="button"
              aria-pressed={isKept}
              aria-label={image.alt}
              disabled={phase !== "idle" && !isKept}
              tabIndex={phase === "kept" ? (isKept ? 0 : -1) : index === 0 ? 0 : -1}
              onClick={() => choose(image.id)}
              onKeyDown={(event) => move(event, index)}
              className="group relative aspect-square origin-top-left cursor-pointer overflow-hidden rounded-[14px] bg-muted outline-none ring-offset-2 ring-offset-background focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-default"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.src} alt="" crossOrigin={crossOrigin} draggable={false} className="size-full object-cover transition-[scale] duration-300 group-hover:scale-[1.03] group-disabled:scale-100" />
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground transition-[opacity,scale] duration-300"
                style={{ opacity: isKept || busy ? 1 : 0, scale: isKept || busy ? "1" : "0.6" }}
              >
                {busy ? <LoaderCircle className="size-3.5 animate-spin" /> : <Check className="size-3.5" strokeWidth={2.6} />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex min-h-8 items-center justify-between gap-3 px-0.5">
        <p className="min-w-0 truncate text-[12.5px] text-muted-foreground" aria-live="polite">
          {error ? <span className="text-red-600 dark:text-red-400">{error}</span> : keptImage && phase === "kept" ? `${labels?.kept ?? "Kept"} ${list.indexOf(keptImage) + 1} of ${list.length}` : labels?.hint ?? "Pick the one to keep"}
        </p>
        <button
          type="button"
          onClick={again}
          tabIndex={phase === "kept" ? 0 : -1}
          aria-hidden={phase !== "kept"}
          className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-foreground ring-1 ring-border transition-[opacity,background-color] duration-200 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${phase === "kept" ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          {labels?.again ?? "Choose again"}
        </button>
      </div>
    </div>
  );
}
