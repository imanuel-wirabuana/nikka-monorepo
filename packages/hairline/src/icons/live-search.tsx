// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M17.57 17.57 L13.55 13.55 A7.01 7.01 0 1 1 13.57 13.54" class="lv-out" pathLength="1"/><path d="M4.8 4.8 L15.2 15.2" class="lv-draw lv-late" pathLength="1"/><path d="M15.2 4.8 L4.8 15.2" class="lv-draw lv-later" pathLength="1"/>';

/** Search, live. Search → Close. Pass active to play the change. */
export function LiveSearchIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
