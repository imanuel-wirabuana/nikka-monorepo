// Hairline UI · drain-away · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

/* ─────────────────────────────────────────────────────────
 * DRAIN AWAY: it spirals into its own centre
 *
 * One call on any element: `await drainAway(element)`. The edges
 * let go first and everything spirals into a point at the middle,
 * shrinking as it goes. For moves where the thing went somewhere:
 * archive, move to a folder, send. `undoAway(element)` spins it
 * back out.
 *
 * Nothing about your app is taken over: no list, no toast, no
 * timer, no API. Pictures (an <img>, <canvas> or <video>, or an
 * element holding one) are drawn grain by grain from their real
 * pixels in a layer over the page while the element itself is
 * hidden in place; anything else, or a picture from another
 * origin without CORS, keeps its own element behind a moving
 * mask with grains in its own colours.
 * ───────────────────────────────────────────────────────── */

import { isAway, playAway, undoAway, type AwayOptions } from "./image-grains";

export type { AwayOptions };
export { isAway, undoAway };

/** Removes the element. Resolves true once it has gone (it stays hidden in place until you remove it), or false if undoAway brought it back first. */
export function drainAway(element: HTMLElement | null | undefined, options?: AwayOptions): Promise<boolean> {
  return playAway(element, "drain", options);
}
