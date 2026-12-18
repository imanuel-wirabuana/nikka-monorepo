// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M12.83 15.67 L14.08 16.91 C14.64 17.47 15.55 17.46 16.08 16.88 L19.07 13.68" stroke="#000" stroke-width="4.35" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M3.98 11.60 L6.79 8.79 A3.11 3.11 0 0 1 11.20 8.79 L11.20 8.79 A3.11 3.11 0 0 1 11.20 13.20 L8.39 16.01 A3.11 3.11 0 0 1 3.98 16.01 L3.98 16.01 A3.11 3.11 0 0 1 3.98 11.60 Z"/><path d="M8.79 6.79 L11.60 3.98 A3.11 3.11 0 0 1 16.01 3.98 L16.01 3.98 A3.11 3.11 0 0 1 16.01 8.39 L13.20 11.20 A3.11 3.11 0 0 1 8.79 11.20 L8.79 11.20 A3.11 3.11 0 0 1 8.79 6.79 Z"/></g><path d="M12.83 15.67 L14.08 16.91 C14.64 17.47 15.55 17.46 16.08 16.88 L19.07 13.68"/>';
const o16 = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><path d="M10.26 12.53 L11.26 13.53 C11.71 13.98 12.44 13.96 12.87 13.50 L15.25 10.94" stroke="#000" stroke-width="4.1" stroke-linecap="round" stroke-linejoin="round" fill="none"/></mask><g mask="url(#__ID__0)"><path d="M3.18 9.28 L5.43 7.03 A2.49 2.49 0 0 1 8.96 7.03 L8.96 7.03 A2.49 2.49 0 0 1 8.96 10.56 L6.71 12.81 A2.49 2.49 0 0 1 3.18 12.81 L3.18 12.81 A2.49 2.49 0 0 1 3.18 9.28 Z"/><path d="M7.03 5.43 L9.28 3.18 A2.49 2.49 0 0 1 12.81 3.18 L12.81 3.18 A2.49 2.49 0 0 1 12.81 6.71 L10.56 8.96 A2.49 2.49 0 0 1 7.03 8.96 L7.03 8.96 A2.49 2.49 0 0 1 7.03 5.43 Z"/></g><path d="M10.26 12.53 L11.26 13.53 C11.71 13.98 12.44 13.96 12.87 13.50 L15.25 10.94"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Link check (Interface). Outline and Solid, drawn at 20 px and fitted to 16. */
export function LinkCheckIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
