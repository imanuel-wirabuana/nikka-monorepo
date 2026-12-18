// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M3.95 11.61 L6.77 8.79 A3.13 3.13 0 0 1 11.21 8.79 L11.21 8.79 A3.13 3.13 0 0 1 11.21 13.22 L8.38 16.04 A3.13 3.13 0 0 1 3.95 16.04 L3.95 16.04 A3.13 3.13 0 0 1 3.95 11.61 Z" class="lv-sw" style="--m:1.5"/><path d="M8.79 6.77 L11.61 3.95 A3.13 3.13 0 0 1 16.04 3.95 L16.04 3.95 A3.13 3.13 0 0 1 16.04 8.38 L13.22 11.21 A3.13 3.13 0 0 1 8.79 11.21 L8.79 11.21 A3.13 3.13 0 0 1 8.79 6.77 Z" class="lv-ne" style="--m:1.5"/><path d="M13.82 13.82 L15.44 15.44 M6.17 6.17 L4.55 4.55" class="lv-draw lv-late" pathLength="1"/>';

/** Link, live. Linked → Unlinked. Pass active to play the change. */
export function LiveLinkIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
