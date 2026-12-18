// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M3.06 11.06 A6.93 6.93 0 1 0 16.93 11.06 A6.93 6.93 0 1 0 3.06 11.06 Z"/><path d="M10 4.13 L10 2 M8.13 2 L11.86 2"/><path d="M10 11.06 L12.66 8.4" class="lv-sweep-hand"/>';

/** Timer, live. Stopped → Running: it plays while active is true. */
export function LiveTimerIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
