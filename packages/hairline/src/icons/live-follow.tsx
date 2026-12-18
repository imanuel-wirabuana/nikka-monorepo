// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<circle cx="7.74" cy="6.45" r="3.09"/><path d="M4.38 17 L11.09 17 A1.80 1.80 0 0 0 12.90 15.25 C12.69 13.95 10.42 13 7.74 13 C5.05 13 2.78 13.95 2.58 15.25 A1.80 1.80 0 0 0 4.38 17 Z"/><path d="M16 5.41 L16 10.5 M13.41 8 L18.58 8" class="lv-plus"/><path d="M13.41 8.25 L14.41 9.21 C14.86 9.64 15.59 9.64 16.03 9.21 L18.58 6.71" class="lv-draw lv-late" pathLength="1"/>';

/** Follow, live. Follow → Following. Pass active to play the change. */
export function LiveFollowIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
