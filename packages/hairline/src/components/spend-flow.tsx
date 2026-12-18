// Hairline UI · spend-flow · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import { layoutSpend, type SpendFocus, type SpendLink } from "./spend-flow-layout";

export type { SpendFocus, SpendLink };

export interface SpendFlowProps {
  links: SpendLink[];
  title?: string;
  period?: string;
  sourceLabel?: string;
  targetLabel?: string;
  currency?: string;
  locale?: string;
  value?: SpendFocus | null;
  defaultValue?: SpendFocus | null;
  onValueChange?: (focus: SpendFocus | null) => void;
  className?: string;
}

const colour = (i: number) => `var(--chart-${1 + i % 5}, var(--primary))`;
const travel = "duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none";
const outline = "cursor-pointer focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1";

export function SpendFlow({
  links, title = "Total spend", period, sourceLabel = "Agents", targetLabel = "Models", currency = "USD", locale = "en-US",
  value, defaultValue = null, onValueChange, className = "",
}: SpendFlowProps) {
  const [own, setOwn] = React.useState(defaultValue);
  const selection = value === undefined ? own : value;
  const { left, right, paths, height, total, focus, amount, scale, routes } = React.useMemo(() => layoutSpend(links, selection), [links, selection]);
  const [hover, setHover] = React.useState<SpendFocus | null>(null);
  const format = { style: "currency", currency } as const;
  const money = new Intl.NumberFormat(locale, format);
  const change = (next: SpendFocus | null) => {
    if (value === undefined) setOwn(next);
    setHover(null);
    onValueChange?.(next);
  };
  const heading = focus?.label ?? title;
  const largest = paths.filter(path => path.active).reduce<typeof paths[number] | undefined>(
    (best, path) => !best || path.row.amount > best.row.amount ? path : best, undefined,
  );

  const trace = React.useRef<SVGPathElement>(null);
  const selectedSide = focus?.side;
  const selectedLabel = focus?.label;
  React.useLayoutEffect(() => {
    if (!selectedSide || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Follow the largest remaining charge from whichever end the reader selected.
    const direction = selectedSide === "target" ? -1 : 1;
    const animation = trace.current?.animate([
      { strokeDashoffset: 0.18 * direction, opacity: 0 },
      { opacity: 0.95, offset: 0.22 },
      { opacity: 0.95, offset: 0.76 },
      { strokeDashoffset: -direction, opacity: 0 },
    ], { duration: 610, easing: "ease-in-out" });
    return () => animation?.cancel();
  }, [selectedSide, selectedLabel]);

  function column(nodes: typeof left, start: boolean) {
    return (
      <div className="relative min-w-0" role="group" aria-label={start ? sourceLabel : targetLabel}>
        {nodes.map(({ label, side, sum, shown, index, y }) => {
          const selected = focus?.side === side && focus.label === label;
          const price = focus && focus.side !== side ? shown : sum;
          return (
            <div key={label} className={`absolute inset-x-0 top-0 transition-transform ${travel}`} style={{ transform: `translateY(${y}px)` }}>
              <button type="button" aria-pressed={selected} aria-label={`${label}, ${money.format(price)}`} title={label}
                onClick={() => change(selected ? null : { side, label })}
                onPointerEnter={e => { if (e.pointerType === "mouse") setHover({ side, label }); }}
                onPointerLeave={() => setHover(null)}
                onFocus={e => { if (e.currentTarget.matches(":focus-visible")) setHover({ side, label }); }}
                onBlur={() => setHover(null)}
                className={`${outline} absolute top-0 h-11 w-[calc(100%_-_7px)] -translate-y-1/2 rounded-[10px] px-1 @[26rem]:px-2 text-xs @[26rem]:text-[13px] transition-colors hover:bg-muted aria-pressed:bg-muted ${start ? "left-0 text-left" : "right-0 text-right"}`}>
                <span className="block truncate font-medium">{label}</span>
                <span className="block truncate text-[11px] @[26rem]:text-xs tabular-nums text-muted-foreground">
                  <NumberRoll value={price} locales={locale} format={format} duration={550} />
                </span>
              </button>
              <span aria-hidden className={`absolute top-0 w-1 -translate-y-1/2 rounded-full transition-[height,opacity] ${travel} ${start ? "right-0" : "left-0"}`}
                style={{ height: Math.max(4, shown * scale), opacity: shown ? 1 : 0.15, background: start ? colour(index) : "var(--foreground)" }} />
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className={`w-full max-w-[508px] rounded-[20px] border border-border bg-card text-card-foreground ${className}`}
      onKeyDown={e => { if (e.key === "Escape" && focus) { e.stopPropagation(); change(null); } }}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,508px)]"><div /></div>
      <div className="@container w-full">
        <div className="p-3 @[26rem]:p-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0 truncate text-[13px] text-muted-foreground"><TextMorph>{heading}</TextMorph></div>
            <button type="button" aria-label="Show all spending" disabled={!focus} aria-hidden={!focus && !period} onClick={() => change(null)}
              className={`${outline} shrink-0 rounded-full px-3 py-1.5 text-xs transition-colors enabled:bg-muted enabled:hover:bg-accent disabled:cursor-default disabled:text-muted-foreground disabled:px-0`}><TextMorph>{focus ? "Show all" : period ?? ""}</TextMorph></button>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-3 px-1 tabular-nums">
            <NumberRoll className="text-[clamp(24px,9cqw,36px)] leading-tight tracking-[-0.04em]" value={amount} locales={locale} format={format} />
            <NumberRoll aria-hidden={!focus} className={`text-[13px] text-muted-foreground transition-opacity motion-reduce:transition-none ${focus ? "" : "opacity-0"}`} value={total ? amount / total : 0} locales={locale} format={{ style: "percent", maximumFractionDigits: 1 }} />
          </div>
          <span className="sr-only" role="status">{heading}, {money.format(amount)}</span>
          <div className="mt-3 flex justify-between gap-2 border-t border-border px-1 pt-3 text-xs text-muted-foreground">
            <span>{sourceLabel}</span><span>{targetLabel}</span>
          </div>
          {total ? (
            <div className="grid grid-cols-[min(33%,108px)_1fr_min(33%,108px)]" style={{ height }}>
              {column(left, true)}
              <svg aria-hidden viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="size-full">
                {paths.map(({ key, row, active, band, fibres, index }) => (
                  <g key={key} style={{ color: colour(index), opacity: !active ? 0 : hover && !focus && row[hover.side] !== hover.label ? 0.14 : 1 }}
                    className="transition-opacity duration-200 motion-reduce:transition-none">
                    <title>{`${row.source} → ${row.target} · ${money.format(row.amount)}`}</title>
                    <path d={band} fill="currentColor" opacity=".4" className={`transition-[d] ${travel}`} />
                    <path d={fibres} fill="none" stroke="currentColor" strokeWidth="1.2" opacity=".82" vectorEffect="non-scaling-stroke" className={`transition-[d] ${travel}`} />
                  </g>
                ))}
                {largest && focus && (
                  <path ref={trace} d={largest.centre} pathLength="1" fill="none" stroke="var(--foreground)" strokeWidth="1.6"
                    strokeLinecap="round" strokeDasharray="0.18 2" opacity="0" pointerEvents="none" />
                )}
              </svg>
              {column(right, false)}
            </div>
          ) : <p className="py-10 text-center text-sm text-muted-foreground">No spend recorded</p>}
          {largest && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[color-mix(in_oklab,var(--foreground)_5%,var(--card))] px-3 py-2.5 text-xs dark:bg-background">
              <div className="min-w-0 max-w-full">
                <div className="mb-1 text-[11px] text-muted-foreground">Largest charge</div>
                <div className="flex items-center gap-1.5">
                  <span className="size-2 shrink-0 rounded-full transition-colors" style={{ background: colour(largest.index) }} />
                  <span className="truncate"><TextMorph>{largest.row.source}</TextMorph></span>
                  <span className="text-muted-foreground">→</span>
                  <span className="truncate"><TextMorph>{largest.row.target}</TextMorph></span>
                </div>
              </div>
              <NumberRoll className="ml-auto shrink-0 tabular-nums text-[13px]" value={largest.row.amount} locales={locale} format={format} />
            </div>
          )}
          <table className="sr-only">
            <caption>{title}</caption>
            <thead><tr><th>{sourceLabel}</th><th>{targetLabel}</th><th>Spend</th></tr></thead>
            <tbody>{routes.map(row => <tr key={JSON.stringify([row.source, row.target])}><td>{row.source}</td><td>{row.target}</td><td>{money.format(row.amount)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
