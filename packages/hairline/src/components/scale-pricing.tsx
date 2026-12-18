// Hairline UI · scale-pricing · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { ArrowRight, Check, ChevronDown, Minus } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  createSpring,
  EASE_OUT,
  INTERACTION_FOCUS,
  INTERACTION_PRESS,
  rubberBand,
  useInteractionReducedMotion,
  type Spring,
} from "./ui-interaction-motion";

/* ─────────────────────────────────────────────────────────
 * SCALE PRICING — usage-coupled landing pricing section
 *
 *   meter     magnetic 41-tick hairline scrubber across 5 volume
 *             tiers; dragging rolls prices, computes unit cost
 *             and shifts the lit recommended tier automatically
 *   plans     3 seated architectural columns sharing 1px borders
 *             inside one frame; inline async CTA states
 *   ledger    foldable comparison matrix (0fr -> 1fr) seated on
 *             the bottom hairline bar with zero modals
 * ───────────────────────────────────────────────────────── */

export type ScaleBilling = "monthly" | "annual";

export interface ScaleVolumeStep {
  id: string;
  /** Short milestone label under the meter, e.g. "250k" or "25 seats" */
  label: string;
  /** Full readable phrase, e.g. "250,000 events / month" */
  description: string;
  /** Numeric quantity used to compute effective unit rate */
  quantity: number;
  /** Plan id recommended at this volume */
  recommendedPlanId: string;
  /** Monthly base price per plan id; null renders "Custom" */
  prices: Record<string, number | null>;
}

export interface ScalePlan {
  id: string;
  name: string;
  summary: string;
  ctaLabel: string;
  customLabel?: string;
  quotaLabel: string;
  features: string[];
}

export interface ScaleComparisonRow {
  feature: string;
  values: Record<string, string | boolean>;
}

export interface ScalePricingSelection {
  planId: string;
  billing: ScaleBilling;
  volumeId: string;
  priceMonthly: number | null;
}

export interface ScalePricingProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  /** Annual discount percentage (e.g. 20 = 20% off billed yearly) */
  annualDiscountPct?: number;
  /** Unit name used in the live effective-rate readout, e.g. "1k events" or "seat" */
  unitLabel?: string;
  /** Divisor for unit rate (e.g. 1000 for "$/1k events", 1 for "$/seat") */
  unitDivisor?: number;
  volumeLabel?: string;
  volumes?: ScaleVolumeStep[];
  plans?: ScalePlan[];
  comparisonRows?: ScaleComparisonRow[];
  assurances?: string[];
  accent?: string;
  onSelectPlan?: (selection: ScalePricingSelection) => Promise<unknown> | void;
}

const DEFAULT_VOLUMES: ScaleVolumeStep[] = [
  {
    id: "50k",
    label: "50k",
    description: "50,000 tracked events / month",
    quantity: 50_000,
    recommendedPlanId: "starter",
    prices: { starter: 29, growth: 89, scale: null },
  },
  {
    id: "250k",
    label: "250k",
    description: "250,000 tracked events / month",
    quantity: 250_000,
    recommendedPlanId: "growth",
    prices: { starter: 49, growth: 119, scale: null },
  },
  {
    id: "1m",
    label: "1M",
    description: "1,000,000 tracked events / month",
    quantity: 1_000_000,
    recommendedPlanId: "growth",
    prices: { starter: 99, growth: 199, scale: 490 },
  },
  {
    id: "5m",
    label: "5M",
    description: "5,000,000 tracked events / month",
    quantity: 5_000_000,
    recommendedPlanId: "scale",
    prices: { starter: 249, growth: 389, scale: 790 },
  },
  {
    id: "25m",
    label: "25M+",
    description: "25,000,000+ tracked events / month",
    quantity: 25_000_000,
    recommendedPlanId: "scale",
    prices: { starter: 590, growth: 890, scale: null },
  },
];

