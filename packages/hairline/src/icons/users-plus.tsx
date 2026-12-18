// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<circle cx="6.22" cy="6.48" r="2.83"/><path d="M2.87 17 L9.32 17 A1.54 1.54 0 0 0 10.87 15.66 C10.66 14.48 8.70 13.45 6.22 13.45 C3.74 13.45 1.78 14.48 1.58 15.66 A1.54 1.54 0 0 0 2.87 17 Z"/><path d="M11.12 3.64 A2.68 2.68 0 0 1 11.12 9.01"/><path d="M15 12.41 L15 17.25 M12.41 15 L17.58 15"/>';
const s20 = '<circle cx="6.22" cy="6.48" r="2.83" fill="currentColor"/><path d="M2.87 17 L9.32 17 A1.54 1.54 0 0 0 10.87 15.66 C10.66 14.48 8.70 13.45 6.22 13.45 C3.74 13.45 1.78 14.48 1.58 15.66 A1.54 1.54 0 0 0 2.87 17 Z" fill="currentColor"/><path d="M11.12 3.64 A2.68 2.68 0 0 1 11.12 9.01"/><path d="M15 12.41 L15 17.25 M12.41 15 L17.58 15"/>';
const o16 = '<circle cx="5.23" cy="4.93" r="2.27"/><path d="M2.54 13.75 L7.70 13.75 A1.23 1.23 0 0 0 8.94 12.41 C8.78 11.33 7.21 10.51 5.23 10.51 C3.24 10.51 1.68 11.33 1.51 12.41 A1.23 1.23 0 0 0 2.54 13.75 Z"/><path d="M9.15 2.66 A2.14 2.14 0 0 1 9.15 6.96"/><path d="M12.25 9.68 L12.25 13.95 M10.18 11.75 L14.31 11.75"/>';
const s16 = '<circle cx="5.23" cy="4.93" r="2.27" fill="currentColor"/><path d="M2.54 13.75 L7.70 13.75 A1.23 1.23 0 0 0 8.94 12.41 C8.78 11.33 7.21 10.51 5.23 10.51 C3.24 10.51 1.68 11.33 1.51 12.41 A1.23 1.23 0 0 0 2.54 13.75 Z" fill="currentColor"/><path d="M9.15 2.66 A2.14 2.14 0 0 1 9.15 6.96"/><path d="M12.25 9.68 L12.25 13.95 M10.18 11.75 L14.31 11.75"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Users plus (People). Outline and Solid, drawn at 20 px and fitted to 16. */
export function UsersPlusIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
