// Hairline UI · sandbox-boot · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Check, ChevronDown, Code2, Lock, LockOpen, RotateCcw, SkipForward, X } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  computeBootMetrics,
  formatBootDuration,
  type SandboxBootStage,
  type SandboxNetworkPolicy,
  type SandboxStageKind,
  type SandboxStageStatus,
} from "./sandbox-boot-utils";
import { INTERACTION_FOCUS, INTERACTION_PRESS, interactionIcon, useInteractionReducedMotion } from "./ui-interaction-motion";

export { computeBootMetrics, formatBootDuration } from "./sandbox-boot-utils";
export type { BootMetrics, SandboxBootStage, SandboxNetworkPolicy, SandboxStageKind, SandboxStageStatus } from "./sandbox-boot-utils";

/* ─────────────────────────────────────────────────────────
 * SANDBOX BOOT: honest warm vs cold cloud-agent chronometer
 *
 *   hierarchy  open chronometer readout with overlaid warm-vs-cold
 *              time-saved bar, continuous 5-stage proportional
 *              hairline ribbon (diagonal hatch for cached skips),
 *              and clean borderless stage rows
 *   signature  mechanical Network cutoff latch: LockOpen morphs
 *              shut into Lock the moment setup completes, sealing
 *              the remaining rail with diagonal hatch and listing
 *              the exact allowed egress domains
 *   failure    setup failures unfold inline with exit code, error
 *              tail, Edit setup script and Retry — zero modals
 * ───────────────────────────────────────────────────────── */

export interface SandboxBootProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Repository and branch label (e.g. "acme/checkout-web · main"). */
  repo: string;
  /** Whether the sandbox booted from a cached snapshot or a cold build. */
  cacheMode?: "warm" | "cold";
  /** Snapshot age caption for warm starts (e.g. "cached 3h ago"). */
  cacheAge?: string;
  /** Elapsed boot time in seconds. */
  elapsedSec: number;
  /** Previous or cold-start baseline in seconds for honest comparison. */
  baselineSec?: number;
  /** Label for the comparison baseline (default "cold boot"). */
  baselineLabel?: string;
  stages: readonly SandboxBootStage[];
  network?: SandboxNetworkPolicy;
  onRetry?: () => void | Promise<unknown>;
  onEditSetup?: () => void;
  onResetCache?: () => void | Promise<unknown>;
}

const TENTHS_FORMAT: Intl.NumberFormatOptions = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
const WHOLE_FORMAT: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };
const LIVE_TAIL = 4;

const HATCH_STYLE: React.CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(-45deg, transparent 0px, transparent 3px, color-mix(in oklab, var(--foreground) 22%, transparent) 3px, color-mix(in oklab, var(--foreground) 22%, transparent) 4.5px)",
};

function StageGlyph({
  kind,
  status,
  networkLocked,
  reduced,
}: {
  kind: SandboxStageKind;
  status: SandboxStageStatus;
  networkLocked: boolean;
  reduced: boolean;
}) {
  if (kind === "network") {
    const sealed = networkLocked || status === "done";
    return (
      <span
        aria-hidden="true"
        className={`relative flex size-4 shrink-0 items-center justify-center ${
          sealed ? "text-foreground" : status === "running" ? "text-primary" : "text-muted-foreground"
        }`}
      >
        <LockOpen className="absolute size-3.5" style={interactionIcon(!sealed, reduced)} />
        <Lock className="absolute size-3.5" style={interactionIcon(sealed, reduced)} />
      </span>
    );
  }
  if (status === "running") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center">
        <span className="size-3.5 rounded-full border-[1.5px] border-border border-t-primary animate-spin motion-reduce:animate-none" />
      </span>
    );
  }
  if (status === "done") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
        <Check className="size-2.5 stroke-[2.75]" />
      </span>
    );
  }
  if (status === "skipped") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-muted-foreground">
        <SkipForward className="size-3.5" />
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
        <X className="size-2.5 stroke-[2.75]" />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center">
      <span className="size-1.5 rounded-full bg-muted-foreground/35" />
    </span>
  );
}

