// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<circle cx="6.26" cy="13.73" r="3.73"/><path d="M8.93 11.06 L16.93 3.06 M13.73 6.26 L15.86 8.4"/><path d="M12.66 15.6 L13.84 16.77 C14.36 17.29 15.22 17.28 15.72 16.74 L18.53 13.73"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="6.26" cy="13.73" r="1.33" fill="#000"/></mask><g mask="url(#__ID__0)"><circle cx="6.26" cy="13.73" r="3.73" fill="currentColor"/></g><path d="M8.93 11.06 L16.93 3.06 M13.73 6.26 L15.86 8.4"/><path d="M12.66 15.6 L13.84 16.77 C14.36 17.29 15.22 17.28 15.72 16.74 L18.53 13.73"/>';
const o16 = '<circle cx="5.01" cy="10.98" r="2.98"/><path d="M7.14 8.85 L13.54 2.45 M10.98 5.01 L12.69 6.72"/><path d="M10.13 12.48 L11.07 13.41 C11.49 13.83 12.17 13.82 12.58 13.39 L14.82 10.98"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="5.01" cy="10.98" r="1.06" fill="#000"/></mask><g mask="url(#__ID__0)"><circle cx="5.01" cy="10.98" r="2.98" fill="currentColor"/></g><path d="M7.14 8.85 L13.54 2.45 M10.98 5.01 L12.69 6.72"/><path d="M10.13 12.48 L11.07 13.41 C11.49 13.83 12.17 13.82 12.58 13.39 L14.82 10.98"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Key check (Security). Outline and Solid, drawn at 20 px and fitted to 16. */
export function KeyCheckIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
