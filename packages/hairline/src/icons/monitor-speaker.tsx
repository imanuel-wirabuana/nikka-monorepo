// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M7.96 5 L4.58 5 A1.68 1.68 0 0 0 3 6.85 L3 12.14 A1.68 1.68 0 0 0 4.58 14 L7.96 14 M5.03 16 L7.96 16"/><path d="M11.86 4 L15.13 4 A1.92 1.92 0 0 1 17 5.26 L17 14.72 A1.92 1.92 0 0 1 15.13 16.5 L11.86 16.5 A1.92 1.92 0 0 1 10 14.72 L10 5.26 A1.92 1.92 0 0 1 11.86 4 Z"/><circle cx="13.5" cy="7.11" r="0.95" fill="currentColor" stroke="none"/><circle cx="13.5" cy="12.41" r="1.82"/>';
const s20 = '<path d="M7.96 5 L4.58 5 A1.68 1.68 0 0 0 3 6.85 L3 12.14 A1.68 1.68 0 0 0 4.58 14 L7.96 14 M5.03 16 L7.96 16"/><mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="13.5" cy="7.11" r="1.05" fill="#000"/><circle cx="13.5" cy="12.41" r="2.05" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M11.86 4 L15.13 4 A1.92 1.92 0 0 1 17 5.26 L17 14.72 A1.92 1.92 0 0 1 15.13 16.5 L11.86 16.5 A1.92 1.92 0 0 1 10 14.72 L10 5.26 A1.92 1.92 0 0 1 11.86 4 Z" fill="currentColor"/></g>';
const o16 = '<path d="M6.50 4.25 L3.60 4.25 A1.34 1.34 0 0 0 2.25 5.58 L2.25 9.41 A1.34 1.34 0 0 0 3.60 10.75 L6.50 10.75 M3.99 12.75 L6.50 12.75"/><path d="M9.71 3.25 L12.28 3.25 A1.53 1.53 0 0 1 13.75 4.44 L13.75 11.47 A1.53 1.53 0 0 1 12.28 13.25 L9.71 13.25 A1.53 1.53 0 0 1 8.25 11.47 L8.25 4.44 A1.53 1.53 0 0 1 9.71 3.25 Z"/><circle cx="11" cy="5.77" r="1" fill="currentColor" stroke="none"/><circle cx="11" cy="9.60" r="1.45"/>';
const s16 = '<path d="M6.50 4.25 L3.60 4.25 A1.34 1.34 0 0 0 2.25 5.58 L2.25 9.41 A1.34 1.34 0 0 0 3.60 10.75 L6.50 10.75 M3.99 12.75 L6.50 12.75"/><mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="11" cy="5.77" r="1" fill="#000"/><circle cx="11" cy="9.60" r="1.57" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M9.71 3.25 L12.28 3.25 A1.53 1.53 0 0 1 13.75 4.44 L13.75 11.47 A1.53 1.53 0 0 1 12.28 13.25 L9.71 13.25 A1.53 1.53 0 0 1 8.25 11.47 L8.25 4.44 A1.53 1.53 0 0 1 9.71 3.25 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Monitor speaker (Media). Outline and Solid, drawn at 20 px and fitted to 16. */
export function MonitorSpeakerIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
