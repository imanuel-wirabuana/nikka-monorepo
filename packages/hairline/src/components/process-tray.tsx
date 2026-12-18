// Hairline UI · process-tray · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { ArrowUpRight, Check, Copy, Play, RotateCw, Square } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import { useProcessOscilloscope, type ProcessRunStatus } from "./use-process-oscilloscope";
import { INTERACTION_FOCUS, INTERACTION_PRESS, interactionIcon, useInteractionReducedMotion } from "./ui-interaction-motion";

export type { ProcessRunStatus } from "./use-process-oscilloscope";

/* ─────────────────────────────────────────────────────────
 * PROCESS TRAY: live background dock & hairline oscilloscope
 *
 *   hierarchy  big rolling running count + clickable port bar
 *              over borderless process rows — zero divider lines,
 *              zero neon green "All running" badges, zero boxes
 *   signature  each row carries a DPR-crisp 60fps <canvas>
 *              hairline activity oscilloscope powered by one
 *              visibility-aware rAF loop with zero React thrash
 *   orphans    ended-session processes sit in one soft borderless
 *              tonal plate with a clean Stop all cascade that
 *              folds closed once cleared
 * ───────────────────────────────────────────────────────── */

export interface BackgroundProcess {
  id: string;
  name: string;
  command: string;
  status: ProcessRunStatus;
  /** Listening port number, if any (e.g. 3000). */
  port?: number;
  /** Optional clickable URL for HTTP services. */
  url?: string;
  /** Latest single-line stdout/stderr message. */
  lastLine: string;
  /** Recent log tail shown when the user expands the row. */
  logs?: readonly string[];
  /** Output lines per minute driving the live oscilloscope density. */
  ratePerMin?: number;
  /** Formatted uptime (e.g. "41:14" or "2:40:02"). */
  uptime?: string;
  pid?: number;
  memoryMb?: number;
  exitCode?: number;
  /** If started by a session that already ended, name that session here. */
  orphanSession?: string;
  /** How long ago the orphan session ended (e.g. "2h ago"). */
  orphanEndedAgo?: string;
}

export interface ProcessTrayProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  workspace?: string;
  processes: readonly BackgroundProcess[];
  onRestart?: (id: string) => void | Promise<unknown>;
  onStop?: (id: string) => void | Promise<unknown>;
  onStart?: (id: string) => void | Promise<unknown>;
  onStopOrphans?: (ids: readonly string[]) => void | Promise<unknown>;
  onOpenPort?: (process: BackgroundProcess) => void;
}

function ProcessScopeCanvas({ id, status, ratePerMin }: { id: string; status: ProcessRunStatus; ratePerMin: number }) {
  const canvasRef = useProcessOscilloscope(id, status, ratePerMin);
  const tone =
    status === "crashed"
      ? "text-destructive"
      : status === "restarting"
        ? "text-primary"
        : status === "running"
          ? "text-foreground"
          : "text-muted-foreground";
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`h-5 w-[72px] shrink-0 ${tone}`}
    />
  );
}

