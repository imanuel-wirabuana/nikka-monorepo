// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M2 9.72 L2 8.61 A3.38 3.38 0 0 1 5.44 5 L16.59 5 M14.25 2.14 L16.00 3.71 C16.78 4.42 16.78 5.61 16.00 6.37 L14.25 8.05 M18 10.27 L18 11.38 A3.38 3.38 0 0 1 14.25 15 L3.29 15 M5.44 11.94 L3.84 13.62 C3.11 14.38 3.11 15.57 3.84 16.28 L5.44 17.86"/><path d="M9.04 8.77 L9.57 8.38 C9.75 8.24 10 8.37 10 8.61 L10 11.94" class="lv-draw" pathLength="1"/>';

/** Repeat, live. Repeat all → Repeat one. Pass active to play the change. */
export function LiveRepeatIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
