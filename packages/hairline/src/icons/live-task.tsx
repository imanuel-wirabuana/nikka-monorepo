// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M6.69 10.27 L7.90 11.49 C8.45 12.03 9.34 12.03 9.89 11.49 L13.31 8.06" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" class="lv-draw" pathLength="1"/></mask><g mask="url(#__ID__0)"><path d="M2 10 A8 8 0 1 0 18 10 A8 8 0 1 0 2 10 Z" fill="currentColor" stroke="none" class="lv-fade"/></g><path d="M2 10 A8 8 0 1 0 18 10 A8 8 0 1 0 2 10 Z"/>';

/** Task, live. To do → Done. Pass active to play the change. */
export function LiveTaskIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
