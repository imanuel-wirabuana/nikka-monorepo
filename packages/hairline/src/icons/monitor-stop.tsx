// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M6.65 3 L13.34 3 C17.34 3 18 3.55 18 7.19 L18 9.80 C18 13.44 17.34 14 13.34 14 L6.65 14 C2.66 14 2 13.44 2 9.80 L2 7.19 C2 3.55 2.66 3 6.65 3 Z"/><path d="M7.18 17 L12.81 17 M10 14 L10 17"/><path d="M8.57 6 L11.42 6 A0.67 0.67 0 0 1 12 6.76 L12 10.23 A0.67 0.67 0 0 1 11.42 11 L8.57 11 A0.67 0.67 0 0 1 8 10.23 L8 6.76 A0.67 0.67 0 0 1 8.57 6 Z"/>';
const s20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M8.57 6 L11.42 6 A0.67 0.67 0 0 1 12 6.76 L12 10.23 A0.67 0.67 0 0 1 11.42 11 L8.57 11 A0.67 0.67 0 0 1 8 10.23 L8 6.76 A0.67 0.67 0 0 1 8.57 6 Z" fill="#000" stroke="none"/></mask><g mask="url(#__ID__0)"><path d="M6.65 3 L13.34 3 C17.34 3 18 3.55 18 7.19 L18 9.80 C18 13.44 17.34 14 13.34 14 L6.65 14 C2.66 14 2 13.44 2 9.80 L2 7.19 C2 3.55 2.66 3 6.65 3 Z" fill="currentColor"/></g><path d="M7.18 17 L12.81 17 M10 14 L10 17"/>';
const o16 = '<path d="M5.23 2.25 L10.76 2.25 C13.75 2.25 14.25 2.71 14.25 5.58 L14.25 7.41 C14.25 10.69 13.75 11.25 10.76 11.25 L5.23 11.25 C2.24 11.25 1.75 10.69 1.75 7.41 L1.75 5.58 C1.75 2.71 2.24 2.25 5.23 2.25 Z"/><path d="M5.63 13.75 L10.36 13.75 M8.25 11.25 L8.25 13.75"/><path d="M6.82 4.75 L9.31 4.75 A0.53 0.53 0 0 1 9.75 5.28 L9.75 7.71 A0.53 0.53 0 0 1 9.31 8.25 L6.82 8.25 A0.53 0.53 0 0 1 6.25 7.71 L6.25 5.28 A0.53 0.53 0 0 1 6.82 4.75 Z"/>';
const s16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M6.82 4.75 L9.31 4.75 A0.53 0.53 0 0 1 9.75 5.28 L9.75 7.71 A0.53 0.53 0 0 1 9.31 8.25 L6.82 8.25 A0.53 0.53 0 0 1 6.25 7.71 L6.25 5.28 A0.53 0.53 0 0 1 6.82 4.75 Z" fill="#000" stroke="none"/></mask><g mask="url(#__ID__0)"><path d="M5.23 2.25 L10.76 2.25 C13.75 2.25 14.25 2.71 14.25 5.58 L14.25 7.41 C14.25 10.69 13.75 11.25 10.76 11.25 L5.23 11.25 C2.24 11.25 1.75 10.69 1.75 7.41 L1.75 5.58 C1.75 2.71 2.24 2.25 5.23 2.25 Z" fill="currentColor"/></g><path d="M5.63 13.75 L10.36 13.75 M8.25 11.25 L8.25 13.75"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Monitor stop (Media). Outline and Solid, drawn at 20 px and fitted to 16. */
export function MonitorStopIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
