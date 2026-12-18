// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M4 16 L4 4.87 A2.83 2.83 0 0 1 6.75 2 L15 2 A1.03 1.03 0 0 1 16 3.04 L16 14 L6 14 A2.06 2.06 0 0 0 4 16 Z"/><path d="M16 14 L16 17 A1.03 1.03 0 0 1 15 18 L6 18 A2.06 2.06 0 0 1 4 16"/><circle cx="10.25" cy="6.69" r="1.70"/><path d="M7.25 11.65 A3.35 2.32 0 0 1 13.25 11.65"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="10.25" cy="6.69" r="1.80" fill="#000"/><path d="M7.25 11.65 A3.35 2.32 0 0 1 13.25 11.65" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4 16 L4 4.87 A2.83 2.83 0 0 1 6.75 2 L15 2 A1.03 1.03 0 0 1 16 3.04 L16 14 L6 14 A2.06 2.06 0 0 0 4 16 Z" fill="currentColor"/></g><path d="M16 14 L16 17 A1.03 1.03 0 0 1 15 18 L6 18 A2.06 2.06 0 0 1 4 16"/>';
const o16 = '<path d="M3.25 12.75 L3.25 4.02 A2.27 2.27 0 0 1 5.42 1.75 L11.95 1.75 A0.82 0.82 0 0 1 12.75 2.57 L12.75 11.25 L4.83 11.25 A1.65 1.65 0 0 0 3.25 12.75 Z"/><path d="M12.75 11.25 L12.75 13.5 A0.82 0.82 0 0 1 11.95 14.25 L4.83 14.25 A1.65 1.65 0 0 1 3.25 12.75"/><circle cx="8.19" cy="5.46" r="1.36"/><path d="M5.82 9.39 A2.68 1.85 0 0 1 10.57 9.39"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="8.19" cy="5.46" r="1.44" fill="#000"/><path d="M5.82 9.39 A2.68 1.85 0 0 1 10.57 9.39" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M3.25 12.75 L3.25 4.02 A2.27 2.27 0 0 1 5.42 1.75 L11.95 1.75 A0.82 0.82 0 0 1 12.75 2.57 L12.75 11.25 L4.83 11.25 A1.65 1.65 0 0 0 3.25 12.75 Z" fill="currentColor"/></g><path d="M12.75 11.25 L12.75 13.5 A0.82 0.82 0 0 1 11.95 14.25 L4.83 14.25 A1.65 1.65 0 0 1 3.25 12.75"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Book user (People). Outline and Solid, drawn at 20 px and fitted to 16. */
export function BookUserIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
