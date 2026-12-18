// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M6.26 3 L13.73 3 C17.39 3 18 3.61 18 7.36 L18 9.63 C18 13.38 17.39 14 13.73 14 L6.26 14 C2.60 14 2 13.38 2 9.63 L2 7.36 C2 3.61 2.60 3 6.26 3 Z"/><path d="M6.75 17 L13.25 17 M10 14 L10 17"/><path d="M8 6.07 L8 10.93 M12 6.07 L12 10.93"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M8 6.07 L8 10.93 M12 6.07 L12 10.93" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M6.26 3 L13.73 3 C17.39 3 18 3.61 18 7.36 L18 9.63 C18 13.38 17.39 14 13.73 14 L6.26 14 C2.60 14 2 13.38 2 9.63 L2 7.36 C2 3.61 2.60 3 6.26 3 Z" fill="currentColor"/></g><path d="M6.75 17 L13.25 17 M10 14 L10 17"/>';
const o16 = '<path d="M5.30 2.25 L10.69 2.25 C13.74 2.25 14.25 2.75 14.25 5.81 L14.25 7.68 C14.25 10.74 13.74 11.25 10.69 11.25 L5.30 11.25 C2.25 11.25 1.75 10.74 1.75 7.68 L1.75 5.81 C1.75 2.75 2.25 2.25 5.30 2.25 Z"/><path d="M5.70 13.75 L10.29 13.75 M8.25 11.25 L8.25 13.75"/><path d="M6.75 4.76 L6.75 8.73 M9.25 4.76 L9.25 8.73"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M6.75 4.76 L6.75 8.73 M9.25 4.76 L9.25 8.73" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M5.30 2.25 L10.69 2.25 C13.74 2.25 14.25 2.75 14.25 5.81 L14.25 7.68 C14.25 10.74 13.74 11.25 10.69 11.25 L5.30 11.25 C2.25 11.25 1.75 10.74 1.75 7.68 L1.75 5.81 C1.75 2.75 2.25 2.25 5.30 2.25 Z" fill="currentColor"/></g><path d="M5.70 13.75 L10.29 13.75 M8.25 11.25 L8.25 13.75"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Monitor pause (Media). Outline and Solid, drawn at 20 px and fitted to 16. */
export function MonitorPauseIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
