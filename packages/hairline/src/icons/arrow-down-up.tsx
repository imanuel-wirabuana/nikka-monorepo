// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M6 3.37 L6 15.82 M2.94 13.57 L4.62 15.25 C5.38 16.01 6.60 16.01 7.35 15.25 L9 13.57 M14 16.63 L14 4.17 M11 6.43 L12.65 4.74 C13.39 3.98 14.61 3.98 15.37 4.74 L17.06 6.43"/>';
const o16 = '<path d="M4.75 2.69 L4.75 12.65 M2.30 10.85 L3.64 12.20 C4.25 12.81 5.24 12.81 5.84 12.20 L7.18 10.85 M11.25 13.30 L11.25 3.34 M8.81 5.14 L10.15 3.79 C10.75 3.18 11.74 3.18 12.35 3.79 L13.69 5.14"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Arrow down up (Arrows). Outline and Solid, drawn at 20 px and fitted to 16. */
export function ArrowDownUpIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
