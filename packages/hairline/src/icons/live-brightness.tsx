// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<circle cx="10" cy="10" r="3.2"/><path d="M10 4.13 L10 2" class="lv-step" style="--i:0;--n:8"/><path d="M14.33 5.66 L15.46 4.53" class="lv-step" style="--i:1;--n:8"/><path d="M15.86 10 L18 10" class="lv-step" style="--i:2;--n:8"/><path d="M14.33 14.33 L15.46 15.46" class="lv-step" style="--i:3;--n:8"/><path d="M10 15.86 L10 18" class="lv-step" style="--i:4;--n:8"/><path d="M5.66 14.33 L4.53 15.46" class="lv-step" style="--i:5;--n:8"/><path d="M4.13 10 L2 10" class="lv-step" style="--i:6;--n:8"/><path d="M5.66 5.66 L4.53 4.53" class="lv-step" style="--i:7;--n:8"/>';

/** Brightness, live. Brightness: pass value from 0 to 1. */
export function LiveBrightnessIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
