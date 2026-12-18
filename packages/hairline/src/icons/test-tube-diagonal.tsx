// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M17.07 6.18 L6.06 17.19 A2.56 2.56 0 0 1 2.45 13.57 L13.46 2.56"/><path d="M12.62 1.99 L17.86 7.23"/><path d="M3.18 13 L10.26 13"/>';
const s20 = '<path d="M3.02 13 L10.26 13 L6.06 17.19 A2.56 2.56 0 0 1 3.02 13 Z" fill="currentColor" stroke="none"/><path d="M17.07 6.18 L6.06 17.19 A2.56 2.56 0 0 1 2.45 13.57 L13.46 2.56"/><path d="M12.62 1.99 L17.86 7.23"/>';
const o16 = '<path d="M13.66 4.79 L4.85 13.60 A2.05 2.05 0 0 1 1.96 10.71 L10.76 1.90"/><path d="M10.09 1.44 L14.29 5.63"/><path d="M2.54 10.25 L8.21 10.25"/>';
const s16 = '<path d="M2.42 10.25 L8.21 10.25 L4.85 13.60 A2.05 2.05 0 0 1 2.42 10.25 Z" fill="currentColor" stroke="none"/><path d="M13.66 4.79 L4.85 13.60 A2.05 2.05 0 0 1 1.96 10.71 L10.76 1.90"/><path d="M10.09 1.44 L14.29 5.63"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Test tube diagonal (Objects). Outline and Solid, drawn at 20 px and fitted to 16. */
export function TestTubeDiagonalIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
