// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M2.83 13.38 A7.92 7.92 0 1 1 6.61 17.16 L3.16 18.03 A0.92 0.92 0 0 1 1.96 16.83 Z"/><circle cx="6.44" cy="10" r="1.14" fill="currentColor" stroke="none" class="lv-bob" style="--k:0"/><circle cx="10" cy="10" r="1.14" fill="currentColor" stroke="none" class="lv-bob" style="--k:1"/><circle cx="13.55" cy="10" r="1.14" fill="currentColor" stroke="none" class="lv-bob" style="--k:2"/>';

/** Typing, live. Idle → Typing: it plays while active is true. */
export function LiveTypingIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
