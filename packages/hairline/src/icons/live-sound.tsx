// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M3.71 7 L5.10 7 A0.82 0.82 0 0 0 5.67 6.79 L7.71 5.06 A1.33 1.33 0 0 1 10 6.07 L10 13.92 A1.33 1.33 0 0 1 7.71 14.93 L5.67 13.20 A0.82 0.82 0 0 0 5.10 13 L3.71 13 A1.65 1.65 0 0 1 2 11.2 L2 8.8 A1.65 1.65 0 0 1 3.71 7 Z"/><path d="M13.03 6.72 A4.13 4.13 0 0 1 13.03 13.27 M15.46 4.29 A7.72 7.72 0 0 1 15.46 15.70" class="lv-waves"/><path d="M13.31 7.3 L18.27 12.7" class="lv-draw" pathLength="1"/><path d="M18.27 7.3 L13.31 12.7" class="lv-draw lv-late" pathLength="1"/>';

/** Sound, live. Sound on → Muted. Pass active to play the change. */
export function LiveSoundIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
