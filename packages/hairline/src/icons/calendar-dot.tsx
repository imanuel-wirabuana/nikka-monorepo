// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="15.75" cy="16.2" r="3.62" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M8.42 4 L11.57 4 C16.23 4 17 4.81 17 9.69 L17 12.42 C17 17.20 16.23 18 11.57 18 L8.42 18 C3.77 18 3 17.20 3 12.42 L3 9.69 C3 4.81 3.77 4 8.42 4 Z"/><path d="M3 9 L17 9"/></g><path d="M7 2.22 L7 5.84 M13 2.22 L13 5.84"/><circle cx="15.75" cy="16.2" r="2.32" fill="currentColor" stroke="none"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="15.75" cy="16.2" r="3.62" fill="#000"/><path d="M0.97 9 L19.02 9" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M8.42 4 L11.57 4 C16.23 4 17 4.81 17 9.69 L17 12.42 C17 17.20 16.23 18 11.57 18 L8.42 18 C3.77 18 3 17.20 3 12.42 L3 9.69 C3 4.81 3.77 4 8.42 4 Z" fill="currentColor"/></g><path d="M7 2.22 L7 5.84 M13 2.22 L13 5.84"/><circle cx="15.75" cy="16.2" r="2.32" fill="currentColor" stroke="none"/>';
const o16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="12.65" cy="12.75" r="3.16" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M6.81 3.25 L9.18 3.25 C13.07 3.25 13.75 3.81 13.75 7.32 L13.75 9.6 C13.75 13.59 13.07 14.25 9.18 14.25 L6.81 14.25 C2.92 14.25 2.25 13.59 2.25 9.6 L2.25 7.32 C2.25 3.81 2.92 3.25 6.81 3.25 Z"/><path d="M2.25 6.75 L13.75 6.75"/></g><path d="M5.75 1.83 L5.75 4.53 M10.25 1.83 L10.25 4.53"/><circle cx="12.65" cy="12.75" r="1.86" fill="currentColor" stroke="none"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="12.65" cy="12.75" r="3.16" fill="#000"/><path d="M0.63 6.75 L15.37 6.75" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M6.81 3.25 L9.18 3.25 C13.07 3.25 13.75 3.81 13.75 7.32 L13.75 9.6 C13.75 13.59 13.07 14.25 9.18 14.25 L6.81 14.25 C2.92 14.25 2.25 13.59 2.25 9.6 L2.25 7.32 C2.25 3.81 2.92 3.25 6.81 3.25 Z" fill="currentColor"/></g><path d="M5.75 1.83 L5.75 4.53 M10.25 1.83 L10.25 4.53"/><circle cx="12.65" cy="12.75" r="1.86" fill="currentColor" stroke="none"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Calendar dot (Objects). Outline and Solid, drawn at 20 px and fitted to 16. */
export function CalendarDotIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
