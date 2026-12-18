// Hairline UI · convert · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowUpDown,
  Check,
  Loader2,
  Lock,
  RefreshCw,
} from "lucide-react";
import {
  EASE_OUT,
  INTERACTION_FOCUS,
  INTERACTION_PRESS,
  createSpring,
  useInteractionActivity,
  useInteractionReducedMotion,
  type Spring,
} from "./ui-interaction-motion";
import { NumberRoll } from "./number-roll";
import { PillSelect, type PillOption } from "./pill-select";
import { TextMorph } from "./text-morph";
import { playSound } from "./ui-sounds";

/* ─────────────────────────────────────────────────────────
 * CONVERT: two-sided exchange card with a live rate clock
 *
 *   clock     the hairline between the two panes IS the quote's
 *             clock: two symmetrical hairline wings shorten from
 *             both outer edges inward toward the centre rate pill
 *             as `expiresAt` approaches (direct GPU scaleX writes,
 *             zero per-frame React renders)
 *
 *   requote   when the quote expires it re-quotes in place without
 *             blanking the card — the wings refill outward, the
 *             received amount rolls smoothly to the new figure and
 *             the percentage change appears beside the rate
 *
 *   lock      clicking Review locks the quote: both hairline wings
 *             snap taut to 100% on a spring, the rate pill gains a
 *             lock mark and the fee/net breakdown opens in place
 * ───────────────────────────────────────────────────────── */

export interface ConvertAsset {
  /** Ticker or ISO code (e.g. "USD", "EUR", "USDC", "ETH", "CREDITS"). */
  code: string;
  /** Human-readable asset name (e.g. "US Dollar"). */
  name: string;
  /** Optional prefix/short symbol (e.g. "$", "€", "£"). Falls back to `code`. */
  symbol?: string;
  /** Decimal precision for formatting and input (default 2). */
  decimals?: number;
  /** Optional available balance in major units; enables Max & overdraft guard. */
  balance?: number;
  /** Optional secondary tag shown in the asset menu (e.g. "Fiat", "ERC-20"). */
  badge?: string;
}

export interface ConvertQuote {
  /** Optional quote identifier returned by your backend. */
  id?: string;
  from: string;
  to: string;
  fromAmount: number;
  /** Net amount received in `to` units after fee/spread. */
  toAmount: number;
  /** Exchange rate: 1 `from` = `rate` `to`. */
  rate: number;
  /** Optional fee expressed in `from` units. */
  fee?: number;
  /** Optional human-readable fee note (e.g. "0.25% FX fee", "Zero fee"). */
  feeLabel?: string;
  /** Epoch milliseconds when this quote expires. */
  expiresAt: number;
  /** Optional percentage change vs previous quote; calculated automatically when omitted. */
  deltaPct?: number;
}

export interface ConvertProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** Available assets users can convert between (minimum 2). */
  assets: ConvertAsset[];
  /** Initial source asset code (defaults to `assets[0].code`). */
  defaultFrom?: string;
  /** Initial target asset code (defaults to `assets[1].code`). */
  defaultTo?: string;
  /** Initial source amount (default 250). */
  defaultAmount?: number | null;
  /** Pricing contract: return a live quote (sync or async) for (from, to, amount). */
  getQuote: (from: string, to: string, amount: number) => Promise<ConvertQuote> | ConvertQuote;
  /** Settlement contract: execute the locked quote; throw an Error to show its message inline. */
  onConvert: (quote: ConvertQuote) => Promise<unknown> | unknown;
  /** Optional quick amount chips shown under the source figure (e.g. [100, 500, 1000]). */
  presets?: number[];
  /** BCP 47 locale for number formatting (default "en-US"). */
  locale?: string;
  /** Optional card header title (default "Convert"). */
  title?: string;
  /** Opt-in Web Audio cues (from ui-sounds.ts). */
  sound?: boolean;
}

const BAYER8: Float32Array = (() => {
  const m = [
    [0, 32, 8, 40, 2, 34, 10, 42],
    [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41],
    [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37],
    [63, 31, 55, 23, 61, 29, 53, 21],
  ];
  const out = new Float32Array(64);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) out[(y << 3) | x] = (m[y][x] + 0.5) / 64;
  }
  return out;
})();

const IS_LE = (() => {
  const b = new ArrayBuffer(4);
  new Uint32Array(b)[0] = 0x0a0b0c0d;
  return new Uint8Array(b)[0] === 0x0d;
})();

function packRgba(r: number, g: number, b: number, a: number): number {
  const ri = r < 0 ? 0 : r > 255 ? 255 : r | 0;
  const gi = g < 0 ? 0 : g > 255 ? 255 : g | 0;
  const bi = b < 0 ? 0 : b > 255 ? 255 : b | 0;
  const ai = a < 0 ? 0 : a > 255 ? 255 : a | 0;
  return IS_LE ? ((ai << 24) | (bi << 16) | (gi << 8) | ri) >>> 0 : ((ri << 24) | (gi << 16) | (bi << 8) | ai) >>> 0;
}

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v;
}

