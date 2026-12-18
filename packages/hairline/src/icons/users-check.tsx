// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<circle cx="6.63" cy="6.12" r="2.85"/><path d="M3.26 17 L9.74 17 A1.55 1.55 0 0 0 11.29 15.44 C11.08 14.15 9.11 13.11 6.63 13.11 C4.14 13.11 2.17 14.15 1.97 15.44 A1.55 1.55 0 0 0 3.26 17 Z"/><path d="M11.55 3.27 A2.69 2.69 0 0 1 11.55 8.65"/><path d="M12.85 14.92 L13.84 15.92 C14.29 16.37 15.02 16.37 15.47 15.92 L18.29 13.11"/>';
const s20 = '<circle cx="6.63" cy="6.12" r="2.85" fill="currentColor"/><path d="M3.26 17 L9.74 17 A1.55 1.55 0 0 0 11.29 15.44 C11.08 14.15 9.11 13.11 6.63 13.11 C4.14 13.11 2.17 14.15 1.97 15.44 A1.55 1.55 0 0 0 3.26 17 Z" fill="currentColor"/><path d="M11.55 3.27 A2.69 2.69 0 0 1 11.55 8.65"/><path d="M12.85 14.92 L13.84 15.92 C14.29 16.37 15.02 16.37 15.47 15.92 L18.29 13.11"/>';
const o16 = '<circle cx="5.30" cy="5.04" r="2.28"/><path d="M2.61 13.75 L7.79 13.75 A1.24 1.24 0 0 0 9.03 12.50 C8.87 11.47 7.29 10.64 5.30 10.64 C3.31 10.64 1.74 11.47 1.57 12.50 A1.24 1.24 0 0 0 2.61 13.75 Z"/><path d="M9.24 2.76 A2.15 2.15 0 0 1 9.24 7.07"/><path d="M10.28 12.09 L11.07 12.89 C11.43 13.25 12.02 13.25 12.38 12.89 L14.63 10.64"/>';
const s16 = '<circle cx="5.30" cy="5.04" r="2.28" fill="currentColor"/><path d="M2.61 13.75 L7.79 13.75 A1.24 1.24 0 0 0 9.03 12.50 C8.87 11.47 7.29 10.64 5.30 10.64 C3.31 10.64 1.74 11.47 1.57 12.50 A1.24 1.24 0 0 0 2.61 13.75 Z" fill="currentColor"/><path d="M9.24 2.76 A2.15 2.15 0 0 1 9.24 7.07"/><path d="M10.28 12.09 L11.07 12.89 C11.43 13.25 12.02 13.25 12.38 12.89 L14.63 10.64"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Users check (People). Outline and Solid, drawn at 20 px and fitted to 16. */
export function UsersCheckIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
