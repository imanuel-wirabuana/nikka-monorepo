// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M6 16.27 L6 3.89 M3.19 5.96 L4.73 4.41 C5.43 3.72 6.56 3.72 7.26 4.41 L8.80 5.96 M10.59 8 L17.22 8 M10.59 12 L15.43 12 M10.59 15 L13.65 15"/>';
const o16 = '<path d="M4.75 13.27 L4.75 3.46 M2.50 5.11 L3.74 3.88 C4.29 3.32 5.20 3.32 5.76 3.88 L6.99 5.11 M8.42 6.75 L13.72 6.75 M8.42 9.25 L12.29 9.25 M8.42 12.25 L10.87 12.25"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Arrow up wide narrow (Arrows). Outline and Solid, drawn at 20 px and fitted to 16. */
export function ArrowUpWideNarrowIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