function StatusDot({ status }: { status: ProcessRunStatus }) {
  if (status === "restarting") {
    return (
      <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center">
        <span className="size-2.5 rounded-full border-[1.5px] border-border border-t-primary animate-spin motion-reduce:animate-none" />
      </span>
    );
  }
  if (status === "crashed") {
    return (
      <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center">
        <span className="size-2 rounded-full bg-destructive" />
      </span>
    );
  }
  if (status === "stopped") {
    return (
      <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center">
        <span className="size-2 rounded-full border border-muted-foreground/55" />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center">
      <span className="size-1.5 rounded-full bg-foreground [animation:ui-breathe_2.2s_ease-in-out_infinite] motion-reduce:animate-none" />
    </span>
  );
}

interface RowProps {
  proc: BackgroundProcess;
  expanded: boolean;
  highlighted: boolean;
  busy: boolean;
  copiedId: string | null;
  reduced: boolean;
  onToggleExpand: (id: string) => void;
  onRestart?: (id: string) => void;
  onStop?: (id: string) => void;
  onStart?: (id: string) => void;
  onPortClick: (proc: BackgroundProcess) => void;
  onCopyLogs: (proc: BackgroundProcess) => void;
  nested?: boolean;
}

function ProcessRow({
  proc,
  expanded,
  highlighted,
  busy,
  copiedId,
  reduced,
  onToggleExpand,
  onRestart,
  onStop,
  onStart,
  onPortClick,
  onCopyLogs,
  nested = false,
}: RowProps) {
  const isAlive = proc.status === "running" || proc.status === "restarting";
  const isCopied = copiedId === `logs:${proc.id}`;
  const hasLogs = Boolean(proc.logs && proc.logs.length > 0);
  const rate = proc.ratePerMin ?? 0;

  return (
    <div
      className={`rounded-[13px] px-2.5 py-2.5 transition-colors duration-200 @[24rem]:px-3 ${
        highlighted
          ? "bg-accent"
          : expanded
            ? nested
              ? "bg-card/75"
              : "bg-muted/40"
            : nested
              ? "hover:bg-card/55"
              : "hover:bg-muted/35"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => onToggleExpand(proc.id)}
            className={`flex min-w-0 cursor-pointer items-center gap-2 text-left rounded-[6px] ${INTERACTION_FOCUS}`}
          >
            <StatusDot status={proc.status} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span
                  className={`truncate text-[13.5px] font-medium ${
                    proc.status === "stopped" ? "text-muted-foreground" : "text-foreground"
                  }`}
                >
                  {proc.name}
                </span>
                {proc.status === "crashed" && proc.exitCode !== undefined ? (
                  <span className="font-mono text-[10.5px] font-medium text-destructive">exit {proc.exitCode}</span>
                ) : null}
                {proc.status === "stopped" ? (
                  <span className="text-[11px] text-muted-foreground/80">Stopped</span>
                ) : null}
              </div>
              <div className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground/80">{proc.command}</div>
            </div>
          </button>

          {proc.port !== undefined && isAlive ? (
            <button
              type="button"
              onClick={() => onPortClick(proc)}
              title={proc.url ? `Open ${proc.name} (${proc.url})` : `Copy localhost:${proc.port}`}
              className={`mt-0.5 inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-[5px] bg-muted/80 px-1.5 py-0.5 font-mono text-[10.5px] text-foreground/85 transition-colors hover:bg-accent hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
            >
              :{proc.port}
              {proc.url ? <ArrowUpRight aria-hidden="true" className="size-2.5 opacity-70" /> : null}
            </button>
          ) : null}
        </div>

        {/* Oscilloscope + rate + tactile controls */}
        <div className="flex shrink-0 items-center gap-2 @[26rem]:gap-3">
          <div className="hidden items-center gap-2.5 @[22rem]:flex">
            <ProcessScopeCanvas id={proc.id} status={proc.status} ratePerMin={isAlive ? rate : 0} />
            <div className="hidden w-[58px] text-right tabular-nums @[30rem]:block">
              <div className="text-[11px] text-foreground/85">
                {proc.status === "running" ? `${rate}/min` : proc.status === "restarting" ? "booting" : "—"}
              </div>
              {proc.uptime && isAlive ? (
                <div className="text-[10.5px] text-muted-foreground/75">{proc.uptime}</div>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-1">
            {onRestart ? (
              <button
                type="button"
                aria-label={`Restart ${proc.name}`}
                title={`Restart ${proc.name}`}
                disabled={busy || proc.status === "restarting"}
                onClick={() => onRestart(proc.id)}
                className={`grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-default disabled:opacity-45 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <RotateCw
                  aria-hidden="true"
                  className={`size-3.5 ${proc.status === "restarting" ? "animate-spin motion-reduce:animate-none" : ""}`}
                />
              </button>
            ) : null}
            {isAlive ? (
              onStop ? (
                <button
                  type="button"
                  aria-label={`Stop ${proc.name}`}
                  title={`Stop ${proc.name}`}
                  disabled={busy}
                  onClick={() => onStop(proc.id)}
                  className={`grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-default disabled:opacity-45 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                >
                  <Square aria-hidden="true" className="size-3 fill-current" />
                </button>
              ) : null
            ) : onStart ? (
              <button
                type="button"
                aria-label={`Start ${proc.name}`}
                title={`Start ${proc.name}`}
                disabled={busy}
                onClick={() => onStart(proc.id)}
                className={`grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-default disabled:opacity-45 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <Play aria-hidden="true" className="size-3 fill-current" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Single-line stdout whisper — no heavy box */}
      <div className="mt-1 pl-[22px]">
        <div
          className={`truncate font-mono text-[11.5px] ${
            proc.status === "crashed"
              ? "text-destructive"
              : proc.status === "stopped"
                ? "text-muted-foreground/60"
                : "text-muted-foreground"
          }`}
        >
          {proc.lastLine}
        </div>
      </div>

      {/* Expandable inline log tail */}
      <div
        className="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
        style={{ gridTemplateRows: expanded ? "1fr" : "0fr", opacity: expanded ? 1 : 0 }}
      >
        <div className={`min-h-0 min-w-0 overflow-clip ${expanded ? "" : "pointer-events-none"}`}>
          <div className="mt-2.5 pl-[22px]">
            <div className={`rounded-[11px] px-3 py-2.5 ${nested ? "bg-muted/60" : "bg-muted/45"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span className="tabular-nums">
                  {[
                    proc.pid ? `PID ${proc.pid}` : null,
                    proc.memoryMb ? `${proc.memoryMb} MB` : null,
                    proc.uptime && isAlive ? `up ${proc.uptime}` : null,
                    proc.status === "running" ? `${rate} lines/min` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || proc.command}
                </span>
                {hasLogs ? (
                  <button
                    type="button"
                    onClick={() => onCopyLogs(proc)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-card hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    <span className="relative flex size-3 items-center justify-center">
                      <Copy aria-hidden="true" className="absolute size-3" style={interactionIcon(!isCopied, reduced)} />
                      <Check aria-hidden="true" className="absolute size-3" style={interactionIcon(isCopied, reduced)} />
                    </span>
                    <TextMorph>{isCopied ? "Copied" : "Copy tail"}</TextMorph>
                  </button>
                ) : null}
              </div>
              {hasLogs ? (
                <div role="log" aria-label={`${proc.name} output`} className="mt-2 space-y-0.5 font-mono text-[11px] leading-relaxed">
                  {proc.logs!.map((line, idx) => {
                    const isErr = /error|err|eaddrinuse|exit [1-9]|failed|exception/i.test(line);
                    return (
                      <div
                        key={idx}
                        className={`truncate ${isErr ? "text-destructive" : "text-foreground/80"}`}
                        title={line}
                      >
                        {line}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-1.5 font-mono text-[11px] text-muted-foreground/80">{proc.lastLine}</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProcessTray({
  workspace,
  processes,
  onRestart,
  onStop,
  onStart,
  onStopOrphans,
  onOpenPort,
  className = "",
  ...rest
}: ProcessTrayProps) {
  const reduced = useInteractionReducedMotion();
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [highlightedId, setHighlightedId] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [stoppingOrphans, setStoppingOrphans] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const highlightTimerRef = React.useRef<number>(0);
  const copyTimerRef = React.useRef<number>(0);

  React.useEffect(() => {
    return () => {
      window.clearTimeout(highlightTimerRef.current);
      window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const currentSession = processes.filter((p) => !p.orphanSession);
  const orphanProcs = processes.filter((p) => Boolean(p.orphanSession));
  const runningOrphans = orphanProcs.filter((p) => p.status === "running" || p.status === "restarting");
  const runningCount = processes.filter((p) => p.status === "running" || p.status === "restarting").length;
  const crashedCount = processes.filter((p) => p.status === "crashed").length;
  const openPorts = processes.filter((p) => p.port !== undefined && (p.status === "running" || p.status === "restarting"));

  const firstOrphan = orphanProcs[0];
  const showOrphanPlate = runningOrphans.length > 0 || orphanProcs.some((p) => p.status === "crashed");

  function flashHighlight(id: string) {
    setHighlightedId(id);
    window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => setHighlightedId(null), 900);
  }

  function flashCopied(key: string) {
    setCopiedId(key);
    window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1600);
  }

  function handlePortClick(proc: BackgroundProcess) {
    flashHighlight(proc.id);
    if (onOpenPort) {
      onOpenPort(proc);
      return;
    }
    if (proc.url) {
      window.open(proc.url, "_blank", "noopener,noreferrer");
      return;
    }
    if (proc.port !== undefined && navigator.clipboard) {
      navigator.clipboard.writeText(`localhost:${proc.port}`).catch(() => {});
      flashCopied(`port:${proc.id}`);
    }
  }

  function handleCopyLogs(proc: BackgroundProcess) {
    if (!proc.logs || !navigator.clipboard) return;
    navigator.clipboard.writeText(proc.logs.join("\n")).catch(() => {});
    flashCopied(`logs:${proc.id}`);
  }

  async function runRowAction(id: string, fn?: (id: string) => void | Promise<unknown>) {
    if (!fn) return;
    setBusyId(id);
    try {
      await fn(id);
    } finally {
      setBusyId(null);
    }
  }

  async function handleStopAllOrphans() {
    if (!onStopOrphans || runningOrphans.length === 0) return;
    setStoppingOrphans(true);
    try {
      await onStopOrphans(runningOrphans.map((p) => p.id));
    } finally {
      setStoppingOrphans(false);
    }
  }

  return (
    <div className={`w-full max-w-[600px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,600px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open hero header — zero neon green pill */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {workspace ? <div className="truncate font-mono text-[11.5px] text-muted-foreground">{workspace}</div> : null}
              <div className="mt-1 flex items-baseline gap-2">
                <NumberRoll
                  value={runningCount}
                  duration={380}
                  className="text-[28px] font-medium leading-none tracking-[-0.03em] text-foreground"
                />
                <span className="text-sm text-muted-foreground">
                  <TextMorph>{runningCount === 0 ? "all stopped" : "running"}</TextMorph>
                </span>
              </div>
            </div>

            {crashedCount > 0 ? (
              <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-muted px-2.5 text-[11.5px] font-medium text-destructive">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-destructive" />
                <NumberRoll value={crashedCount} duration={260} /> crashed
              </span>
            ) : (
              <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-muted/65 px-2.5 text-[11.5px] text-muted-foreground">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${runningCount > 0 ? "bg-foreground" : "bg-muted-foreground/45"}`}
                />
                <TextMorph>{runningCount > 0 ? `${openPorts.length} ports live` : "Idle"}</TextMorph>
              </span>
            )}
          </div>

          {/* Clickable open-port ribbon */}
          {openPorts.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {openPorts.map((proc) => {
                const portCopied = copiedId === `port:${proc.id}`;
                return (
                  <button
                    key={proc.id}
                    type="button"
                    onClick={() => handlePortClick(proc)}
                    title={proc.url ? `Open ${proc.name} (${proc.url})` : `Copy localhost:${proc.port}`}
                    className={`inline-flex h-6 cursor-pointer items-center gap-1 rounded-full bg-muted/55 px-2.5 font-mono text-[11px] text-foreground/85 transition-colors hover:bg-muted hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    <TextMorph>{portCopied ? "Copied" : `:${proc.port}`}</TextMorph>
                    {!portCopied && proc.url ? <ArrowUpRight aria-hidden="true" className="size-3 opacity-60" /> : null}
                  </button>
                );
              })}
              {runningOrphans.length > 0 ? (
                <span className="ml-1 text-xs text-muted-foreground">
                  · <NumberRoll value={runningOrphans.length} duration={280} /> from ended session
                </span>
              ) : null}
            </div>
          ) : null}

          {/* Current session processes */}
          <div className="mt-5">
            {orphanProcs.length > 0 ? (
              <div className="mb-1.5 px-2.5 text-[11.5px] font-medium text-muted-foreground @[24rem]:px-3">This session</div>
            ) : null}
            <div className="space-y-1" role="list" aria-label="Active session processes">
              {currentSession.map((proc) => (
                <div key={proc.id} role="listitem">
                  <ProcessRow
                    proc={proc}
                    expanded={expandedId === proc.id}
                    highlighted={highlightedId === proc.id}
                    busy={busyId === proc.id}
                    copiedId={copiedId}
                    reduced={reduced}
                    onToggleExpand={(id) => setExpandedId((prev) => (prev === id ? null : id))}
                    onRestart={onRestart ? (id) => runRowAction(id, onRestart) : undefined}
                    onStop={onStop ? (id) => runRowAction(id, onStop) : undefined}
                    onStart={onStart ? (id) => runRowAction(id, onStart) : undefined}
                    onPortClick={handlePortClick}
                    onCopyLogs={handleCopyLogs}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Borderless ended-session plate (folds shut cleanly when all orphans stop) */}
          <div
            className="grid transition-[grid-template-rows,opacity,margin] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
            style={{
              gridTemplateRows: showOrphanPlate ? "1fr" : "0fr",
              opacity: showOrphanPlate ? 1 : 0,
              marginTop: showOrphanPlate ? 20 : 0,
            }}
          >
            <div className={`min-h-0 min-w-0 overflow-clip ${showOrphanPlate ? "" : "pointer-events-none"}`}>
              {firstOrphan ? (
                <div className="rounded-[15px] bg-muted/40 p-2.5 @[24rem]:p-3">
                  <div className="mb-2 flex items-center justify-between gap-3 px-2 @[24rem]:px-2.5">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-foreground">
                        Ended session{firstOrphan.orphanEndedAgo ? ` · ${firstOrphan.orphanEndedAgo}` : ""}
                      </div>
                      <div className="truncate text-[11.5px] text-muted-foreground">
                        {firstOrphan.orphanSession} · <NumberRoll value={runningOrphans.length} duration={260} /> still alive
                      </div>
                    </div>
                    {onStopOrphans && runningOrphans.length > 0 ? (
                      <button
                        type="button"
                        disabled={stoppingOrphans}
                        onClick={handleStopAllOrphans}
                        className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-55 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                      >
                        <TextMorph>{stoppingOrphans ? "Stopping" : `Stop all ${runningOrphans.length}`}</TextMorph>
                      </button>
                    ) : null}
                  </div>
                  <div className="space-y-1" role="list" aria-label="Processes from ended sessions">
                    {orphanProcs.map((proc) => (
                      <div key={proc.id} role="listitem">
                        <ProcessRow
                          proc={proc}
                          expanded={expandedId === proc.id}
                          highlighted={highlightedId === proc.id}
                          busy={busyId === proc.id || stoppingOrphans}
                          copiedId={copiedId}
                          reduced={reduced}
                          nested
                          onToggleExpand={(id) => setExpandedId((prev) => (prev === id ? null : id))}
                          onRestart={onRestart ? (id) => runRowAction(id, onRestart) : undefined}
                          onStop={onStop ? (id) => runRowAction(id, onStop) : undefined}
                          onStart={onStart ? (id) => runRowAction(id, onStart) : undefined}
                          onPortClick={handlePortClick}
                          onCopyLogs={handleCopyLogs}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
