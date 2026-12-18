// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M10 2.35 L10 12.21 M5.15 8.21 L8.55 11.61 C9.35 12.41 10.64 12.41 11.44 11.61 L14.84 8.21"/><circle cx="10" cy="17.14" r="1.37" fill="currentColor" stroke="none"/>';
const o16 = '<path d="M8.25 1.88 L8.25 9.77 M4.37 6.57 L7.09 9.29 C7.73 9.93 8.76 9.93 9.40 9.29 L12.12 6.57"/><circle cx="8.25" cy="13.71" r="1.10" fill="currentColor" stroke="none"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Arrow down to dot (Arrows). Outline and Solid, drawn at 20 px and fitted to 16. */
export function ArrowDownToDotIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
