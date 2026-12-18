// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M6.48 2 L13.51 2 C16.50 2 17 2.49 17 5.50 L17 14.37 C17 17.48 16.50 18 13.51 18 L6.48 18 C3.49 18 3 17.48 3 14.37 L3 5.50 C3 2.49 3.49 2 6.48 2 Z"/><path d="M5.5 5 L7.75 5"/><circle cx="14.25" cy="5" r="0.98" fill="currentColor" stroke="none"/><circle cx="10" cy="11.76" r="4.12"/><path d="M10 15.92 A2.06 2.06 0 0 0 10 11.76 A2.06 2.06 0 0 1 10 7.6"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M5.5 5 L7.75 5" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="14.25" cy="5" r="1.08" fill="#000"/><circle cx="10" cy="11.76" r="4.28" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M6.48 2 L13.51 2 C16.50 2 17 2.49 17 5.50 L17 14.37 C17 17.48 16.50 18 13.51 18 L6.48 18 C3.49 18 3 17.48 3 14.37 L3 5.50 C3 2.49 3.49 2 6.48 2 Z" fill="currentColor"/></g><path d="M10 15.92 A2.06 2.06 0 0 0 10 11.76 A2.06 2.06 0 0 1 10 7.6"/>';
const o16 = '<path d="M5.11 1.75 L10.88 1.75 C13.34 1.75 13.75 2.16 13.75 4.64 L13.75 11.46 C13.75 13.85 13.34 14.25 10.88 14.25 L5.11 14.25 C2.65 14.25 2.25 13.85 2.25 11.46 L2.25 4.64 C2.25 2.16 2.65 1.75 5.11 1.75 Z"/><path d="M4.30 4.25 L6.15 4.25"/><circle cx="11.49" cy="4.25" r="1" fill="currentColor" stroke="none"/><circle cx="8" cy="9.45" r="3.30"/><path d="M8 12.65 A1.65 1.65 0 0 0 8 9.45 A1.65 1.65 0 0 1 8 6.25"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M4.30 4.25 L6.15 4.25" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="11.49" cy="4.25" r="1" fill="#000"/><circle cx="8" cy="9.45" r="3.42" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M5.11 1.75 L10.88 1.75 C13.34 1.75 13.75 2.16 13.75 4.64 L13.75 11.46 C13.75 13.85 13.34 14.25 10.88 14.25 L5.11 14.25 C2.65 14.25 2.25 13.85 2.25 11.46 L2.25 4.64 C2.25 2.16 2.65 1.75 5.11 1.75 Z" fill="currentColor"/></g><path d="M8 12.65 A1.65 1.65 0 0 0 8 9.45 A1.65 1.65 0 0 1 8 6.25"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Washing machine (Objects). Outline and Solid, drawn at 20 px and fitted to 16. */
export function WashingMachineIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
