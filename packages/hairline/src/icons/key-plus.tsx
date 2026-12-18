// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<circle cx="6.50" cy="13.64" r="3.79"/><path d="M9.22 10.93 L17.35 2.79 M14.10 6.05 L16.27 8.22"/><path d="M16 12.28 L16 17.71 M13.28 15 L18.71 15"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="6.50" cy="13.64" r="1.35" fill="#000"/></mask><g mask="url(#__ID__0)"><circle cx="6.50" cy="13.64" r="3.79" fill="currentColor"/></g><path d="M9.22 10.93 L17.35 2.79 M14.10 6.05 L16.27 8.22"/><path d="M16 12.28 L16 17.71 M13.28 15 L18.71 15"/>';
const o16 = '<circle cx="5.15" cy="11.16" r="3.03"/><path d="M7.32 8.99 L13.83 2.48 M11.23 5.09 L12.96 6.82"/><path d="M12.75 10.08 L12.75 14.41 M10.58 12.25 L14.91 12.25"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="5.15" cy="11.16" r="1.08" fill="#000"/></mask><g mask="url(#__ID__0)"><circle cx="5.15" cy="11.16" r="3.03" fill="currentColor"/></g><path d="M7.32 8.99 L13.83 2.48 M11.23 5.09 L12.96 6.82"/><path d="M12.75 10.08 L12.75 14.41 M10.58 12.25 L14.91 12.25"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Key plus (Security). Outline and Solid, drawn at 20 px and fitted to 16. */
export function KeyPlusIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
