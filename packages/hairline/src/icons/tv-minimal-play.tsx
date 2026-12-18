// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M4.16 3 L15.56 3 A2.32 2.32 0 0 1 18 5.30 L18 11.69 A2.32 2.32 0 0 1 15.56 14 L4.16 14 A2.32 2.32 0 0 1 2 11.69 L2 5.30 A2.32 2.32 0 0 1 4.16 3 Z"/><path d="M6.08 17 L13.40 17"/><path d="M9.20 6.70 L11.32 7.83 A0.77 0.77 0 0 1 11.32 9.17 L9.20 10.29 A0.77 0.77 0 0 1 8 9.62 L8 7.37 A0.77 0.77 0 0 1 9.20 6.70 Z" fill="currentColor" stroke="none"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M9.20 6.70 L11.32 7.83 A0.77 0.77 0 0 1 11.32 9.17 L9.20 10.29 A0.77 0.77 0 0 1 8 9.62 L8 7.37 A0.77 0.77 0 0 1 9.20 6.70 Z" fill="#000" stroke="none"/></mask><g mask="url(#__ID__0)"><path d="M4.16 3 L15.56 3 A2.32 2.32 0 0 1 18 5.30 L18 11.69 A2.32 2.32 0 0 1 15.56 14 L4.16 14 A2.32 2.32 0 0 1 2 11.69 L2 5.30 A2.32 2.32 0 0 1 4.16 3 Z" fill="currentColor"/></g><path d="M6.08 17 L13.40 17"/>';
const o16 = '<path d="M3.55 2.25 L12.42 2.25 A1.85 1.85 0 0 1 14.25 4.13 L14.25 9.36 A1.85 1.85 0 0 1 12.42 11.25 L3.55 11.25 A1.85 1.85 0 0 1 1.75 9.36 L1.75 4.13 A1.85 1.85 0 0 1 3.55 2.25 Z"/><path d="M5.15 13.75 L10.80 13.75"/><path d="M7.65 5.28 L9.24 6.20 A0.61 0.61 0 0 1 9.24 7.29 L7.65 8.21 A0.61 0.61 0 0 1 6.75 7.66 L6.75 5.83 A0.61 0.61 0 0 1 7.65 5.28 Z" fill="currentColor" stroke="none"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M7.65 5.28 L9.24 6.20 A0.61 0.61 0 0 1 9.24 7.29 L7.65 8.21 A0.61 0.61 0 0 1 6.75 7.66 L6.75 5.83 A0.61 0.61 0 0 1 7.65 5.28 Z" fill="#000" stroke="none"/></mask><g mask="url(#__ID__0)"><path d="M3.55 2.25 L12.42 2.25 A1.85 1.85 0 0 1 14.25 4.13 L14.25 9.36 A1.85 1.85 0 0 1 12.42 11.25 L3.55 11.25 A1.85 1.85 0 0 1 1.75 9.36 L1.75 4.13 A1.85 1.85 0 0 1 3.55 2.25 Z" fill="currentColor"/></g><path d="M5.15 13.75 L10.80 13.75"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Tv minimal play (Media). Outline and Solid, drawn at 20 px and fitted to 16. */
export function TvMinimalPlayIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
