// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M18 10.42 A7.98 7.98 0 1 1 10.02 2.44 A8.66 8.66 0 0 1 16.00 5.00 L17.39 6.39 M18 2.44 L18 4.94 C18 6.08 17.08 7 15.94 7 L13.44 7" class="lv-spin"/>';

/** Refresh, live. Refresh → Refreshing: it plays while active is true. */
export function LiveRefreshIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
