// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M2.46 4 L3.46 4.86 C3.92 5.25 4.61 5.23 5.04 4.8 L7.4 2.44" class="lv-tick-track"/><path d="M2.46 4 L3.46 4.86 C3.92 5.25 4.61 5.23 5.04 4.8 L7.4 2.44" class="lv-tick" style="--i:0;--n:3" pathLength="1"/><path d="M10.52 4 L17.54 4" class="lv-done" style="--i:0;--n:3"/><path d="M2.46 10 L3.46 10.86 C3.92 11.25 4.61 11.23 5.04 10.8 L7.4 8.43" class="lv-tick-track"/><path d="M2.46 10 L3.46 10.86 C3.92 11.25 4.61 11.23 5.04 10.8 L7.4 8.43" class="lv-tick" style="--i:1;--n:3" pathLength="1"/><path d="M10.52 10 L17.54 10" class="lv-done" style="--i:1;--n:3"/><path d="M2.46 16 L3.46 16.85 C3.92 17.25 4.61 17.22 5.04 16.79 L7.4 14.43" class="lv-tick-track"/><path d="M2.46 16 L3.46 16.85 C3.92 17.25 4.61 17.22 5.04 16.79 L7.4 14.43" class="lv-tick" style="--i:2;--n:3" pathLength="1"/><path d="M10.52 16 L17.54 16" class="lv-done" style="--i:2;--n:3"/>';

/** Checklist, live. Steps done: pass value from 0 to 1 (each step is checked once the value passes it). */
export function LiveChecklistIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
