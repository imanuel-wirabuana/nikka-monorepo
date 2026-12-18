// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M3 5.03 C3 3.37 6.09 2 9.93 2 C13.77 2 17 3.37 17 5.03 C17 6.69 13.77 8.06 9.93 8.06 C6.09 8.06 3 6.69 3 5.03 Z"/><path d="M3 5.03 L3 14.96 C3 16.62 6.09 18 9.93 18 C13.77 18 17 16.62 17 14.96 L17 5.03"/><path d="M4.86 8.78 C6.30 9.61 8.01 10 9.93 10 C11.85 10 13.56 9.61 15 8.78 L15 14.69 C15 15.62 12.81 16.34 9.93 16.34 C7.05 16.34 4.86 15.62 4.86 14.69 Z" fill="currentColor" stroke="none" class="lv-fill-up"/>';

/** Storage, live. Storage used: pass value from 0 to 1. */
export function LiveStorageIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
