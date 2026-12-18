// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M4.22 4.22 L15.78 15.78 M9 4 L4.75 4 C4.33 4 4 4.33 4 4.75 L4 9 M11 16 L15.25 16 C15.66 16 16 15.66 16 15.25 L16 11"/>';
const o16 = '<path d="M3.42 3.42 L12.57 12.57 M7.20 3.25 L3.84 3.25 C3.51 3.25 3.25 3.51 3.25 3.84 L3.25 7.20 M8.79 12.75 L12.15 12.75 C12.48 12.75 12.75 12.48 12.75 12.15 L12.75 8.79"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Move diagonal 2 (Arrows). Outline and Solid, drawn at 20 px and fitted to 16. */
export function MoveDiagonal2Icon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
