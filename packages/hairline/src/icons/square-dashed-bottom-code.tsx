// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M4.13 17 A2.13 2.13 0 0 1 2 15 L2 5 A2.13 2.13 0 0 1 4.13 3 L15.86 3 A2.13 2.13 0 0 1 18 5 L18 15 A2.13 2.13 0 0 1 15.86 17 M7.33 17 L8.13 17 M11.86 17 L12.66 17"/><path d="M8.4 8 L6.83 9.47 C6.51 9.76 6.51 10.23 6.83 10.53 L8.4 12 M11.6 8 L13.16 9.47 C13.48 9.76 13.48 10.23 13.16 10.53 L11.6 12"/>';
const o16 = '<path d="M3.41 13.75 A1.70 1.70 0 0 1 1.75 12.10 L1.75 3.89 A1.70 1.70 0 0 1 3.41 2.25 L12.58 2.25 A1.70 1.70 0 0 1 14.25 3.89 L14.25 12.10 A1.70 1.70 0 0 1 12.58 13.75 M5.91 13.75 L6.54 13.75 M9.45 13.75 L10.08 13.75"/><path d="M6.75 6.35 L5.52 7.56 C5.28 7.80 5.28 8.19 5.52 8.43 L6.75 9.64 M9.25 6.35 L10.47 7.56 C10.71 7.80 10.71 8.19 10.47 8.43 L9.25 9.64"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Square dashed bottom code (Development). Outline and Solid, drawn at 20 px and fitted to 16. */
export function SquareDashedBottomCodeIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
