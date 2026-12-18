// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M2.29 2.58 L17.17 17.46" stroke="#000" stroke-width="3.95" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><circle cx="10" cy="5.24" r="2.92"/><path d="M6.27 18 L13.18 18 A2.65 2.65 0 0 0 15.84 15.34 C15.84 13.32 13.13 11.88 9.73 11.88 C6.33 11.88 3.62 13.32 3.62 15.34 A2.65 2.65 0 0 0 6.27 18 Z"/></g><path d="M2.29 2.58 L17.17 17.46"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M2.29 2.58 L17.17 17.46" stroke="#000" stroke-width="3.95" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><circle cx="10" cy="5.24" r="2.92" fill="currentColor"/><path d="M6.27 18 L13.18 18 A2.65 2.65 0 0 0 15.84 15.34 C15.84 13.32 13.13 11.88 9.73 11.88 C6.33 11.88 3.62 13.32 3.62 15.34 A2.65 2.65 0 0 0 6.27 18 Z" fill="currentColor"/></g><path d="M2.29 2.58 L17.17 17.46"/>';
const o16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M1.83 1.91 L13.74 13.82" stroke="#000" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><circle cx="8" cy="4.04" r="2.33"/><path d="M5.02 14.25 L10.55 14.25 A2.12 2.12 0 0 0 12.67 12.12 C12.67 10.50 10.50 9.36 7.78 9.36 C5.06 9.36 2.89 10.50 2.89 12.12 A2.12 2.12 0 0 0 5.02 14.25 Z"/></g><path d="M1.83 1.91 L13.74 13.82"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M1.83 1.91 L13.74 13.82" stroke="#000" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><circle cx="8" cy="4.04" r="2.33" fill="currentColor"/><path d="M5.02 14.25 L10.55 14.25 A2.12 2.12 0 0 0 12.67 12.12 C12.67 10.50 10.50 9.36 7.78 9.36 C5.06 9.36 2.89 10.50 2.89 12.12 A2.12 2.12 0 0 0 5.02 14.25 Z" fill="currentColor"/></g><path d="M1.83 1.91 L13.74 13.82"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** User off (People). Outline and Solid, drawn at 20 px and fitted to 16. */
export function UserOffIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