const DEFAULT_PLANS: ScalePlan[] = [
  {
    id: "starter",
    name: "Starter",
    summary: "For solo products and early launches shipping fast.",
    ctaLabel: "Start with Starter",
    quotaLabel: "90-day event retention",
    features: [
      "Up to 3 environments & projects",
      "Real-time stream and webhook retries",
      "Email & Slack alert channels",
      "TypeScript SDK and CLI access",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    summary: "For product teams running production telemetry and routing.",
    ctaLabel: "Start with Growth",
    quotaLabel: "13-month retention · 99.95% SLA",
    features: [
      "Unlimited projects and team seats",
      "Regional EU & US data pinning",
      "Custom alert policies & PagerDuty",
      "SAML SSO and audit log exports",
    ],
  },
  {
    id: "scale",
    name: "Scale",
    summary: "Dedicated throughput, custom contracts and direct engineering support.",
    ctaLabel: "Talk to engineering",
    customLabel: "Custom",
    quotaLabel: "24-month retention · 99.99% SLA",
    features: [
      "Isolated cluster & private link ingest",
      "Volume-committed unit pricing",
      "HIPAA BAA and SOC 2 Type II packet",
      "Dedicated Slack channel with on-call",
    ],
  },
];

const DEFAULT_COMPARISON: ScaleComparisonRow[] = [
  { feature: "Included team members", values: { starter: "3 seats", growth: "Unlimited", scale: "Unlimited" } },
  { feature: "Event retention window", values: { starter: "90 days", growth: "13 months", scale: "24 months" } },
  { feature: "Regional data pinning (EU / US)", values: { starter: false, growth: true, scale: true } },
  { feature: "Live webhook replay & dead-letter queue", values: { starter: true, growth: true, scale: true } },
  { feature: "SAML SSO & SCIM provisioning", values: { starter: false, growth: true, scale: true } },
  { feature: "Private VPC peering & dedicated ingest", values: { starter: false, growth: false, scale: true } },
  { feature: "Uptime SLA guarantee", values: { starter: "Best effort", growth: "99.95%", scale: "99.99%" } },
];

const DEFAULT_ASSURANCES = [
  "No per-seat surprise charges",
  "Switch volume tiers any time",
  "Export your raw data in one click",
];

const TICK_COUNT = 41;

export function ScalePricing({
  eyebrow = "Pricing",
  heading = "Predictable pricing that scales with usage.",
  subheading = "Slide to your monthly volume to compare plans, unit cost and annual savings before you commit.",
  annualDiscountPct = 20,
  unitLabel = "1k events",
  unitDivisor = 1000,
  volumeLabel = "Estimated monthly volume",
  volumes = DEFAULT_VOLUMES,
  plans = DEFAULT_PLANS,
  comparisonRows = DEFAULT_COMPARISON,
  assurances = DEFAULT_ASSURANCES,
  accent = "var(--primary)",
  onSelectPlan,
  className = "",
  ...rest
}: ScalePricingProps) {
  const reduced = useInteractionReducedMotion();
  const [billing, setBilling] = React.useState<ScaleBilling>("annual");
  const [stepIdx, setStepIdx] = React.useState(1);
  const [ledgerOpen, setLedgerOpen] = React.useState(false);
  const [ctaState, setCtaState] = React.useState<{ planId: string; status: "idle" | "pending" | "done" | "error"; message?: string }>({
    planId: "",
    status: "idle",
  });

  const maxStep = Math.max(1, volumes.length - 1);
  const activeStep = volumes[stepIdx] ?? volumes[0];
  const recommendedId = activeStep?.recommendedPlanId ?? plans[1]?.id ?? plans[0]?.id;

  // Gliding solid-grey thumb on Monthly / Annual switch
  const monthlyBtnRef = React.useRef<HTMLButtonElement>(null);
  const annualBtnRef = React.useRef<HTMLButtonElement>(null);
  const [billThumb, setBillThumb] = React.useState({ left: 0, width: 0, ready: false });

  React.useLayoutEffect(() => {
    const btn = billing === "monthly" ? monthlyBtnRef.current : annualBtnRef.current;
    if (!btn) return;
    const left = btn.offsetLeft;
    const width = btn.offsetWidth;
    setBillThumb((prev) => (prev.left === left && prev.width === width && prev.ready ? prev : { left, width, ready: true }));
  }, [billing]);

  // Spring-driven magnetic hairline volume rail
  const railRef = React.useRef<HTMLDivElement>(null);
  const handleRef = React.useRef<HTMLDivElement>(null);
  const draggingRef = React.useRef(false);
  const meterSpringRef = React.useRef<Spring | null>(null);
  const initialFracRef = React.useRef(1 / maxStep);

  React.useEffect(() => {
    const startFrac = initialFracRef.current;
    const spring = createSpring(
      startFrac,
      { stiffness: 340, damping: 30 },
      () => {
        const el = handleRef.current;
        if (!el) return;
        const clamped = Math.max(0, Math.min(1, spring.get()));
        el.style.left = `${(clamped * 100).toFixed(3)}%`;
      },
      0.0005,
    );
    meterSpringRef.current = spring;
    if (handleRef.current) handleRef.current.style.left = `${(startFrac * 100).toFixed(3)}%`;
    return () => {
      spring.stop();
      meterSpringRef.current = null;
    };
  }, []);

  const snapToStep = React.useCallback(
    (nextIndex: number) => {
      const clampedIdx = Math.max(0, Math.min(maxStep, nextIndex));
      setStepIdx(clampedIdx);
      const frac = clampedIdx / maxStep;
      const spring = meterSpringRef.current;
      if (!spring) return;
      if (reduced) {
        spring.jump(frac);
        if (handleRef.current) handleRef.current.style.left = `${(frac * 100).toFixed(3)}%`;
      } else {
        spring.set(frac);
      }
    },
    [maxStep, reduced],
  );

  const onRailPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rail = railRef.current;
    if (!rail) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = rail.getBoundingClientRect();
    const raw = (e.clientX - rect.left) / Math.max(1, rect.width);
    const nearest = Math.round(Math.max(0, Math.min(1, raw)) * maxStep);
    snapToStep(nearest);
  };

  const onRailPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const rail = railRef.current;
    if (!rail) return;
    const rect = rail.getBoundingClientRect();
    const raw = (e.clientX - rect.left) / Math.max(1, rect.width);

    if (raw < 0) {
      const rb = -rubberBand(-raw, 0.22);
      if (handleRef.current && !reduced) handleRef.current.style.left = `${(rb * 100).toFixed(2)}%`;
      setStepIdx(0);
      return;
    }
    if (raw > 1) {
      const rb = 1 + rubberBand(raw - 1, 0.22);
      if (handleRef.current && !reduced) handleRef.current.style.left = `${(rb * 100).toFixed(2)}%`;
      setStepIdx(maxStep);
      return;
    }
    if (handleRef.current) handleRef.current.style.left = `${(raw * 100).toFixed(3)}%`;
    meterSpringRef.current?.jump(raw);
    const nearest = Math.round(raw * maxStep);
    setStepIdx((prev) => (prev === nearest ? prev : nearest));
  };

  const onRailPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    snapToStep(stepIdx);
  };

  const onRailKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      snapToStep(stepIdx + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      snapToStep(stepIdx - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      snapToStep(0);
    } else if (e.key === "End") {
      e.preventDefault();
      snapToStep(maxStep);
    }
  };

  const priceFor = (planId: string): number | null => {
    const base = activeStep?.prices[planId];
    if (base === null || base === undefined) return null;
    return billing === "annual" ? Math.round(base * (1 - annualDiscountPct / 100)) : base;
  };

  const annualSavingFor = (planId: string): number | null => {
    const base = activeStep?.prices[planId];
    if (base === null || base === undefined) return null;
    const annualMonthly = Math.round(base * (1 - annualDiscountPct / 100));
    return (base - annualMonthly) * 12;
  };

  const recommendedPrice = priceFor(recommendedId);
  const unitRate =
    recommendedPrice !== null && activeStep.quantity > 0
      ? recommendedPrice / (activeStep.quantity / Math.max(1, unitDivisor))
      : null;

  const handlePlanClick = async (plan: ScalePlan) => {
    const priceMonthly = priceFor(plan.id);
    if (!onSelectPlan) {
      setCtaState({ planId: plan.id, status: "done" });
      window.setTimeout(() => setCtaState((s) => (s.planId === plan.id ? { planId: "", status: "idle" } : s)), 1800);
      return;
    }
    setCtaState({ planId: plan.id, status: "pending" });
    try {
      await onSelectPlan({ planId: plan.id, billing, volumeId: activeStep.id, priceMonthly });
      setCtaState({ planId: plan.id, status: "done" });
    } catch (err) {
      setCtaState({
        planId: plan.id,
        status: "error",
        message: err instanceof Error ? err.message : "Could not open checkout. Try again.",
      });
    }
  };

  const activeFrac = stepIdx / maxStep;

  return (
    <section
      data-natural-width
      className={`grid w-full grid-cols-[minmax(0,1200px)] justify-center ${className}`}
      {...rest}
    >
      <div className="@container w-full">
        <div className="rounded-[22px] border border-border bg-background p-4 @[36rem]:p-6 @[54rem]:p-8">
          {/* Header + Monthly / Annual billing toggle */}
          <div className="flex flex-col gap-5 @[48rem]:flex-row @[48rem]:items-end @[48rem]:justify-between">
            <div className="max-w-xl">
              <p className="text-[13px] font-medium text-muted-foreground">{eyebrow}</p>
              <h2 className="mt-2 text-balance text-[26px] font-medium leading-[1.1] tracking-[-0.03em] text-foreground @[36rem]:text-[34px]">
                {heading}
              </h2>
              <p className="mt-2.5 text-pretty text-[14.5px] leading-relaxed text-muted-foreground">{subheading}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div
                role="radiogroup"
                aria-label="Billing interval"
                className="relative inline-flex items-center rounded-full border border-border bg-card p-1"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1 top-1 left-0 rounded-full bg-muted"
                  style={{
                    width: billThumb.width,
                    transform: `translateX(${billThumb.left}px)`,
                    opacity: billThumb.ready ? 1 : 0,
                    transition:
                      billThumb.ready && !reduced ? `transform 360ms ${EASE_OUT}, width 300ms ${EASE_OUT}` : "none",
                  }}
                />
                <button
                  ref={monthlyBtnRef}
                  type="button"
                  role="radio"
                  aria-checked={billing === "monthly"}
                  onClick={() => setBilling("monthly")}
                  className={`relative z-10 cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-200 ${INTERACTION_FOCUS} ${
                    billing === "monthly" ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Monthly
                </button>
                <button
                  ref={annualBtnRef}
                  type="button"
                  role="radio"
                  aria-checked={billing === "annual"}
                  onClick={() => setBilling("annual")}
                  className={`relative z-10 inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-200 ${INTERACTION_FOCUS} ${
                    billing === "annual" ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>Annual</span>
                  <span className="text-[11.5px] tabular-nums text-emerald-600 dark:text-emerald-400">−{annualDiscountPct}%</span>
                </button>
              </div>
            </div>
          </div>

          {/* Unified architectural pricing frame */}
          <div className="mt-6 overflow-clip rounded-[18px] border border-border bg-card">
            {/* TOP BAND: Magnetic Hairline Volume Scrubber */}
            <div className="border-b border-border px-5 py-5 @[36rem]:px-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="text-[13px] font-medium text-muted-foreground">{volumeLabel}</span>
                  <span className="text-[15px] font-medium text-foreground">
                    <TextMorph>{activeStep.description}</TextMorph>
                  </span>
                </div>
                <p className="text-[12.5px] tabular-nums text-muted-foreground">
                  {unitRate !== null
                    ? `Effective rate: $${unitRate < 0.01 ? unitRate.toFixed(4) : unitRate < 1 ? unitRate.toFixed(2) : Math.round(unitRate)} / ${unitLabel}`
                    : "Volume-committed enterprise rate"}
                </p>
              </div>

              {/* 41-tick interactive hairline meter */}
              <div
                ref={railRef}
                role="slider"
                tabIndex={0}
                aria-label={volumeLabel}
                aria-valuemin={0}
                aria-valuemax={maxStep}
                aria-valuenow={stepIdx}
                aria-valuetext={activeStep.description}
                onPointerDown={onRailPointerDown}
                onPointerMove={onRailPointerMove}
                onPointerUp={onRailPointerUp}
                onPointerCancel={onRailPointerUp}
                onKeyDown={onRailKeyDown}
                className={`relative mt-4 flex h-10 cursor-ew-resize select-none items-center ${INTERACTION_FOCUS}`}
                style={{ touchAction: "none" }}
              >
                <div aria-hidden="true" className="flex w-full items-center justify-between">
                  {Array.from({ length: TICK_COUNT }, (_, i) => {
                    const frac = i / (TICK_COUNT - 1);
                    const major = i % Math.round((TICK_COUNT - 1) / maxStep) === 0;
                    const lit = frac <= activeFrac + 0.001;
                    return (
                      <span
                        key={i}
                        className="w-[1.5px] rounded-full transition-colors duration-200"
                        style={{
                          height: major ? 20 : 11,
                          backgroundColor: lit ? accent : "var(--border)",
                          opacity: lit ? (major ? 1 : 0.7) : 0.85,
                        }}
                      />
                    );
                  })}
                </div>

                {/* Tactile spring scrubber thumb */}
                <div
                  ref={handleRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 z-10 flex h-7 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background"
                >
                  <span className="h-3 w-[2px] rounded-full" style={{ backgroundColor: accent }} />
                </div>
              </div>

              {/* Direct-click milestone labels */}
              <div className="mt-1.5 flex items-center justify-between gap-2">
                {volumes.map((v, i) => {
                  const selected = i === stepIdx;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => snapToStep(i)}
                      className={`cursor-pointer rounded-md px-1.5 py-0.5 text-[12px] font-medium tabular-nums transition-colors ${INTERACTION_FOCUS} ${
                        selected ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* MIDDLE BAND: 3 Seated Plan Columns (shared 1px walls) */}
            <div className="grid grid-cols-1 divide-y divide-border @[52rem]:grid-cols-3 @[52rem]:divide-x @[52rem]:divide-y-0">
              {plans.map((plan) => {
                const isRecommended = plan.id === recommendedId;
                const price = priceFor(plan.id);
                const saving = annualSavingFor(plan.id);
                const thisCta = ctaState.planId === plan.id ? ctaState : null;
                const isPending = thisCta?.status === "pending";
                const isDone = thisCta?.status === "done";
                const isErr = thisCta?.status === "error";

                const litStyle: React.CSSProperties | undefined = isRecommended
                  ? {
                      backgroundImage: `linear-gradient(165deg, color-mix(in oklab, ${accent} 10%, var(--card)) 0%, var(--card) 52%)`,
                      boxShadow: `inset 0 1px 0 color-mix(in oklab, ${accent} 28%, transparent)`,
                    }
                  : undefined;

                const buttonText = isPending ? "Opening…" : isDone ? "Selected" : isErr ? "Try again" : plan.ctaLabel;

                return (
                  <article key={plan.id} style={litStyle} className="flex flex-col p-5 transition-colors duration-300 @[36rem]:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-[17px] font-medium tracking-[-0.015em] text-foreground">{plan.name}</h3>
                      {isRecommended && (
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11.5px] font-medium text-foreground">
                          Best fit
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 min-h-[2.6rem] text-[13.5px] leading-relaxed text-muted-foreground">{plan.summary}</p>

                    {/* Rolling price readout */}
                    <div className="mt-5">
                      {price !== null ? (
                        <div className="flex items-baseline gap-1.5">
                          <span className="flex items-baseline text-[44px] font-medium leading-none tracking-[-0.045em] text-foreground tabular-nums">
                            <span className="text-[24px] font-normal text-muted-foreground">$</span>
                            <NumberRoll value={price} />
                          </span>
                          <span className="text-[13px] text-muted-foreground">/ month</span>
                        </div>
                      ) : (
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-[40px] font-medium leading-none tracking-[-0.04em] text-foreground">
                            {plan.customLabel ?? "Custom"}
                          </span>
                        </div>
                      )}
                      <p className="mt-2 min-h-[1.25rem] text-[12.5px] tabular-nums text-muted-foreground">
                        {price !== null
                          ? billing === "annual" && saving
                            ? `Billed annually · saves $${saving.toLocaleString("en-US")}/yr`
                            : `Billed monthly · ${plan.quotaLabel}`
                          : plan.quotaLabel}
                      </p>
                    </div>

                    {/* Inline CTA with TextMorph status feedback */}
                    <div className="mt-5">
                      <button
                        type="button"
                        disabled={isPending}
                        aria-label={buttonText}
                        onClick={() => handlePlanClick(plan)}
                        className={`inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-[13.5px] font-medium disabled:cursor-default disabled:opacity-65 ${INTERACTION_PRESS} ${INTERACTION_FOCUS} ${
                          isRecommended
                            ? "bg-primary text-primary-foreground hover:opacity-95"
                            : "border border-border bg-background text-foreground hover:bg-muted"
                        }`}
                      >
                        <TextMorph>{buttonText}</TextMorph>
                        {isDone ? (
                          <Check className="size-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                      {isErr && thisCta?.message && (
                        <p role="alert" className="mt-2 text-[12px] text-red-600 dark:text-red-400">
                          {thisCta.message}
                        </p>
                      )}
                    </div>

                    <div className="my-5 h-px bg-border/80" />

                    <ul className="space-y-2.5 text-[13.5px] leading-snug text-muted-foreground">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <Check
                            className={`mt-0.5 size-4 shrink-0 ${isRecommended ? "text-foreground" : "text-muted-foreground/70"}`}
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                          <span className={isRecommended ? "text-foreground" : undefined}>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>

            {/* BOTTOM BAND: Foldable inline feature comparison ledger */}
            {comparisonRows.length > 0 && (
              <div className="border-t border-border">
                <button
                  type="button"
                  aria-expanded={ledgerOpen}
                  aria-controls="scale-pricing-ledger"
                  aria-label={ledgerOpen ? "Hide full comparison" : "Compare every limit and feature"}
                  onClick={() => setLedgerOpen((v) => !v)}
                  className={`flex w-full cursor-pointer items-center justify-between px-5 py-3.5 text-[13.5px] font-medium text-foreground transition-colors hover:bg-muted/50 @[36rem]:px-6 ${INTERACTION_FOCUS}`}
                >
                  <span>
                    <TextMorph>{ledgerOpen ? "Hide full comparison" : "Compare every limit and feature"}</TextMorph>
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 text-muted-foreground transition-transform duration-300"
                    style={{ transform: ledgerOpen ? "rotate(180deg)" : "none" }}
                  />
                </button>

                <div
                  id="scale-pricing-ledger"
                  className="grid transition-[grid-template-rows] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                  style={{ gridTemplateRows: ledgerOpen ? "1fr" : "0fr" }}
                >
                  <div className={`min-h-0 overflow-clip ${ledgerOpen ? "" : "pointer-events-none"}`}>
                    <div className="overflow-x-auto border-t border-border px-5 pb-5 pt-2 @[36rem]:px-6">
                      <table className="w-full min-w-[520px] text-left text-[13px]">
                        <thead>
                          <tr className="border-b border-border text-muted-foreground">
                            <th scope="col" className="py-3 pr-4 font-medium">Capability</th>
                            {plans.map((p) => (
                              <th
                                key={p.id}
                                scope="col"
                                className={`py-3 px-3 font-medium ${p.id === recommendedId ? "text-foreground" : ""}`}
                              >
                                {p.name}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/70">
                          {comparisonRows.map((row) => (
                            <tr key={row.feature}>
                              <th scope="row" className="py-2.5 pr-4 font-normal text-foreground">
                                {row.feature}
                              </th>
                              {plans.map((p) => {
                                const val = row.values[p.id];
                                return (
                                  <td key={p.id} className="py-2.5 px-3 tabular-nums text-muted-foreground">
                                    {val === true ? (
                                      <Check className="size-4 text-foreground" aria-label="Included" />
                                    ) : val === false ? (
                                      <Minus className="size-4 text-muted-foreground/45" aria-label="Not included" />
                                    ) : (
                                      <span className={p.id === recommendedId ? "font-medium text-foreground" : undefined}>{val}</span>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quiet assurance strip seated below the frame */}
          {assurances.length > 0 && (
            <ul className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-1 text-[12.5px] text-muted-foreground">
              {assurances.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="size-3.5 text-muted-foreground/80" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
