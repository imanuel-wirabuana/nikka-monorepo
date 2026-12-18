// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<circle cx="9.47" cy="6.15" r="3.15"/><path d="M6.57 18 L13.42 18 A2.63 2.63 0 0 0 16.05 15.36 C16.05 13.36 13.36 11.94 10 11.94 C6.63 11.94 3.94 13.36 3.94 15.36 A2.63 2.63 0 0 0 6.57 18 Z"/><circle cx="16.31" cy="4.31" r="2.31" fill="currentColor" stroke="none"/>';
const s20 = '<circle cx="9.47" cy="6.15" r="3.15" fill="currentColor"/><path d="M6.57 18 L13.42 18 A2.63 2.63 0 0 0 16.05 15.36 C16.05 13.36 13.36 11.94 10 11.94 C6.63 11.94 3.94 13.36 3.94 15.36 A2.63 2.63 0 0 0 6.57 18 Z" fill="currentColor"/><circle cx="16.31" cy="4.31" r="2.31" fill="currentColor" stroke="none"/>';
const o16 = '<circle cx="7.57" cy="4.77" r="2.52"/><path d="M5.26 14.25 L10.73 14.25 A2.10 2.10 0 0 0 12.84 12.14 C12.84 10.54 10.69 9.40 8 9.40 C5.30 9.40 3.15 10.54 3.15 12.14 A2.10 2.10 0 0 0 5.26 14.25 Z"/><circle cx="13.05" cy="3.30" r="1.85" fill="currentColor" stroke="none"/>';
const s16 = '<circle cx="7.57" cy="4.77" r="2.52" fill="currentColor"/><path d="M5.26 14.25 L10.73 14.25 A2.10 2.10 0 0 0 12.84 12.14 C12.84 10.54 10.69 9.40 8 9.40 C5.30 9.40 3.15 10.54 3.15 12.14 A2.10 2.10 0 0 0 5.26 14.25 Z" fill="currentColor"/><circle cx="13.05" cy="3.30" r="1.85" fill="currentColor" stroke="none"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** User dot (People). Outline and Solid, drawn at 20 px and fitted to 16. */
export function UserDotIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
