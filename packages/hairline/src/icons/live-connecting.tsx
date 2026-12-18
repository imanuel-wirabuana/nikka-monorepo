// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M7.21 14.26 A4.33 4.33 0 0 1 12.78 14.26" class="lv-wave" style="--k:0"/><path d="M4.60 11.14 A8.39 8.39 0 0 1 15.39 11.14" class="lv-wave" style="--k:1"/><path d="M2 8.04 A12.44 12.44 0 0 1 18 8.04" class="lv-wave" style="--k:2"/><circle cx="10" cy="17.57" r="1.35" fill="currentColor" stroke="none"/>';

/** Connecting, live. Connected → Connecting: it plays while active is true. */
export function LiveConnectingIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
