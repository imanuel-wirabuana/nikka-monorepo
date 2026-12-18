// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M8.56 9.81 A3.73 3.73 0 0 1 16 9.81 L16 16.28 A1.6 1.6 0 0 1 14.5 18 L10.39 18 A1.6 1.6 0 0 1 8.56 16.28 Z"/><path d="M8.56 14 L16 14"/><path d="M11 6.27 L11 3.27 A1.06 1.06 0 0 1 12 2 L13 2 A1.06 1.06 0 0 1 14 3.27 L14 6.27 M14 3 L16.8 3"/><path d="M11 3.27 A5.86 5.86 0 0 0 4 9.27 L4 16.85 M4 12 L8.56 12"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M6.73 14 L17.6 14" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M8.56 9.81 A3.73 3.73 0 0 1 16 9.81 L16 16.28 A1.6 1.6 0 0 1 14.5 18 L10.39 18 A1.6 1.6 0 0 1 8.56 16.28 Z" fill="currentColor"/></g><path d="M11 6.27 L11 3.27 A1.06 1.06 0 0 1 12 2 L13 2 A1.06 1.06 0 0 1 14 3.27 L14 6.27 M14 3 L16.8 3"/><path d="M11 3.27 A5.86 5.86 0 0 0 4 9.27 L4 16.85 M4 12 L8.56 12"/>';
const o16 = '<path d="M6.68 7.55 A2.98 2.98 0 0 1 12.75 7.55 L12.75 12.96 A1.28 1.28 0 0 1 11.25 14.25 L7.85 14.25 A1.28 1.28 0 0 1 6.68 12.96 Z"/><path d="M6.68 11.25 L12.75 11.25"/><path d="M8.25 4.79 L8.25 2.46 A0.85 0.85 0 0 1 9.08 1.75 L9.91 1.75 A0.85 0.85 0 0 1 10.75 2.46 L10.75 4.79 M10.75 2.25 L13.39 2.25"/><path d="M8.25 2.46 A4.69 4.69 0 0 0 3.75 7.12 L3.75 13.39 M3.75 9.25 L6.68 9.25"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M5.51 11.25 L14.03 11.25" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M6.68 7.55 A2.98 2.98 0 0 1 12.75 7.55 L12.75 12.96 A1.28 1.28 0 0 1 11.25 14.25 L7.85 14.25 A1.28 1.28 0 0 1 6.68 12.96 Z" fill="currentColor"/></g><path d="M8.25 4.79 L8.25 2.46 A0.85 0.85 0 0 1 9.08 1.75 L9.91 1.75 A0.85 0.85 0 0 1 10.75 2.46 L10.75 4.79 M10.75 2.25 L13.39 2.25"/><path d="M8.25 2.46 A4.69 4.69 0 0 0 3.75 7.12 L3.75 13.39 M3.75 9.25 L6.68 9.25"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Fire extinguisher (Security). Outline and Solid, drawn at 20 px and fitted to 16. */
export function FireExtinguisherIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
