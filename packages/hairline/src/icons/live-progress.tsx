// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M2.00 10 A7.99 7.99 0 1 0 17.99 10 A7.99 7.99 0 1 0 2.00 10 Z" class="lv-track"/><path d="M10 2.00 A7.99 7.99 0 1 1 9.98 2.00" class="lv-arc" pathLength="1"/>';

/** Progress, live. Progress: pass value from 0 to 1. */
export function LiveProgressIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
