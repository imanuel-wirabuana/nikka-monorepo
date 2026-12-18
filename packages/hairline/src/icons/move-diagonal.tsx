// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M15.78 4.22 L4.22 15.78 M11 4 L15.25 4 C15.66 4 16 4.33 16 4.75 L16 9 M9 16 L4.75 16 C4.33 16 4 15.66 4 15.25 L4 11"/>';
const o16 = '<path d="M12.57 3.42 L3.42 12.57 M8.79 3.25 L12.15 3.25 C12.48 3.25 12.75 3.51 12.75 3.84 L12.75 7.20 M7.20 12.75 L3.84 12.75 C3.51 12.75 3.25 12.48 3.25 12.15 L3.25 8.79"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Move diagonal (Arrows). Outline and Solid, drawn at 20 px and fitted to 16. */
export function MoveDiagonalIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
