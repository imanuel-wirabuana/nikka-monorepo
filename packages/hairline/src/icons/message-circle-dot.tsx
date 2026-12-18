// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="15.76" cy="4.49" r="3.81" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M3.13 13.51 A7.60 7.60 0 1 1 6.74 17.13 L3.44 17.97 A0.89 0.89 0 0 1 2.29 16.81 Z"/></g><circle cx="15.76" cy="4.49" r="2.46" fill="currentColor" stroke="none"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="15.76" cy="4.49" r="3.81" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M3.13 13.51 A7.60 7.60 0 1 1 6.74 17.13 L3.44 17.97 A0.89 0.89 0 0 1 2.29 16.81 Z" fill="currentColor"/></g><circle cx="15.76" cy="4.49" r="2.46" fill="currentColor" stroke="none"/>';
const o16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="12.61" cy="3.59" r="3.32" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M2.50 10.81 A6.08 6.08 0 1 1 5.39 13.70 L2.75 14.37 A0.71 0.71 0 0 1 1.83 13.45 Z"/></g><circle cx="12.61" cy="3.59" r="1.97" fill="currentColor" stroke="none"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="12.61" cy="3.59" r="3.32" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M2.50 10.81 A6.08 6.08 0 1 1 5.39 13.70 L2.75 14.37 A0.71 0.71 0 0 1 1.83 13.45 Z" fill="currentColor"/></g><circle cx="12.61" cy="3.59" r="1.97" fill="currentColor" stroke="none"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Message circle dot (Communication). Outline and Solid, drawn at 20 px and fitted to 16. */
export function MessageCircleDotIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