function formatAssetAmount(value: number, asset: ConvertAsset, locale: string, compact = false): string {
  const decimals = asset.decimals ?? 2;
  const safe = Number.isFinite(value) ? value : 0;
  const dropDecimals = compact && Number.isInteger(safe);
  const nf = new Intl.NumberFormat(locale, {
    minimumFractionDigits: dropDecimals ? 0 : Math.min(decimals, 2),
    maximumFractionDigits: decimals,
  });
  const formatted = nf.format(safe);
  if (asset.symbol && asset.symbol.length <= 2) {
    return `${asset.symbol}${formatted}`;
  }
  return `${formatted} ${asset.symbol ?? asset.code}`;
}

function formatRateNumber(rate: number, locale: string): string {
  const maxFrac = rate >= 100 ? 2 : rate >= 1 ? 4 : 6;
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: Math.min(2, maxFrac),
    maximumFractionDigits: maxFrac,
  }).format(rate);
}

function sanitizeDraft(raw: string, decimals: number): string {
  let out = "";
  let seenDot = false;
  let fracCount = 0;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch >= "0" && ch <= "9") {
      if (seenDot) {
        if (fracCount >= decimals) continue;
        fracCount++;
      }
      out += ch;
    } else if ((ch === "." || ch === ",") && decimals > 0 && !seenDot) {
      seenDot = true;
      out += out.length === 0 ? "0." : ".";
    }
  }
  // Prevent runaway integer digits
  const [intPart, fracPart] = out.split(".");
  const trimmedInt = intPart.length > 10 ? intPart.slice(0, 10) : intPart;
  return fracPart !== undefined ? `${trimmedInt}.${fracPart}` : trimmedInt;
}

