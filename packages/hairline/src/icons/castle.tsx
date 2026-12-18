// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M2 8.28 L2 16.45 A1.6 1.6 0 0 0 3.38 18 L16.61 18 A1.6 1.6 0 0 0 18 16.45 L18 8.28 M2 10 L18 10"/><path d="M5 10 L5 4.85 C5 4.38 5.50 4 6.12 4 L13.87 4 C14.49 4 15 4.38 15 4.85 L15 10 M5.33 4.25 L5 2.13 M9 4 L9 2.13 M11 4 L11 2.13 M14.67 4.25 L15 2.13"/><path d="M8 18 L8 14.64 A2.4 2.4 0 0 1 12 14.64 L12 18"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M0.4 10 L19.6 10" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M8 19.33 L8 14.64 A2.4 2.4 0 0 1 12 14.64 L12 19.33" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M5 4 L15 4 L15 10 L18 10 L18 16.45 A1.6 1.6 0 0 1 16.61 18 L3.38 18 A1.6 1.6 0 0 1 2 16.45 L2 10 L5 10 Z" fill="currentColor"/></g><path d="M2 8.28 L2 10.51 M18 8.28 L18 10.51 M5 4 L5 2.13 M9 4 L9 2.13 M11 4 L11 2.13 M15 4 L15 2.13"/>';
const o16 = '<path d="M1.75 6.46 L1.75 12.99 A1.28 1.28 0 0 0 2.90 14.25 L13.09 14.25 A1.28 1.28 0 0 0 14.25 12.99 L14.25 6.46 M1.75 7.75 L14.25 7.75"/><path d="M4.25 7.75 L4.25 3.89 C4.25 3.53 4.58 3.25 5 3.25 L11 3.25 C11.41 3.25 11.75 3.53 11.75 3.89 L11.75 7.75 M4.47 3.43 L4.25 1.75 M6.75 3.25 L6.75 1.75 M9.25 3.25 L9.25 1.75 M11.53 3.43 L11.75 1.75"/><path d="M6.25 14.25 L6.25 11.52 A1.92 1.92 0 0 1 9.75 11.52 L9.75 14.25"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M0.47 7.75 L15.53 7.75" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M6.25 15.31 L6.25 11.52 A1.92 1.92 0 0 1 9.75 11.52 L9.75 15.31" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4.25 3.25 L11.75 3.25 L11.75 7.75 L14.25 7.75 L14.25 12.99 A1.28 1.28 0 0 1 13.09 14.25 L2.90 14.25 A1.28 1.28 0 0 1 1.75 12.99 L1.75 7.75 L4.25 7.75 Z" fill="currentColor"/></g><path d="M1.75 6.46 L1.75 8.16 M14.25 6.46 L14.25 8.16 M4.25 3.25 L4.25 1.75 M6.75 3.25 L6.75 1.75 M9.25 3.25 L9.25 1.75 M11.75 3.25 L11.75 1.75"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Castle (Navigation). Outline and Solid, drawn at 20 px and fitted to 16. */
export function CastleIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
