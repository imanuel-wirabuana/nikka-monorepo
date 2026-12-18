// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M3.24 6 L15.93 6 M13.64 2.88 L15.35 4.59 C16.13 5.37 16.13 6.60 15.35 7.35 L13.64 9 M16.76 14 L4.06 14 M6.36 11 L4.64 12.65 C3.86 13.39 3.86 14.62 4.64 15.40 L6.36 17.12"/>';
const o16 = '<path d="M2.59 4.75 L12.75 4.75 M10.91 2.25 L12.28 3.62 C12.90 4.24 12.90 5.24 12.28 5.84 L10.91 7.18 M13.40 11.25 L3.25 11.25 M5.08 8.81 L3.71 10.15 C3.09 10.75 3.09 11.75 3.71 12.37 L5.08 13.74"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Arrow right left (Arrows). Outline and Solid, drawn at 20 px and fitted to 16. */
export function ArrowRightLeftIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
