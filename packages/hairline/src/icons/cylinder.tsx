// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M3 4.75 A7.17 2.75 0 1 0 17 4.75 A7.17 2.75 0 1 0 3 4.75 Z"/><path d="M3 4.75 L3 15.24 A7.17 2.75 0 0 0 17 15.24 L17 4.75"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M1.62 4.75 A7.17 2.75 0 0 0 18.37 4.75" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M3 4.75 A7.17 2.75 0 1 1 17 4.75 L17 15.24 A7.17 2.75 0 0 1 3 15.24 Z" fill="currentColor"/></g>';
const o16 = '<path d="M2.25 3.80 A5.73 2.20 0 1 0 13.75 3.80 A5.73 2.20 0 1 0 2.25 3.80 Z"/><path d="M2.25 3.80 L2.25 12.19 A5.73 2.20 0 0 0 13.75 12.19 L13.75 3.80"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M1.14 3.80 A5.73 2.20 0 0 0 14.85 3.80" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M2.25 3.80 A5.73 2.20 0 1 1 13.75 3.80 L13.75 12.19 A5.73 2.20 0 0 1 2.25 12.19 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Cylinder (Design). Outline and Solid, drawn at 20 px and fitted to 16. */
export function CylinderIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
