// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M5.75 16.75 C3.55 16.75 2 15.1 2 13 C2 11.05 3.45 9.5 5.3 9.3 C5.85 6.45 7.95 4.5 10.65 4.5 C13.65 4.5 16 6.95 16 10 L16 10.15 C16.9 10.75 17.5 11.8 17.5 13 C17.5 15.05 15.9 16.75 13.85 16.75 Z"/><path d="M8.25 10 L11.75 13.5 M11.75 10 L8.25 13.5"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M8.25 10 L11.75 13.5 M11.75 10 L8.25 13.5" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M5.75 16.75 C3.55 16.75 2 15.1 2 13 C2 11.05 3.45 9.5 5.3 9.3 C5.85 6.45 7.95 4.5 10.65 4.5 C13.65 4.5 16 6.95 16 10 L16 10.15 C16.9 10.75 17.5 11.8 17.5 13 C17.5 15.05 15.9 16.75 13.85 16.75 Z" fill="currentColor"/></g>';
const o16 = '<path d="M4.6 13.4 C2.84 13.4 1.6 12.08 1.6 10.4 C1.6 8.84 2.76 7.6 4.24 7.44 C4.68 5.16 6.36 3.6 8.52 3.6 C10.92 3.6 12.8 5.56 12.8 8 L12.8 8.12 C13.52 8.6 14 9.44 14 10.4 C14 12.04 12.72 13.4 11.08 13.4 Z"/><path d="M6.6 8 L9.4 10.8 M9.4 8 L6.6 10.8"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M6.6 8 L9.4 10.8 M9.4 8 L6.6 10.8" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4.6 13.4 C2.84 13.4 1.6 12.08 1.6 10.4 C1.6 8.84 2.76 7.6 4.24 7.44 C4.68 5.16 6.36 3.6 8.52 3.6 C10.92 3.6 12.8 5.56 12.8 8 L12.8 8.12 C13.52 8.6 14 9.44 14 10.4 C14 12.04 12.72 13.4 11.08 13.4 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Cloud x (Data). Outline and Solid, drawn at 20 px and fitted to 16. */
export function CloudXIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
