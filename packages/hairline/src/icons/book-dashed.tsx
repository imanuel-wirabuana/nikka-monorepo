// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M4 7.47 L4 4.87 A2.83 2.83 0 0 1 6.75 2 L8.25 2 M12.25 2 L15 2 A1.03 1.03 0 0 1 16 3.04 L16 5.13 M16 9.30 L16 12.59 C16 13.37 15.39 14 14.65 14 L13 14 M4 11.65 L4 16 M4 16 A2.06 2.06 0 0 1 6 14 L9 14 M4 16 A2.06 2.06 0 0 0 6 18 L9.25 18 M13 18 L15 18 A1.03 1.03 0 0 0 16 17 L16 16.25"/>';
const o16 = '<path d="M3.25 6.08 L3.25 4.02 A2.27 2.27 0 0 1 5.42 1.75 L6.61 1.75 M9.78 1.75 L11.95 1.75 A0.82 0.82 0 0 1 12.75 2.57 L12.75 4.22 M12.75 7.53 L12.75 10.13 C12.75 10.75 12.27 11.25 11.68 11.25 L10.37 11.25 M3.25 9.39 L3.25 12.75 M3.25 12.75 A1.65 1.65 0 0 1 4.83 11.25 L7.20 11.25 M3.25 12.75 A1.65 1.65 0 0 0 4.83 14.25 L7.40 14.25 M10.37 14.25 L11.95 14.25 A0.82 0.82 0 0 0 12.75 13.5 L12.75 12.93"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Book dashed (Files). Outline and Solid, drawn at 20 px and fitted to 16. */
export function BookDashedIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
