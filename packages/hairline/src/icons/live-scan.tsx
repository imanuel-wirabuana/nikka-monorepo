// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M2 5.86 L2 4.75 A2.6 2.6 0 0 1 4.75 2 L5.86 2 M14.13 2 L15.24 2 A2.6 2.6 0 0 1 18 4.75 L18 5.86 M18 14.13 L18 15.24 A2.6 2.6 0 0 1 15.24 18 L14.13 18 M5.86 18 L4.75 18 A2.6 2.6 0 0 1 2 15.24 L2 14.13"/><path d="M6.41 10 L13.58 10" class="lv-sweep"/>';

/** Scan, live. Scan → Scanning: it plays while active is true. */
export function LiveScanIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
