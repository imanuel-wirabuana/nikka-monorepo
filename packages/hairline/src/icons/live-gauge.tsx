// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M2.93 15.79 A8.00 8.00 0 1 1 17.06 15.79"/><path d="M10 12.04 L10 6.52" class="lv-needle"/><circle cx="10" cy="12.04" r="1.21" fill="currentColor" stroke="none"/>';

/** Gauge, live. Load: pass value from 0 to 1. */
export function LiveGaugeIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
