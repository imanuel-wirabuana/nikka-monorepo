// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M8 8.11 L8 8.65 A2.94 2.94 0 0 1 7 14 L4.5 14 A2.94 2.94 0 0 1 3 8.65 L3 8.11 A2.67 2.67 0 0 1 8 8.11 Z"/><path d="M9.8 15 L18.01 15 A0.80 0.80 0 0 0 18.65 13.83 L13.1 2.23 A0.80 0.80 0 0 0 11.54 2.17 L10.04 4.37"/><path d="M6 14 L6 17.67 M14 15 L14 17.67"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M8 8.11 L8 8.65 A2.94 2.94 0 0 1 7 14 L4.5 14 A2.94 2.94 0 0 1 3 8.65 L3 8.11 A2.67 2.67 0 0 1 8 8.11 Z" fill="#000" stroke="#000" stroke-width="4.05" stroke-linejoin="round"/></mask><g mask="url(#__ID__0)"><path d="M9.8 15 L18.01 15 A0.80 0.80 0 0 0 18.65 13.83 L13.1 2.23 A0.80 0.80 0 0 0 11.54 2.17 L7.4 11.05 Z" fill="currentColor"/></g><path d="M8 8.11 L8 8.65 A2.94 2.94 0 0 1 7 14 L4.5 14 A2.94 2.94 0 0 1 3 8.65 L3 8.11 A2.67 2.67 0 0 1 8 8.11 Z" fill="currentColor"/><path d="M6 14 L6 17.67 M14 15 L14 17.67"/>';
const o16 = '<path d="M6.75 6.54 L6.75 6.97 A2.35 2.35 0 0 1 5.75 11.25 L3.5 11.25 A2.35 2.35 0 0 1 2.25 6.97 L2.25 6.54 A2.14 2.14 0 0 1 6.75 6.54 Z"/><path d="M7.95 12.25 L13.96 12.25 A0.64 0.64 0 0 0 14.47 11.12 L10.15 1.83 A0.64 0.64 0 0 0 9.11 1.79 L8.11 3.54"/><path d="M4.75 11.25 L4.75 14.39 M10.75 12.25 L10.75 14.39"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M6.75 6.54 L6.75 6.97 A2.35 2.35 0 0 1 5.75 11.25 L3.5 11.25 A2.35 2.35 0 0 1 2.25 6.97 L2.25 6.54 A2.14 2.14 0 0 1 6.75 6.54 Z" fill="#000" stroke="#000" stroke-width="3.8" stroke-linejoin="round"/></mask><g mask="url(#__ID__0)"><path d="M7.95 12.25 L13.96 12.25 A0.64 0.64 0 0 0 14.47 11.12 L10.15 1.83 A0.64 0.64 0 0 0 9.11 1.79 L6.15 8.89 Z" fill="currentColor"/></g><path d="M6.75 6.54 L6.75 6.97 A2.35 2.35 0 0 1 5.75 11.25 L3.5 11.25 A2.35 2.35 0 0 1 2.25 6.97 L2.25 6.54 A2.14 2.14 0 0 1 6.75 6.54 Z" fill="currentColor"/><path d="M4.75 11.25 L4.75 14.39 M10.75 12.25 L10.75 14.39"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Trees (Nature). Outline and Solid, drawn at 20 px and fitted to 16. */
export function TreesIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
