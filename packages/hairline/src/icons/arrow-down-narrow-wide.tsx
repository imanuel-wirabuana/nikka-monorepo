// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M6 3.72 L6 16.10 M3.19 14.04 L4.73 15.58 C5.43 16.28 6.56 16.28 7.26 15.58 L8.80 14.04 M10.59 5 L13.65 5 M10.59 8 L15.43 8 M10.59 12 L17.22 12"/>';
const o16 = '<path d="M4.75 2.73 L4.75 12.53 M2.50 10.88 L3.74 12.11 C4.29 12.67 5.20 12.67 5.76 12.11 L6.99 10.88 M8.42 3.75 L10.87 3.75 M8.42 6.75 L12.29 6.75 M8.42 9.25 L13.72 9.25"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Arrow down narrow wide (Arrows). Outline and Solid, drawn at 20 px and fitted to 16. */
export function ArrowDownNarrowWideIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
