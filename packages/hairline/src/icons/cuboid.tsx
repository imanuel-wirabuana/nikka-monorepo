// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M13.26 2.53 L17.29 5.25 A1.6 1.6 0 0 1 18 6.59 L18 11.45 A1.6 1.6 0 0 1 17.18 12.85 L8.82 17.54 A1.6 1.6 0 0 1 7.18 17.49 L2.75 14.73 A1.6 1.6 0 0 1 2 13.38 L2 8.55 A1.6 1.6 0 0 1 2.86 7.14 L11.63 2.45 A1.6 1.6 0 0 1 13.26 2.53 Z"/><path d="M8 18 L8 12.50 C8 11.77 7.61 11.09 6.99 10.70 L2 7.6 M7.73 11.47 L18 5.73"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M8 19.33 L8 12.50 C8 11.77 7.62 11.09 6.99 10.70 L0.93 6.90 M7.73 11.47 L19.06 5.09" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M13.26 2.53 L17.29 5.25 A1.6 1.6 0 0 1 18 6.59 L18 11.45 A1.6 1.6 0 0 1 17.18 12.85 L8.82 17.54 A1.6 1.6 0 0 1 7.18 17.49 L2.75 14.73 A1.6 1.6 0 0 1 2 13.38 L2 8.55 A1.6 1.6 0 0 1 2.86 7.14 L11.63 2.45 A1.6 1.6 0 0 1 13.26 2.53 Z" fill="currentColor"/></g>';
const o16 = '<path d="M10.46 2.02 L13.68 4.20 A1.28 1.28 0 0 1 14.25 5.27 L14.25 9.16 A1.28 1.28 0 0 1 13.59 10.28 L6.90 14.03 A1.28 1.28 0 0 1 5.63 13.99 L2.31 11.79 A1.28 1.28 0 0 1 1.75 10.71 L1.75 6.84 A1.28 1.28 0 0 1 2.39 5.71 L9.16 1.96 A1.28 1.28 0 0 1 10.46 2.02 Z"/><path d="M6.25 14.4 L6.25 10.00 C6.25 9.42 5.96 8.87 5.49 8.56 L1.75 6.08 M6.04 9.18 L14.25 4.58"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M6.25 15.46 L6.25 10.00 C6.25 9.41 5.96 8.87 5.49 8.56 L0.89 5.52 M6.04 9.18 L15.10 4.07" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M10.46 2.02 L13.68 4.20 A1.28 1.28 0 0 1 14.25 5.27 L14.25 9.16 A1.28 1.28 0 0 1 13.59 10.28 L6.90 14.03 A1.28 1.28 0 0 1 5.63 13.99 L2.31 11.79 A1.28 1.28 0 0 1 1.75 10.71 L1.75 6.84 A1.28 1.28 0 0 1 2.39 5.71 L9.16 1.96 A1.28 1.28 0 0 1 10.46 2.02 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Cuboid (Design). Outline and Solid, drawn at 20 px and fitted to 16. */
export function CuboidIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
