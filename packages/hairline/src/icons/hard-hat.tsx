// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M4 13 L16 13 A1.54 1.54 0 0 1 18 14.6 L18 15.4 A1.54 1.54 0 0 1 16 17 L4 17 A1.54 1.54 0 0 1 2 15.4 L2 14.6 A1.54 1.54 0 0 1 4 13 Z"/><path d="M4 13 L4 10.56 A6.45 6.45 0 0 1 8 4.18 M12 4.18 A6.45 6.45 0 0 1 16 10.56 L16 13"/><path d="M8 9.21 L8 4.08 A1.03 1.03 0 0 1 9.14 3 L10.85 3 A1.03 1.03 0 0 1 12 4.08 L12 9.21"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M8 4.08 L8 9.21 M12 4.08 L12 9.21" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4 13 L4 10.56 A6.45 6.45 0 0 1 8 4.18 L8 4.08 A1.03 1.03 0 0 1 9.14 3 L10.85 3 A1.03 1.03 0 0 1 12 4.08 L12 4.18 A6.45 6.45 0 0 1 16 10.56 L16 13 Z" fill="currentColor"/></g><path d="M4 13 L16 13 A1.54 1.54 0 0 1 18 14.6 L18 15.4 A1.54 1.54 0 0 1 16 17 L4 17 A1.54 1.54 0 0 1 2 15.4 L2 14.6 A1.54 1.54 0 0 1 4 13 Z" fill="currentColor"/>';
const o16 = '<path d="M2.75 10.25 L13.25 10.25 A1.23 1.23 0 0 1 14.25 11.45 L14.25 12.05 A1.23 1.23 0 0 1 13.25 13.25 L2.75 13.25 A1.23 1.23 0 0 1 1.75 12.05 L1.75 11.45 A1.23 1.23 0 0 1 2.75 10.25 Z"/><path d="M2.75 10.25 L2.75 8.42 A5.16 5.16 0 0 1 6.75 3.64 M9.25 3.64 A5.16 5.16 0 0 1 13.25 8.42 L13.25 10.25"/><path d="M6.75 7.41 L6.75 3.56 A0.82 0.82 0 0 1 7.46 2.75 L8.53 2.75 A0.82 0.82 0 0 1 9.25 3.56 L9.25 7.41"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M6.75 3.56 L6.75 7.41 M9.25 3.56 L9.25 7.41" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M2.75 10.25 L2.75 8.42 A5.16 5.16 0 0 1 6.75 3.64 L6.75 3.56 A0.82 0.82 0 0 1 7.46 2.75 L8.53 2.75 A0.82 0.82 0 0 1 9.25 3.56 L9.25 3.64 A5.16 5.16 0 0 1 13.25 8.42 L13.25 10.25 Z" fill="currentColor"/></g><path d="M2.75 10.25 L13.25 10.25 A1.23 1.23 0 0 1 14.25 11.45 L14.25 12.05 A1.23 1.23 0 0 1 13.25 13.25 L2.75 13.25 A1.23 1.23 0 0 1 1.75 12.05 L1.75 11.45 A1.23 1.23 0 0 1 2.75 10.25 Z" fill="currentColor"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Hard hat (Objects). Outline and Solid, drawn at 20 px and fitted to 16. */
export function HardHatIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
