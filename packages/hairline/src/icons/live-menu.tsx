// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M3.24 5 L16.76 5" class="lv-m1"/><path d="M3.24 10 L16.76 10" class="lv-m2"/><path d="M3.24 15 L16.76 15" class="lv-m3"/>';

/** Menu, live. Menu → Close. Pass active to play the change. */
export function LiveMenuIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
