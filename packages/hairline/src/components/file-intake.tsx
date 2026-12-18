// Hairline UI · file-intake · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { FileText, Lock, RefreshCw, Scissors, Unlock } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { StatusButton, type ActionStatus } from "./status-button";
import { TextMorph } from "./text-morph";
import { createSpring, INTERACTION_FOCUS, INTERACTION_PRESS, useInteractionReducedMotion, type Spring } from "./ui-interaction-motion";

/* ─────────────────────────────────────────────────────────
 * FILE INTAKE: instrument-grade page ingestion matrix
 *
 *   calm       one open card, zero internal dividers, zero rainbow
 *              boxes; hierarchy comes from big tabular numbers and
 *              row-indexed micro-cells (1 · 41 · 81 · 121 · 161)
 *   palette    visual pages in crisp --primary, text-only in subtle
 *              monochrome diagonal hatch, OCR in tonal grey + centre
 *              pip, red strictly reserved for unreadable failures
 *   reticle    a single spring-guided hairline frame tracks the
 *              inspected micro-cell via pointer scrub or arrow keys
 * ───────────────────────────────────────────────────────── */

export type FileIntakePageStatus = "pending" | "visual" | "text-only" | "ocr" | "unreadable";

export interface FileIntakePage {
  page: number;
  status: FileIntakePageStatus;
  /** Estimated tokens taken from this page. */
  tokens?: number;
  /** Plain-English note for this page (e.g. why it fell back or failed). */
  note?: string;
}

export interface FileIntakeProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  fileName: string;
  fileSize?: string;
  pages: readonly FileIntakePage[];
  /** 1-based page number currently being read, if streaming. */
  readingPage?: number | null;
  /** True when the file is password-protected and nothing could be read. */
  locked?: boolean;
  /** Called to retry a single unreadable page. */
  onRetryPage?: (page: number) => Promise<unknown>;
  /** Called when the user accepts splitting the file at the first text-only page. */
  onSplit?: (fromPage: number) => Promise<unknown>;
  /** Called when the user submits a password to unlock a protected file. */
  onUnlock?: (password: string) => Promise<unknown>;
}

type KindKey = Exclude<FileIntakePageStatus, "pending">;

const KINDS: { key: KindKey; label: string; short: string; defaultNote: string }[] = [
  { key: "visual", label: "Charts & text", short: "Charts & text", defaultNote: "Read text, tables and embedded figures." },
  { key: "text-only", label: "Text only", short: "Text only", defaultNote: "Past image cap — read body text, skipped charts." },
  { key: "ocr", label: "OCR scan", short: "OCR", defaultNote: "Scanned page recovered with OCR." },
  { key: "unreadable", label: "Unreadable", short: "Unreadable", defaultNote: "Corrupted stream or unsupported font encoding." },
];

const SWATCH: Record<KindKey, string> = {
  visual: "bg-primary",
  "text-only": "border border-foreground/30 [background:repeating-linear-gradient(-45deg,color-mix(in_oklab,var(--foreground)_38%,transparent)_0_1.5px,transparent_1.5px_3.5px)]",
  ocr: "border border-foreground/35 bg-muted",
  unreadable: "bg-red-500 dark:bg-red-400",
};

const RETICLE_SPRING = { stiffness: 420, damping: 34 };
const ROW_SIZE = 32;

function summarize(pages: readonly FileIntakePage[]) {
  const readCount = pages.filter((p) => p.status !== "pending" && p.status !== "unreadable").length;
  const pendingCount = pages.filter((p) => p.status === "pending").length;
  const visualPages = pages.filter((p) => p.status === "visual");
  const textOnlyPages = pages.filter((p) => p.status === "text-only");
  const unreadableCount = pages.filter((p) => p.status === "unreadable").length;

  const firstTextOnly = textOnlyPages.length ? textOnlyPages[0].page : null;
  let detail = "";
  if (visualPages.length && textOnlyPages.length) {
    detail = `Charts and images on ${visualPages[0].page}–${visualPages[visualPages.length - 1].page}, then text only`;
  } else if (unreadableCount > 0) {
    detail = `${unreadableCount} ${unreadableCount === 1 ? "page" : "pages"} unreadable`;
  } else if (pendingCount === 0 && pages.length > 0) {
    detail = "All pages read with charts and text";
  }

  return { readCount, pendingCount, firstTextOnly, unreadableCount, detail };
}

