// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M3 8.44 L3 11.56" class="lv-eq" style="--k:0;--lo:0.45" pathLength="1"/><path d="M6 5.32 L6 14.68" class="lv-eq" style="--k:1;--lo:0.35" pathLength="1"/><path d="M10 2.72 L10 17.28" class="lv-eq" style="--k:2;--lo:0.3" pathLength="1"/><path d="M14 6.36 L14 13.64" class="lv-eq" style="--k:3;--lo:0.4" pathLength="1"/><path d="M17 7.92 L17 12.08" class="lv-eq" style="--k:4;--lo:0.5" pathLength="1"/>';

/** Audio, live. Silent → Playing: it plays while active is true. */
export function LiveAudioIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
