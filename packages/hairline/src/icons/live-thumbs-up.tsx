// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<g class="lv-tip"><path d="M7 8.85 L7 18 L4.18 18 A1.99 1.99 0 0 1 2 16 L2 10.85 A1.99 1.99 0 0 1 4.18 8.85 Z" fill="currentColor" stroke="none" class="lv-fill"/><path d="M7 8.85 L10.42 2.3 C12.01 2.3 12.98 3.49 12.7 5.09 L12.13 8 L16.40 8 A1.99 1.99 0 0 1 18.34 10.45 L17.08 15.88 A2.85 2.85 0 0 1 14.29 18 L7 18 Z" fill="currentColor" stroke="none" class="lv-fill"/><path d="M7 8.85 L7 18 L4.18 18 A1.99 1.99 0 0 1 2 16 L2 10.85 A1.99 1.99 0 0 1 4.18 8.85 Z"/><path d="M7 8.85 L10.42 2.3 C12.01 2.3 12.98 3.49 12.7 5.09 L12.13 8 L16.40 8 A1.99 1.99 0 0 1 18.34 10.45 L17.08 15.88 A2.85 2.85 0 0 1 14.29 18 L7 18"/></g>';

/** Thumbs up, live. Upvote → Upvoted. Pass active to play the change. */
export function LiveThumbsUpIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
