// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M10 12.87 L10 3.55 M5.42 7.17 L8.38 4.22 C9.27 3.33 10.72 3.33 11.61 4.22 L14.57 7.17" class="lv-lift"/><path d="M2 12.3 L2 15.15 A2.85 2.85 0 0 0 4.85 18 L15.14 18 A2.85 2.85 0 0 0 18 15.15 L18 12.3"/><path d="M6 7.45 L7.57 9.02 C8.28 9.73 9.43 9.73 10.14 9.02 L14 5.17" class="lv-draw lv-late" pathLength="1"/>';

/** Upload, live. Upload → Done. Pass active to play the change. */
export function LiveUploadIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
