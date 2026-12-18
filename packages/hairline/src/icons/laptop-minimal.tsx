// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M5 4 L15 4 A2 2 0 0 1 17 5.89 L17 11.10 A2 2 0 0 1 15 13 L5 13 A2 2 0 0 1 3 11.10 L3 5.89 A2 2 0 0 1 5 4 Z"/><path d="M2 17 L18 17"/>';
const s20 = '<path d="M5 4 L15 4 A2 2 0 0 1 17 5.89 L17 11.10 A2 2 0 0 1 15 13 L5 13 A2 2 0 0 1 3 11.10 L3 5.89 A2 2 0 0 1 5 4 Z" fill="currentColor"/><path d="M2 17 L18 17"/>';
const o16 = '<path d="M3.89 3.25 L12.10 3.25 A1.6 1.6 0 0 1 13.75 4.82 L13.75 9.17 A1.6 1.6 0 0 1 12.10 10.75 L3.89 10.75 A1.6 1.6 0 0 1 2.25 9.17 L2.25 4.82 A1.6 1.6 0 0 1 3.89 3.25 Z"/><path d="M1.45 13.25 L14.55 13.25"/>';
const s16 = '<path d="M3.89 3.25 L12.10 3.25 A1.6 1.6 0 0 1 13.75 4.82 L13.75 9.17 A1.6 1.6 0 0 1 12.10 10.75 L3.89 10.75 A1.6 1.6 0 0 1 2.25 9.17 L2.25 4.82 A1.6 1.6 0 0 1 3.89 3.25 Z" fill="currentColor"/><path d="M1.45 13.25 L14.55 13.25"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Laptop minimal (Devices). Outline and Solid, drawn at 20 px and fitted to 16. */
export function LaptopMinimalIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
