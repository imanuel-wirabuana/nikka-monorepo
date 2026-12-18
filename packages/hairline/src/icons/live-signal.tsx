// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M3 16.76 L3 14.42" class="lv-step" style="--i:0;--n:4"/><path d="M8 16.76 L8 11.04" class="lv-step" style="--i:1;--n:4"/><path d="M12 16.76 L12 7.4" class="lv-step" style="--i:2;--n:4"/><path d="M17 16.76 L17 3.5" class="lv-step" style="--i:3;--n:4"/>';

/** Signal, live. Signal: pass value from 0 to 1. */
export function LiveSignalIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
