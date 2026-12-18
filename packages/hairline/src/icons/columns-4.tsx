// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M4.93 3 L15.06 3 A2.93 2.93 0 0 1 18 5.75 L18 14.25 A2.93 2.93 0 0 1 15.06 17 L4.93 17 A2.93 2.93 0 0 1 2 14.25 L2 5.75 A2.93 2.93 0 0 1 4.93 3 Z"/><path d="M6 3 L6 17 M10 3 L10 17 M14 3 L14 17"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M6 1.4 L6 18.6 M10 1.4 L10 18.6 M14 1.4 L14 18.6" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4.93 3 L15.06 3 A2.93 2.93 0 0 1 18 5.75 L18 14.25 A2.93 2.93 0 0 1 15.06 17 L4.93 17 A2.93 2.93 0 0 1 2 14.25 L2 5.75 A2.93 2.93 0 0 1 4.93 3 Z" fill="currentColor"/></g>';
const o16 = '<path d="M3.95 2.25 L12.05 2.25 A2.34 2.34 0 0 1 14.25 4.50 L14.25 11.49 A2.34 2.34 0 0 1 12.05 13.75 L3.95 13.75 A2.34 2.34 0 0 1 1.75 11.49 L1.75 4.50 A2.34 2.34 0 0 1 3.95 2.25 Z"/><path d="M4.75 2.25 L4.75 13.75 M8.25 2.25 L8.25 13.75 M11.25 2.25 L11.25 13.75"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M4.75 0.97 L4.75 15.03 M8.25 0.97 L8.25 15.03 M11.25 0.97 L11.25 15.03" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M3.95 2.25 L12.05 2.25 A2.34 2.34 0 0 1 14.25 4.50 L14.25 11.49 A2.34 2.34 0 0 1 12.05 13.75 L3.95 13.75 A2.34 2.34 0 0 1 1.75 11.49 L1.75 4.50 A2.34 2.34 0 0 1 3.95 2.25 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Columns 4 (Interface). Outline and Solid, drawn at 20 px and fitted to 16. */
export function Columns4Icon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
