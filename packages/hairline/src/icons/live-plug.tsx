// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<g class="lv-sw" style="--m:1.25"><path d="M10.08 6.05 A0.85 0.85 -45 0 1 10.08 4.84 A3.99 3.99 -45 0 1 15.72 10.48 A0.85 0.85 -45 0 1 14.51 10.48 Z"/><path d="M11.09 7.06 L9.68 8.47 M13.50 9.47 L12.09 10.88 M15.72 4.84 L17.54 3.03"/></g><g class="lv-ne" style="--m:1.25"><path d="M6.05 10.08 A0.85 0.85 -45 0 0 4.84 10.08 A3.99 3.99 -45 0 0 10.48 15.72 A0.85 0.85 -45 0 0 10.48 14.51 Z"/><path d="M4.84 15.72 L3.03 17.54"/></g>';

/** Plug, live. Unplugged → Plugged in. Pass active to play the change. */
export function LivePlugIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
