// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M5.87 16.96 C3.6 16.96 2 15.26 2 13.09 C2 11.08 3.49 9.48 5.40 9.27 C5.97 6.33 8.14 4.32 10.92 4.32 C14.02 4.32 16.45 6.85 16.45 10 L16.45 10.15 C17.38 10.77 18 11.85 18 13.09 C18 15.21 16.34 16.96 14.23 16.96 Z"/><path d="M7.41 11.80 L8.41 12.80 C8.86 13.24 9.59 13.24 10.03 12.80 L12.83 10" class="lv-draw" pathLength="1"/>';

/** Saved, live. Unsaved → Saved. Pass active to play the change. */
export function LiveSavedIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
