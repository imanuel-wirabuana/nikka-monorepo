// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M4.32 4 L15.67 4 A2.32 2.32 0 0 1 18 6.33 L18 13.75 A2.32 2.32 0 0 1 15.67 16 L4.32 16 A2.32 2.32 0 0 1 2 13.75 L2 6.33 A2.32 2.32 0 0 1 4.32 4 Z"/><circle cx="6.64" cy="9.18" r="1.80"/><circle cx="13.35" cy="9.18" r="1.80"/><path d="M6.64 11 L13.35 11"/><path d="M5.09 16 L5.73 14.31 C6.03 13.52 6.80 13 7.67 13 L12.32 13 C13.19 13 13.96 13.52 14.26 14.31 L14.90 16"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="6.64" cy="9.18" r="1.91" fill="#000"/><circle cx="13.35" cy="9.18" r="1.91" fill="#000"/><path d="M6.64 11 L13.35 11" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M4.83 17.03 L5.75 14.36 C6.04 13.54 6.82 13 7.71 13 L12.28 13 C13.17 13 13.95 13.54 14.24 14.36 L15.16 17.03" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4.32 4 L15.67 4 A2.32 2.32 0 0 1 18 6.33 L18 13.75 A2.32 2.32 0 0 1 15.67 16 L4.32 16 A2.32 2.32 0 0 1 2 13.75 L2 6.33 A2.32 2.32 0 0 1 4.32 4 Z" fill="currentColor"/></g>';
const o16 = '<path d="M3.56 2.75 L12.43 2.75 A1.85 1.85 0 0 1 14.25 4.58 L14.25 11.37 A1.85 1.85 0 0 1 12.43 13.25 L3.56 13.25 A1.85 1.85 0 0 1 1.75 11.37 L1.75 4.58 A1.85 1.85 0 0 1 3.56 2.75 Z"/><circle cx="5.37" cy="6.82" r="1.44"/><circle cx="10.62" cy="6.82" r="1.44"/><path d="M5.37 8.25 L10.62 8.25"/><path d="M4.16 13.25 L4.66 11.84 C4.90 11.18 5.50 10.75 6.18 10.75 L9.81 10.75 C10.49 10.75 11.09 11.18 11.33 11.84 L11.83 13.25"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="5.37" cy="6.82" r="1.52" fill="#000"/><circle cx="10.62" cy="6.82" r="1.52" fill="#000"/><path d="M5.37 8.25 L10.62 8.25" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M3.96 14.07 L4.68 11.88 C4.90 11.20 5.52 10.75 6.21 10.75 L9.78 10.75 C10.47 10.75 11.09 11.20 11.31 11.88 L12.03 14.07" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M3.56 2.75 L12.43 2.75 A1.85 1.85 0 0 1 14.25 4.58 L14.25 11.37 A1.85 1.85 0 0 1 12.43 13.25 L3.56 13.25 A1.85 1.85 0 0 1 1.75 11.37 L1.75 4.58 A1.85 1.85 0 0 1 3.56 2.75 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Cassette tape (Media). Outline and Solid, drawn at 20 px and fitted to 16. */
export function CassetteTapeIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
