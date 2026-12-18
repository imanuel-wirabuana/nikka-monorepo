// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M6.36 7.14 L8.52 4.97 C9.34 4.15 10.65 4.15 11.47 4.97 L13.64 7.14" class="lv-flip"/><path d="M6.36 12.34 L8.52 14.50 C9.34 15.32 10.65 15.32 11.47 14.50 L13.64 12.34" class="lv-flip"/>';

/** Fold, live. All closed → All open. Pass active to play the change. */
export function LiveFoldIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
