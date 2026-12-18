// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M6.40 3 L13.59 3 C17.37 3 18 3.61 18 7.36 L18 9.63 C18 13.38 17.37 14 13.59 14 L6.40 14 C2.62 14 2 13.38 2 9.63 L2 7.36 C2 3.61 2.62 3 6.40 3 Z"/><path d="M6.90 17 L13.09 17 M10 14 L10 17"/><path d="M10 6.07 L10 10.57 M7.67 8.88 L8.95 10.15 C9.53 10.72 10.46 10.72 11.04 10.15 L12.32 8.88"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M10 6.07 L10 10.57 M7.67 8.88 L8.95 10.15 C9.53 10.72 10.46 10.72 11.04 10.15 L12.32 8.88" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M6.40 3 L13.59 3 C17.37 3 18 3.61 18 7.36 L18 9.63 C18 13.38 17.37 14 13.59 14 L6.40 14 C2.62 14 2 13.38 2 9.63 L2 7.36 C2 3.61 2.62 3 6.40 3 Z" fill="currentColor"/></g><path d="M6.90 17 L13.09 17 M10 14 L10 17"/>';
const o16 = '<path d="M5.32 2.25 L10.95 2.25 C13.78 2.25 14.25 2.75 14.25 5.81 L14.25 7.68 C14.25 10.74 13.78 11.25 10.95 11.25 L5.32 11.25 C2.25 11.25 1.75 10.74 1.75 7.68 L1.75 5.81 C1.75 2.75 2.25 2.25 5.32 2.25 Z"/><path d="M5.73 13.75 L10.57 13.75 M8.25 11.25 L8.25 13.75"/><path d="M8.25 4.76 L8.25 8.45 M6.36 7.06 L7.40 8.1 C7.87 8.56 8.60 8.56 9.03 8.1 L9.99 7.06"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M8.25 4.76 L8.25 8.45 M6.36 7.06 L7.40 8.1 C7.87 8.56 8.60 8.56 9.03 8.1 L9.99 7.06" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M5.32 2.25 L10.95 2.25 C13.78 2.25 14.25 2.75 14.25 5.81 L14.25 7.68 C14.25 10.74 13.78 11.25 10.95 11.25 L5.32 11.25 C2.25 11.25 1.75 10.74 1.75 7.68 L1.75 5.81 C1.75 2.75 2.25 2.25 5.32 2.25 Z" fill="currentColor"/></g><path d="M5.73 13.75 L10.57 13.75 M8.25 11.25 L8.25 13.75"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Monitor down (Devices). Outline and Solid, drawn at 20 px and fitted to 16. */
export function MonitorDownIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
