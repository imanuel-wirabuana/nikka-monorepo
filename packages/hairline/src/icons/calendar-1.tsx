// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M7.74 4 L12.48 4 C16.34 4 17 4.62 17 8.42 L17 12.76 C17 17.25 16.34 18 12.48 18 L7.74 18 C3.66 18 3 17.25 3 12.76 L3 8.42 C3 4.62 3.66 4 7.74 4 Z"/><path d="M7 2.13 L7 5.66 M13 2.13 L13 5.66 M3 9 L17 9"/><path d="M9.28 12.37 L10.22 11.91 C10.58 11.73 11 11.99 11 12.38 L11 15.46"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M0.86 9 L19.13 9" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M9.28 12.37 L10.22 11.91 C10.58 11.73 11 11.99 11 12.38 L11 15.46" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M7.74 4 L12.48 4 C16.34 4 17 4.62 17 8.42 L17 12.76 C17 17.25 16.34 18 12.48 18 L7.74 18 C3.66 18 3 17.25 3 12.76 L3 8.42 C3 4.62 3.66 4 7.74 4 Z" fill="currentColor"/></g><path d="M7 2.13 L7 5.66 M13 2.13 L13 5.66"/>';
const o16 = '<path d="M5.80 3.25 L10.1 3.25 C13.25 3.25 13.75 3.81 13.75 7.23 L13.75 10.47 C13.75 13.71 13.25 14.25 10.1 14.25 L5.80 14.25 C2.74 14.25 2.25 13.71 2.25 10.47 L2.25 7.23 C2.25 3.81 2.74 3.25 5.80 3.25 Z"/><path d="M5.25 1.75 L5.25 4.75 M10.75 1.75 L10.75 4.75 M2.25 7.75 L13.75 7.75"/><path d="M6.96 10.18 L7.67 9.85 C7.93 9.72 8.25 9.91 8.25 10.19 L8.25 12.42"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M0.54 7.75 L15.45 7.75" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M6.96 10.18 L7.67 9.85 C7.93 9.72 8.25 9.91 8.25 10.19 L8.25 12.42" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M5.80 3.25 L10.1 3.25 C13.25 3.25 13.75 3.81 13.75 7.23 L13.75 10.47 C13.75 13.71 13.25 14.25 10.1 14.25 L5.80 14.25 C2.74 14.25 2.25 13.71 2.25 10.47 L2.25 7.23 C2.25 3.81 2.74 3.25 5.80 3.25 Z" fill="currentColor"/></g><path d="M5.25 1.75 L5.25 4.75 M10.75 1.75 L10.75 4.75"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Calendar 1 (Objects). Outline and Solid, drawn at 20 px and fitted to 16. */
export function Calendar1Icon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
