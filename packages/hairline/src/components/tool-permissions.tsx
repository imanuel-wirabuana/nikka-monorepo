// Hairline UI · tool-permissions · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Ban, Check, LockKeyhole, MessageCircleQuestion, ShieldCheck, Wrench } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { SegmentedControl } from "./segmented-control";
import { StatusButton, type ActionStatus } from "./status-button";
import { TextMorph } from "./text-morph";

export type ToolAccess = "block" | "ask" | "allow";
export type PermissionTool = {
  id: string;
  name: string;
  icon?: React.ReactNode;
  locked?: boolean;
};
export type ToolPolicy = Record<string, ToolAccess>;

export interface ToolPermissionsProps {
  title?: string;
  tools: PermissionTool[];
  /** Initial saved policy. Remount with a new key when switching agents or revisions. */
  initialPolicy: ToolPolicy;
  /** Resolve when the backend has accepted the changes. Reject to keep the draft. */
  onSave: (changes: ToolPolicy) => Promise<unknown>;
  className?: string;
}

const levels = [
  { value: "block", label: "Block", summary: "Blocked", Icon: Ban, colour: "text-muted-foreground" },
  { value: "ask", label: "Ask", summary: "Ask", Icon: MessageCircleQuestion, colour: "text-amber-600 dark:text-amber-400" },
  { value: "allow", label: "Allow", summary: "Allowed", Icon: Check, colour: "text-emerald-600 dark:text-emerald-400" },
] as const;

const options = levels.map(({ value, label, Icon, colour }) => ({
  value, ariaLabel: label,
  label: <><Icon aria-hidden className={`@[25rem]:hidden ${colour}`} /><span className="hidden @[25rem]:inline">{label}</span></>,
}));

function access(policy: ToolPolicy, id: string): ToolAccess {
  return Object.hasOwn(policy, id) && levels.some(level => level.value === policy[id]) ? policy[id] : "block";
}

