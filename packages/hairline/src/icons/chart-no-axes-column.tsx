// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M5 17 L5 12 M10 17 L10 3 M15 17 L15 8"/>';
const o16 = '<path d="M4.25 13.6 L4.25 9.6 M8.25 13.6 L8.25 2.4 M12.25 13.6 L12.25 6.4"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Chart no axes column (Data). Outline and Solid, drawn at 20 px and fitted to 16. */
export function ChartNoAxesColumnIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
