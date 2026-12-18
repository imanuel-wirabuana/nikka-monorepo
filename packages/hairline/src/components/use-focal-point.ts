// Hairline UI · focal-point · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { createSpring, useInteractionReducedMotion } from "./ui-interaction-motion";
import { centre, clampPoint, focalCrop, type FocusFrame, type FocusPoint } from "./focal-point-layout";

type Drag = {
  id: number;
  rect: DOMRect;
  offset: FocusPoint;
  start: FocusPoint;
  moved: boolean;
  handle: boolean;
  touch: boolean;
};

export type FocusControls = {
  value?: FocusPoint;
  defaultValue?: FocusPoint;
  onPreview?: (point: FocusPoint) => void;
  onChange?: (point: FocusPoint) => void;
};

const translate = (x: number, y: number) => `translate3d(${x * 100}%,${y * 100}%,0)`;
const tuning = { stiffness: 540, damping: 44 };

export function useFocalPoint({ value, defaultValue, onPreview, onChange }: FocusControls, aspect: number, frames: readonly FocusFrame[]) {
  const [own, setOwn] = React.useState(defaultValue ?? centre);
  const point = clampPoint(value ?? own);
  const root = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<Drag | null>(null);
  const reduced = useInteractionReducedMotion();
  const move = React.useRef<(to: FocusPoint, snap: boolean) => void>(() => {});
  const shown = React.useRef(point);
  const [held, setHeld] = React.useState(false);

  React.useLayoutEffect(() => {
    const el = root.current;
    if (!el || !aspect) return;
    const pin = el.querySelector<HTMLElement>("[data-pin]")!;
    const readout = el.querySelector<HTMLElement>("[data-coordinates]")!;
    const images = el.querySelectorAll<HTMLElement>("[data-preview]");
    const outlines = el.querySelectorAll<HTMLElement>("[data-outline]");
    const x = createSpring(shown.current.x, tuning, paint, 0.0001);
    const y = createSpring(shown.current.y, tuning, paint, 0.0001);
    function paint() {
      const next = clampPoint({ x: x.get(), y: y.get() });
      shown.current = next;
      pin.style.transform = translate(next.x, next.y);
      const coords = `${Math.round(next.x * 100)}% · ${Math.round(next.y * 100)}%`;
      if (readout.textContent !== coords) readout.textContent = coords;
      frames.forEach((frame, i) => {
        const crop = focalCrop(next, aspect, frame.aspect);
        images[i].style.transform = translate(-crop.x, -crop.y);
        outlines[i].style.transform = translate(crop.x / crop.width, crop.y / crop.height);
      });
    }
    move.current = (to, snap) => {
      if (snap) { x.jump(to.x); y.jump(to.y); }
      else { x.set(to.x); y.set(to.y); }
    };
    paint();
    return () => {
      x.stop();
      y.stop();
      move.current = () => {};
    };
  }, [aspect, frames]);

  React.useLayoutEffect(() => {
    if (!drag.current) move.current(point, reduced);
  }, [point.x, point.y, held, frames, reduced, aspect]); // eslint-disable-line react-hooks/exhaustive-deps

  function commit(next: FocusPoint) {
    const to = clampPoint(next);
    if (value === undefined) setOwn(to);
    onChange?.(to);
  }

  function cancel() {
    if (!drag.current) return;
    drag.current = null;
    setHeld(false);
    move.current(point, reduced);
    onPreview?.(point);
  }

  function locate(event: React.PointerEvent, d: Drag) {
    return clampPoint({
      x: (event.clientX - d.rect.left) / d.rect.width - d.offset.x,
      y: (event.clientY - d.rect.top) / d.rect.height - d.offset.y,
    });
  }

  const surface: React.HTMLAttributes<HTMLDivElement> = {
    onPointerDown(event) {
      if (event.button !== 0 || !event.isPrimary || drag.current) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const handle = (event.target as Element).closest("[data-handle]") !== null;
      const start = { x: event.clientX, y: event.clientY };
      const offset = handle ? {
        x: (start.x - rect.left) / rect.width - shown.current.x,
        y: (start.y - rect.top) / rect.height - shown.current.y,
      } : { x: 0, y: 0 };
      drag.current = { id: event.pointerId, start, rect, handle, offset, moved: false, touch: event.pointerType === "touch" };
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.querySelector<HTMLElement>("[data-handle]")?.focus({ preventScroll: true });
      if (handle) move.current(shown.current, true);
      setHeld(true);
    },
    onPointerMove(event) {
      const d = drag.current;
      if (!d || d.id !== event.pointerId) return;
      if (!d.moved && Math.hypot(event.clientX - d.start.x, event.clientY - d.start.y) < 3) return;
      d.moved = true;
      if (d.touch && !d.handle) return;
      const next = locate(event, d);
      move.current(next, true);
      onPreview?.(next);
    },
    onPointerUp(event) {
      const d = drag.current;
      if (!d || d.id !== event.pointerId) return;
      if (d.touch && !d.handle && d.moved) return cancel();
      drag.current = null;
      setHeld(false);
      if (!d.handle || d.moved) commit(locate(event, d));
    },
    onLostPointerCapture(event) {
      if (drag.current?.id === event.pointerId) cancel();
    },
    onPointerCancel(event) {
      if (drag.current?.id === event.pointerId) cancel();
    },
    onKeyDown(event) {
      if (event.key === "Escape" && drag.current) {
        event.stopPropagation();
        cancel();
        return;
      }
      if (drag.current) return;
      const step = event.shiftKey ? 0.1 : 0.01;
      const next = { ...point };
      switch (event.key) {
        case "ArrowLeft": next.x -= step; break;
        case "ArrowRight": next.x += step; break;
        case "ArrowUp": next.y -= step; break;
        case "ArrowDown": next.y += step; break;
        case "Home": next.x = next.y = 0.5; break;
        default: return;
      }
      event.preventDefault();
      commit(next);
    },
  };
  return { root, point, surface, held, reset: () => commit(centre) };
}