function Stripe({ rule }: { rule: ToolAccess }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const previous = React.useRef(rule);
  React.useLayoutEffect(() => {
    const changed = previous.current !== rule;
    previous.current = rule;
    if (!changed || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Lift only the edited group, even when the new rule occupies the same slot.
    const animation = ref.current?.animate([
      { transform: "scaleY(1)" },
      { transform: "scaleY(1.55)", offset: 0.28 },
      { transform: "scaleY(1)" },
    ], { duration: 500, easing: "ease-in-out" });
    return () => animation?.cancel();
  }, [rule]);
  return <span ref={ref} className="block size-full rounded-[3px]" style={{ background: "repeating-linear-gradient(90deg,currentColor 0 2px,transparent 2px 4px)" }} />;
}

function PolicySummary({ tools, policy }: { tools: PermissionTool[]; policy: ToolPolicy }) {
  // Keep each tool mounted. Its slot moves across the strip as approval rules change.
  const groups = levels.map(level => tools.filter(tool => access(policy, tool.id) === level.value));
  const order = groups.flat();
  return (
    <div className="mt-4">
      <div aria-hidden className="relative h-4">
        {tools.map(tool => {
          const level = levels.find(item => item.value === access(policy, tool.id))!;
          return (
            <span key={tool.id} title={`${tool.name} · ${level.summary}`}
              className={`absolute inset-y-0 left-0 pr-0.5 transition-[transform,color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${level.colour}`}
              style={{ width: `${100 / tools.length}%`, transform: `translateX(${100 * order.indexOf(tool)}%)` }}>
              <Stripe rule={level.value} />
            </span>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-1 text-[11px] @[25rem]:text-xs text-muted-foreground">
        {levels.map(({ Icon, value, colour, summary }, i) => (
          <span key={value} className="inline-flex items-center gap-1">
            <Icon aria-hidden className={`size-3.5 ${colour}`} />
            <NumberRoll value={groups[i].length} className="text-foreground" /> {summary}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ToolPermissions({ title = "Tool permissions", tools, initialPolicy, onSave, className = "" }: ToolPermissionsProps) {
  const [saved, setSaved] = React.useState(initialPolicy);
  const [draft, setDraft] = React.useState(initialPolicy);
  const [status, setStatus] = React.useState<ActionStatus>("idle");
  const [error, setError] = React.useState("");
  const busy = status === "pending";
  const changed = tools.filter(t => !t.locked && access(saved, t.id) !== access(draft, t.id));
  const policy = Object.fromEntries(tools.map(t => [t.id, access(t.locked ? saved : draft, t.id)]));

  function edit(next: ToolPolicy) {
    if (busy) return;
    setDraft(next);
    setStatus("idle");
  }

  async function save() {
    if (busy || !changed.length) return;
    const changes = Object.fromEntries(changed.map(t => [t.id, policy[t.id]]));
    setStatus("pending");
    try {
      await onSave(changes);
      setSaved({ ...saved, ...changes });
      setStatus("success");
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Could not save permissions.");
      setStatus("error");
    }
  }

  return (
    <div className={`w-full max-w-[480px] rounded-[20px] border border-border bg-card text-card-foreground ${className}`}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,480px)]"><div /></div>
      <div className="@container w-full">
        <div className="p-3 @[25rem]:p-5">
          <div className="flex items-center gap-2 text-sm font-medium">
            <ShieldCheck aria-hidden className="size-[18px] shrink-0" />
            <span className="truncate">{title}</span>
          </div>
          <PolicySummary tools={tools} policy={policy} />
          <div className="mt-4 border-y border-border py-1.5" inert={busy}>
            {tools.map(tool => {
              const before = levels.find(item => item.value === access(saved, tool.id))!;
              const current = levels.find(item => item.value === policy[tool.id])!;
              const dirty = current !== before;
              return (
                <div key={tool.id} className="flex min-h-[52px] items-center justify-between gap-2 py-1.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="hidden size-8 shrink-0 items-center justify-center rounded-[10px] bg-muted @[20rem]:flex [&_svg]:size-4" aria-hidden>
                      {tool.icon ?? <Wrench />}
                    </span>
                    <div className="min-w-0">
                      <div className="[overflow-wrap:anywhere] text-xs @[17rem]:text-[13px] font-medium leading-4">{tool.name}</div>
                      <div className={`grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none ${dirty ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`} aria-hidden={!dirty}>
                        <div className="overflow-hidden text-[11px] text-muted-foreground">Was {before.label}</div>
                      </div>
                    </div>
                  </div>
                  {tool.locked ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 px-2 text-xs text-muted-foreground">
                      <LockKeyhole aria-hidden className="size-3.5" />{current.label}<span className="sr-only"> (locked)</span>
                    </span>
                  ) : (
                    <div className="w-[112px] @[17rem]:w-[124px] shrink-0 @[25rem]:w-[174px]">
                      <SegmentedControl block radius="rounded" label={tool.name} options={options} value={current.value}
                        onValueChange={v => edit({ ...draft, [tool.id]: v as ToolAccess })} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div role="alert" className={`grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none ${status === "error" ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
            <div className="overflow-hidden text-xs text-red-600 dark:text-red-400">{status === "error" && <p className="pt-3">{error}</p>}</div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <button type="button" disabled={!changed.length || busy} onClick={() => edit(saved)} aria-label={changed.length ? "Undo all changes" : "No changes"}
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full px-2 text-xs text-muted-foreground transition-colors hover:enabled:bg-muted focus-visible:outline-ring disabled:cursor-default">
              <TextMorph>{changed.length ? "Undo changes" : "No changes"}</TextMorph>
              <NumberRoll value={changed.length} className={`transition-opacity motion-reduce:transition-none ${changed.length ? "" : "opacity-0"}`} aria-hidden />
            </button>
            <StatusButton status={status} onClick={save} aria-disabled={busy || !changed.length}
              className={!changed.length && status === "idle" ? "opacity-50" : ""} onReset={() => setStatus("idle")} />
          </div>
        </div>
      </div>
    </div>
  );
}
