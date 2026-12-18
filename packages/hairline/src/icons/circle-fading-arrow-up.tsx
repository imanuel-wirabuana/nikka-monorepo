// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M10 2 A8 8 0 0 1 14.24 16.78 M10.83 17.95 A8 8 0 0 1 6.74 17.30 M4.05 15.35 A8 8 0 0 1 2.31 12.20 M2.07 8.88 A8 8 0 0 1 2.93 6.24 M5.07 3.69 A8 8 0 0 1 6.49 2.81"/><path d="M10 13.86 L10 7.01 M6.69 9.44 L8.51 7.62 C9.33 6.80 10.66 6.80 11.49 7.62 L13.31 9.44"/>';
const o16 = '<path d="M8.25 1.6 A6.4 6.4 0 0 1 11.64 13.42 M8.91 14.36 A6.4 6.4 0 0 1 5.64 13.84 M3.49 12.28 A6.4 6.4 0 0 1 2.09 9.76 M1.91 7.10 A6.4 6.4 0 0 1 2.59 4.99 M4.30 2.95 A6.4 6.4 0 0 1 5.44 2.24"/><path d="M8.25 11.09 L8.25 5.60 M5.60 7.55 L7.05 6.10 C7.71 5.44 8.78 5.44 9.44 6.10 L10.89 7.55"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Circle fading arrow up (Actions). Outline and Solid, drawn at 20 px and fitted to 16. */
export function CircleFadingArrowUpIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
