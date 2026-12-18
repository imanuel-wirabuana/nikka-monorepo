// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M2.02 2.02 L17.98 17.98" stroke="#000" stroke-width="4.55" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><circle cx="6.01" cy="13.99" r="3.99"/><path d="M8.86 11.14 L17.41 2.59 M13.99 6.01 L16.27 8.29"/></g><path d="M2.02 2.02 L17.98 17.98"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M2.02 2.02 L17.98 17.98" stroke="#000" stroke-width="4.55" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><mask id="__ID__1" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="6.01" cy="13.99" r="1.42" fill="#000"/></mask><g mask="url(#__ID__1)"><circle cx="6.01" cy="13.99" r="3.99" fill="currentColor"/></g><path d="M8.86 11.14 L17.41 2.59 M13.99 6.01 L16.27 8.29"/></g><path d="M2.02 2.02 L17.98 17.98"/>';
const o16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M1.61 1.61 L14.38 14.38" stroke="#000" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><circle cx="4.80" cy="11.19" r="3.19"/><path d="M7.08 8.91 L13.92 2.07 M11.19 4.80 L13.01 6.63"/></g><path d="M1.61 1.61 L14.38 14.38"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M1.61 1.61 L14.38 14.38" stroke="#000" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><mask id="__ID__1" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="4.80" cy="11.19" r="1.14" fill="#000"/></mask><g mask="url(#__ID__1)"><circle cx="4.80" cy="11.19" r="3.19" fill="currentColor"/></g><path d="M7.08 8.91 L13.92 2.07 M11.19 4.80 L13.01 6.63"/></g><path d="M1.61 1.61 L14.38 14.38"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Key off (Security). Outline and Solid, drawn at 20 px and fitted to 16. */
export function KeyOffIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
