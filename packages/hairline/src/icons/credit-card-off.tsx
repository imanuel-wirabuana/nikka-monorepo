// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M2.5 1.96 L17.5 18.04" stroke="#000" stroke-width="4.45" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M6.65 4 L13.35 4 C17.34 4 18 4.66 18 8.74 L18 10.68 C18 15.24 17.34 16 13.35 16 L6.65 16 C2.66 16 2 15.24 2 10.68 L2 8.74 C2 4.66 2.66 4 6.65 4 Z"/><path d="M2 8 L18 8"/></g><path d="M2.5 1.96 L17.5 18.04"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M2.5 1.96 L17.5 18.04" stroke="#000" stroke-width="4.45" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M0.98 8 L19.02 8" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M6.65 4 L13.35 4 C17.34 4 18 4.66 18 8.74 L18 10.68 C18 15.24 17.34 16 13.35 16 L6.65 16 C2.66 16 2 15.24 2 10.68 L2 8.74 C2 4.66 2.66 4 6.65 4 Z" fill="currentColor"/></g><path d="M2.5 1.96 L17.5 18.04"/>';
const o16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M1.67 2.11 L14.32 13.88" stroke="#000" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M5.17 3.75 L10.82 3.75 C14.19 3.75 14.75 4.24 14.75 7.26 L14.75 8.59 C14.75 11.73 14.19 12.25 10.82 12.25 L5.17 12.25 C1.80 12.25 1.25 11.73 1.25 8.59 L1.25 7.26 C1.25 4.24 1.80 3.75 5.17 3.75 Z"/><path d="M1.25 6.75 L14.75 6.75"/></g><path d="M1.67 2.11 L14.32 13.88"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M1.67 2.11 L14.32 13.88" stroke="#000" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M0.43 6.75 L15.56 6.75" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M5.17 3.75 L10.82 3.75 C14.19 3.75 14.75 4.24 14.75 7.26 L14.75 8.59 C14.75 11.73 14.19 12.25 10.82 12.25 L5.17 12.25 C1.80 12.25 1.25 11.73 1.25 8.59 L1.25 7.26 C1.25 4.24 1.80 3.75 5.17 3.75 Z" fill="currentColor"/></g><path d="M1.67 2.11 L14.32 13.88"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Credit card off (Commerce). Outline and Solid, drawn at 20 px and fitted to 16. */
export function CreditCardOffIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
