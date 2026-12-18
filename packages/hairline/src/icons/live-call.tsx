// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M5.80 2 C6.46 2 7.02 2.38 7.24 2.99 L8.23 5.69 C8.45 6.30 8.29 6.96 7.79 7.40 L6.57 8.45 C7.62 10.71 9.28 12.37 11.54 13.42 L12.59 12.20 C13.03 11.71 13.69 11.54 14.30 11.76 L17.00 12.75 C17.61 12.97 18 13.53 18 14.19 L18 15.79 C18 17.00 17.00 18 15.79 18 C8.34 18 2 11.65 2 4.20 C2 2.99 2.99 2 4.20 2 Z" class="lv-hang"/>';

/** Call, live. Call → Hang up. Pass active to play the change. */
export function LiveCallIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
