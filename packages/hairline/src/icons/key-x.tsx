// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<circle cx="6.07" cy="13.93" r="3.93"/><path d="M8.87 11.12 L17.29 2.70 M13.93 6.07 L16.17 8.31"/><path d="M13.64 13.08 L18.14 17.57 M18.14 13.08 L13.64 17.57"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="6.07" cy="13.93" r="1.40" fill="#000"/></mask><g mask="url(#__ID__0)"><circle cx="6.07" cy="13.93" r="3.93" fill="currentColor"/></g><path d="M8.87 11.12 L17.29 2.70 M13.93 6.07 L16.17 8.31"/><path d="M13.64 13.08 L18.14 17.57 M18.14 13.08 L13.64 17.57"/>';
const o16 = '<circle cx="4.85" cy="11.14" r="3.14"/><path d="M7.10 8.89 L13.83 2.16 M11.14 4.85 L12.94 6.65"/><path d="M10.91 10.47 L14.51 14.06 M14.51 10.47 L10.91 14.06"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="4.85" cy="11.14" r="1.12" fill="#000"/></mask><g mask="url(#__ID__0)"><circle cx="4.85" cy="11.14" r="3.14" fill="currentColor"/></g><path d="M7.10 8.89 L13.83 2.16 M11.14 4.85 L12.94 6.65"/><path d="M10.91 10.47 L14.51 14.06 M14.51 10.47 L10.91 14.06"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Key x (Security). Outline and Solid, drawn at 20 px and fitted to 16. */
export function KeyXIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
