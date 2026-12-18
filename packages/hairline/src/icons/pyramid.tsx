// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M11.13 3.85 L16.87 12.55 A1.62 1.62 0 0 1 16.25 14.89 L10.74 17.74 A1.62 1.62 0 0 1 9.25 17.74 L3.74 14.89 A1.62 1.62 0 0 1 3.13 12.55 L8.86 3.85 A1.35 1.35 0 0 1 11.13 3.85 Z"/><path d="M10 2.13 L10 18.13"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M10 0.78 L10 19.49" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M11.13 3.85 L16.87 12.55 A1.62 1.62 0 0 1 16.25 14.89 L10.74 17.74 A1.62 1.62 0 0 1 9.25 17.74 L3.74 14.89 A1.62 1.62 0 0 1 3.13 12.55 L8.86 3.85 A1.35 1.35 0 0 1 11.13 3.85 Z" fill="currentColor"/></g>';
const o16 = '<path d="M9.15 3.08 L13.74 10.04 A1.30 1.30 0 0 1 13.25 11.91 L8.84 14.2 A1.30 1.30 0 0 1 7.65 14.2 L3.24 11.91 A1.30 1.30 0 0 1 2.75 10.04 L7.34 3.08 A1.08 1.08 0 0 1 9.15 3.08 Z"/><path d="M8.25 1.70 L8.25 14.50"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M8.25 0.62 L8.25 15.59" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M9.15 3.08 L13.74 10.04 A1.30 1.30 0 0 1 13.25 11.91 L8.84 14.2 A1.30 1.30 0 0 1 7.65 14.2 L3.24 11.91 A1.30 1.30 0 0 1 2.75 10.04 L7.34 3.08 A1.08 1.08 0 0 1 9.15 3.08 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Pyramid (Design). Outline and Solid, drawn at 20 px and fitted to 16. */
export function PyramidIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
