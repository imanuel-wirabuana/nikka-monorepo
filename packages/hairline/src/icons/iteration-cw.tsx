// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M3.88 8.88 A6.12 6.12 0 1 1 10 15 L4.19 15 M6.68 12.19 L4.42 14.45 C4.12 14.75 4.12 15.24 4.42 15.54 L6.68 17.80"/>';
const o16 = '<path d="M3.10 6.85 A4.89 4.89 0 1 1 8 11.75 L3.35 11.75 M5.34 9.50 L3.53 11.31 C3.29 11.55 3.29 11.94 3.53 12.18 L5.34 13.99"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Iteration cw (Arrows). Outline and Solid, drawn at 20 px and fitted to 16. */
export function IterationCwIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
