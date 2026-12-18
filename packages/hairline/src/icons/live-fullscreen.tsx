// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<g class="lv-corner"><path d="M11.61 3 L14.84 3 C16.03 3 17 3.96 17 5.15 L17 8.38 M16.36 3.63 L11.88 8.11"/></g><g class="lv-corner"><path d="M8.38 17 L5.15 17 C3.96 17 3 16.03 3 14.84 L3 11.61 M3.63 16.36 L8.11 11.88"/></g>';

/** Fullscreen, live. Windowed → Fullscreen. Pass active to play the change. */
export function LiveFullscreenIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
