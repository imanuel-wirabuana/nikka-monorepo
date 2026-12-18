// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><path d="M6.28 10.28 L7.63 11.63 C8.24 12.24 9.23 12.24 9.84 11.63 L13.71 7.71" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" class="lv-draw" pathLength="1"/></mask><g mask="url(#__ID__0)"><path d="M8.2 2 L11.8 2 C17.12 2 18 2.88 18 8.2 L18 11.8 C18 17.12 17.12 18 11.8 18 L8.2 18 C2.88 18 2 17.12 2 11.8 L2 8.2 C2 2.88 2.88 2 8.2 2 Z" fill="currentColor" stroke="none" class="lv-box"/></g><path d="M8.2 2 L11.8 2 C17.12 2 18 2.88 18 8.2 L18 11.8 C18 17.12 17.12 18 11.8 18 L8.2 18 C2.88 18 2 17.12 2 11.8 L2 8.2 C2 2.88 2.88 2 8.2 2 Z"/>';

/** Checkbox, live. Unchecked → Checked. Pass active to play the change. */
export function LiveCheckboxIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
