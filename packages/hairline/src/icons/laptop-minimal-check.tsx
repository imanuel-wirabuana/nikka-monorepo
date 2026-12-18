// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M5 4 L15 4 A2 2 0 0 1 17 5.89 L17 11.10 A2 2 0 0 1 15 13 L5 13 A2 2 0 0 1 3 11.10 L3 5.89 A2 2 0 0 1 5 4 Z"/><path d="M2 17 L18 17"/><path d="M7.75 8.73 L8.71 9.64 C9.14 10.05 9.84 10.04 10.25 9.62 L12.5 7.31"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M7.75 8.73 L8.71 9.64 C9.14 10.05 9.84 10.04 10.25 9.62 L12.5 7.31" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M5 4 L15 4 A2 2 0 0 1 17 5.89 L17 11.10 A2 2 0 0 1 15 13 L5 13 A2 2 0 0 1 3 11.10 L3 5.89 A2 2 0 0 1 5 4 Z" fill="currentColor"/></g><path d="M2 17 L18 17"/>';
const o16 = '<path d="M3.89 3.25 L12.10 3.25 A1.6 1.6 0 0 1 13.75 4.82 L13.75 9.17 A1.6 1.6 0 0 1 12.10 10.75 L3.89 10.75 A1.6 1.6 0 0 1 2.25 9.17 L2.25 4.82 A1.6 1.6 0 0 1 3.89 3.25 Z"/><path d="M1.45 13.25 L14.55 13.25"/><path d="M6.15 7.19 L6.94 7.95 C7.29 8.29 7.87 8.28 8.20 7.93 L10.05 6.01"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M6.15 7.19 L6.94 7.95 C7.29 8.29 7.87 8.28 8.20 7.93 L10.05 6.01" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M3.89 3.25 L12.10 3.25 A1.6 1.6 0 0 1 13.75 4.82 L13.75 9.17 A1.6 1.6 0 0 1 12.10 10.75 L3.89 10.75 A1.6 1.6 0 0 1 2.25 9.17 L2.25 4.82 A1.6 1.6 0 0 1 3.89 3.25 Z" fill="currentColor"/></g><path d="M1.45 13.25 L14.55 13.25"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Laptop minimal check (Devices). Outline and Solid, drawn at 20 px and fitted to 16. */
export function LaptopMinimalCheckIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
