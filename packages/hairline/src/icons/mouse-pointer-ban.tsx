// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M3.77 2.51 L8.71 4.49 A0.75 0.75 0 0 1 8.69 5.9 L7.06 6.50 A0.48 0.48 0 0 0 6.77 6.79 L6.17 8.42 A0.75 0.75 0 0 1 4.76 8.44 L2.78 3.50 A0.76 0.76 0 0 1 3.77 2.51 Z"/><circle cx="14.07" cy="13.80" r="4.34"/><path d="M11.08 10.81 L17.05 16.78"/>';
const s20 = '<path d="M3.77 2.51 L8.71 4.49 A0.75 0.75 0 0 1 8.69 5.9 L7.06 6.50 A0.48 0.48 0 0 0 6.77 6.79 L6.17 8.42 A0.75 0.75 0 0 1 4.76 8.44 L2.78 3.50 A0.76 0.76 0 0 1 3.77 2.51 Z" fill="currentColor"/><mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M11.08 10.81 L17.05 16.78" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><circle cx="14.07" cy="13.80" r="4.34" fill="currentColor"/></g>';
const o16 = '<path d="M3.01 2.01 L6.97 3.59 A0.60 0.60 0 0 1 6.95 4.72 L5.65 5.20 A0.39 0.39 0 0 0 5.41 5.43 L4.93 6.74 A0.60 0.60 0 0 1 3.81 6.75 L2.22 2.80 A0.60 0.60 0 0 1 3.01 2.01 Z"/><circle cx="11.25" cy="11.04" r="3.47"/><path d="M8.86 8.65 L13.64 13.43"/>';
const s16 = '<path d="M3.01 2.01 L6.97 3.59 A0.60 0.60 0 0 1 6.95 4.72 L5.65 5.20 A0.39 0.39 0 0 0 5.41 5.43 L4.93 6.74 A0.60 0.60 0 0 1 3.81 6.75 L2.22 2.80 A0.60 0.60 0 0 1 3.01 2.01 Z" fill="currentColor"/><mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M8.86 8.65 L13.64 13.43" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><circle cx="11.25" cy="11.04" r="3.47" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Mouse pointer ban (Interface). Outline and Solid, drawn at 20 px and fitted to 16. */
export function MousePointerBanIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
