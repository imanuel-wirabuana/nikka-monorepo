// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M7.11 13.16 C5.17 12.01 3.96 9.91 3.96 7.65 A6.03 6.03 0 0 1 16.03 7.65 C16.03 9.91 14.82 12.01 12.88 13.16 L12.88 13.42 A1.57 1.57 0 0 1 11.31 15 L8.68 15 A1.57 1.57 0 0 1 7.11 13.42 Z" fill="currentColor" stroke="none" class="lv-light"/><path d="M7.11 13.16 C5.17 12.01 3.96 9.91 3.96 7.65 A6.03 6.03 0 0 1 16.03 7.65 C16.03 9.91 14.82 12.01 12.88 13.16 L12.88 13.42 A1.57 1.57 0 0 1 11.31 15 L8.68 15 A1.57 1.57 0 0 1 7.11 13.42 Z"/><path d="M7.90 18 L12.09 18"/>';

/** Light, live. Off → On. Pass active to play the change. */
export function LiveLightbulbIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
