// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M4.06 3 L15.93 3 A2.06 2.06 0 0 1 18 5.10 L18 5.89 A2.06 2.06 0 0 1 15.93 8 L4.06 8 A2.06 2.06 0 0 1 2 5.89 L2 5.10 A2.06 2.06 0 0 1 4.06 3 Z"/><path d="M4.06 12 L15.93 12 A2.06 2.06 0 0 1 18 14.10 L18 14.89 A2.06 2.06 0 0 1 15.93 17 L4.06 17 A2.06 2.06 0 0 1 2 14.89 L2 14.10 A2.06 2.06 0 0 1 4.06 12 Z"/>';
const s20 = '<path d="M4.06 3 L15.93 3 A2.06 2.06 0 0 1 18 5.10 L18 5.89 A2.06 2.06 0 0 1 15.93 8 L4.06 8 A2.06 2.06 0 0 1 2 5.89 L2 5.10 A2.06 2.06 0 0 1 4.06 3 Z" fill="currentColor"/><path d="M4.06 12 L15.93 12 A2.06 2.06 0 0 1 18 14.10 L18 14.89 A2.06 2.06 0 0 1 15.93 17 L4.06 17 A2.06 2.06 0 0 1 2 14.89 L2 14.10 A2.06 2.06 0 0 1 4.06 12 Z" fill="currentColor"/>';
const o16 = '<path d="M3.36 2.75 L12.63 2.75 A1.65 1.65 0 0 1 14.25 4.43 L14.25 5.06 A1.65 1.65 0 0 1 12.63 6.75 L3.36 6.75 A1.65 1.65 0 0 1 1.75 5.06 L1.75 4.43 A1.65 1.65 0 0 1 3.36 2.75 Z"/><path d="M3.36 9.25 L12.63 9.25 A1.65 1.65 0 0 1 14.25 10.93 L14.25 11.56 A1.65 1.65 0 0 1 12.63 13.25 L3.36 13.25 A1.65 1.65 0 0 1 1.75 11.56 L1.75 10.93 A1.65 1.65 0 0 1 3.36 9.25 Z"/>';
const s16 = '<path d="M3.36 2.75 L12.63 2.75 A1.65 1.65 0 0 1 14.25 4.43 L14.25 5.06 A1.65 1.65 0 0 1 12.63 6.75 L3.36 6.75 A1.65 1.65 0 0 1 1.75 5.06 L1.75 4.43 A1.65 1.65 0 0 1 3.36 2.75 Z" fill="currentColor"/><path d="M3.36 9.25 L12.63 9.25 A1.65 1.65 0 0 1 14.25 10.93 L14.25 11.56 A1.65 1.65 0 0 1 12.63 13.25 L3.36 13.25 A1.65 1.65 0 0 1 1.75 11.56 L1.75 10.93 A1.65 1.65 0 0 1 3.36 9.25 Z" fill="currentColor"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Stretch horizontal (Design). Outline and Solid, drawn at 20 px and fitted to 16. */
export function StretchHorizontalIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
