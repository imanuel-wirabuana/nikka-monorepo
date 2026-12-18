// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M4.93 3 L15.06 3 A2.93 2.93 0 0 1 18 5.35 L18 14.64 A2.93 2.93 0 0 1 15.06 17 L4.93 17 A2.93 2.93 0 0 1 2 14.64 L2 5.35 A2.93 2.93 0 0 1 4.93 3 Z"/><path d="M2 6 L18 6 M2 10 L18 10 M2 14 L18 14"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M0.4 6 L19.6 6 M0.4 10 L19.6 10 M0.4 14 L19.6 14" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4.93 3 L15.06 3 A2.93 2.93 0 0 1 18 5.35 L18 14.64 A2.93 2.93 0 0 1 15.06 17 L4.93 17 A2.93 2.93 0 0 1 2 14.64 L2 5.35 A2.93 2.93 0 0 1 4.93 3 Z" fill="currentColor"/></g>';
const o16 = '<path d="M4.04 2.25 L11.95 2.25 A2.34 2.34 0 0 1 14.25 4.60 L14.25 11.39 A2.34 2.34 0 0 1 11.95 13.75 L4.04 13.75 A2.34 2.34 0 0 1 1.75 11.39 L1.75 4.60 A2.34 2.34 0 0 1 4.04 2.25 Z"/><path d="M1.75 5.25 L14.25 5.25 M1.75 8.25 L14.25 8.25 M1.75 10.75 L14.25 10.75"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M0.47 5.25 L15.53 5.25 M0.47 8.25 L15.53 8.25 M0.47 10.75 L15.53 10.75" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4.04 2.25 L11.95 2.25 A2.34 2.34 0 0 1 14.25 4.60 L14.25 11.39 A2.34 2.34 0 0 1 11.95 13.75 L4.04 13.75 A2.34 2.34 0 0 1 1.75 11.39 L1.75 4.60 A2.34 2.34 0 0 1 4.04 2.25 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Rows 4 (Interface). Outline and Solid, drawn at 20 px and fitted to 16. */
export function Rows4Icon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
