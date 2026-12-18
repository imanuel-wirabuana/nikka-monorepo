// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<circle cx="9" cy="9" r="7.01"/><path d="M14.33 14.33 L17.98 17.98"/><path d="M9 6.19 L9 11.80" class="lv-lay"/><path d="M6.19 9 L11.80 9"/>';

/** Zoom, live. Zoom in → Zoom out. Pass active to play the change. */
export function LiveZoomIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
