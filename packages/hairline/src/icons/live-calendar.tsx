// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M15 12.6 L15 18 M12.5 15 L17.52 15" stroke="#000" stroke-width="4.75" stroke-linecap="round" stroke-linejoin="round" fill="none" class="lv-plus"/></mask><g mask="url(#__ID__0)"><path d="M8.42 4 L11.57 4 C16.23 4 17 4.81 17 9.64 L17 12.19 C17 17.07 16.23 18 11.57 18 L8.42 18 C3.77 18 3 17.07 3 12.19 L3 9.64 C3 4.81 3.77 4 8.42 4 Z"/><path d="M3 9 L17 9"/></g><path d="M15 12.6 L15 18 M12.5 15 L17.52 15" class="lv-plus"/><path d="M7 2.16 L7 5.84 M13 2.16 L13 5.84"/><path d="M7.5 13.08 L8.46 14.00 C8.89 14.42 9.60 14.42 10.03 14.00 L12.5 11.64" class="lv-draw lv-late" pathLength="1"/>';

/** Calendar, live. Add event → Added. Pass active to play the change. */
export function LiveCalendarIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