export function SandboxBoot({
  repo,
  cacheMode = "warm",
  cacheAge,
  elapsedSec,
  baselineSec,
  baselineLabel = "cold boot",
  stages,
  network,
  onRetry,
  onEditSetup,
  onResetCache,
  className = "",
  ...rest
}: SandboxBootProps) {
  const reduced = useInteractionReducedMotion();
  const [selectedStageId, setSelectedStageId] = React.useState<string | null>(null);
  const [compactReady, setCompactReady] = React.useState(false);
  const [busyAction, setBusyAction] = React.useState<"retry" | "cache" | null>(null);

  const metrics = React.useMemo(
    () => computeBootMetrics(stages, elapsedSec, baselineSec),
    [stages, elapsedSec, baselineSec],
  );

  // If a boot restarts or fails while collapsed, leave compact view cleanly without an effect
  const isCompact = metrics.isReady && compactReady;

  const autoOpenId = metrics.failedStage?.id ?? (metrics.activeStage?.logs?.length ? metrics.activeStage.id : null);
  // The log follows the live stage, except while the pointer or focus is in the list: a log opening above the row
  // someone is reaching for would carry it away. It catches up when they leave.
  const [heldOpenId, setHeldOpenId] = React.useState<string | null | undefined>(undefined);
  const inside = React.useRef({ pointer: false, focus: false });
  const holdLog = (part: "pointer" | "focus", on: boolean) => {
    inside.current[part] = on;
    const holding = inside.current.pointer || inside.current.focus;
    setHeldOpenId((h) => (holding ? (h === undefined ? autoOpenId : h) : undefined));
  };
  const openStageId = selectedStageId ?? (heldOpenId === undefined ? autoOpenId : heldOpenId);

  const totalWeight = stages.reduce((acc, s) => acc + (s.weight ?? 1), 0) || 1;
  const networkLocked = Boolean(network?.locked);

  async function handleRetry() {
    if (!onRetry) return;
    setBusyAction("retry");
    try {
      await onRetry();
    } finally {
      setBusyAction(null);
    }
  }

  async function handleResetCache() {
    if (!onResetCache) return;
    setBusyAction("cache");
    try {
      await onResetCache();
    } finally {
      setBusyAction(null);
    }
  }

  const phaseLabel = metrics.isFailed
    ? "Setup failed"
    : metrics.isReady
      ? "Ready"
      : metrics.activeStage
        ? metrics.activeStage.label
        : "Booting";

  return (
    <div className={`w-full max-w-[580px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,580px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open chronometer header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                <span className="truncate font-mono text-[11.5px]">{repo}</span>
                <span aria-hidden="true">·</span>
                <span>{cacheMode === "warm" ? (cacheAge ? `Warm · ${cacheAge}` : "Warm start") : "Cold start"}</span>
                {cacheMode === "warm" && onResetCache ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={handleResetCache}
                    className={`cursor-pointer text-[11.5px] text-foreground/75 underline decoration-border underline-offset-4 transition-colors hover:text-foreground disabled:cursor-default disabled:opacity-50 ${INTERACTION_FOCUS}`}
                  >
                    <TextMorph>{busyAction === "cache" ? "Resetting" : "Reset cache"}</TextMorph>
                  </button>
                ) : null}
              </div>

              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <div className="flex items-baseline gap-1 text-[28px] font-medium leading-none tracking-[-0.03em] text-foreground">
                  {elapsedSec < 60 ? (
                    <>
                      <NumberRoll
                        value={elapsedSec}
                        duration={360}
                        format={elapsedSec < 10 ? TENTHS_FORMAT : WHOLE_FORMAT}
                      />
                      <span className="text-[15px] font-normal text-muted-foreground">s</span>
                    </>
                  ) : (
                    <span>{formatBootDuration(elapsedSec)}</span>
                  )}
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                    metrics.isFailed ? "text-destructive" : "text-muted-foreground"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${
                      metrics.isFailed
                        ? "bg-destructive"
                        : metrics.isReady
                          ? "bg-foreground"
                          : "bg-primary [animation:ui-breathe_1.2s_ease-in-out_infinite] motion-reduce:animate-none"
                    }`}
                  />
                  <TextMorph>{phaseLabel}</TextMorph>
                </span>
              </div>
            </div>

            {metrics.isReady ? (
              <button
                type="button"
                aria-expanded={!isCompact}
                onClick={() => setCompactReady((prev) => !prev)}
                className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-muted/65 px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <TextMorph>{isCompact ? "Show steps" : "Collapse"}</TextMorph>
                <ChevronDown
                  aria-hidden="true"
                  className={`size-3 transition-transform duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                    isCompact ? "" : "rotate-180"
                  }`}
                />
              </button>
            ) : (
              <span className="shrink-0 pt-1 text-xs tabular-nums text-muted-foreground">
                <NumberRoll value={Math.min(metrics.completedCount + (metrics.activeStage ? 1 : 0), metrics.totalCount)} duration={260} />
                /{metrics.totalCount}
              </span>
            )}
          </div>

          {/* Overlaid warm-vs-cold proportional time-saved comparison bar */}
          {baselineSec && baselineSec > 0 ? (
            <div className="mt-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-[11.5px]">
                <span className="text-muted-foreground">
                  {metrics.isFailed ? (
                    <span>Stopped at {formatBootDuration(elapsedSec)}</span>
                  ) : metrics.savedSec > 0 ? (
                    <>
                      <span className="font-medium text-foreground">{formatBootDuration(metrics.savedSec)} faster</span>
                      <span className="ml-1.5 tabular-nums text-muted-foreground/80">−{metrics.savedPct}%</span>
                    </>
                  ) : (
                    <span>Running past {baselineLabel}</span>
                  )}
                </span>
                <span className="tabular-nums text-muted-foreground/80">
                  vs {formatBootDuration(baselineSec)} {baselineLabel}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="relative mt-1.5 h-[5px] w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className={`h-full rounded-full transition-[width,background-color] duration-450 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                    metrics.isFailed ? "bg-destructive" : metrics.isReady ? "bg-foreground" : "bg-primary"
                  }`}
                  style={{ width: `${metrics.actualBarPct}%` }}
                />
                {metrics.baselineMarkerPct !== null ? (
                  <span
                    className="absolute top-0 bottom-0 w-[1.5px] bg-card"
                    style={{ left: `${metrics.baselineMarkerPct}%` }}
                  />
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Continuous proportional 5-stage hairline ribbon */}
          <div
            role="group"
            aria-label="Sandbox boot stages"
            className="mt-4 flex h-[6px] w-full gap-[3px]"
          >
            {stages.map((stage) => {
              const sharePct = ((stage.weight ?? 1) / totalWeight) * 100;
              const isSelected = openStageId === stage.id && !isCompact;
              return (
                <button
                  key={stage.id}
                  type="button"
                  title={`${stage.label}: ${stage.status}`}
                  aria-label={`${stage.label}, ${stage.status}`}
                  onClick={() => {
                    if (isCompact) setCompactReady(false);
                    setSelectedStageId((prev) => (prev === stage.id ? null : stage.id));
                  }}
                  style={{
                    width: `${sharePct}%`,
                    ...(stage.status === "skipped" ? HATCH_STYLE : undefined),
                  }}
                  className={`h-full cursor-pointer rounded-full transition-[background-color,opacity,transform] duration-300 ${
                    stage.status === "done"
                      ? "bg-foreground"
                      : stage.status === "running"
                        ? "bg-primary [animation:ui-breathe_1.1s_ease-in-out_infinite] motion-reduce:animate-none"
                        : stage.status === "failed"
                          ? "bg-destructive"
                          : stage.status === "skipped"
                            ? "bg-muted/70"
                            : "bg-muted"
                  } ${isSelected ? "scale-y-125" : "hover:opacity-80"} ${INTERACTION_FOCUS}`}
                />
              );
            })}
          </div>

          {/* Collapsible stage list */}
          <div
            className="grid transition-[grid-template-rows,opacity,margin] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
            style={{
              gridTemplateRows: isCompact ? "0fr" : "1fr",
              opacity: isCompact ? 0 : 1,
              marginTop: isCompact ? 0 : 18,
            }}
          >
            <div className={`min-h-0 min-w-0 overflow-clip ${isCompact ? "pointer-events-none" : ""}`}>
              <div
                className="space-y-1"
                role="list"
                aria-label="Boot step details"
                onPointerEnter={(e) => e.pointerType === "mouse" && holdLog("pointer", true)}
                onPointerLeave={() => holdLog("pointer", false)}
                onFocus={() => holdLog("focus", true)}
                onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && holdLog("focus", false)}
              >
                {stages.map((stage) => {
                  const hasLogPanel =
                    stage.kind !== "network" &&
                    ((stage.logs && stage.logs.length > 0) || stage.status === "failed");
                  const isOpen = openStageId === stage.id && hasLogPanel;
                  const isNetworkSealed = stage.kind === "network" && networkLocked;
                  const isFullLog = selectedStageId === stage.id || stage.status === "failed";

                  return (
                    <div
                      key={stage.id}
                      role="listitem"
                      className={`rounded-[12px] px-2.5 py-2 transition-colors duration-200 ${
                        isOpen ? "bg-muted/35" : hasLogPanel ? "hover:bg-muted/30" : ""
                      }`}
                    >
                      <button
                        type="button"
                        disabled={!hasLogPanel}
                        aria-expanded={hasLogPanel ? isOpen : undefined}
                        onClick={() => {
                          if (!hasLogPanel) return;
                          setSelectedStageId((prev) => (prev === stage.id ? null : stage.id));
                        }}
                        className={`flex w-full items-center justify-between gap-3 text-left rounded-[6px] ${
                          hasLogPanel ? "cursor-pointer" : "cursor-default"
                        } ${INTERACTION_FOCUS}`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <StageGlyph
                            kind={stage.kind}
                            status={stage.status}
                            networkLocked={networkLocked}
                            reduced={reduced}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`text-[13px] font-medium ${
                                  stage.status === "pending"
                                    ? "text-muted-foreground"
                                    : stage.status === "failed"
                                      ? "text-destructive"
                                      : "text-foreground"
                                }`}
                              >
                                {stage.label}
                              </span>
                              {hasLogPanel ? (
                                <ChevronDown
                                  aria-hidden="true"
                                  className={`size-3 text-muted-foreground/65 transition-transform duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                                    isOpen ? "rotate-180" : ""
                                  }`}
                                />
                              ) : null}
                            </div>
                            <div className="truncate text-xs text-muted-foreground">
                              {isNetworkSealed
                                ? `Internet off from here · ${network?.allowedDomains.length ?? 0} ${
                                    network?.allowedDomains.length === 1 ? "domain" : "domains"
                                  } allowed`
                                : stage.detail}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 text-right text-[11.5px] tabular-nums">
                          {stage.status === "skipped" ? (
                            <span className="text-muted-foreground">Skipped · cached</span>
                          ) : stage.status === "failed" ? (
                            <span className="font-mono font-medium text-destructive">
                              exit {stage.exitCode ?? 1}
                            </span>
                          ) : isNetworkSealed ? (
                            <span className="font-medium text-foreground">Locked</span>
                          ) : stage.durationSec !== undefined ? (
                            <span className="text-muted-foreground">{formatBootDuration(stage.durationSec)}</span>
                          ) : stage.status === "done" ? (
                            <span className="text-foreground/80">Done</span>
                          ) : stage.status === "running" ? (
                            <span className="text-primary">Running</span>
                          ) : (
                            <span className="text-muted-foreground/55">Queued</span>
                          )}
                        </div>
                      </button>

                      {/* Hatched cutoff barrier + allowed domain list on the Network row. The list is there from the start
                          (the policy is known before the boot), so the rows below never move when the network locks; only
                          the barrier and the chips change tone. */}
                      {stage.kind === "network" && network && network.allowedDomains.length > 0 ? (
                        <div
                          className={`mt-2 pl-[26px] transition-opacity duration-300 motion-reduce:transition-none ${isNetworkSealed ? "opacity-100" : "opacity-45"}`}
                        >
                          <div
                            aria-hidden="true"
                            className={`h-[3px] w-full rounded-full bg-muted/65 transition-opacity duration-300 motion-reduce:transition-none ${isNetworkSealed ? "opacity-100" : "opacity-0"}`}
                            style={HATCH_STYLE}
                          />
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {network.allowedDomains.map((domain) => (
                              <span
                                key={domain}
                                className="rounded-[5px] bg-muted/75 px-1.5 py-0.5 font-mono text-[10.5px] text-foreground/85"
                              >
                                {domain}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {/* Expandable log tail + inline failure recovery */}
                      {hasLogPanel && stage.kind !== "network" ? (
                        <div
                          className="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                          style={{ gridTemplateRows: isOpen ? "1fr" : "0fr", opacity: isOpen ? 1 : 0 }}
                        >
                          <div className={`min-h-0 min-w-0 overflow-clip ${isOpen ? "" : "pointer-events-none"}`}>
                            <div className="mt-2.5 pl-[26px]">
                              <div className="rounded-[10px] bg-muted/55 px-3 py-2.5">
                                {stage.logs && stage.logs.length > 0 ? (
                                  // A log that opened by itself shows its last four lines in a fixed window, so lines arriving (or the
                                  // stage finishing) never push the rows below. Opened by hand or failed, it shows everything.
                                  <div
                                    role="log"
                                    aria-label={`${stage.label} log`}
                                    className={`space-y-0.5 font-mono text-[11px] leading-relaxed ${isFullLog ? "" : "min-h-[calc(4lh_+_6px)]"}`}
                                  >
                                    {(isFullLog ? stage.logs : stage.logs.slice(-LIVE_TAIL)).map((line, i) => {
                                      const isErr = /error|err|exit [1-9]|failed|not found|denied/i.test(line);
                                      return (
                                        <div
                                          key={i}
                                          className={`truncate ${isErr ? "text-destructive" : "text-foreground/80"}`}
                                          title={line}
                                        >
                                          {line}
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : null}

                                {stage.status === "failed" && (onEditSetup || onRetry) ? (
                                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                    {onEditSetup ? (
                                      <button
                                        type="button"
                                        onClick={onEditSetup}
                                        className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                                      >
                                        <Code2 aria-hidden="true" className="size-3" />
                                        <span>Edit setup script</span>
                                      </button>
                                    ) : null}
                                    {onRetry ? (
                                      <button
                                        type="button"
                                        disabled={busyAction !== null}
                                        onClick={handleRetry}
                                        className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-60 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                                      >
                                        <RotateCcw aria-hidden="true" className="size-3" />
                                        <TextMorph>{busyAction === "retry" ? "Retrying" : "Retry boot"}</TextMorph>
                                      </button>
                                    ) : null}
                                  </div>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Compact ready summary bar when user collapses details */}
          {isCompact ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Agent attached · {networkLocked ? `${network?.allowedDomains.length ?? 0} domains allowed` : "sandbox active"}</span>
              {networkLocked && network?.allowedDomains.length ? (
                <span className="font-mono text-[11px] text-foreground/75">{network.allowedDomains.join(", ")}</span>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
