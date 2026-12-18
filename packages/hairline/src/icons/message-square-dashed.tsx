// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M8.28 15 L6.84 15 C6.29 15 5.77 15.19 5.35 15.54 L3.8 16.88 C3.09 17.48 2 16.98 2 16.05 L2 12.73 M2 8.5 L2 6.80 M2 4.82 A2.85 2.85 0 0 1 4.85 2 M9.14 2 L10.85 2 M15.14 2 A2.85 2.85 0 0 1 18 4.82 M18 7.93 L18 9.63 M18 12.17 A2.85 2.85 0 0 1 15.14 15 M11.42 15 L12.57 15"/>';
const o16 = '<path d="M6.66 12.25 L5.53 12.25 C5.10 12.25 4.69 12.40 4.37 12.68 L3.15 13.75 C2.60 14.23 1.75 13.83 1.75 13.09 L1.75 10.42 M1.75 7 L1.75 5.63 M1.75 4.03 A2.28 2.28 0 0 1 3.98 1.75 M7.33 1.75 L8.67 1.75 M12.01 1.75 A2.28 2.28 0 0 1 14.25 4.03 M14.25 6.54 L14.25 7.91 M14.25 9.96 A2.28 2.28 0 0 1 12.01 12.25 M9.11 12.25 L10.00 12.25"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Message square dashed (Communication). Outline and Solid, drawn at 20 px and fitted to 16. */
export function MessageSquareDashedIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
