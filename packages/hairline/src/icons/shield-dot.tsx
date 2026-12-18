// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="16.44" cy="4.51" r="3.80" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M8.76 2.83 C9.49 2.36 10.50 2.36 11.23 2.83 C12.52 3.67 13.75 4.19 14.92 4.35 A2.09 2.09 0 0 1 17 6.44 L17 10 C17 13.76 14.36 16.27 11.23 17.68 C10.44 18.05 9.55 18.05 8.76 17.68 C5.63 16.27 3 13.76 3 10 L3 6.44 A2.09 2.09 0 0 1 5.07 4.35 C6.24 4.19 7.48 3.67 8.76 2.83 Z"/></g><circle cx="16.44" cy="4.51" r="2.45" fill="currentColor" stroke="none"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="16.44" cy="4.51" r="3.80" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M8.76 2.83 C9.49 2.36 10.50 2.36 11.23 2.83 C12.52 3.67 13.75 4.19 14.92 4.35 A2.09 2.09 0 0 1 17 6.44 L17 10 C17 13.76 14.36 16.27 11.23 17.68 C10.44 18.05 9.55 18.05 8.76 17.68 C5.63 16.27 3 13.76 3 10 L3 6.44 A2.09 2.09 0 0 1 5.07 4.35 C6.24 4.19 7.48 3.67 8.76 2.83 Z" fill="currentColor"/></g><circle cx="16.44" cy="4.51" r="2.45" fill="currentColor" stroke="none"/>';
const o16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="12.83" cy="3.60" r="3.31" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M7.07 2.26 C7.62 1.89 8.37 1.89 8.92 2.26 C9.89 2.93 10.81 3.35 11.69 3.48 A1.67 1.67 0 0 1 13.25 5.15 L13.25 8 C13.25 11.01 11.27 13.02 8.92 14.14 C8.33 14.44 7.66 14.44 7.07 14.14 C4.72 13.02 2.75 11.01 2.75 8 L2.75 5.15 A1.67 1.67 0 0 1 4.30 3.48 C5.18 3.35 6.11 2.93 7.07 2.26 Z"/></g><circle cx="12.83" cy="3.60" r="1.96" fill="currentColor" stroke="none"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="12.83" cy="3.60" r="3.31" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M7.07 2.26 C7.62 1.89 8.37 1.89 8.92 2.26 C9.89 2.93 10.81 3.35 11.69 3.48 A1.67 1.67 0 0 1 13.25 5.15 L13.25 8 C13.25 11.01 11.27 13.02 8.92 14.14 C8.33 14.44 7.66 14.44 7.07 14.14 C4.72 13.02 2.75 11.01 2.75 8 L2.75 5.15 A1.67 1.67 0 0 1 4.30 3.48 C5.18 3.35 6.11 2.93 7.07 2.26 Z" fill="currentColor"/></g><circle cx="12.83" cy="3.60" r="1.96" fill="currentColor" stroke="none"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Shield dot (Security). Outline and Solid, drawn at 20 px and fitted to 16. */
export function ShieldDotIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
