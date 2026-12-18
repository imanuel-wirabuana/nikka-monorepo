// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<g class="lv-shake"><path d="M3.06 10.8 A6.93 6.93 0 1 0 16.93 10.8 A6.93 6.93 0 1 0 3.06 10.8 Z"/><path d="M10 7.6 L10 9.66 C10 10.37 10.36 11.02 10.96 11.40 L12.13 12.13"/><path d="M2 4.4 L4.4 2 M18 4.4 L15.6 2"/></g>';

/** Alarm, live. Set → Ringing: it plays while active is true. */
export function LiveAlarmIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
