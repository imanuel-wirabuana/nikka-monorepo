// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M10 2.04 L10 11.35 M5.42 7.74 L8.38 10.68 C9.27 11.57 10.72 11.57 11.61 10.68 L14.57 7.74" class="lv-arrow"/><path d="M2 12.3 L2 15.15 A2.85 2.85 0 0 0 4.85 18 L15.14 18 A2.85 2.85 0 0 0 18 15.15 L18 12.3"/><path d="M6 7.45 L7.57 9.02 C8.28 9.73 9.43 9.73 10.14 9.02 L14 5.17" class="lv-draw lv-late" pathLength="1"/>';

/** Download, live. Download → Done. Pass active to play the change. */
export function LiveDownloadIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
