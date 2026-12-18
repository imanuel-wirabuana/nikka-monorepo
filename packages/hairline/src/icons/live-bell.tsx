// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="15.3" cy="4.75" r="4" fill="#000" class="lv-badge"/></mask><g mask="url(#__ID__0)"><path d="M10 3 C13.07 3 15 5.45 15 8.65 L15 10.85 C15 12.15 15.6 13.15 16.4 13.95 C17.3 14.8 16.75 16 15.55 16 L4.45 16 C3.25 16 2.7 14.8 3.6 13.95 C4.4 13.15 5 12.15 5 10.85 L5 8.65 C5 5.45 6.92 3 10 3 Z"/></g><g class="lv-clapper"><path d="M8.31 17.75 A1.9 1.9 0 0 0 11.68 17.75"/></g><circle cx="15.3" cy="4.75" r="2.5" fill="currentColor" stroke="none" class="lv-badge lv-accent"/>';

/** Bell, live. Quiet → New alert. Pass active to play the change. */
export function LiveBellIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
