// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M6.65 3 L13.35 3 C17.34 3 18 3.69 18 7.87 L18 9.12 C18 13.30 17.34 14 13.35 14 L6.65 14 C2.66 14 2 13.30 2 9.12 L2 7.87 C2 3.69 2.66 3 6.65 3 Z"/><path d="M10 14 L10 17 M6.5 17 L13.5 17"/><path d="M10 11.38 L10 6.50 M7.75 8.23 L8.98 6.94 C9.54 6.35 10.45 6.35 11.01 6.94 L12.25 8.23" class="lv-draw" pathLength="1"/>';

/** Present, live. Share screen → Sharing. Pass active to play the change. */
export function LivePresentIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
