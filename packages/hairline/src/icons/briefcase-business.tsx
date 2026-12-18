// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M7.75 6 L12.25 6 C17.00 6 17.8 6.78 17.8 11.5 L17.8 11.5 C17.8 16.22 17.00 17 12.25 17 L7.75 17 C2.99 17 2.2 16.22 2.2 11.5 L2.2 11.5 C2.2 6.78 2.99 6 7.75 6 Z"/><path d="M7 6 L7 5.18 A2.13 2.13 0 0 1 9 3 L11 3 A2.13 2.13 0 0 1 13 5.18 L13 6"/><path d="M2.2 10.71 Q10 13.85 17.8 10.71"/><circle cx="10" cy="10.19" r="1.12" fill="currentColor" stroke="none"/>';
const s20 = '<path d="M7 6 L7 5.18 A2.13 2.13 0 0 1 9 3 L11 3 A2.13 2.13 0 0 1 13 5.18 L13 6"/><mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M0.6 10.19 Q10 14.11 19.4 10.19" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="10" cy="10.19" r="1.22" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M7.75 6 L12.25 6 C17.00 6 17.8 6.78 17.8 11.5 L17.8 11.5 C17.8 16.22 17.00 17 12.25 17 L7.75 17 C2.99 17 2.2 16.22 2.2 11.5 L2.2 11.5 C2.2 6.78 2.99 6 7.75 6 Z" fill="currentColor"/></g>';
const o16 = '<path d="M5.93 4.75 L10.06 4.75 C13.95 4.75 14.59 5.38 14.59 9.25 L14.59 9.25 C14.59 13.11 13.95 13.75 10.06 13.75 L5.93 13.75 C2.04 13.75 1.41 13.11 1.41 9.25 L1.41 9.25 C1.41 5.38 2.04 4.75 5.93 4.75 Z"/><path d="M5.25 4.75 L5.25 4.06 A1.70 1.70 0 0 1 7.08 2.25 L8.91 2.25 A1.70 1.70 0 0 1 10.75 4.06 L10.75 4.75"/><path d="M1.41 8.60 Q8 11.17 14.59 8.60"/><circle cx="8" cy="8.17" r="1" fill="currentColor" stroke="none"/>';
const s16 = '<path d="M5.25 4.75 L5.25 4.06 A1.70 1.70 0 0 1 7.08 2.25 L8.91 2.25 A1.70 1.70 0 0 1 10.75 4.06 L10.75 4.75"/><mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M0.13 8.17 Q8 11.39 15.87 8.17" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="8" cy="8.17" r="1" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M5.93 4.75 L10.06 4.75 C13.95 4.75 14.59 5.38 14.59 9.25 L14.59 9.25 C14.59 13.11 13.95 13.75 10.06 13.75 L5.93 13.75 C2.04 13.75 1.41 13.11 1.41 9.25 L1.41 9.25 C1.41 5.38 2.04 4.75 5.93 4.75 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Briefcase business (Commerce). Outline and Solid, drawn at 20 px and fitted to 16. */
export function BriefcaseBusinessIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
