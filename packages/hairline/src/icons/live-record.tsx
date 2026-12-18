// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M2.00 10 A8 8 0 1 0 17.99 10 A8 8 0 1 0 2.00 10 Z"/><circle cx="10" cy="10" r="2.48" fill="currentColor" stroke="none" class="lv-gone"/><path d="M8.37 7 L11.62 7 A1.37 1.37 0 0 1 13 8.37 L13 11.62 A1.37 1.37 0 0 1 11.62 13 L8.37 13 A1.37 1.37 0 0 1 7 11.62 L7 8.37 A1.37 1.37 0 0 1 8.37 7 Z" fill="currentColor" stroke="none" class="lv-pop lv-late"/>';

/** Record, live. Record → Stop. Pass active to play the change. */
export function LiveRecordIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
