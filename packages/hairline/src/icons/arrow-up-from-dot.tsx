// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M10 13.12 L10 3.06 M5.06 7.14 L8.52 3.67 C9.34 2.85 10.65 2.85 11.47 3.67 L14.94 7.14"/><circle cx="10" cy="17.28" r="1.40" fill="currentColor" stroke="none"/>';
const o16 = '<path d="M8.25 10.49 L8.25 2.44 M4.29 5.71 L7.07 2.93 C7.72 2.28 8.77 2.28 9.42 2.93 L12.20 5.71"/><circle cx="8.25" cy="13.82" r="1.12" fill="currentColor" stroke="none"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Arrow up from dot (Arrows). Outline and Solid, drawn at 20 px and fitted to 16. */
export function ArrowUpFromDotIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
