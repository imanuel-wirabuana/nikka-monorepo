// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M16.12 8.88 A6.12 6.12 0 1 0 10 15 L15.80 15 M13.31 12.19 L15.57 14.45 C15.87 14.75 15.87 15.24 15.57 15.54 L13.31 17.80"/>';
const o16 = '<path d="M12.89 6.85 A4.89 4.89 0 1 0 8 11.75 L12.64 11.75 M10.65 9.50 L12.46 11.31 C12.70 11.55 12.70 11.94 12.46 12.18 L10.65 13.99"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Iteration ccw (Arrows). Outline and Solid, drawn at 20 px and fitted to 16. */
export function IterationCcwIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
