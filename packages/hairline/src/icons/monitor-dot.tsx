// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="15.93" cy="4.79" r="3.39" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M6.40 3 L13.59 3 C17.37 3 18 3.61 18 7.36 L18 9.63 C18 13.38 17.37 14 13.59 14 L6.40 14 C2.62 14 2 13.38 2 9.63 L2 7.36 C2 3.61 2.62 3 6.40 3 Z"/></g><path d="M6.90 17 L13.09 17 M10 14 L10 17"/><circle cx="15.93" cy="4.79" r="2.19"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="15.93" cy="4.79" r="3.39" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M6.40 3 L13.59 3 C17.37 3 18 3.61 18 7.36 L18 9.63 C18 13.38 17.37 14 13.59 14 L6.40 14 C2.62 14 2 13.38 2 9.63 L2 7.36 C2 3.61 2.62 3 6.40 3 Z" fill="currentColor"/></g><path d="M6.90 17 L13.09 17 M10 14 L10 17"/><circle cx="15.93" cy="4.79" r="2.19" fill="currentColor"/>';
const o16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="12.70" cy="3.71" r="2.95" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M5.32 2.25 L10.95 2.25 C13.78 2.25 14.25 2.75 14.25 5.81 L14.25 7.68 C14.25 10.74 13.78 11.25 10.95 11.25 L5.32 11.25 C2.25 11.25 1.75 10.74 1.75 7.68 L1.75 5.81 C1.75 2.75 2.25 2.25 5.32 2.25 Z"/></g><path d="M5.73 13.75 L10.57 13.75 M8.25 11.25 L8.25 13.75"/><circle cx="12.70" cy="3.71" r="1.75"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="12.70" cy="3.71" r="2.95" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M5.32 2.25 L10.95 2.25 C13.78 2.25 14.25 2.75 14.25 5.81 L14.25 7.68 C14.25 10.74 13.78 11.25 10.95 11.25 L5.32 11.25 C2.25 11.25 1.75 10.74 1.75 7.68 L1.75 5.81 C1.75 2.75 2.25 2.25 5.32 2.25 Z" fill="currentColor"/></g><path d="M5.73 13.75 L10.57 13.75 M8.25 11.25 L8.25 13.75"/><circle cx="12.70" cy="3.71" r="1.75" fill="currentColor"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Monitor dot (Devices). Outline and Solid, drawn at 20 px and fitted to 16. */
export function MonitorDotIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
