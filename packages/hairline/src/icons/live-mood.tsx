// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M2 9.96 A8 8 0 1 0 18 9.96 A8 8 0 1 0 2 9.96 Z"/><circle cx="7.24" cy="8.03" r="1.15" fill="currentColor" stroke="none"/><circle cx="12.75" cy="8.03" r="1.15" fill="currentColor" stroke="none"/><path d="M6.69 14.10 C7.40 12.55 8.62 11.89 10 11.89 C11.37 11.89 12.59 12.55 13.31 14.10" class="lv-mouth" style="--i:0;--n:5"/><path d="M6.96 13.55 C7.79 12.61 8.89 12.17 10 12.17 C11.10 12.17 12.20 12.61 13.03 13.55" class="lv-mouth" style="--i:1;--n:5"/><path d="M6.96 13 L13.03 13" class="lv-mouth" style="--i:2;--n:5"/><path d="M6.69 12.17 C7.51 13.27 8.73 13.82 10 13.82 C11.26 13.82 12.48 13.27 13.31 12.17" class="lv-mouth" style="--i:3;--n:5"/><path d="M6.41 11.89 C7.24 13.44 8.51 14.21 10 14.21 C11.49 14.21 12.75 13.44 13.58 11.89" class="lv-mouth" style="--i:4;--n:5"/>';

/** Mood, live. Satisfaction: pass value from 0 to 1 (0 is unhappy and 1 is happy, five faces). */
export function LiveMoodIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
