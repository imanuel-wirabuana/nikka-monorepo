// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M10 2.39 C12.99 5.69 16.03 9.21 16.03 12.36 A6.03 6.03 0 0 1 3.96 12.36 C3.96 9.21 7.01 5.69 10 2.39 Z" fill="currentColor" stroke="none" class="lv-fill-up"/><path d="M10 2.39 C12.99 5.69 16.03 9.21 16.03 12.36 A6.03 6.03 0 0 1 3.96 12.36 C3.96 9.21 7.01 5.69 10 2.39 Z"/>';

/** Droplet, live. Level: pass value from 0 to 1. */
export function LiveDropletIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
