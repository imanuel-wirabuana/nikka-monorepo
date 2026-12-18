// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M10 2 L10 17.11 A1.04 1.04 0 0 1 8.93 18 L4.66 18 A2.62 2.62 0 0 1 2 15.71 L2 4.66 A2.62 2.62 0 0 1 4.66 2 L15.71 2 A2.62 2.62 0 0 1 18 4.66 L18 8.93 A1.04 1.04 0 0 1 17.11 10 L2 10"/><path d="M16 13.14 L16 18.26 M13.14 16 L18.26 16"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M10 0.42 L10 19.57 M0.42 10 L19.57 10" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4.66 2 L15.71 2 A2.62 2.62 0 0 1 18 4.66 L18 7.33 A2.62 2.62 0 0 1 15.71 10 L4.66 10 A2.62 2.62 0 0 1 2 7.33 L2 4.66 A2.62 2.62 0 0 1 4.66 2 Z" fill="currentColor"/><path d="M4.66 2 L7.33 2 A2.62 2.62 0 0 1 10 4.66 L10 15.71 A2.62 2.62 0 0 1 7.33 18 L4.66 18 A2.62 2.62 0 0 1 2 15.71 L2 4.66 A2.62 2.62 0 0 1 4.66 2 Z" fill="currentColor"/></g><path d="M16 13.14 L16 18.26 M13.14 16 L18.26 16"/>';
const o16 = '<path d="M8.25 1.75 L8.25 13.36 A0.83 0.83 0 0 1 7.38 14.25 L3.91 14.25 A2.09 2.09 0 0 1 1.75 12.06 L1.75 3.91 A2.09 2.09 0 0 1 3.91 1.75 L12.06 1.75 A2.09 2.09 0 0 1 14.25 3.91 L14.25 7.38 A0.83 0.83 0 0 1 13.36 8.25 L1.75 8.25"/><path d="M12.25 10.34 L12.25 14.46 M10.34 12.25 L14.46 12.25"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M8.25 0.49 L8.25 15.50 M0.49 8.25 L15.50 8.25" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M3.91 1.75 L12.06 1.75 A2.09 2.09 0 0 1 14.25 3.91 L14.25 6.08 A2.09 2.09 0 0 1 12.06 8.25 L3.91 8.25 A2.09 2.09 0 0 1 1.75 6.08 L1.75 3.91 A2.09 2.09 0 0 1 3.91 1.75 Z" fill="currentColor"/><path d="M3.91 1.75 L6.08 1.75 A2.09 2.09 0 0 1 8.25 3.91 L8.25 12.06 A2.09 2.09 0 0 1 6.08 14.25 L3.91 14.25 A2.09 2.09 0 0 1 1.75 12.06 L1.75 3.91 A2.09 2.09 0 0 1 3.91 1.75 Z" fill="currentColor"/></g><path d="M12.25 10.34 L12.25 14.46 M10.34 12.25 L14.46 12.25"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Grid 2x2 plus (Interface). Outline and Solid, drawn at 20 px and fitted to 16. */
export function Grid2x2PlusIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