function cellAppearance(status: FileIntakePageStatus, isReading: boolean) {
  if (isReading) return "bg-foreground/85";
  if (status === "visual") return "bg-primary";
  if (status === "text-only") {
    return "border border-foreground/22 [background:repeating-linear-gradient(-45deg,color-mix(in_oklab,var(--foreground)_36%,transparent)_0_1px,transparent_1px_3px)]";
  }
  if (status === "ocr") return "border border-foreground/28 bg-muted/75";
  if (status === "unreadable") return "bg-red-500 dark:bg-red-400";
  return "border border-border/80 bg-transparent";
}

export function FileIntake({
  fileName,
  fileSize,
  pages,
  readingPage = null,
  locked = false,
  onRetryPage,
  onSplit,
  onUnlock,
  className = "",
  ...rest
}: FileIntakeProps) {
  const reduced = useInteractionReducedMotion();
  const [filter, setFilter] = React.useState<KindKey | null>(null);
  const [selectedIndex, setSelectedIndex] = React.useState<number>(() => {
    const firstIssue = pages.findIndex((p) => p.status === "unreadable" || p.status === "text-only");
    return firstIssue >= 0 ? firstIssue : 0;
  });
  const [retryStatus, setRetryStatus] = React.useState<Record<number, ActionStatus>>({});
  const [splitStatus, setSplitStatus] = React.useState<ActionStatus>("idle");
  const [password, setPassword] = React.useState("");
  const [unlockStatus, setUnlockStatus] = React.useState<ActionStatus>("idle");
  const [actionError, setActionError] = React.useState("");

  const matrixRef = React.useRef<HTMLDivElement>(null);
  const reticleRef = React.useRef<HTMLSpanElement>(null);
  const cellRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const springsRef = React.useRef<{ x: Spring; y: Spring; w: Spring; h: Spring; placed: boolean } | null>(null);

  const safeIndex = Math.min(Math.max(0, selectedIndex), Math.max(0, pages.length - 1));
  const inspected = pages[safeIndex] ?? null;

  const counts = React.useMemo(() => {
    const map: Record<KindKey, number> = { visual: 0, "text-only": 0, ocr: 0, unreadable: 0 };
    for (const p of pages) if (p.status !== "pending") map[p.status]++;
    return map;
  }, [pages]);

  const summary = React.useMemo(() => summarize(pages), [pages]);

  // Split pages into clean numbered rows of 32 (on narrow phones cells auto-wrap cleanly inside a single flow)
  const rows = React.useMemo(() => {
    const out: { startPage: number; items: { page: FileIntakePage; index: number }[] }[] = [];
    for (let i = 0; i < pages.length; i += ROW_SIZE) {
      out.push({
        startPage: pages[i].page,
        items: pages.slice(i, i + ROW_SIZE).map((page, j) => ({ page, index: i + j })),
      });
    }
    return out;
  }, [pages]);

  React.useLayoutEffect(() => {
    const reticle = reticleRef.current;
    if (!reticle) return;
    const paint = () => {
      const s = springsRef.current;
      if (!s || !reticleRef.current) return;
      reticleRef.current.style.transform = `translate3d(${s.x.get()}px, ${s.y.get()}px, 0)`;
      reticleRef.current.style.width = `${s.w.get()}px`;
      reticleRef.current.style.height = `${s.h.get()}px`;
    };
    const s = {
      x: createSpring(0, RETICLE_SPRING, paint, 0.2),
      y: createSpring(0, RETICLE_SPRING, paint, 0.2),
      w: createSpring(12, RETICLE_SPRING, paint, 0.2),
      h: createSpring(14, RETICLE_SPRING, paint, 0.2),
      placed: false,
    };
    springsRef.current = s;
    return () => {
      s.x.stop();
      s.y.stop();
      s.w.stop();
      s.h.stop();
      springsRef.current = null;
    };
  }, []);

  const aimReticle = React.useCallback(
    (index: number, instant = false) => {
      const cell = cellRefs.current[index];
      const matrix = matrixRef.current;
      const reticle = reticleRef.current;
      const s = springsRef.current;
      if (!cell || !matrix || !reticle || !s) return;
      const mRect = matrix.getBoundingClientRect();
      const cRect = cell.getBoundingClientRect();
      const x = cRect.left - mRect.left - 2;
      const y = cRect.top - mRect.top - 2;
      const w = cRect.width + 4;
      const h = cRect.height + 4;
      reticle.style.opacity = "1";
      if (instant || reduced || !s.placed) {
        s.placed = true;
        s.x.jump(x);
        s.y.jump(y);
        s.w.jump(w);
        s.h.jump(h);
      } else {
        s.x.set(x);
        s.y.set(y);
        s.w.set(w);
        s.h.set(h);
      }
    },
    [reduced],
  );

  React.useLayoutEffect(() => {
    if (locked || !pages.length) return;
    aimReticle(safeIndex);
  }, [safeIndex, locked, pages.length, aimReticle]);

  React.useEffect(() => {
    const matrix = matrixRef.current;
    if (!matrix) return;
    const ro = new ResizeObserver(() => {
      if (!locked && pages.length) aimReticle(safeIndex, true);
    });
    ro.observe(matrix);
    return () => ro.disconnect();
  }, [safeIndex, locked, pages.length, aimReticle]);

  function onCellKeyDown(event: React.KeyboardEvent, index: number) {
    if (!pages.length) return;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = Math.min(pages.length - 1, index + 1);
    else if (event.key === "ArrowLeft") next = Math.max(0, index - 1);
    else if (event.key === "ArrowDown") next = Math.min(pages.length - 1, index + ROW_SIZE);
    else if (event.key === "ArrowUp") next = Math.max(0, index - ROW_SIZE);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = pages.length - 1;
    if (next == null) return;
    event.preventDefault();
    setSelectedIndex(next);
    cellRefs.current[next]?.focus();
  }

  async function handleRetry(pageNum: number) {
    if (!onRetryPage || retryStatus[pageNum] === "pending") return;
    setActionError("");
    setRetryStatus((prev) => ({ ...prev, [pageNum]: "pending" }));
    try {
      await onRetryPage(pageNum);
      setRetryStatus((prev) => ({ ...prev, [pageNum]: "success" }));
    } catch (err) {
      setActionError(err instanceof Error && err.message ? err.message : `Could not re-read page ${pageNum}.`);
      setRetryStatus((prev) => ({ ...prev, [pageNum]: "error" }));
    }
  }

  async function handleSplit() {
    if (!onSplit || summary.firstTextOnly == null || splitStatus === "pending") return;
    setActionError("");
    setSplitStatus("pending");
    try {
      await onSplit(summary.firstTextOnly);
      setSplitStatus("success");
    } catch (err) {
      setActionError(err instanceof Error && err.message ? err.message : "Could not split file.");
      setSplitStatus("error");
    }
  }

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!onUnlock || !password.trim() || unlockStatus === "pending") return;
    setActionError("");
    setUnlockStatus("pending");
    try {
      await onUnlock(password);
      setPassword("");
      setUnlockStatus("success");
    } catch (err) {
      setActionError(err instanceof Error && err.message ? err.message : "Incorrect password. Nothing was read.");
      setUnlockStatus("error");
    }
  }

  const isStreaming = !locked && readingPage != null && summary.pendingCount > 0;
  const showSplitBar = !locked && summary.pendingCount === 0 && summary.firstTextOnly != null && Boolean(onSplit);
  const inspectedMeta = inspected && inspected.status !== "pending" ? KINDS.find((k) => k.key === inspected.status) : null;

  return (
    <div className={`w-full max-w-[580px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,580px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[24rem]:p-6">
          {/* File identity + quiet status pill */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {locked ? (
                <Lock aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              ) : (
                <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              )}
              <div className="min-w-0">
                <div className="truncate text-[14px] font-medium text-foreground">{fileName}</div>
                <div className="text-xs text-muted-foreground">
                  {fileSize ? `${fileSize} · ` : ""}{pages.length} pages
                </div>
              </div>
            </div>

            <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-muted px-2.5 text-[11.5px] font-medium text-foreground">
              {isStreaming ? (
                <span className="size-1.5 rounded-full bg-primary [animation:ui-breathe_1.2s_ease-in-out_infinite] motion-reduce:animate-none" aria-hidden="true" />
              ) : null}
              <TextMorph>{locked ? "Locked" : isStreaming ? "Reading" : "Ingested"}</TextMorph>
            </span>
          </div>

          {/* Big honest headline */}
          <div className="mt-5">
            {locked ? (
              <>
                <div className="text-[20px] font-medium tracking-[-0.02em] text-foreground">Nothing read yet</div>
                <p className="mt-0.5 text-xs text-muted-foreground">This PDF is password-protected. Unlock it to parse pages.</p>
              </>
            ) : isStreaming ? (
              <>
                <div className="flex items-baseline gap-1.5 text-[22px] font-medium leading-tight tracking-[-0.02em] text-foreground tabular-nums">
                  <span>Page</span>
                  <NumberRoll value={readingPage!} direction="up" duration={240} />
                  <span className="text-muted-foreground/80">of {pages.length}</span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">Reading text, tables and embedded figures…</p>
              </>
            ) : (
              <>
                <div className="flex items-baseline gap-1.5 text-[22px] font-medium leading-tight tracking-[-0.02em] text-foreground tabular-nums">
                  <span>Read</span>
                  <NumberRoll value={summary.readCount} duration={360} />
                  <span className="text-muted-foreground/80">of {pages.length} pages</span>
                </div>
                {summary.detail ? <p className="mt-0.5 text-xs text-muted-foreground">{summary.detail}</p> : null}
              </>
            )}
          </div>

          {/* Locked PDF inline unlock */}
          {locked ? (
            <div className="mt-5 space-y-4">
              <div
                aria-hidden="true"
                className="flex h-24 items-center justify-center rounded-[14px] [background:repeating-linear-gradient(-45deg,color-mix(in_oklab,var(--foreground)_5%,transparent)_0_2px,transparent_2px_7px)]"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs text-muted-foreground">
                  <Lock className="size-3.5" />
                  Encrypted · {pages.length} pages
                </span>
              </div>
              <form onSubmit={handleUnlock} className="flex flex-col gap-2.5 @[22rem]:flex-row @[22rem]:items-center">
                <label htmlFor="file-intake-pw" className="sr-only">Document password</label>
                <input
                  id="file-intake-pw"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (unlockStatus === "error") setUnlockStatus("idle");
                  }}
                  placeholder="Enter password to unlock pages"
                  className={`h-9 min-w-0 rounded-[10px] border border-border bg-background px-3 text-base @[22rem]:flex-1 @[22rem]:text-[13px] text-foreground placeholder:text-muted-foreground ${INTERACTION_FOCUS}`}
                />
                <StatusButton
                  type="submit"
                  size="sm"
                  variant="primary"
                  status={unlockStatus}
                  disabled={!password.trim()}
                  icon={<Unlock aria-hidden="true" className="size-3.5" />}
                  labels={{ idle: "Unlock", pending: "Unlocking", success: "Unlocked", error: "Try again" }}
                  className="h-9 w-fit shrink-0 px-3.5"
                />
              </form>
            </div>
          ) : (
            <>
              {/* Instrument-grade row-indexed micro-cell matrix */}
              <div className="mt-5">
                <div
                  ref={matrixRef}
                  role="grid"
                  aria-label={`Page map for ${fileName}`}
                  className="relative space-y-[4px]"
                >
                  <span
                    ref={reticleRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-0 z-10 rounded-[4px] opacity-0 shadow-[0_0_0_1.5px_var(--foreground)] transition-opacity duration-150 motion-reduce:transition-none"
                  />
                  {rows.map((row) => (
                    <div key={row.startPage} className="flex items-center gap-2.5" role="row">
                      <span aria-hidden="true" className="w-6 shrink-0 text-right font-mono text-[10px] text-muted-foreground/70 tabular-nums">
                        {row.startPage}
                      </span>
                      <div className="grid min-w-0 flex-1 grid-cols-16 gap-[3px] @[26rem]:grid-cols-[repeat(32,minmax(0,1fr))]">
                        {row.items.map(({ page: p, index: i }) => {
                          const isReading = readingPage === p.page;
                          const dimmed = filter !== null && p.status !== filter;
                          const isSelected = i === safeIndex;
                          return (
                            <button
                              key={p.page}
                              ref={(el) => {
                                cellRefs.current[i] = el;
                              }}
                              type="button"
                              role="gridcell"
                              tabIndex={isSelected ? 0 : -1}
                              aria-selected={isSelected}
                              aria-label={`Page ${p.page}, ${p.status.replace("-", " ")}`}
                              onClick={() => setSelectedIndex(i)}
                              onMouseEnter={() => {
                                if (i !== safeIndex) setSelectedIndex(i);
                              }}
                              onFocus={() => {
                                if (i !== safeIndex) setSelectedIndex(i);
                              }}
                              onKeyDown={(e) => onCellKeyDown(e, i)}
                              className={`relative flex aspect-[4/5] w-full cursor-pointer items-center justify-center rounded-[2.5px] transition-opacity duration-150 focus-visible:outline-none motion-reduce:transition-none ${cellAppearance(p.status, isReading)} ${dimmed ? "opacity-15" : "opacity-100"}`}
                            >
                              {p.status === "ocr" ? (
                                <span aria-hidden="true" className="size-[3px] rounded-full bg-foreground/75" />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Borderless legend filter row */}
                <div className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-1.5" role="group" aria-label="Filter pages by read mode">
                  {KINDS.map((k) => {
                    const count = counts[k.key];
                    if (count === 0 && filter !== k.key) return null;
                    const active = filter === k.key;
                    return (
                      <button
                        key={k.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFilter(active ? null : k.key)}
                        className={`inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-full px-1.5 text-xs transition-colors ${active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground"} ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                      >
                        <span className={`relative flex size-2.5 shrink-0 items-center justify-center rounded-[2.5px] ${SWATCH[k.key]}`} aria-hidden="true">
                          {k.key === "ocr" ? <span className="size-[3px] rounded-full bg-foreground/75" /> : null}
                        </span>
                        <span>{k.short}</span>
                        <NumberRoll value={count} duration={280} className="font-medium text-foreground" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Single quiet tonal inspector band — no harsh dividers */}
              {inspected ? (
                <div className="mt-4 flex flex-col gap-2.5 rounded-[14px] bg-muted/45 px-3.5 py-3 @[24rem]:flex-row @[24rem]:items-center @[24rem]:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 text-xs">
                      <span className="font-medium text-foreground">
                        Page <NumberRoll value={inspected.page} duration={220} />
                      </span>
                      <TextMorph className={inspected.status === "unreadable" ? "font-medium text-red-600 dark:text-red-400" : "text-muted-foreground"}>
                        {inspectedMeta ? inspectedMeta.label : "Queued"}
                      </TextMorph>
                      {inspected.tokens != null ? (
                        <span className="text-[11.5px] text-muted-foreground/80 tabular-nums">
                          · <NumberRoll value={inspected.tokens} duration={240} /> tokens
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 [overflow-wrap:anywhere] text-xs leading-4.5 text-muted-foreground">
                      {inspected.note ?? (inspectedMeta ? inspectedMeta.defaultNote : "Waiting to be parsed.")}
                    </p>
                  </div>

                  {inspected.status === "unreadable" && onRetryPage ? (
                    <StatusButton
                      size="sm"
                      variant="outline"
                      status={retryStatus[inspected.page] ?? "idle"}
                      onClick={() => handleRetry(inspected.page)}
                      icon={<RefreshCw aria-hidden="true" className="size-3" />}
                      labels={{ idle: "Retry page", pending: "Retrying", success: "Recovered", error: "Try again" }}
                      className="w-fit shrink-0"
                    />
                  ) : null}
                </div>
              ) : null}

              {/* Quiet inline split recommendation when charts were skipped past limit */}
              <div
                className={`grid grid-cols-1 transition-[grid-template-rows,opacity] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${showSplitBar ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0"}`}
                aria-hidden={!showSplitBar}
              >
                <div className="min-h-0 min-w-0 overflow-clip">
                  <div className="mt-4 flex flex-col gap-2.5 @[25rem]:flex-row @[25rem]:items-center @[25rem]:justify-between">
                    <span className="text-xs leading-4.5 text-muted-foreground">
                      Split from page <span className="font-medium text-foreground">{summary.firstTextOnly}</span> to read the remaining charts visually.
                    </span>
                    <StatusButton
                      size="sm"
                      variant="outline"
                      status={splitStatus}
                      onClick={handleSplit}
                      icon={<Scissors aria-hidden="true" className="size-3" />}
                      labels={{ idle: "Split file", pending: "Splitting", success: "Split queued", error: "Try again" }}
                      className="w-fit shrink-0"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Inline errors */}
          <div
            role="alert"
            className={`grid grid-cols-1 transition-[grid-template-rows] duration-300 motion-reduce:transition-none ${actionError ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
          >
            <div className="min-h-0 min-w-0 overflow-clip">
              {actionError ? <p className="pt-3 text-xs text-red-600 dark:text-red-400">{actionError}</p> : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
