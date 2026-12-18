// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M7 5 L15 5 M4.75 10 L12.25 10 M9.5 15 L16 15"/>';
const o16 = '<path d="M5.6 4.25 L12 4.25 M3.8 8.25 L9.8 8.25 M7.6 12.25 L12.8 12.25"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Chart no axes gantt (Data). Outline and Solid, drawn at 20 px and fitted to 16. */
export function ChartNoAxesGanttIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
