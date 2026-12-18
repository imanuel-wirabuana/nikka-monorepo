// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M6.25 3 L14.75 3 A2 2 0 0 1 16 5.18 L16 13 A2 2 0 0 1 14.75 15 L6.25 15 A2 2 0 0 1 4 13 L4 5.18 A2 2 0 0 1 6.25 3 Z"/><path d="M4 6.2 L2.25 7 M16 6.2 L17.75 7 M6 15 L6 17.25 M15 15 L15 17.25"/><path d="M8.75 6 L12.25 6 M4 9 L16 9"/><circle cx="7.5" cy="12" r="1.05" fill="currentColor" stroke="none"/><circle cx="13.5" cy="12" r="1.05" fill="currentColor" stroke="none"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M8.75 6 L12.25 6 M2.5 9 L17.5 9" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="7.5" cy="12" r="1.15" fill="#000"/><circle cx="13.5" cy="12" r="1.15" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M6.25 3 L14.75 3 A2 2 0 0 1 16 5.18 L16 13 A2 2 0 0 1 14.75 15 L6.25 15 A2 2 0 0 1 4 13 L4 5.18 A2 2 0 0 1 6.25 3 Z" fill="currentColor"/></g><path d="M4 6.2 L2.25 7 M16 6.2 L17.75 7 M6 15 L6 17.25 M15 15 L15 17.25"/>';
const o16 = '<path d="M4.45 2.25 L11.54 2.25 A1.6 1.6 0 0 1 13.25 3.70 L13.25 10.58 A1.6 1.6 0 0 1 11.54 12.25 L4.45 12.25 A1.6 1.6 0 0 1 3.25 10.58 L3.25 3.70 A1.6 1.6 0 0 1 4.45 2.25 Z"/><path d="M3.25 4.45 L1.85 5.25 M13.25 4.45 L14.65 5.25 M4.25 12.25 L4.25 14.05 M11.75 12.25 L11.75 14.05"/><path d="M6.54 4.25 L9.45 4.25 M3.25 7.25 L13.25 7.25"/><circle cx="5.5" cy="9.75" r="1" fill="currentColor" stroke="none"/><circle cx="10.5" cy="9.75" r="1" fill="currentColor" stroke="none"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M6.54 4.25 L9.45 4.25 M2.05 7.25 L14.45 7.25" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="5.5" cy="9.75" r="1" fill="#000"/><circle cx="10.5" cy="9.75" r="1" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M4.45 2.25 L11.54 2.25 A1.6 1.6 0 0 1 13.25 3.70 L13.25 10.58 A1.6 1.6 0 0 1 11.54 12.25 L4.45 12.25 A1.6 1.6 0 0 1 3.25 10.58 L3.25 3.70 A1.6 1.6 0 0 1 4.45 2.25 Z" fill="currentColor"/></g><path d="M3.25 4.45 L1.85 5.25 M13.25 4.45 L14.65 5.25 M4.25 12.25 L4.25 14.05 M11.75 12.25 L11.75 14.05"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Bus front (Navigation). Outline and Solid, drawn at 20 px and fitted to 16. */
export function BusFrontIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
