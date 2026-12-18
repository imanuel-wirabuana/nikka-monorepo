// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M5.14 18.70 A1.14 1.14 0 0 1 4 17.56 L4 13.00 A3.70 3.70 0 0 1 5.54 6.05 A4.67 4.67 0 0 1 14.45 6.05 A3.70 3.70 0 0 1 16 13.00 L16 17.56 A1.14 1.14 0 0 1 14.85 18.70 Z"/><path d="M4 15 L16 15"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M2.57 15 L17.42 15" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M5.14 18.70 A1.14 1.14 0 0 1 4 17.56 L4 13.00 A3.70 3.70 0 0 1 5.54 6.05 A4.67 4.67 0 0 1 14.45 6.05 A3.70 3.70 0 0 1 16 13.00 L16 17.56 A1.14 1.14 0 0 1 14.85 18.70 Z" fill="currentColor"/></g>';
const o16 = '<path d="M4.15 14.71 A0.91 0.91 0 0 1 3.25 13.80 L3.25 10.15 A2.96 2.96 0 0 1 4.47 4.59 A3.73 3.73 0 0 1 11.52 4.59 A2.96 2.96 0 0 1 12.75 10.15 L12.75 13.80 A0.91 0.91 0 0 1 11.84 14.71 Z"/><path d="M3.25 11.75 L12.75 11.75"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M2.11 11.75 L13.89 11.75" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4.15 14.71 A0.91 0.91 0 0 1 3.25 13.80 L3.25 10.15 A2.96 2.96 0 0 1 4.47 4.59 A3.73 3.73 0 0 1 11.52 4.59 A2.96 2.96 0 0 1 12.75 10.15 L12.75 13.80 A0.91 0.91 0 0 1 11.84 14.71 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Chef hat (Objects). Outline and Solid, drawn at 20 px and fitted to 16. */
export function ChefHatIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
