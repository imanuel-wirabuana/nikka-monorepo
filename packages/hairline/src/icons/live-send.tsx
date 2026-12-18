// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<g class="lv-away lv-away-far"><path d="M14.27 2.77 L4.80 6.47 A1.75 1.75 0 0 0 4.72 9.71 L8.17 11.24 A1.14 1.14 0 0 1 8.75 11.82 L10.28 15.27 A1.75 1.75 0 0 0 13.52 15.19 L17.22 5.72 A2.28 2.28 0 0 0 14.27 2.77 Z"/><path d="M8.57 11.42 L13.99 6.01"/></g><path d="M3.5 10.52 L6.04 13.06 C6.93 13.95 8.38 13.95 9.27 13.06 L16.5 5.84" class="lv-draw lv-late" pathLength="1"/>';

/** Send, live. Send → Sent. Pass active to play the change. */
export function LiveSendIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
