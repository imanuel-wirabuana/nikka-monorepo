// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M3.06 10.8 A6.93 6.93 0 1 0 16.93 10.8 A6.93 6.93 0 1 0 3.06 10.8 Z"/><path d="M2 4.4 L4.4 2 M18 4.4 L15.6 2"/><path d="M7.06 11.06 L8.24 12.24 C8.76 12.76 9.62 12.75 10.12 12.20 L13.2 8.93"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M7.06 11.06 L8.24 12.24 C8.76 12.76 9.62 12.75 10.12 12.20 L13.2 8.93" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M3.06 10.8 A6.93 6.93 0 1 0 16.93 10.8 A6.93 6.93 0 1 0 3.06 10.8 Z" fill="currentColor"/></g><path d="M2 4.4 L4.4 2 M18 4.4 L15.6 2"/>';
const o16 = '<path d="M2.45 8.64 A5.54 5.54 0 1 0 13.54 8.64 A5.54 5.54 0 1 0 2.45 8.64 Z"/><path d="M1.6 3.52 L3.52 1.6 M14.4 3.52 L12.48 1.6"/><path d="M5.65 8.85 L6.59 9.79 C7.01 10.21 7.69 10.20 8.10 9.76 L10.56 7.14"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M5.65 8.85 L6.59 9.79 C7.01 10.21 7.69 10.20 8.10 9.76 L10.56 7.14" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M2.45 8.64 A5.54 5.54 0 1 0 13.54 8.64 A5.54 5.54 0 1 0 2.45 8.64 Z" fill="currentColor"/></g><path d="M1.6 3.52 L3.52 1.6 M14.4 3.52 L12.48 1.6"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Alarm clock check (Objects). Outline and Solid, drawn at 20 px and fitted to 16. */
export function AlarmClockCheckIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
