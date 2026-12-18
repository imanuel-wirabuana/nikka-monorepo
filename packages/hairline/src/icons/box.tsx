// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M11.66 2.83 L15.33 4.96 C16.76 5.79 17 6.20 17 7.87 L17 12.12 C17 13.79 16.76 14.20 15.33 15.04 L11.66 17.16 C10.23 18 9.76 18 8.33 17.16 L4.67 15.04 C3.23 14.20 3 13.79 3 12.12 L3 7.87 C3 6.20 3.23 5.79 4.67 4.96 L8.33 2.83 C9.76 2 10.23 2 11.66 2.83 Z"/><path d="M3.26 6.09 L8.92 9.37 C9.59 9.76 10.40 9.76 11.07 9.37 L16.73 6.09 M10 9.66 L10 17.86"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M1.91 5.33 L8.92 9.38 C9.59 9.76 10.40 9.76 11.07 9.38 L18.08 5.33 M10 9.66 L10 19.22" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M11.66 2.83 L15.33 4.96 C16.76 5.79 17 6.20 17 7.87 L17 12.12 C17 13.79 16.76 14.20 15.33 15.04 L11.66 17.16 C10.23 18 9.76 18 8.33 17.16 L4.67 15.04 C3.23 14.20 3 13.79 3 12.12 L3 7.87 C3 6.20 3.23 5.79 4.67 4.96 L8.33 2.83 C9.76 2 10.23 2 11.66 2.83 Z" fill="currentColor"/></g>';
const o16 = '<path d="M9.56 2.26 L12.43 3.96 C13.56 4.63 13.75 4.96 13.75 6.29 L13.75 9.70 C13.75 11.03 13.56 11.36 12.43 12.03 L9.56 13.73 C8.43 14.4 8.04 14.4 6.82 13.73 L3.68 12.03 C2.45 11.36 2.25 11.03 2.25 9.70 L2.25 6.29 C2.25 4.96 2.45 4.63 3.68 3.96 L6.82 2.26 C8.04 1.6 8.43 1.6 9.56 2.26 Z"/><path d="M2.48 4.87 L7.32 7.50 C7.89 7.81 8.57 7.81 9.09 7.50 L13.53 4.87 M8.25 7.73 L8.25 14.29"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M1.38 4.26 L7.33 7.50 C7.9 7.81 8.57 7.81 9.09 7.50 L14.61 4.26 M8.25 7.73 L8.25 15.37" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M9.56 2.26 L12.43 3.96 C13.56 4.63 13.75 4.96 13.75 6.29 L13.75 9.70 C13.75 11.03 13.56 11.36 12.43 12.03 L9.56 13.73 C8.43 14.4 8.04 14.4 6.82 13.73 L3.68 12.03 C2.45 11.36 2.25 11.03 2.25 9.70 L2.25 6.29 C2.25 4.96 2.45 4.63 3.68 3.96 L6.82 2.26 C8.04 1.6 8.43 1.6 9.56 2.26 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Box (Objects). Outline and Solid, drawn at 20 px and fitted to 16. */
export function BoxIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
