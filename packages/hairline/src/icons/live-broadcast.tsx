// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<circle cx="10" cy="10.26" r="1.86" fill="currentColor" stroke="none"/><path d="M13.02 7.24 A4.27 4.27 0 0 1 13.02 13.28 M6.97 13.28 A4.27 4.27 0 0 1 6.97 7.24" class="lv-wave" style="--k:0"/><path d="M15.65 4.60 A8.00 8.00 0 0 1 15.65 15.92 M4.34 15.92 A8.00 8.00 0 0 1 4.34 4.60" class="lv-wave" style="--k:1"/>';

/** Broadcast, live. Off air → Live: it plays while active is true. */
export function LiveBroadcastIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
