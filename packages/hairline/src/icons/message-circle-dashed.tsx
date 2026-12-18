// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M2.83 13.39 L1.95 16.84 A0.93 0.93 0 0 0 3.15 18.04 L6.60 17.16 M2.14 11.10 A7.93 7.93 0 0 1 2.37 7.81 M4.29 4.48 A7.93 7.93 0 0 1 7.02 2.64 M10.83 2.10 A7.93 7.93 0 0 1 13.96 3.12 M16.72 5.79 A7.93 7.93 0 0 1 17.85 8.89 M17.45 12.71 A7.93 7.93 0 0 1 15.70 15.51 M12.45 17.54 A7.93 7.93 0 0 1 9.17 17.89"/>';
const o16 = '<path d="M2.26 10.71 L1.56 13.47 A0.74 0.74 0 0 0 2.52 14.43 L5.28 13.73 M1.71 8.88 A6.34 6.34 0 0 1 1.89 6.25 M3.43 3.59 A6.34 6.34 0 0 1 5.62 2.11 M8.66 1.68 A6.34 6.34 0 0 1 11.17 2.50 M13.38 4.63 A6.34 6.34 0 0 1 14.28 7.11 M13.96 10.17 A6.34 6.34 0 0 1 12.56 12.41 M9.96 14.03 A6.34 6.34 0 0 1 7.33 14.31"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Message circle dashed (Communication). Outline and Solid, drawn at 20 px and fitted to 16. */
export function MessageCircleDashedIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
