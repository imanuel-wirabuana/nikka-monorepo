// Hairline UI · skyline-footer · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { FooterCaption, FooterLockup, FooterNav, plateColors, resolveColor, type FooterColumn, type FooterLink } from "./footer-parts";
import { buildSkylinePalette, readSkylineRgb, SkylineEngine, type SkylinePreset } from "./skyline-matrix";
import { useInteractionReducedMotion } from "./ui-interaction-motion";

/*
 * A footer set in a city at night, drawn on a 6px grid. The text sits in the sky; the towers
 * build up from the foot when the footer comes into view, then live on their own: windows
 * switch on and off, beacons blink on the spires, a plane crosses now and then. Reading a
 * column lights the district under it, the pointer wakes windows near it, and a click in
 * the sky sends a plane across.
 */

export type SkylineLink = FooterLink;
export type SkylineColumn = FooterColumn;

export interface SkylineCity {
  /** The city's name, shown with its local time in the small print, e.g. "San Francisco". */
  label: string;
  /** IANA time zone, e.g. "America/Los_Angeles". */
  timeZone: string;
}

export interface SkylineFooterProps {
  /** Brand name: shown in the lockup, and it seeds the skyline so every brand gets its own city. */
  brand: string;
  /** Optional logo beside the name. */
  logo?: React.ReactNode;
  /** One short line about the product. */
  tagline?: string;
  /** The main action under the tagline. */
  action?: SkylineLink;
  /** Link columns. */
  columns?: SkylineColumn[];
  /** Optional local clock beside the copyright. */
  city?: SkylineCity;
  /** The shape of the skyline. */
  preset?: SkylinePreset;
  /** "auto" follows the theme (a pale dusk city in light); "night" keeps the night plate on any page. */
  tone?: "auto" | "night";
  /** Window and beacon light. Any CSS colour or token. Defaults to `var(--chart-5)`. */
  accent?: string;
  /** Copyright line. */
  legal?: string;
  /** Small links beside the copyright. */
  legalLinks?: SkylineLink[];
  className?: string;
}

const NO_COLUMNS: SkylineColumn[] = [];
const NO_LINKS: SkylineLink[] = [];
const DEFAULT_ACCENT = "var(--chart-5, var(--primary))";

function DefaultMark() {
  return (
    <svg viewBox="0 0 26 26" className="size-[26px] shrink-0" aria-hidden="true">
      <rect x="0.5" y="0.5" width="25" height="25" rx="6.5" fill="color-mix(in oklab, currentColor 7%, transparent)" stroke="color-mix(in oklab, currentColor 20%, transparent)" />
      <rect x="6" y="13" width="3.5" height="7" rx="0.5" fill="currentColor" opacity="0.45" />
      <rect x="11.25" y="6" width="3.5" height="14" rx="0.5" fill="var(--fp-accent)" />
      <rect x="16.5" y="10" width="3.5" height="10" rx="0.5" fill="currentColor" opacity="0.7" />
    </svg>
  );
}

function formatClock(city: SkylineCity, now: Date): string {
  try {
    const t = new Intl.DateTimeFormat("en-US", { timeZone: city.timeZone, hour: "numeric", minute: "2-digit" }).format(now).toLowerCase();
    return `${t} in ${city.label}`;
  } catch {
    return city.label;
  }
}

