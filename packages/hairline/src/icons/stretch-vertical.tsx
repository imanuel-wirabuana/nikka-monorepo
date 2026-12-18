// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M5.10 2 L5.89 2 A2.06 2.06 0 0 1 8 4.06 L8 15.93 A2.06 2.06 0 0 1 5.89 18 L5.10 18 A2.06 2.06 0 0 1 3 15.93 L3 4.06 A2.06 2.06 0 0 1 5.10 2 Z"/><path d="M14.10 2 L14.89 2 A2.06 2.06 0 0 1 17 4.06 L17 15.93 A2.06 2.06 0 0 1 14.89 18 L14.10 18 A2.06 2.06 0 0 1 12 15.93 L12 4.06 A2.06 2.06 0 0 1 14.10 2 Z"/>';
const s20 = '<path d="M5.10 2 L5.89 2 A2.06 2.06 0 0 1 8 4.06 L8 15.93 A2.06 2.06 0 0 1 5.89 18 L5.10 18 A2.06 2.06 0 0 1 3 15.93 L3 4.06 A2.06 2.06 0 0 1 5.10 2 Z" fill="currentColor"/><path d="M14.10 2 L14.89 2 A2.06 2.06 0 0 1 17 4.06 L17 15.93 A2.06 2.06 0 0 1 14.89 18 L14.10 18 A2.06 2.06 0 0 1 12 15.93 L12 4.06 A2.06 2.06 0 0 1 14.10 2 Z" fill="currentColor"/>';
const o16 = '<path d="M4.43 1.75 L5.06 1.75 A1.65 1.65 0 0 1 6.75 3.36 L6.75 12.63 A1.65 1.65 0 0 1 5.06 14.25 L4.43 14.25 A1.65 1.65 0 0 1 2.75 12.63 L2.75 3.36 A1.65 1.65 0 0 1 4.43 1.75 Z"/><path d="M10.93 1.75 L11.56 1.75 A1.65 1.65 0 0 1 13.25 3.36 L13.25 12.63 A1.65 1.65 0 0 1 11.56 14.25 L10.93 14.25 A1.65 1.65 0 0 1 9.25 12.63 L9.25 3.36 A1.65 1.65 0 0 1 10.93 1.75 Z"/>';
const s16 = '<path d="M4.43 1.75 L5.06 1.75 A1.65 1.65 0 0 1 6.75 3.36 L6.75 12.63 A1.65 1.65 0 0 1 5.06 14.25 L4.43 14.25 A1.65 1.65 0 0 1 2.75 12.63 L2.75 3.36 A1.65 1.65 0 0 1 4.43 1.75 Z" fill="currentColor"/><path d="M10.93 1.75 L11.56 1.75 A1.65 1.65 0 0 1 13.25 3.36 L13.25 12.63 A1.65 1.65 0 0 1 11.56 14.25 L10.93 14.25 A1.65 1.65 0 0 1 9.25 12.63 L9.25 3.36 A1.65 1.65 0 0 1 10.93 1.75 Z" fill="currentColor"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Stretch vertical (Design). Outline and Solid, drawn at 20 px and fitted to 16. */
export function StretchVerticalIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
