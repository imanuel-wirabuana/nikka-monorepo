// Hairline UI · focal-point · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

export type FocusPoint = { x: number; y: number };
export type FocusFrame = { id: string; label: string; aspect: number };

export const centre: FocusPoint = { x: 0.5, y: 0.5 };

const unit = (n: number) => Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0.5;
export const clampPoint = ({ x, y }: FocusPoint): FocusPoint => ({ x: unit(x), y: unit(y) });

/** The visible rectangle, as fractions of the original image. Aspects are width / height. */
export function focalCrop(point: FocusPoint, sourceAspect: number, frameAspect: number) {
  if (!(sourceAspect > 0 && frameAspect > 0 && Number.isFinite(sourceAspect) && Number.isFinite(frameAspect))) {
    throw new RangeError("Use positive, finite image and frame ratios.");
  }
  const width = Math.min(1, frameAspect / sourceAspect);
  const height = Math.min(1, sourceAspect / frameAspect);
  const x = Math.max(0, Math.min(unit(point.x) - width / 2, 1 - width));
  const y = Math.max(0, Math.min(unit(point.y) - height / 2, 1 - height));
  // CSS object-position distributes only the overflow, not the full image width.
  const left = width === 1 ? 0.5 : x / (1 - width);
  const top = height === 1 ? 0.5 : y / (1 - height);
  return { x, y, width, height, objectPosition: `${left * 100}% ${top * 100}%` };
}
