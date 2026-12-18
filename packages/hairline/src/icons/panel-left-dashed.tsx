// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M4.75 3 L14.97 3 A2.93 2.93 0 0 1 18 5.75 L18 14.25 A2.93 2.93 0 0 1 14.97 17 L4.75 17 A2.93 2.93 0 0 1 2 14.25 L2 5.75 A2.93 2.93 0 0 1 4.75 3 Z"/><path d="M7 3 L7 4.75 M7 9 L7 11 M7 15.25 L7 17"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M7 1.4 L7 4.75 M7 9 L7 11 M7 15.25 L7 18.6" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4.75 3 L14.97 3 A2.93 2.93 0 0 1 18 5.75 L18 14.25 A2.93 2.93 0 0 1 14.97 17 L4.75 17 A2.93 2.93 0 0 1 2 14.25 L2 5.75 A2.93 2.93 0 0 1 4.75 3 Z" fill="currentColor"/></g>';
const o16 = '<path d="M3.95 2.25 L11.91 2.25 A2.34 2.34 0 0 1 14.25 4.50 L14.25 11.49 A2.34 2.34 0 0 1 11.91 13.75 L3.95 13.75 A2.34 2.34 0 0 1 1.75 11.49 L1.75 4.50 A2.34 2.34 0 0 1 3.95 2.25 Z"/><path d="M5.75 2.25 L5.75 3.68 M5.75 7.17 L5.75 8.82 M5.75 12.31 L5.75 13.75"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M5.75 0.97 L5.75 3.68 M5.75 7.17 L5.75 8.82 M5.75 12.31 L5.75 15.03" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M3.95 2.25 L11.91 2.25 A2.34 2.34 0 0 1 14.25 4.50 L14.25 11.49 A2.34 2.34 0 0 1 11.91 13.75 L3.95 13.75 A2.34 2.34 0 0 1 1.75 11.49 L1.75 4.50 A2.34 2.34 0 0 1 3.95 2.25 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Panel left dashed (Interface). Outline and Solid, drawn at 20 px and fitted to 16. */
export function PanelLeftDashedIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
