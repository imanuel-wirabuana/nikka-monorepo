// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<circle cx="7.65" cy="6.45" r="3.29"/><path d="M4.07 18 L11.22 18 A1.92 1.92 0 0 0 13.15 16.07 C12.93 14.64 10.51 13.60 7.65 13.60 C4.79 13.60 2.37 14.64 2.15 16.07 A1.92 1.92 0 0 0 4.07 18 Z"/><path d="M17 5.07 L17 9.47"/><circle cx="17" cy="12.77" r="1.15" fill="currentColor" stroke="none"/>';
const s20 = '<circle cx="7.65" cy="6.45" r="3.29" fill="currentColor"/><path d="M4.07 18 L11.22 18 A1.92 1.92 0 0 0 13.15 16.07 C12.93 14.64 10.51 13.60 7.65 13.60 C4.79 13.60 2.37 14.64 2.15 16.07 A1.92 1.92 0 0 0 4.07 18 Z" fill="currentColor"/><path d="M17 5.07 L17 9.47"/><circle cx="17" cy="12.77" r="1.15" fill="currentColor" stroke="none"/>';
const o16 = '<circle cx="5.77" cy="5.01" r="2.63"/><path d="M2.91 14.25 L8.63 14.25 A1.54 1.54 0 0 0 10.17 12.71 C9.99 11.56 8.06 10.73 5.77 10.73 C3.48 10.73 1.55 11.56 1.37 12.71 A1.54 1.54 0 0 0 2.91 14.25 Z"/><path d="M13.25 3.91 L13.25 7.43"/><circle cx="13.25" cy="10.07" r="1" fill="currentColor" stroke="none"/>';
const s16 = '<circle cx="5.77" cy="5.01" r="2.63" fill="currentColor"/><path d="M2.91 14.25 L8.63 14.25 A1.54 1.54 0 0 0 10.17 12.71 C9.99 11.56 8.06 10.73 5.77 10.73 C3.48 10.73 1.55 11.56 1.37 12.71 A1.54 1.54 0 0 0 2.91 14.25 Z" fill="currentColor"/><path d="M13.25 3.91 L13.25 7.43"/><circle cx="13.25" cy="10.07" r="1" fill="currentColor" stroke="none"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** User alert (People). Outline and Solid, drawn at 20 px and fitted to 16. */
export function UserAlertIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
