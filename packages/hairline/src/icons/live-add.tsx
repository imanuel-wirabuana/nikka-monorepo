// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<g class="lv-cross"><path d="M10 3.76 L10 16.24" class="lv-sy"/><path d="M3.76 10 L16.24 10" class="lv-sx"/></g>';

/** Add, live. Add → Close. Pass active to play the change. */
export function LiveAddIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
