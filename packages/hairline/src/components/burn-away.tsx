// Hairline UI · burn-away · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

/* ─────────────────────────────────────────────────────────
 * BURN AWAY: a glowing edge eats across it
 *
 * One call on any element: `await burnAway(element)`. A burning
 * edge starts in the bottom corner and eats across to the top;
 * each grain glows hot as it lets go and rises as an ember, its
 * own colour heating to orange and fading. For deletes that are
 * final: purge, empty trash, delete forever. `undoAway(element)`
 * plays it back.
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
export function burnAway(element: HTMLElement | null | undefined, options?: AwayOptions): Promise<boolean> {
  return playAway(element, "burn", options);
}
