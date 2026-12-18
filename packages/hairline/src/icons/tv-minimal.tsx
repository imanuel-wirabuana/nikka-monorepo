// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M4.32 3 L15.67 3 A2.32 2.32 0 0 1 18 5.30 L18 11.69 A2.32 2.32 0 0 1 15.67 14 L4.32 14 A2.32 2.32 0 0 1 2 11.69 L2 5.30 A2.32 2.32 0 0 1 4.32 3 Z"/><path d="M6.38 17 L13.61 17"/>';
const s20 = '<path d="M4.32 3 L15.67 3 A2.32 2.32 0 0 1 18 5.30 L18 11.69 A2.32 2.32 0 0 1 15.67 14 L4.32 14 A2.32 2.32 0 0 1 2 11.69 L2 5.30 A2.32 2.32 0 0 1 4.32 3 Z" fill="currentColor"/><path d="M6.38 17 L13.61 17"/>';
const o16 = '<path d="M3.56 2.25 L12.43 2.25 A1.85 1.85 0 0 1 14.25 4.13 L14.25 9.36 A1.85 1.85 0 0 1 12.43 11.25 L3.56 11.25 A1.85 1.85 0 0 1 1.75 9.36 L1.75 4.13 A1.85 1.85 0 0 1 3.56 2.25 Z"/><path d="M5.17 13.75 L10.82 13.75"/>';
const s16 = '<path d="M3.56 2.25 L12.43 2.25 A1.85 1.85 0 0 1 14.25 4.13 L14.25 9.36 A1.85 1.85 0 0 1 12.43 11.25 L3.56 11.25 A1.85 1.85 0 0 1 1.75 9.36 L1.75 4.13 A1.85 1.85 0 0 1 3.56 2.25 Z" fill="currentColor"/><path d="M5.17 13.75 L10.82 13.75"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Tv minimal (Devices). Outline and Solid, drawn at 20 px and fitted to 16. */
export function TvMinimalIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
