// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M9.07 2 L10.92 2 C15.28 2 16 2.75 16 7.30 L16 13.47 A1.99 1.99 0 0 1 13.06 15.15 L11.02 13.79 A1.99 1.99 0 0 0 8.97 13.79 L6.93 15.15 A1.99 1.99 0 0 1 4 13.47 L4 7.30 C4 2.75 4.72 2 9.07 2 Z" fill="currentColor" stroke="none" class="lv-drop"/><path d="M9.07 2 L10.92 2 C15.28 2 16 2.75 16 7.30 L16 13.47 A1.99 1.99 0 0 1 13.06 15.15 L11.02 13.79 A1.99 1.99 0 0 0 8.97 13.79 L6.93 15.15 A1.99 1.99 0 0 1 4 13.47 L4 7.30 C4 2.75 4.72 2 9.07 2 Z"/>';

/** Bookmark, live. Save → Saved. Pass active to play the change. */
export function LiveBookmarkIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
