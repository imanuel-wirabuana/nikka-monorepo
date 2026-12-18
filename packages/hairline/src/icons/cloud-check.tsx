// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M6.08 16.12 C3.92 16.12 2.40 14.50 2.40 12.45 C2.40 10.53 3.82 9.02 5.63 8.82 C6.17 6.03 8.23 4.12 10.88 4.12 C13.82 4.12 16.12 6.52 16.12 9.51 L16.12 9.65 C17.00 10.24 17.59 11.27 17.59 12.45 C17.59 14.45 16.02 16.12 14.01 16.12 Z"/><path d="M7.55 11.47 L8.62 12.54 C9.11 13.03 9.89 13.01 10.36 12.52 L13.18 9.51"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M7.55 11.47 L8.62 12.54 C9.11 13.03 9.89 13.01 10.36 12.52 L13.18 9.51" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M6.08 16.12 C3.92 16.12 2.40 14.50 2.40 12.45 C2.40 10.53 3.82 9.02 5.63 8.82 C6.17 6.03 8.23 4.12 10.88 4.12 C13.82 4.12 16.12 6.52 16.12 9.51 L16.12 9.65 C17.00 10.24 17.59 11.27 17.59 12.45 C17.59 14.45 16.02 16.12 14.01 16.12 Z" fill="currentColor"/></g>';
const o16 = '<path d="M4.86 12.9 C3.13 12.9 1.92 11.60 1.92 9.96 C1.92 8.43 3.06 7.21 4.51 7.05 C4.94 4.82 6.58 3.29 8.70 3.29 C11.05 3.29 12.9 5.21 12.9 7.60 L12.9 7.72 C13.60 8.19 14.07 9.01 14.07 9.96 C14.07 11.56 12.82 12.9 11.21 12.9 Z"/><path d="M6.04 9.17 L6.90 10.03 C7.28 10.42 7.91 10.41 8.29 10.01 L10.54 7.60"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M6.04 9.17 L6.90 10.03 C7.28 10.42 7.91 10.41 8.29 10.01 L10.54 7.60" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4.86 12.9 C3.13 12.9 1.92 11.60 1.92 9.96 C1.92 8.43 3.06 7.21 4.51 7.05 C4.94 4.82 6.58 3.29 8.70 3.29 C11.05 3.29 12.9 5.21 12.9 7.60 L12.9 7.72 C13.60 8.19 14.07 9.01 14.07 9.96 C14.07 11.56 12.82 12.9 11.21 12.9 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Cloud check (Data). Outline and Solid, drawn at 20 px and fitted to 16. */
export function CloudCheckIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
