// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M6.4 5 L10.6 5 C15.12 5 16 5.58 16 9.65 L16 10.35 C16 14.41 15.12 15 10.6 15 L6.4 15 C2.58 15 2 14.41 2 10.35 L2 9.65 C2 5.58 2.58 5 6.4 5 Z"/><path d="M16 8 L16.72 8 A1.75 1.75 0 0 1 18 9.75 L18 10.25 A1.75 1.75 0 0 1 16.72 12 L16 12"/><path d="M4.75 7 L12.25 7 A0.75 0.75 0 0 1 13 8 L13 12 A0.75 0.75 0 0 1 12.25 13 L4.75 13 A0.75 0.75 0 0 1 4 12 L4 8 A0.75 0.75 0 0 1 4.75 7 Z" fill="currentColor" stroke="none" class="lv-level"/>';

/** Battery, live. Charge: pass value from 0 to 1. */
export function LiveBatteryIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
