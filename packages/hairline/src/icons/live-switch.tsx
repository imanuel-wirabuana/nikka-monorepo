// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><g class="lv-knob"><path d="M4.75 10.5 A2.5 2.5 0 1 0 9.75 10.5 A2.5 2.5 0 1 0 4.75 10.5 Z" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g></mask><g mask="url(#__ID__0)"><path d="M7.25 5 L12.75 5 A5.5 5.5 0 0 1 18.25 10.5 L18.25 10.5 A5.5 5.5 0 0 1 12.75 16 L7.25 16 A5.5 5.5 0 0 1 1.75 10.5 L1.75 10.5 A5.5 5.5 0 0 1 7.25 5 Z" fill="currentColor" stroke="none" class="lv-fade"/></g><path d="M7.25 5 L12.75 5 A5.5 5.5 0 0 1 18.25 10.5 L18.25 10.5 A5.5 5.5 0 0 1 12.75 16 L7.25 16 A5.5 5.5 0 0 1 1.75 10.5 L1.75 10.5 A5.5 5.5 0 0 1 7.25 5 Z"/><g class="lv-knob lv-knob-ring"><circle cx="7.25" cy="10.5" r="2.5"/></g>';

/** Switch, live. Off → On. Pass active to play the change. */
export function LiveSwitchIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
