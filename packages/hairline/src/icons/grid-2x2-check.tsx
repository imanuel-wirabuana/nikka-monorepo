// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M10 2 L10 16.93 A1.03 1.03 0 0 1 8.93 18 L4.66 18 A2.58 2.58 0 0 1 2 15.33 L2 4.66 A2.58 2.58 0 0 1 4.66 2 L15.33 2 A2.58 2.58 0 0 1 18 4.66 L18 8.93 A1.03 1.03 0 0 1 16.93 10 L2 10"/><path d="M12.93 15.6 L13.96 16.62 C14.42 17.09 15.17 17.09 15.64 16.62 L18.51 13.73"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M10 0.45 L10 19.54 M0.45 10 L19.54 10" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4.66 2 L15.33 2 A2.58 2.58 0 0 1 18 4.66 L18 7.33 A2.58 2.58 0 0 1 15.33 10 L4.66 10 A2.58 2.58 0 0 1 2 7.33 L2 4.66 A2.58 2.58 0 0 1 4.66 2 Z" fill="currentColor"/><path d="M4.66 2 L7.33 2 A2.58 2.58 0 0 1 10 4.66 L10 15.33 A2.58 2.58 0 0 1 7.33 18 L4.66 18 A2.58 2.58 0 0 1 2 15.33 L2 4.66 A2.58 2.58 0 0 1 4.66 2 Z" fill="currentColor"/></g><path d="M12.93 15.6 L13.96 16.62 C14.42 17.09 15.17 17.09 15.64 16.62 L18.51 13.73"/>';
const o16 = '<path d="M8.25 1.75 L8.25 13.45 A0.82 0.82 0 0 1 7.38 14.25 L3.91 14.25 A2.06 2.06 0 0 1 1.75 12.25 L1.75 3.91 A2.06 2.06 0 0 1 3.91 1.75 L12.25 1.75 A2.06 2.06 0 0 1 14.25 3.91 L14.25 7.38 A0.82 0.82 0 0 1 13.45 8.25 L1.75 8.25"/><path d="M10.45 12.45 L11.22 13.22 C11.56 13.56 12.13 13.56 12.48 13.22 L14.66 11.05"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M8.25 0.51 L8.25 15.48 M0.51 8.25 L15.48 8.25" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M3.91 1.75 L12.25 1.75 A2.06 2.06 0 0 1 14.25 3.91 L14.25 6.08 A2.06 2.06 0 0 1 12.25 8.25 L3.91 8.25 A2.06 2.06 0 0 1 1.75 6.08 L1.75 3.91 A2.06 2.06 0 0 1 3.91 1.75 Z" fill="currentColor"/><path d="M3.91 1.75 L6.08 1.75 A2.06 2.06 0 0 1 8.25 3.91 L8.25 12.25 A2.06 2.06 0 0 1 6.08 14.25 L3.91 14.25 A2.06 2.06 0 0 1 1.75 12.25 L1.75 3.91 A2.06 2.06 0 0 1 3.91 1.75 Z" fill="currentColor"/></g><path d="M10.45 12.45 L11.22 13.22 C11.56 13.56 12.13 13.56 12.48 13.22 L14.66 11.05"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Grid 2x2 check (Interface). Outline and Solid, drawn at 20 px and fitted to 16. */
export function Grid2x2CheckIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
