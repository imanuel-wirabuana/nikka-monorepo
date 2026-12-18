// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<circle cx="6.64" cy="6.48" r="2.83"/><path d="M3.29 17 L9.74 17 A1.54 1.54 0 0 0 11.29 15.66 C11.08 14.48 9.12 13.45 6.64 13.45 C4.16 13.45 2.20 14.48 2 15.66 A1.54 1.54 0 0 0 3.29 17 Z"/><path d="M11.54 3.64 A2.68 2.68 0 0 1 11.54 9.01"/><path d="M13.09 15 L18 15"/>';
const s20 = '<circle cx="6.64" cy="6.48" r="2.83" fill="currentColor"/><path d="M3.29 17 L9.74 17 A1.54 1.54 0 0 0 11.29 15.66 C11.08 14.48 9.12 13.45 6.64 13.45 C4.16 13.45 2.20 14.48 2 15.66 A1.54 1.54 0 0 0 3.29 17 Z" fill="currentColor"/><path d="M11.54 3.64 A2.68 2.68 0 0 1 11.54 9.01"/><path d="M13.09 15 L18 15"/>';
const o16 = '<circle cx="5.31" cy="4.93" r="2.27"/><path d="M2.63 13.75 L7.79 13.75 A1.23 1.23 0 0 0 9.03 12.41 C8.86 11.33 7.29 10.51 5.31 10.51 C3.33 10.51 1.76 11.33 1.6 12.41 A1.23 1.23 0 0 0 2.63 13.75 Z"/><path d="M9.23 2.66 A2.14 2.14 0 0 1 9.23 6.96"/><path d="M10.47 11.75 L14.4 11.75"/>';
const s16 = '<circle cx="5.31" cy="4.93" r="2.27" fill="currentColor"/><path d="M2.63 13.75 L7.79 13.75 A1.23 1.23 0 0 0 9.03 12.41 C8.86 11.33 7.29 10.51 5.31 10.51 C3.33 10.51 1.76 11.33 1.6 12.41 A1.23 1.23 0 0 0 2.63 13.75 Z" fill="currentColor"/><path d="M9.23 2.66 A2.14 2.14 0 0 1 9.23 6.96"/><path d="M10.47 11.75 L14.4 11.75"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Users minus (People). Outline and Solid, drawn at 20 px and fitted to 16. */
export function UsersMinusIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