export function SkylineFooter({
  brand,
  logo,
  tagline,
  action,
  columns = NO_COLUMNS,
  city,
  preset = "metropolis",
  tone = "auto",
  accent = DEFAULT_ACCENT,
  legal,
  legalLinks = NO_LINKS,
  className = "",
}: SkylineFooterProps) {
  const reduced = useInteractionReducedMotion();
  const plateRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const clockRef = React.useRef<HTMLSpanElement>(null);
  const engineRef = React.useRef<SkylineEngine | null>(null);
  const cityRef = React.useRef(city);

  React.useLayoutEffect(() => {
    cityRef.current = city;
  });

  // The clock is written straight into its node once a minute, after mount, so the server's time
  // zone never shows and React never re-renders for it.
  React.useEffect(() => {
    if (!city) return;
    let timer = 0;
    const tick = () => {
      const current = cityRef.current;
      if (!current || !clockRef.current) return;
      clockRef.current.textContent = formatClock(current, new Date());
      timer = window.setTimeout(tick, 60000 - (Date.now() % 60000) + 20);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [city]);

  React.useEffect(() => {
    const plate = plateRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!plate || !stage || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const readPalette = () => {
      const css = getComputedStyle(plate);
      const bg = readSkylineRgb(css.backgroundColor, [0.05, 0.05, 0.05]);
      const fg = readSkylineRgb(css.color, [0.94, 0.92, 0.89]);
      const accentRgb = readSkylineRgb(resolveColor(plate, "var(--fp-accent)"), [0.91, 0.66, 0.29]);
      return buildSkylinePalette(bg, fg, accentRgb, tone === "night");
    };

    const engine = new SkylineEngine(readPalette(), brand, preset);
    engineRef.current = engine;

    let raf = 0;
    let visible = false;
    let hidden = document.hidden;
    let disposed = false;
    let lastTime = performance.now();

    const measure = () => {
      if (disposed) return;
      const box = plate.getBoundingClientRect();
      const city = stage.getBoundingClientRect();
      const w = Math.max(1, Math.round(box.width));
      const h = Math.max(1, Math.round(box.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      engine.setPalette(readPalette());
      engine.resize(w, h, dpr, (box.bottom - city.top) / h);
      if (reduced) {
        engine.setRevealedImmediate();
        engine.draw(ctx);
      }
    };

    const loop = (now: number) => {
      raf = 0;
      if (disposed || !visible || hidden || reduced) return;
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      engine.step(dt, now / 1000, false);
      engine.draw(ctx);
      raf = requestAnimationFrame(loop);
    };

    const kick = () => {
      if (disposed || reduced) return;
      if (visible && !hidden && !raf) {
        lastTime = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    measure();
    plate.dataset.ready = "";

    const ro = new ResizeObserver(() => measure());
    ro.observe(plate);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          engine.startReveal(performance.now() / 1000);
          if (reduced) {
            engine.setRevealedImmediate();
            engine.draw(ctx);
          } else {
            kick();
          }
        }
      },
      { threshold: 0.15 },
    );
    io.observe(plate);

    const onVis = () => {
      hidden = document.hidden;
      if (!hidden) kick();
    };
    document.addEventListener("visibilitychange", onVis);

    const mo = new MutationObserver(() => {
      engine.setPalette(readPalette());
      if (reduced) engine.draw(ctx);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });

    const onMove = (e: PointerEvent) => {
      if (reduced || e.pointerType === "touch") return;
      const r = plate.getBoundingClientRect();
      const nx = (e.clientX - r.left) / Math.max(1, r.width);
      const ny = (e.clientY - r.top) / Math.max(1, r.height);
      engine.setPointer(nx, ny, nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1);
    };
    const onLeave = () => engine.setPointer(0, 0, false);
    // A click in the sky sends a plane across; clicks on links never do.
    const onDown = (e: PointerEvent) => {
      if (reduced || (e.target as Element | null)?.closest("a, button")) return;
      const r = plate.getBoundingClientRect();
      const nx = (e.clientX - r.left) / Math.max(1, r.width);
      const ny = (e.clientY - r.top) / Math.max(1, r.height);
      if (nx >= 0 && nx <= 1) engine.dispatchAircraft(nx, ny);
    };

    plate.addEventListener("pointermove", onMove);
    plate.addEventListener("pointerleave", onLeave);
    plate.addEventListener("pointerdown", onDown);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      plate.removeEventListener("pointermove", onMove);
      plate.removeEventListener("pointerleave", onLeave);
      plate.removeEventListener("pointerdown", onDown);
      engineRef.current = null;
      delete plate.dataset.ready;
    };
  }, [brand, preset, tone, accent, reduced]);

  const focusDistrict = (el: HTMLElement | null) => {
    const plate = plateRef.current;
    const engine = engineRef.current;
    if (!plate || !engine || reduced) return;
    if (!el) {
      engine.setDistrict(null);
      return;
    }
    const pr = plate.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    engine.setDistrict((er.left + er.width * 0.5 - pr.left) / Math.max(1, pr.width));
  };

  return (
    <footer className={`w-full max-w-[1200px] ${className}`}>
      <div aria-hidden="true" data-natural-width className="grid h-0" style={{ gridTemplateColumns: "minmax(0, 1200px)" }} />
      <div className="@container w-full">
        <div ref={plateRef} className="group/plate relative isolate touch-pan-y overflow-clip rounded-[28px]" style={plateColors(tone === "night", accent)}>
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-500 group-data-[ready]/plate:opacity-100"
          />

          <div className="grid grid-cols-1 gap-x-10 gap-y-9 px-[max(20px,5cqi)] pt-[clamp(28px,4.5cqi,56px)] @[700px]:grid-cols-[minmax(0,1fr)_auto]">
            <FooterLockup logo={logo ?? <DefaultMark />} name={brand} tagline={tagline} action={action} />
            <FooterNav columns={columns} onAim={(el) => focusDistrict(el)} />
          </div>

          {/* The city rises in this space; the canvas behind the whole plate draws it. */}
          <div ref={stageRef} aria-hidden="true" className="mt-[clamp(8px,2cqi,24px)] h-[clamp(200px,30cqi,360px)] w-full" />

          <FooterCaption
            legal={legal}
            links={legalLinks}
            note={city ? <span ref={clockRef} className="tabular-nums opacity-80" /> : undefined}
            className="relative px-[max(20px,5cqi)] pb-[clamp(18px,2.4cqi,26px)] pt-3"
          />
        </div>
      </div>
    </footer>
  );
}
