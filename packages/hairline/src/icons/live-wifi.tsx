// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M7.21 14.26 A4.33 4.33 0 0 1 12.78 14.26" class="lv-step" style="--i:0;--n:3"/><path d="M4.60 11.14 A8.39 8.39 0 0 1 15.39 11.14" class="lv-step" style="--i:1;--n:3"/><path d="M2 8.04 A12.44 12.44 0 0 1 18 8.04" class="lv-step" style="--i:2;--n:3"/><circle cx="10" cy="17.57" r="1.35" fill="currentColor" stroke="none"/>';

/** Wifi, live. Wifi strength: pass value from 0 to 1. */
export function LiveWifiIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
