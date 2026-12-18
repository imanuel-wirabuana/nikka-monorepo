// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M10 2 L10 2 A3.2 3.2 0 0 1 13 5.2 L13 7.86 A3.2 3.2 0 0 1 10 11.06 L10 11.06 A3.2 3.2 0 0 1 7 7.86 L7 5.2 A3.2 3.2 0 0 1 10 2 Z" fill="currentColor" stroke="none" class="lv-fill-up"/><path d="M10 2 L10 2 A3.2 3.2 0 0 1 13 5.2 L13 7.86 A3.2 3.2 0 0 1 10 11.06 L10 11.06 A3.2 3.2 0 0 1 7 7.86 L7 5.2 A3.2 3.2 0 0 1 10 2 Z"/><path d="M3.8 8.93 A6.4 6.4 0 0 0 16.2 8.93 M10 15.33 L10 18"/>';

/** Mic level, live. Input level: pass value from 0 to 1. */
export function LiveMicLevelIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
