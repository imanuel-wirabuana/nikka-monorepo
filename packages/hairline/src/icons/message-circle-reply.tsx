// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M3.01 13.38 A7.92 7.92 0 1 1 6.78 17.16 L3.33 18.03 A0.92 0.92 0 0 1 2.13 16.83 Z"/><path d="M9.08 7.26 L6.92 9.42 C6.60 9.74 6.60 10.25 6.92 10.57 L9.08 12.73 M6.68 10 L11.81 10 A2.18 2.18 0 0 1 14 12.18 L14 13.00"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M9.08 7.26 L6.92 9.42 C6.60 9.74 6.60 10.25 6.92 10.57 L9.08 12.73 M6.68 10 L11.81 10 A2.18 2.18 0 0 1 14 12.18 L14 13.00" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M3.01 13.38 A7.92 7.92 0 1 1 6.78 17.16 L3.33 18.03 A0.92 0.92 0 0 1 2.13 16.83 Z" fill="currentColor"/></g>';
const o16 = '<path d="M2.45 10.96 A6.34 6.34 0 1 1 5.47 13.97 L2.72 14.67 A0.74 0.74 0 0 1 1.75 13.71 Z"/><path d="M7.31 6.06 L5.59 7.78 C5.33 8.04 5.33 8.45 5.59 8.71 L7.31 10.43 M5.39 8.25 L9.50 8.25 A1.74 1.74 0 0 1 11.25 9.99 L11.25 10.65"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M7.31 6.06 L5.59 7.78 C5.33 8.04 5.33 8.45 5.59 8.71 L7.31 10.43 M5.39 8.25 L9.50 8.25 A1.74 1.74 0 0 1 11.25 9.99 L11.25 10.65" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M2.45 10.96 A6.34 6.34 0 1 1 5.47 13.97 L2.72 14.67 A0.74 0.74 0 0 1 1.75 13.71 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Message circle reply (Communication). Outline and Solid, drawn at 20 px and fitted to 16. */
export function MessageCircleReplyIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
