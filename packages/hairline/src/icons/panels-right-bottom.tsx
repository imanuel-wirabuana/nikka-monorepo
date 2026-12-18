// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M5.02 3 L15.25 3 A2.93 2.93 0 0 1 18 5.67 L18 14.10 A2.93 2.93 0 0 1 15.25 17 L5.02 17 A2.93 2.93 0 0 1 2 14.10 L2 5.67 A2.93 2.93 0 0 1 5.02 3 Z"/><path d="M13 3 L13 17 M2 12 L13 12"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M13 1.4 L13 18.6 M0.4 12 L13 12" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M5.02 3 L15.25 3 A2.93 2.93 0 0 1 18 5.67 L18 14.10 A2.93 2.93 0 0 1 15.25 17 L5.02 17 A2.93 2.93 0 0 1 2 14.10 L2 5.67 A2.93 2.93 0 0 1 5.02 3 Z" fill="currentColor"/></g>';
const o16 = '<path d="M4.08 2.25 L12.05 2.25 A2.34 2.34 0 0 1 14.25 4.48 L14.25 11.43 A2.34 2.34 0 0 1 12.05 13.75 L4.08 13.75 A2.34 2.34 0 0 1 1.75 11.43 L1.75 4.48 A2.34 2.34 0 0 1 4.08 2.25 Z"/><path d="M10.25 2.25 L10.25 13.75 M1.75 9.75 L10.25 9.75"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M10.25 0.97 L10.25 15.03 M0.47 9.75 L10.25 9.75" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4.08 2.25 L12.05 2.25 A2.34 2.34 0 0 1 14.25 4.48 L14.25 11.43 A2.34 2.34 0 0 1 12.05 13.75 L4.08 13.75 A2.34 2.34 0 0 1 1.75 11.43 L1.75 4.48 A2.34 2.34 0 0 1 4.08 2.25 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Panels right bottom (Interface). Outline and Solid, drawn at 20 px and fitted to 16. */
export function PanelsRightBottomIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
