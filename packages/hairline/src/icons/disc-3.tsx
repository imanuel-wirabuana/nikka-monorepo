// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M2 10 A8 8 0 1 0 18 10 A8 8 0 1 0 2 10 Z"/><circle cx="10" cy="10" r="2.04"/><path d="M5.03 10 A4.96 4.96 0 0 1 6.91 6.08 M14.96 10 A4.96 4.96 0 0 1 13.09 13.91"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="10" cy="10" r="2.31" fill="#000"/><path d="M5.03 10 A4.96 4.96 0 0 1 6.91 6.08 M14.96 10 A4.96 4.96 0 0 1 13.09 13.91" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M2 10 A8 8 0 1 0 18 10 A8 8 0 1 0 2 10 Z" fill="currentColor"/></g>';
const o16 = '<path d="M1.6 8 A6.4 6.4 0 1 0 14.4 8 A6.4 6.4 0 1 0 1.6 8 Z"/><circle cx="8" cy="8" r="1.63"/><path d="M4.02 8 A3.97 3.97 0 0 1 5.52 4.86 M11.97 8 A3.97 3.97 0 0 1 10.47 11.13"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="8" cy="8" r="1.85" fill="#000"/><path d="M4.02 8 A3.97 3.97 0 0 1 5.52 4.86 M11.97 8 A3.97 3.97 0 0 1 10.47 11.13" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M1.6 8 A6.4 6.4 0 1 0 14.4 8 A6.4 6.4 0 1 0 1.6 8 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Disc 3 (Media). Outline and Solid, drawn at 20 px and fitted to 16. */
export function Disc3Icon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
