// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M3.06 11.06 A6.93 6.93 0 1 0 16.93 11.06 A6.93 6.93 0 1 0 3.06 11.06 Z"/><path d="M10 4.13 L10 2 M8.13 2 L11.86 2"/><g class="lv-mirror" style="--d:1"><mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><rect x="-1" y="-1" width="10.9" height="22" fill="#000"/></mask><g mask="url(#__ID__0)"><g class="lv-pie-a"><path d="M10 6.16 A4.90 4.90 0 0 0 10 15.97 Z" fill="currentColor" stroke="none"/><circle cx="10" cy="11.06" r="4.90" fill="none" stroke="none"/></g></g><mask id="__ID__1" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><rect x="10.1" y="-1" width="22" height="22" fill="#000"/></mask><g mask="url(#__ID__1)"><g class="lv-pie-b"><path d="M10 6.16 A4.90 4.90 0 0 1 10 15.97 Z" fill="currentColor" stroke="none"/><circle cx="10" cy="11.06" r="4.90" fill="none" stroke="none"/></g></g></g>';

/** Countdown, live. Time left: pass value from 0 to 1. */
export function LiveCountdownIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
