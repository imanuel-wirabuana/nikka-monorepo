// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M2 10 A8 8 0 1 0 18 10 A8 8 0 1 0 2 10 Z"/><circle cx="10" cy="10" r="2.48" fill="currentColor" stroke="none" class="lv-pop"/>';

/** Radio, live. Off → Selected. Pass active to play the change. */
export function LiveRadioIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
