// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M9.84 4.80 L14.10 7.59 A2.85 2.85 0 0 1 14.10 12.40 L9.84 15.19 A2.85 2.85 0 0 1 5 12.78 L5 7.21 A2.85 2.85 0 0 1 9.84 4.80 Z" class="lv-tri"/><path d="M5 3.16 L5 3.16 A2.28 2.28 0 0 1 8 5.44 L8 14.56 A2.28 2.28 0 0 1 5 16.84 L5 16.84 A2.28 2.28 0 0 1 3 14.56 L3 5.44 A2.28 2.28 0 0 1 5 3.16 Z" class="lv-bar"/><path d="M14.5 3.16 L14.5 3.16 A2.28 2.28 0 0 1 17 5.44 L17 14.56 A2.28 2.28 0 0 1 14.5 16.84 L14.5 16.84 A2.28 2.28 0 0 1 12 14.56 L12 5.44 A2.28 2.28 0 0 1 14.5 3.16 Z" class="lv-bar lv-bar2"/>';

/** Play, live. Play → Pause. Pass active to play the change. */
export function LivePlayIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
