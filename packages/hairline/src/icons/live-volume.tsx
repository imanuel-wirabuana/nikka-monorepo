// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M3.14 7 L5.21 7 A0.57 0.57 0 0 0 5.59 6.85 L8.57 4.25 A0.85 0.85 0 0 1 10 4.89 L10 15.10 A0.85 0.85 0 0 1 8.57 15.75 L5.59 13.14 A0.57 0.57 0 0 0 5.21 13 L3.14 13 A1.14 1.14 0 0 1 2 11.8 L2 8.2 A1.14 1.14 0 0 1 3.14 7 Z"/><path d="M12.56 6.79 A3.99 3.99 0 0 1 12.56 13.20" class="lv-w1"/><path d="M15.64 4.20 A7.98 7.98 0 0 1 15.64 15.79" class="lv-w2"/>';

/** Volume, live. Volume: pass value from 0 to 1. */
export function LiveVolumeIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
