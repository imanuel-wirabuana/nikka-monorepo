// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<circle cx="6.60" cy="6.02" r="2.87"/><path d="M3.20 17 L9.73 17 A1.56 1.56 0 0 0 11.30 15.43 C11.09 14.12 9.11 13.08 6.60 13.08 C4.09 13.08 2.10 14.12 1.89 15.43 A1.56 1.56 0 0 0 3.20 17 Z"/><path d="M11.56 3.14 A2.71 2.71 0 0 1 11.56 8.58"/><path d="M13.65 12.81 L17.57 16.73 M17.57 12.81 L13.65 16.73"/>';
const s20 = '<circle cx="6.60" cy="6.02" r="2.87" fill="currentColor"/><path d="M3.20 17 L9.73 17 A1.56 1.56 0 0 0 11.30 15.43 C11.09 14.12 9.11 13.08 6.60 13.08 C4.09 13.08 2.10 14.12 1.89 15.43 A1.56 1.56 0 0 0 3.20 17 Z" fill="currentColor"/><path d="M11.56 3.14 A2.71 2.71 0 0 1 11.56 8.58"/><path d="M13.65 12.81 L17.57 16.73 M17.57 12.81 L13.65 16.73"/>';
const o16 = '<circle cx="5.28" cy="4.96" r="2.3"/><path d="M2.56 13.75 L7.79 13.75 A1.25 1.25 0 0 0 9.04 12.49 C8.87 11.45 7.28 10.61 5.28 10.61 C3.27 10.61 1.68 11.45 1.51 12.49 A1.25 1.25 0 0 0 2.56 13.75 Z"/><path d="M9.25 2.66 A2.17 2.17 0 0 1 9.25 7.01"/><path d="M10.92 10.40 L14.06 13.54 M14.06 10.40 L10.92 13.54"/>';
const s16 = '<circle cx="5.28" cy="4.96" r="2.3" fill="currentColor"/><path d="M2.56 13.75 L7.79 13.75 A1.25 1.25 0 0 0 9.04 12.49 C8.87 11.45 7.28 10.61 5.28 10.61 C3.27 10.61 1.68 11.45 1.51 12.49 A1.25 1.25 0 0 0 2.56 13.75 Z" fill="currentColor"/><path d="M9.25 2.66 A2.17 2.17 0 0 1 9.25 7.01"/><path d="M10.92 10.40 L14.06 13.54 M14.06 10.40 L10.92 13.54"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Users x (People). Outline and Solid, drawn at 20 px and fitted to 16. */
export function UsersXIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
