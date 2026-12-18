// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M2.34 15.46 L9.28 2.62 A0.80 0.80 0 0 1 10.71 2.62 L17.65 15.46"/><path d="M2.34 15.46 A7.65 2.73 0 1 0 17.65 15.46 A7.65 2.73 0 1 0 2.34 15.46 Z"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M1.25 15.46 A7.65 2.73 0 0 1 18.74 15.46" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M2.34 15.46 L9.28 2.62 A0.80 0.80 0 0 1 10.71 2.62 L17.65 15.46 A7.65 2.73 0 0 1 2.34 15.46 Z" fill="currentColor"/></g>';
const o16 = '<path d="M1.87 12.37 L7.43 2.09 A0.64 0.64 0 0 1 8.56 2.09 L14.12 12.37"/><path d="M1.87 12.37 A6.12 2.18 0 1 0 14.12 12.37 A6.12 2.18 0 1 0 1.87 12.37 Z"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M1.00 12.37 A6.12 2.18 0 0 1 14.99 12.37" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M1.87 12.37 L7.43 2.09 A0.64 0.64 0 0 1 8.56 2.09 L14.12 12.37 A6.12 2.18 0 0 1 1.87 12.37 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Cone (Design). Outline and Solid, drawn at 20 px and fitted to 16. */
export function ConeIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
