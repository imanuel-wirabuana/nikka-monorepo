// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M2.92 11 A7.07 7.07 0 1 0 17.07 11 A7.07 7.07 0 1 0 2.92 11 Z"/><path d="M1.84 4.47 L4.28 2.02 M18.16 4.47 L15.71 2.02"/><path d="M10 8.00 L10 13.99 M7.00 11 L12.99 11"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M10 8.00 L10 13.99 M7.00 11 L12.99 11" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M2.92 11 A7.07 7.07 0 1 0 17.07 11 A7.07 7.07 0 1 0 2.92 11 Z" fill="currentColor"/></g><path d="M1.84 4.47 L4.28 2.02 M18.16 4.47 L15.71 2.02"/>';
const o16 = '<path d="M2.59 8.75 A5.65 5.65 0 1 0 13.90 8.75 A5.65 5.65 0 1 0 2.59 8.75 Z"/><path d="M1.72 3.52 L3.68 1.56 M14.77 3.52 L12.82 1.56"/><path d="M8.25 6.35 L8.25 11.14 M5.85 8.75 L10.64 8.75"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M8.25 6.35 L8.25 11.14 M5.85 8.75 L10.64 8.75" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M2.59 8.75 A5.65 5.65 0 1 0 13.90 8.75 A5.65 5.65 0 1 0 2.59 8.75 Z" fill="currentColor"/></g><path d="M1.72 3.52 L3.68 1.56 M14.77 3.52 L12.82 1.56"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Alarm clock plus (Objects). Outline and Solid, drawn at 20 px and fitted to 16. */
export function AlarmClockPlusIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
