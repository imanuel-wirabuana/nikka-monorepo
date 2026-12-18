// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M6.57 9 L13.42 9 C17.34 9 17.99 9.63 17.99 13.5 L17.99 13.5 C17.99 17.36 17.34 18 13.42 18 L6.57 18 C2.65 18 2.01 17.36 2.01 13.5 L2.01 13.5 C2.01 9.63 2.65 9 6.57 9 Z"/><path d="M6 9 L6 6.72 A3.99 3.99 0 0 1 14 6.72 L14 9" class="lv-shackle" pathLength="1"/><path d="M10 12.37 L10 14.62" class="lv-key"/>';

/** Lock, live. Locked → Unlocked. Pass active to play the change. */
export function LiveLockIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
