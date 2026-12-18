// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M5.13 2 L15 2 L15 4.75 C15 6.62 13 6.89 13 9.06 L13 16.37 A1.6 1.6 0 0 1 11.36 18 L8.63 18 A1.6 1.6 0 0 1 7 16.37 L7 9.06 C7 6.89 5.13 6.62 5.13 4.75 Z"/><path d="M5.13 5 L15 5"/><circle cx="10" cy="10.68" r="1.12" fill="currentColor" stroke="none"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M3.53 5 L16.6 5" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="10" cy="10.68" r="1.22" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M5.13 2 L15 2 L15 4.75 C15 6.62 13 6.89 13 9.06 L13 16.37 A1.6 1.6 0 0 1 11.36 18 L8.63 18 A1.6 1.6 0 0 1 7 16.37 L7 9.06 C7 6.89 5.13 6.62 5.13 4.75 Z" fill="currentColor"/></g>';
const o16 = '<path d="M4.25 1.75 L11.75 1.75 L11.75 4.04 C11.75 5.5 10.25 5.70 10.25 7.37 L10.25 13 A1.28 1.28 0 0 1 9.02 14.25 L6.97 14.25 A1.28 1.28 0 0 1 5.75 13 L5.75 7.37 C5.75 5.70 4.25 5.5 4.25 4.04 Z"/><path d="M4.25 4.25 L11.75 4.25"/><circle cx="8" cy="8.62" r="1" fill="currentColor" stroke="none"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M2.97 4.25 L13.03 4.25" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="8" cy="8.62" r="1" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M4.25 1.75 L11.75 1.75 L11.75 4.04 C11.75 5.5 10.25 5.70 10.25 7.37 L10.25 13 A1.28 1.28 0 0 1 9.02 14.25 L6.97 14.25 A1.28 1.28 0 0 1 5.75 13 L5.75 7.37 C5.75 5.70 4.25 5.5 4.25 4.04 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Flashlight (Objects). Outline and Solid, drawn at 20 px and fitted to 16. */
export function FlashlightIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
