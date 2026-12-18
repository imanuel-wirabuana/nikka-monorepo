// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M5.75 17 C3.55 17 2 15.35 2 13.25 C2 11.3 3.45 9.75 5.3 9.55 C5.85 6.7 7.95 4.75 10.65 4.75 C13.65 4.75 16 7.2 16 10.25 L16 10.4 C16.9 11 17.5 12.05 17.5 13.25 C17.5 15.3 15.9 17 13.85 17 Z"/><path d="M10 9.75 L10 14.25 M7.75 12 L12.25 12"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M10 9.75 L10 14.25 M7.75 12 L12.25 12" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M5.75 17 C3.55 17 2 15.35 2 13.25 C2 11.3 3.45 9.75 5.3 9.55 C5.85 6.7 7.95 4.75 10.65 4.75 C13.65 4.75 16 7.2 16 10.25 L16 10.4 C16.9 11 17.5 12.05 17.5 13.25 C17.5 15.3 15.9 17 13.85 17 Z" fill="currentColor"/></g>';
const o16 = '<path d="M4.85 13.25 C3.09 13.25 1.85 11.93 1.85 10.25 C1.85 8.69 3.01 7.45 4.49 7.29 C4.93 5.01 6.61 3.45 8.77 3.45 C11.17 3.45 13.05 5.41 13.05 7.85 L13.05 7.97 C13.77 8.45 14.25 9.29 14.25 10.25 C14.25 11.89 12.97 13.25 11.33 13.25 Z"/><path d="M8.25 7.45 L8.25 11.05 M6.45 9.25 L10.05 9.25"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M8.25 7.45 L8.25 11.05 M6.45 9.25 L10.05 9.25" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M4.85 13.25 C3.09 13.25 1.85 11.93 1.85 10.25 C1.85 8.69 3.01 7.45 4.49 7.29 C4.93 5.01 6.61 3.45 8.77 3.45 C11.17 3.45 13.05 5.41 13.05 7.85 L13.05 7.97 C13.77 8.45 14.25 9.29 14.25 10.25 C14.25 11.89 12.97 13.25 11.33 13.25 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Cloud plus (Data). Outline and Solid, drawn at 20 px and fitted to 16. */
export function CloudPlusIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