/** 1.5px Bayer settlement pulse on the bottom edge of the card when conversion completes. */
function SettlementFloorPulse({
  trigger,
  tone,
  active,
  reduced,
}: {
  trigger: number;
  tone: "emerald" | "rose";
  active: boolean;
  reduced: boolean;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const lastRef = React.useRef(trigger);

  React.useEffect(() => {
    if (trigger === lastRef.current) return;
    lastRef.current = trigger;
    if (reduced || !active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(120, Math.round(rect.width));
    const cssH = Math.max(20, Math.round(rect.height));
    const cell = 1.5;
    const w = Math.max(48, Math.round(cssW / cell));
    const h = Math.max(12, Math.round(cssH / cell));
    canvas.width = w;
    canvas.height = h;
    const img = ctx.createImageData(w, h);
    const u32 = new Uint32Array(img.data.buffer);

    const rgb: [number, number, number] = tone === "emerald" ? [16, 185, 129] : [239, 68, 68];
    const duration = 640;
    const start = performance.now();
    let raf = 0;

    const frame = (now: number) => {
      const p = clamp((now - start) / duration, 0, 1);
      const env = Math.sin(p * Math.PI);
      const sweepX = p * 1.35 - 0.17;
      u32.fill(0);
      for (let y = 0; y < h; y++) {
        const yFall = Math.pow(y / Math.max(1, h - 1), 1.45);
        for (let x = 0; x < w; x++) {
          const nx = x / Math.max(1, w - 1);
          const wave = Math.exp(-Math.pow((nx - sweepX) / 0.24, 2));
          const density = yFall * env * (0.25 + 0.75 * wave) * 0.72;
          const thr = BAYER8[((y & 7) << 3) | (x & 7)];
          if (density > thr) {
            u32[y * w + x] = packRgba(rgb[0], rgb[1], rgb[2], Math.round(180 * env));
          }
        }
      }
      ctx.putImageData(img, 0, 0);
      if (p < 1) {
        raf = window.requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };

    raf = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, w, h);
    };
  }, [trigger, tone, active, reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-7 w-full [image-rendering:pixelated]"
    />
  );
}

/** Hairline asset selector powered by PillSelect (pill morphs smoothly into its portaled listbox). */
function AssetPill({
  asset,
  assets,
  disabled,
  locale,
  ariaLabel,
  onSelect,
}: {
  asset: ConvertAsset;
  assets: ConvertAsset[];
  disabled?: boolean;
  locale: string;
  ariaLabel: string;
  onSelect: (code: string) => void;
}) {
  const options = React.useMemo<PillOption[]>(
    () =>
      assets.map((item) => ({
        value: item.code,
        label: item.code,
        description:
          item.balance !== undefined
            ? `${item.name} · ${formatAssetAmount(item.balance, item, locale, true)}`
            : item.name,
      })),
    [assets, locale],
  );

  return (
    <PillSelect
      options={options}
      value={asset.code}
      onValueChange={onSelect}
      label={ariaLabel}
      disabled={disabled}
      mono
      size="sm"
      width={228}
      className="h-8! pl-1.5! pr-2.5!"
      renderValue={() => (
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex size-5 items-center justify-center rounded-full border border-border/80 bg-muted/60 font-mono text-[10.5px] font-semibold text-foreground">
            {asset.symbol && asset.symbol.length <= 2 ? asset.symbol : asset.code.slice(0, 2)}
          </span>
          <span className="font-mono text-[12.5px] font-semibold tracking-[0.01em] text-foreground">
            <TextMorph>{asset.code}</TextMorph>
          </span>
        </span>
      )}
    />
  );
}

/** Smooth height fold that keeps its last content while folding shut. */
function Fold({ open, reduced, children }: { open: boolean; reduced: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`grid ${!open ? "pointer-events-none" : ""}`}
      inert={!open}
      style={{
        gridTemplateRows: open ? "1fr" : "0fr",
        opacity: open ? 1 : 0,
        transition: reduced ? "none" : `grid-template-rows 380ms ${EASE_OUT}, opacity 240ms ${EASE_OUT}`,
      }}
    >
      <div className="min-h-0 overflow-clip">{children}</div>
    </div>
  );
}

type ConvertStage = "edit" | "review" | "converting" | "converted";

export function Convert({
  assets,
  defaultFrom,
  defaultTo,
  defaultAmount = 250,
  getQuote,
  onConvert,
  presets,
  locale = "en-US",
  title = "Convert",
  sound = false,
  className = "",
  ...props
}: ConvertProps) {
  const reduced = useInteractionReducedMotion();
  const { ref: rootRef, active: onScreen } = useInteractionActivity<HTMLDivElement>();

  const initialFrom = defaultFrom && assets.some((a) => a.code === defaultFrom) ? defaultFrom : assets[0]?.code ?? "USD";
  const initialTo =
    defaultTo && defaultTo !== initialFrom && assets.some((a) => a.code === defaultTo)
      ? defaultTo
      : assets.find((a) => a.code !== initialFrom)?.code ?? initialFrom;

  const [fromCode, setFromCode] = React.useState(initialFrom);
  const [toCode, setToCode] = React.useState(initialTo);
  const [draft, setDraft] = React.useState(() => (defaultAmount != null && defaultAmount > 0 ? String(defaultAmount) : ""));
  const [stage, setStage] = React.useState<ConvertStage>("edit");
  const [quote, setQuote] = React.useState<ConvertQuote | null>(null);
  const [quoteIssuedAt, setQuoteIssuedAt] = React.useState<number>(0);
  const [quoting, setQuoting] = React.useState(false);
  const [rateDeltaPct, setRateDeltaPct] = React.useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = React.useState<number | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [settledQuote, setSettledQuote] = React.useState<ConvertQuote | null>(null);
  const [pulseSeq, setPulseSeq] = React.useState(0);
  const [pulseTone, setPulseTone] = React.useState<"emerald" | "rose">("emerald");
  const [liveStatus, setLiveStatus] = React.useState("");

  const fromAsset = React.useMemo(() => assets.find((a) => a.code === fromCode) ?? assets[0], [assets, fromCode]);
  const toAsset = React.useMemo(() => assets.find((a) => a.code === toCode) ?? assets[1] ?? assets[0], [assets, toCode]);

  const parsedAmount = React.useMemo(() => {
    const n = Number.parseFloat(draft);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [draft]);

  const overBalance = fromAsset?.balance !== undefined && parsedAmount > fromAsset.balance + 1e-9;
  const shortfall = overBalance && fromAsset?.balance !== undefined ? parsedAmount - fromAsset.balance : 0;

  // Refs for zero-re-render GPU animations
  const leftWingRef = React.useRef<HTMLDivElement | null>(null);
  const rightWingRef = React.useRef<HTMLDivElement | null>(null);
  const swapIconRef = React.useRef<HTMLSpanElement | null>(null);
  const cardShakeRef = React.useRef<HTMLDivElement | null>(null);

  const wingSpringRef = React.useRef<Spring | null>(null);
  const swapSpringRef = React.useRef<Spring | null>(null);
  const swapRotTargetRef = React.useRef(0);
  const wingValueRef = React.useRef(1);
  const lastPairRateRef = React.useRef<{ pair: string; rate: number } | null>(null);
  const reqSeqRef = React.useRef(0);
  const getQuoteRef = React.useRef(getQuote);
  React.useEffect(() => {
    getQuoteRef.current = getQuote;
  }, [getQuote]);

  // Write wing scale directly to DOM
  const applyWings = React.useCallback((ratio: number, urgent: boolean, mode: "live" | "locked" | "settled" = "live") => {
    const r = clamp(ratio, 0, 1);
    wingValueRef.current = r;
    const left = leftWingRef.current;
    const right = rightWingRef.current;
    const color =
      mode === "settled"
        ? "rgb(16 185 129)"
        : mode === "locked"
          ? "var(--primary)"
          : urgent
            ? "rgb(245 158 11)"
            : "color-mix(in oklab, var(--foreground) 48%, transparent)";
    if (left) {
      left.style.transform = `scaleX(${r})`;
      left.style.backgroundColor = color;
    }
    if (right) {
      right.style.transform = `scaleX(${r})`;
      right.style.backgroundColor = color;
    }
  }, []);

  // Quote fetcher (debounced lightly for typing, immediate for pair switches & expiry refreshes)
  const requestQuote = React.useCallback(
    async (fCode: string, tCode: string, amount: number, isRequote = false) => {
      if (amount <= 0) {
        setQuote(null);
        setQuoting(false);
        setRateDeltaPct(null);
        setSecondsLeft(null);
        return;
      }
      const seq = ++reqSeqRef.current;
      setQuoting(true);
      try {
        const res = await getQuoteRef.current(fCode, tCode, amount);
        if (seq !== reqSeqRef.current) return;

        const pairKey = `${fCode}->${tCode}`;
        let delta: number | null = null;
        if (typeof res.deltaPct === "number" && Number.isFinite(res.deltaPct)) {
          delta = res.deltaPct;
        } else if (isRequote && lastPairRateRef.current && lastPairRateRef.current.pair === pairKey && lastPairRateRef.current.rate > 0) {
          const pct = ((res.rate - lastPairRateRef.current.rate) / lastPairRateRef.current.rate) * 100;
          if (Math.abs(pct) >= 0.005) delta = pct;
        }
        lastPairRateRef.current = { pair: pairKey, rate: res.rate };

        const now = Date.now();
        setQuote(res);
        setQuoteIssuedAt(now);
        setRateDeltaPct(delta);
        setSecondsLeft(Math.max(0, Math.ceil((res.expiresAt - now) / 1000)));
        setQuoting(false);

        if (isRequote) {
          setLiveStatus(`Rate updated: 1 ${fCode} equals ${formatRateNumber(res.rate, locale)} ${tCode}`);
          if (sound) playSound("tick", 0.24);
        }
      } catch {
        if (seq !== reqSeqRef.current) return;
        setQuoting(false);
      }
    },
    [locale, sound],
  );

  // Trigger quote whenever inputs change while editing
  React.useEffect(() => {
    if (stage !== "edit") return;
    if (parsedAmount <= 0) {
      const raf = window.requestAnimationFrame(() => {
        setQuote(null);
        setQuoting(false);
        setRateDeltaPct(null);
        setSecondsLeft(null);
      });
      return () => window.cancelAnimationFrame(raf);
    }
    const timer = window.setTimeout(() => {
      void requestQuote(fromCode, toCode, parsedAmount, false);
    }, 110);
    return () => window.clearTimeout(timer);
  }, [fromCode, toCode, parsedAmount, stage, requestQuote]);

  // SIGNATURE MOMENT: Live shrinking hairline clock + auto re-quote on expiry + spring snap taut on lock
  React.useEffect(() => {
    wingSpringRef.current?.stop();

    if (stage === "review" || stage === "converting" || stage === "converted") {
      const wingMode = stage === "converted" ? "settled" : "locked";
      // Snap wings taut to 100% on lock!
      if (reduced) {
        applyWings(1, false, wingMode);
        return;
      }
      const sp = createSpring(
        wingValueRef.current,
        { stiffness: 420, damping: 28 },
        () => applyWings(sp.get(), false, wingMode),
        0.002,
      );
      sp.set(1);
      wingSpringRef.current = sp;
      return () => sp.stop();
    }

    if (!quote || !onScreen) {
      applyWings(quote ? 1 : 0.22, false, "live");
      return;
    }

    const totalMs = Math.max(1000, quote.expiresAt - quoteIssuedAt);
    let raf = 0;
    let lastSec = -1;
    let requoted = false;

    const tick = () => {
      const now = Date.now();
      const remMs = quote.expiresAt - now;
      const ratio = clamp(remMs / totalMs, 0, 1);
      const sec = Math.max(0, Math.ceil(remMs / 1000));
      if (sec !== lastSec) {
        lastSec = sec;
        setSecondsLeft(sec);
      }
      applyWings(reduced ? (ratio > 0 ? 1 : 0) : ratio, remMs <= 3000 && remMs > 0, "live");

      if (remMs <= 0 && !requoted) {
        requoted = true;
        void requestQuote(fromCode, toCode, parsedAmount, true);
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [quote, quoteIssuedAt, stage, onScreen, reduced, applyWings, requestQuote, fromCode, toCode, parsedAmount]);

  // Damped horizontal recoil helper for errors
  const recoilCard = React.useCallback(() => {
    if (reduced || !cardShakeRef.current) return;
    const el = cardShakeRef.current;
    const start = performance.now();
    const duration = 360;
    const step = (now: number) => {
      const t = clamp((now - start) / duration, 0, 1);
      const x = Math.sin(t * Math.PI * 5) * (1 - t) * 5.5;
      el.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
      if (t < 1) window.requestAnimationFrame(step);
      else el.style.transform = "";
    };
    window.requestAnimationFrame(step);
  }, [reduced]);

  const handleSwapDirection = () => {
    if (stage !== "edit") return;
    setFromCode(toCode);
    setToCode(fromCode);
    setErrorMsg(null);
    setRateDeltaPct(null);
    if (sound) playSound("pop", 0.3);

    swapRotTargetRef.current += 180;
    if (!reduced && swapIconRef.current) {
      swapSpringRef.current?.stop();
      const iconEl = swapIconRef.current;
      const sp = createSpring(
        swapRotTargetRef.current - 180,
        { stiffness: 340, damping: 22 },
        () => {
          iconEl.style.transform = `rotate(${sp.get().toFixed(1)}deg)`;
        },
        0.2,
      );
      sp.set(swapRotTargetRef.current);
      swapSpringRef.current = sp;
    }
  };

  const handleSelectFrom = (code: string) => {
    if (code === toCode) {
      handleSwapDirection();
      return;
    }
    setFromCode(code);
    setErrorMsg(null);
    setRateDeltaPct(null);
  };

  const handleSelectTo = (code: string) => {
    if (code === fromCode) {
      handleSwapDirection();
      return;
    }
    setToCode(code);
    setErrorMsg(null);
    setRateDeltaPct(null);
  };

  const handleEnterReview = () => {
    if (!quote || parsedAmount <= 0 || overBalance) return;
    setErrorMsg(null);
    setStage("review");
    setLiveStatus("Quote locked for review");
    if (sound) playSound("drop", 0.34);
  };

  const handleConfirmConvert = async () => {
    if (!quote) return;
    setStage("converting");
    setErrorMsg(null);
    try {
      await onConvert(quote);
      setSettledQuote(quote);
      setStage("converted");
      setPulseTone("emerald");
      setPulseSeq((n) => n + 1);
      setLiveStatus(
        `Converted ${formatAssetAmount(quote.fromAmount, fromAsset, locale)} to ${formatAssetAmount(quote.toAmount, toAsset, locale)}`,
      );
      if (sound) playSound("success", 0.42);
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : "Conversion could not be completed. Try again.";
      setErrorMsg(msg);
      setStage("review");
      setPulseTone("rose");
      setPulseSeq((n) => n + 1);
      recoilCard();
      setLiveStatus(msg);
      if (sound) playSound("error", 0.38);
    }
  };

  const handleResetAfterConvert = () => {
    setSettledQuote(null);
    setErrorMsg(null);
    setStage("edit");
    if (parsedAmount > 0) {
      void requestQuote(fromCode, toCode, parsedAmount, false);
    }
  };

  // Auto-scale typography class so large numbers never wrap or clip
  const figureSizeClass =
    draft.length > 10
      ? "text-[21px]"
      : draft.length > 7
        ? "text-[26px]"
        : "text-[32px]";

  const locked = stage === "review" || stage === "converting" || stage === "converted";
  const canReview = stage === "edit" && Boolean(quote) && parsedAmount > 0 && !overBalance && !quoting;

  const toDecimals = toAsset?.decimals ?? 2;
  const toPrefix = toAsset?.symbol && toAsset.symbol.length <= 2 ? toAsset.symbol : "";
  const rateMaxFrac = quote ? (quote.rate >= 100 ? 2 : quote.rate >= 1 ? 4 : 6) : 4;
  const feeText = quote
    ? quote.feeLabel
      ? quote.feeLabel
      : quote.fee && quote.fee > 0 && fromAsset
        ? `Fee ${formatAssetAmount(quote.fee, fromAsset, locale)}`
        : "Zero fee"
    : "";

  const ctaLabel =
    stage === "converted"
      ? "New conversion"
      : stage === "converting"
        ? "Converting…"
        : stage === "review" && quote && toAsset
          ? `Convert to ${formatAssetAmount(quote.toAmount, toAsset, locale)}`
          : overBalance
            ? `Insufficient ${fromCode} balance`
            : parsedAmount <= 0
              ? "Enter an amount"
              : quoting && !quote
                ? "Getting live quote…"
                : "Review conversion";

  const [lastError, setLastError] = React.useState("");
  if (errorMsg && errorMsg !== lastError) setLastError(errorMsg);
  const [lastShortfall, setLastShortfall] = React.useState("");
  if (overBalance && fromAsset) {
    const s = `Exceeds balance by ${formatAssetAmount(shortfall, fromAsset, locale)}`;
    if (s !== lastShortfall) setLastShortfall(s);
  }

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={title}
      data-stage={stage}
      data-locked={locked ? "true" : "false"}
      className={`relative w-full max-w-[430px] rounded-[18px] border border-border bg-card text-card-foreground shadow-[inset_0_0.5px_0_rgb(255_255_255/0.75)] dark:shadow-[inset_0_0.5px_0_rgb(255_255_255/0.06)] ${className}`}
      {...props}
    >
      <div aria-hidden="true" data-natural-width className="grid h-0" style={{ gridTemplateColumns: "minmax(0, 430px)" }} />
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[17px]">
        <SettlementFloorPulse trigger={pulseSeq} tone={pulseTone} active={onScreen} reduced={reduced} />
      </div>

      <div ref={cardShakeRef} className="@container relative z-10 flex w-full flex-col">
        {/* Header bar */}
        <div className="flex items-center justify-between border-b border-border/80 px-4 py-3">
          <span className="text-[13px] font-medium tracking-[-0.01em] text-foreground">{title}</span>
          <div className="flex items-center gap-2 text-[11.5px] text-muted-foreground">
            {stage === "edit" && secondsLeft !== null && quote && (
              <span className="inline-flex items-center gap-1 font-mono tabular-nums" data-quote-countdown={secondsLeft}>
                <span
                  className={`size-1.5 rounded-full transition-colors ${
                    secondsLeft <= 3 ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                />
                <NumberRoll value={secondsLeft} direction="down" suffix="s" duration={480} />
              </span>
            )}
            {stage === "edit" && quote && (
              <button
                type="button"
                aria-label="Refresh quote"
                title="Refresh quote now"
                onClick={() => void requestQuote(fromCode, toCode, parsedAmount, true)}
                className={`inline-flex size-6 cursor-pointer items-center justify-center rounded-[7px] text-muted-foreground hover:bg-accent hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <RefreshCw className={`size-3.5 ${quoting ? "animate-spin" : ""}`} strokeWidth={2} />
              </button>
            )}
            {locked && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium transition-colors duration-200 ${
                  stage === "converted"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-foreground/20 bg-accent text-foreground"
                }`}
              >
                {stage === "converted" ? (
                  <Check className="size-3" strokeWidth={2.4} />
                ) : (
                  <Lock className="size-2.5" strokeWidth={2.2} />
                )}
                <TextMorph>{stage === "converted" ? "Settled" : stage === "converting" ? "Settling…" : "Quote locked"}</TextMorph>
              </span>
            )}
          </div>
        </div>

        {/* TOP PANE: You pay */}
        <div className="flex flex-col px-4 pb-4 pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-2 text-[11.5px]">
            <span className="text-muted-foreground">You pay</span>
            {fromAsset?.balance !== undefined && (
              <div className="flex items-center gap-1.5">
                <span className={`font-mono tabular-nums transition-colors ${overBalance ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}`}>
                  Available <TextMorph>{formatAssetAmount(fromAsset.balance, fromAsset, locale)}</TextMorph>
                </span>
                {stage === "edit" && (
                  <button
                    type="button"
                    onClick={() => {
                      const maxStr = String(fromAsset.balance);
                      setDraft(maxStr);
                      setErrorMsg(null);
                      if (sound) playSound("tick", 0.28);
                    }}
                    className={`cursor-pointer rounded-[6px] border border-border bg-background px-1.5 py-0.5 text-[10.5px] font-medium text-foreground hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    Max
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            {fromAsset && (
              <AssetPill
                asset={fromAsset}
                assets={assets}
                disabled={stage !== "edit"}
                locale={locale}
                ariaLabel="Source currency"
                onSelect={handleSelectFrom}
              />
            )}

            <label className="flex min-w-0 flex-1 cursor-text items-baseline justify-end">
              {fromAsset?.symbol && fromAsset.symbol.length <= 2 && (
                <span
                  aria-hidden="true"
                  className={`mr-0.5 select-none font-mono font-semibold leading-none tracking-[-0.03em] transition-colors ${figureSizeClass} ${
                    overBalance ? "text-red-500" : draft ? "text-foreground" : "text-muted-foreground/40"
                  }`}
                >
                  <TextMorph>{fromAsset.symbol}</TextMorph>
                </span>
              )}
              <span className="inline-grid max-w-full items-baseline">
                <span
                  aria-hidden="true"
                  className={`invisible col-start-1 row-start-1 whitespace-pre font-mono font-semibold leading-none tracking-[-0.03em] tabular-nums ${figureSizeClass}`}
                >
                  {draft || "0.00"}
                </span>
                <input
                  type="text"
                  size={1}
                  inputMode="decimal"
                  aria-label="Amount to convert"
                  aria-invalid={overBalance || undefined}
                  disabled={stage !== "edit"}
                  placeholder="0.00"
                  value={draft}
                  onChange={(e) => {
                    const next = sanitizeDraft(e.currentTarget.value, fromAsset?.decimals ?? 2);
                    setDraft(next);
                    setErrorMsg(null);
                  }}
                  className={`col-start-1 row-start-1 w-0 min-w-full bg-transparent text-right font-mono font-semibold leading-none tracking-[-0.03em] tabular-nums transition-[font-size,color] duration-150 placeholder:text-muted-foreground/35 focus:outline-none disabled:opacity-90 ${figureSizeClass} ${
                    overBalance ? "text-red-600 dark:text-red-400" : "text-foreground"
                  }`}
                />
              </span>
            </label>
          </div>

          <Fold open={Boolean(overBalance && fromAsset)} reduced={reduced}>
            <p role="alert" className="pt-2 text-right text-[11.5px] font-medium text-red-600 dark:text-red-400">
              <TextMorph animateWidth={false}>{lastShortfall}</TextMorph>
            </p>
          </Fold>

          <Fold open={Boolean(presets && presets.length > 0 && stage === "edit")} reduced={reduced}>
            {presets && presets.length > 0 && (
              <div className="flex flex-wrap items-center justify-end gap-1 pt-2.5">
                {presets.map((amt) => {
                  const active = Math.abs(parsedAmount - amt) < 1e-9;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setDraft(String(amt));
                        setErrorMsg(null);
                        if (sound) playSound("tick", 0.25);
                      }}
                      className={`cursor-pointer rounded-[7px] border px-2 py-0.5 font-mono text-[11px] tabular-nums transition-colors ${
                        active
                          ? "border-foreground/25 bg-accent text-foreground"
                          : "border-border/75 bg-background text-muted-foreground hover:text-foreground"
                      } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                    >
                      <TextMorph>{fromAsset ? formatAssetAmount(amt, fromAsset, locale, true) : String(amt)}</TextMorph>
                    </button>
                  );
                })}
              </div>
            )}
          </Fold>
        </div>

        {/* SIGNATURE MOMENT: The Rate Hairline Clock (shortens symmetrically inward toward the centre rate pill, snaps taut on lock) */}
        <div className="relative flex h-8 items-center px-4" data-rate-clock="true">
          {/* Passive hairline track */}
          <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border/75" />

          {/* Left live wing: shrinks from left outer edge inward toward centre (origin-right) */}
          <div className="relative mr-2 h-[2px] flex-1 overflow-hidden">
            <div
              ref={leftWingRef}
              aria-hidden="true"
              className="h-full w-full origin-right will-change-transform"
              style={{ transform: "scaleX(1)", backgroundColor: "color-mix(in oklab, var(--foreground) 48%, transparent)" }}
            />
          </div>

          {/* Centre opaque rate pill + swap trigger */}
          <div className="relative z-10 flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-1.5 py-0.5 shadow-[inset_0_0.5px_0_rgb(255_255_255/0.75)] dark:shadow-[inset_0_0.5px_0_rgb(255_255_255/0.06)]">
            <button
              type="button"
              disabled={stage !== "edit"}
              aria-label="Swap currencies"
              title="Swap currencies"
              onClick={handleSwapDirection}
              className={`inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground disabled:cursor-default disabled:opacity-45 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
            >
              <span ref={swapIconRef} className="inline-flex">
                <ArrowUpDown className="size-3" strokeWidth={2.1} />
              </span>
            </button>

            <span className="pr-1.5 font-mono text-[11px] font-medium tabular-nums text-foreground" data-rate-pill="true">
              {quote ? (
                <span className="inline-flex items-center gap-1.5">
                  {locked && <Lock className="size-2.5 text-muted-foreground" strokeWidth={2.2} />}
                  <span className="inline-flex items-center gap-1">
                    <span>1</span>
                    <TextMorph>{fromCode}</TextMorph>
                    <span>=</span>
                    <NumberRoll
                      value={quote.rate}
                      locales={locale}
                      format={{ minimumFractionDigits: Math.min(2, rateMaxFrac), maximumFractionDigits: rateMaxFrac }}
                      duration={520}
                    />
                    <TextMorph>{toCode}</TextMorph>
                  </span>
                  {rateDeltaPct !== null && Math.abs(rateDeltaPct) >= 0.005 && (
                    <span
                      data-rate-delta={rateDeltaPct > 0 ? "up" : "down"}
                      className={`rounded-full px-1.5 py-0 text-[10px] font-semibold ${
                        rateDeltaPct > 0
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-red-500/15 text-red-700 dark:text-red-300"
                      }`}
                    >
                      <NumberRoll
                        value={Math.abs(rateDeltaPct)}
                        prefix={rateDeltaPct > 0 ? "+" : "-"}
                        suffix="%"
                        format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
                        duration={440}
                      />
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-muted-foreground">
                  <TextMorph>{quoting ? "Fetching rate…" : "Enter amount"}</TextMorph>
                </span>
              )}
            </span>
          </div>

          {/* Right live wing: shrinks from right outer edge inward toward centre (origin-left) */}
          <div className="relative ml-2 h-[2px] flex-1 overflow-hidden">
            <div
              ref={rightWingRef}
              aria-hidden="true"
              className="h-full w-full origin-left will-change-transform"
              style={{ transform: "scaleX(1)", backgroundColor: "color-mix(in oklab, var(--foreground) 48%, transparent)" }}
            />
          </div>
        </div>

        {/* BOTTOM PANE: You receive */}
        <div className="flex flex-col gap-2 bg-muted/15 px-4 pb-4 pt-4">
          <div className="flex items-center justify-between gap-2 text-[11.5px]">
            <span className="text-muted-foreground">You receive</span>
            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
              <TextMorph>{feeText}</TextMorph>
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            {toAsset && (
              <AssetPill
                asset={toAsset}
                assets={assets}
                disabled={stage !== "edit"}
                locale={locale}
                ariaLabel="Target currency"
                onSelect={handleSelectTo}
              />
            )}

            <div className="min-w-0 flex-1 text-right">
              {quote && toAsset ? (
                <NumberRoll
                  value={quote.toAmount}
                  locales={locale}
                  prefix={toPrefix}
                  format={{ minimumFractionDigits: Math.min(toDecimals, 2), maximumFractionDigits: toDecimals }}
                  duration={580}
                  className={`font-mono font-semibold leading-none tracking-[-0.03em] text-foreground transition-opacity ${
                    String(Math.round(quote.toAmount)).length > 7 ? "text-[25px]" : "text-[30px]"
                  } ${quoting ? "opacity-55" : "opacity-100"}`}
                />
              ) : (
                <span className="font-mono text-[30px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-muted-foreground/35">
                  {toPrefix ? `${toPrefix}0.00` : "0.00"}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* LOCKED REVIEW BREAKDOWN (smooth grid-template-rows fold) */}
        <Fold open={Boolean((stage === "review" || stage === "converting") && quote && fromAsset && toAsset)} reduced={reduced}>
          {quote && fromAsset && toAsset && (
            <div className="border-t border-border/80 bg-background/60 px-4 py-3 text-[12px]">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Locked rate</span>
                  <span className="font-mono tabular-nums text-foreground">
                    1 {fromCode} = {formatRateNumber(quote.rate, locale)} {toCode}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Conversion fee</span>
                  <span className="font-mono tabular-nums text-foreground">
                    {quote.fee && quote.fee > 0 ? formatAssetAmount(quote.fee, fromAsset, locale) : "Included"}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between border-t border-border/70 pt-1.5 font-medium">
                  <span className="text-foreground">Guaranteed payout</span>
                  <span className="font-mono tabular-nums text-foreground">
                    {formatAssetAmount(quote.toAmount, toAsset, locale)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </Fold>

        {/* SETTLED RECEIPT (smooth grid-template-rows fold) */}
        <Fold open={Boolean(stage === "converted" && settledQuote && fromAsset && toAsset)} reduced={reduced}>
          {settledQuote && fromAsset && toAsset && (
            <div className="border-t border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-3 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-emerald-700 dark:text-emerald-300">
                  {formatAssetAmount(settledQuote.fromAmount, fromAsset, locale)} →{" "}
                  {formatAssetAmount(settledQuote.toAmount, toAsset, locale)}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  @ {formatRateNumber(settledQuote.rate, locale)}
                </span>
              </div>
            </div>
          )}
        </Fold>

        {/* INLINE ERROR (smooth grid-template-rows fold) */}
        <Fold open={Boolean(errorMsg)} reduced={reduced}>
          <div role="alert" className="flex items-center gap-2 border-t border-red-500/25 bg-red-500/[0.07] px-4 py-2.5 text-[12px] text-red-700 dark:text-red-300">
            <AlertCircle className="size-3.5 shrink-0" strokeWidth={2} />
            <TextMorph animateWidth={false}>{errorMsg ?? lastError}</TextMorph>
          </div>
        </Fold>

        {/* ACTION FOOTER: one continuous CTA bar with smooth Edit reveal & TextMorph labels */}
        <div className="border-t border-border/80 px-4 py-3">
          <div className="flex items-center">
            <div
              className="grid shrink-0"
              inert={stage !== "review" && stage !== "converting"}
              style={{
                gridTemplateColumns: stage === "review" || stage === "converting" ? "1fr" : "0fr",
                opacity: stage === "review" || stage === "converting" ? 1 : 0,
                transition: reduced ? "none" : `grid-template-columns 360ms ${EASE_OUT}, opacity 200ms ${EASE_OUT}`,
              }}
            >
              <div className="min-w-0 overflow-hidden">
                <div className="pr-2">
                  <button
                    type="button"
                    disabled={stage === "converting"}
                    onClick={() => {
                      setStage("edit");
                      setErrorMsg(null);
                      if (sound) playSound("fold", 0.25);
                    }}
                    className={`flex h-10 cursor-pointer items-center justify-center rounded-[11px] border border-border bg-background px-3.5 text-[12.5px] font-medium text-foreground hover:bg-accent disabled:opacity-40 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    Edit
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={(stage === "edit" && !canReview) || stage === "converting"}
              onClick={() => {
                if (stage === "edit") handleEnterReview();
                else if (stage === "review") void handleConfirmConvert();
                else if (stage === "converted") handleResetAfterConvert();
              }}
              className={`flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] px-4 text-[13px] font-medium transition-[background-color,color,border-color,opacity,scale] duration-200 disabled:cursor-not-allowed disabled:opacity-35 ${
                stage === "converted"
                  ? "border border-border bg-background text-foreground hover:bg-accent"
                  : "bg-primary text-primary-foreground hover:opacity-90"
              } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
            >
              {stage === "converting" && <Loader2 className="size-4 shrink-0 animate-spin" strokeWidth={2.2} />}
              <TextMorph>{ctaLabel}</TextMorph>
            </button>
          </div>
        </div>
      </div>

      <span className="sr-only" role="status" aria-live="polite">
        {liveStatus}
      </span>
    </div>
  );
}

export default Convert;
