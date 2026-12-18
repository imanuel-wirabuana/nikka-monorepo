// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M2 10 A8 8 0 1 0 18 10 A8 8 0 1 0 2 10 Z"/><g class="lv-pie" style="--d:0.25"><mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><rect x="-1" y="-1" width="10.9" height="22" fill="#000"/></mask><g mask="url(#__ID__0)"><g class="lv-pie-a"><path d="M10 4.20 A5.79 5.79 0 0 0 10 15.79 Z" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r="5.79" fill="none" stroke="none"/></g></g><mask id="__ID__1" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><rect x="10.1" y="-1" width="22" height="22" fill="#000"/></mask><g mask="url(#__ID__1)"><g class="lv-pie-b"><path d="M10 4.20 A5.79 5.79 0 0 1 10 15.79 Z" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r="5.79" fill="none" stroke="none"/></g></g></g>';

/** Pie, live. Share: pass value from 0 to 1. */
export function LivePieIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
