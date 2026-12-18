// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M1.68 10.52 L3.58 12.42 C4.40 13.24 5.71 13.24 6.53 12.42 L11.82 7.14"/><path d="M10.78 12.6 L11.49 13.31 C11.81 13.63 12.34 13.63 12.66 13.31 L18.84 7.14" class="lv-draw" pathLength="1"/>';

/** Receipt, live. Sent → Delivered. Pass active to play the change. */
export function LiveReceiptIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
