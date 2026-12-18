// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M5 16.3 L5 4.45 M2.14 6.5 L3.71 4.98 C4.42 4.27 5.57 4.27 6.28 4.98 L7.86 6.5" class="lv-flip"/><path d="M10.72 5 L17.48 5" class="lv-len" pathLength="1" style="--a:0.38;--d:1.00"/><path d="M10.72 10 L17.48 10" class="lv-len" pathLength="1" style="--a:0.69;--d:0.69"/><path d="M10.72 15 L17.48 15" class="lv-len" pathLength="1" style="--a:1.00;--d:0.38"/>';

/** Sort, live. Ascending → Descending. Pass active to play the change. */
export function LiveSortIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
