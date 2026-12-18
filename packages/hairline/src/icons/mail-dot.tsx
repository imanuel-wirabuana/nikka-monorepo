// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="16.75" cy="4.5" r="3.7" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M8.42 4 L12.57 4 C17.23 4 18 4.77 18 9.42 L18 10.57 C18 15.23 17.23 16 12.57 16 L8.42 16 C3.77 16 3 15.23 3 10.57 L3 9.42 C3 4.77 3.77 4 8.42 4 Z"/><path d="M6.5 8 L9.79 10.26 A1.25 1.25 0 0 0 11.20 10.26 L14.5 8"/></g><circle cx="16.75" cy="4.5" r="2.35" fill="currentColor" stroke="none"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="16.75" cy="4.5" r="3.7" fill="#000"/><path d="M6.5 8 L9.79 10.26 A1.25 1.25 0 0 0 11.20 10.26 L14.5 8" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M8.42 4 L12.57 4 C17.23 4 18 4.77 18 9.42 L18 10.57 C18 15.23 17.23 16 12.57 16 L8.42 16 C3.77 16 3 15.23 3 10.57 L3 9.42 C3 4.77 3.77 4 8.42 4 Z" fill="currentColor"/></g><circle cx="16.75" cy="4.5" r="2.35" fill="currentColor" stroke="none"/>';
const o16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="13.25" cy="3.64" r="3.23" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M6.59 3.25 L9.91 3.25 C13.63 3.25 14.25 3.86 14.25 7.54 L14.25 8.45 C14.25 12.14 13.63 12.75 9.91 12.75 L6.59 12.75 C2.86 12.75 2.25 12.14 2.25 8.45 L2.25 7.54 C2.25 3.86 2.86 3.25 6.59 3.25 Z"/><path d="M5.05 6.41 L7.68 8.20 A1 1 0 0 0 8.81 8.20 L11.45 6.41"/></g><circle cx="13.25" cy="3.64" r="1.88" fill="currentColor" stroke="none"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="13.25" cy="3.64" r="3.23" fill="#000"/><path d="M5.05 6.41 L7.68 8.20 A1 1 0 0 0 8.81 8.20 L11.45 6.41" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M6.59 3.25 L9.91 3.25 C13.63 3.25 14.25 3.86 14.25 7.54 L14.25 8.45 C14.25 12.14 13.63 12.75 9.91 12.75 L6.59 12.75 C2.86 12.75 2.25 12.14 2.25 8.45 L2.25 7.54 C2.25 3.86 2.86 3.25 6.59 3.25 Z" fill="currentColor"/></g><circle cx="13.25" cy="3.64" r="1.88" fill="currentColor" stroke="none"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Mail dot (Communication). Outline and Solid, drawn at 20 px and fitted to 16. */
export function MailDotIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
