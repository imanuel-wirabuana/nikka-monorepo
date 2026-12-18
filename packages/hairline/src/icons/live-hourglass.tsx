// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M5 2 L5 3.75 C5 6.24 7.05 8.08 10 9.88 C7.05 11.67 5 13.52 5 16.04 L5 18 M15 2 L15 3.75 C15 6.24 12.94 8.08 10 9.88 C12.94 11.67 15 13.52 15 16.04 L15 18 M3.06 2 L16.93 2 M3.06 18 L16.93 18"/><path d="M7.05 4 L12.94 4 C12.94 5.84 11.64 7.36 10 8.48 C8.35 7.36 7.05 5.84 7.05 4 Z" fill="currentColor" stroke="none" class="lv-sand-top"/><path d="M6.76 16.88 C7.17 14.92 8.35 13.35 10 12.4 C11.64 13.35 12.82 14.92 13.23 16.88 Z" fill="currentColor" stroke="none" class="lv-sand-heap"/>';

/** Hourglass, live. Time left: pass value from 0 to 1. */
export function LiveHourglassIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
