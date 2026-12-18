// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M5.44 2.22 L5.44 2.22 C8.37 2.22 8.86 2.70 8.86 5.61 L8.86 5.61 C8.86 8.43 8.37 8.90 5.44 8.90 L5.44 8.90 C2.50 8.90 2.02 8.43 2.02 5.61 L2.02 5.61 C2.02 2.70 2.50 2.22 5.44 2.22 Z" class="lv-tile" style="--k:0"/><path d="M14.56 2.22 L14.56 2.22 C17.49 2.22 17.98 2.70 17.98 5.61 L17.98 5.61 C17.98 8.43 17.49 8.90 14.56 8.90 L14.56 8.90 C11.62 8.90 11.14 8.43 11.14 5.61 L11.14 5.61 C11.14 2.70 11.62 2.22 14.56 2.22 Z" class="lv-tile" style="--k:1"/><path d="M5.44 11.09 L5.44 11.09 C8.37 11.09 8.86 11.56 8.86 14.38 L8.86 14.38 C8.86 17.29 8.37 17.78 5.44 17.78 L5.44 17.78 C2.50 17.78 2.02 17.29 2.02 14.38 L2.02 14.38 C2.02 11.56 2.50 11.09 5.44 11.09 Z" class="lv-tile" style="--k:2"/><path d="M14.56 11.09 L14.56 11.09 C17.49 11.09 17.98 11.56 17.98 14.38 L17.98 14.38 C17.98 17.29 17.49 17.78 14.56 17.78 L14.56 17.78 C11.62 17.78 11.14 17.29 11.14 14.38 L11.14 14.38 C11.14 11.56 11.62 11.09 14.56 11.09 Z" class="lv-tile" style="--k:3"/><circle cx="3.76" cy="5" r="1.19" fill="currentColor" stroke="none" class="lv-pop lv-row" style="--k:0"/><path d="M7.4 5 L16.76 5" class="lv-draw lv-row" style="--k:0" pathLength="1"/><circle cx="3.76" cy="10" r="1.19" fill="currentColor" stroke="none" class="lv-pop lv-row" style="--k:1"/><path d="M7.4 10 L16.76 10" class="lv-draw lv-row" style="--k:1" pathLength="1"/><circle cx="3.76" cy="15" r="1.19" fill="currentColor" stroke="none" class="lv-pop lv-row" style="--k:2"/><path d="M7.4 15 L16.76 15" class="lv-draw lv-row" style="--k:2" pathLength="1"/>';

/** View, live. Grid → List. Pass active to play the change. */
export function LiveViewIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
