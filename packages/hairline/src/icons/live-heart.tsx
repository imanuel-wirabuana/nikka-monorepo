// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M10 17.44 C9.66 17.44 9.33 17.33 9.06 17.11 C5.14 14.08 2 11.32 2 7.51 C2 4.92 3.98 2.82 6.57 2.82 C8.01 2.82 9.28 3.54 10 4.64 C10.71 3.54 11.98 2.82 13.42 2.82 C16.01 2.82 18 4.92 18 7.51 C18 11.32 14.85 14.08 10.93 17.11 C10.66 17.33 10.33 17.44 10 17.44 Z" fill="currentColor" stroke="none" class="lv-fill"/><path d="M10 17.44 C9.66 17.44 9.33 17.33 9.06 17.11 C5.14 14.08 2 11.32 2 7.51 C2 4.92 3.98 2.82 6.57 2.82 C8.01 2.82 9.28 3.54 10 4.64 C10.71 3.54 11.98 2.82 13.42 2.82 C16.01 2.82 18 4.92 18 7.51 C18 11.32 14.85 14.08 10.93 17.11 C10.66 17.33 10.33 17.44 10 17.44 Z"/>';

/** Heart, live. Like → Liked. Pass active to play the change. */
export function LiveHeartIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
