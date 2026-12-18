// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M1.73 7.42 L3.5 9 L4.85 5.31 A1.86 1.86 0 0 1 6.74 4 L13.25 4 A1.86 1.86 0 0 1 15.14 5.31 L16.5 9 L18.26 7.42"/><path d="M4 9 L16 9 A2.13 2.13 0 0 1 18 11 L18 13 A2.13 2.13 0 0 1 16 15 L4 15 A2.13 2.13 0 0 1 2 13 L2 11 A2.13 2.13 0 0 1 4 9 Z"/><path d="M4 15 L4 17.13 M16 15 L16 17.13"/><circle cx="5.71" cy="12" r="1.12" fill="currentColor" stroke="none"/><circle cx="14.28" cy="12" r="1.12" fill="currentColor" stroke="none"/>';
const s20 = '<path d="M1.73 7.42 L3.5 9 L4.85 5.31 A1.86 1.86 0 0 1 6.74 4 L13.25 4 A1.86 1.86 0 0 1 15.14 5.31 L16.5 9 L18.26 7.42"/><mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="5.71" cy="12" r="1.22" fill="#000"/><circle cx="14.28" cy="12" r="1.22" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M4 9 L16 9 A2.13 2.13 0 0 1 18 11 L18 13 A2.13 2.13 0 0 1 16 15 L4 15 A2.13 2.13 0 0 1 2 13 L2 11 A2.13 2.13 0 0 1 4 9 Z" fill="currentColor"/></g><path d="M4 15 L4 17.13 M16 15 L16 17.13"/>';
const o16 = '<path d="M1.53 5.48 L3.25 6.75 L4.35 3.80 A1.49 1.49 0 0 1 5.69 2.75 L10.30 2.75 A1.49 1.49 0 0 1 11.64 3.80 L12.75 6.75 L14.46 5.48"/><path d="M3.75 6.75 L12.25 6.75 A1.70 1.70 0 0 1 14.25 8.58 L14.25 10.41 A1.70 1.70 0 0 1 12.25 12.25 L3.75 12.25 A1.70 1.70 0 0 1 1.75 10.41 L1.75 8.58 A1.70 1.70 0 0 1 3.75 6.75 Z"/><path d="M3.75 12.25 L3.75 13.95 M12.25 12.25 L12.25 13.95"/><circle cx="4.96" cy="9.5" r="1" fill="currentColor" stroke="none"/><circle cx="11.03" cy="9.5" r="1" fill="currentColor" stroke="none"/>';
const s16 = '<path d="M1.53 5.48 L3.25 6.75 L4.35 3.80 A1.49 1.49 0 0 1 5.69 2.75 L10.30 2.75 A1.49 1.49 0 0 1 11.64 3.80 L12.75 6.75 L14.46 5.48"/><mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="4.96" cy="9.5" r="1" fill="#000"/><circle cx="11.03" cy="9.5" r="1" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M3.75 6.75 L12.25 6.75 A1.70 1.70 0 0 1 14.25 8.58 L14.25 10.41 A1.70 1.70 0 0 1 12.25 12.25 L3.75 12.25 A1.70 1.70 0 0 1 1.75 10.41 L1.75 8.58 A1.70 1.70 0 0 1 3.75 6.75 Z" fill="currentColor"/></g><path d="M3.75 12.25 L3.75 13.95 M12.25 12.25 L12.25 13.95"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Car front (Navigation). Outline and Solid, drawn at 20 px and fitted to 16. */
export function CarFrontIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
