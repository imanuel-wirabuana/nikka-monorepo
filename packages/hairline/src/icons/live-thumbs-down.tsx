// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<g class="lv-tip-down"><path d="M7 11.14 L7 2 L4.18 2 A1.99 1.99 0 0 0 2 4 L2 9.14 A1.99 1.99 0 0 0 4.18 11.14 Z" fill="currentColor" stroke="none" class="lv-fill"/><path d="M7 11.14 L10.42 17.7 C12.01 17.7 12.98 16.50 12.7 14.90 L12.13 12 L16.40 12 A1.99 1.99 0 0 0 18.34 9.54 L17.08 4.11 A2.85 2.85 0 0 0 14.29 2 L7 2 Z" fill="currentColor" stroke="none" class="lv-fill"/><path d="M7 11.14 L7 2 L4.18 2 A1.99 1.99 0 0 0 2 4 L2 9.14 A1.99 1.99 0 0 0 4.18 11.14 Z"/><path d="M7 11.14 L10.42 17.7 C12.01 17.7 12.98 16.50 12.7 14.90 L12.13 12 L16.40 12 A1.99 1.99 0 0 0 18.34 9.54 L17.08 4.11 A2.85 2.85 0 0 0 14.29 2 L7 2"/></g>';

/** Thumbs down, live. Downvote → Downvoted. Pass active to play the change. */
export function LiveThumbsDownIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
