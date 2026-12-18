// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M11.42 3.99 L12.64 6.52 A0.85 0.85 0 0 0 13.30 6.99 L16.08 7.38 A1.58 1.58 0 0 1 16.96 10.08 L14.93 12.03 A0.85 0.85 0 0 0 14.68 12.80 L15.18 15.56 A1.58 1.58 0 0 1 12.88 17.24 L10.40 15.91 A0.85 0.85 0 0 0 9.59 15.91 L7.11 17.24 A1.58 1.58 0 0 1 4.81 15.56 L5.31 12.80 A0.85 0.85 0 0 0 5.06 12.03 L3.03 10.08 A1.58 1.58 0 0 1 3.91 7.38 L6.69 6.99 A0.85 0.85 0 0 0 7.35 6.52 L8.57 3.99 A1.58 1.58 0 0 1 11.42 3.99 Z" fill="currentColor" stroke="none" class="lv-starfill"/><path d="M11.42 3.99 L12.64 6.52 A0.85 0.85 0 0 0 13.30 6.99 L16.08 7.38 A1.58 1.58 0 0 1 16.96 10.08 L14.93 12.03 A0.85 0.85 0 0 0 14.68 12.80 L15.18 15.56 A1.58 1.58 0 0 1 12.88 17.24 L10.40 15.91 A0.85 0.85 0 0 0 9.59 15.91 L7.11 17.24 A1.58 1.58 0 0 1 4.81 15.56 L5.31 12.80 A0.85 0.85 0 0 0 5.06 12.03 L3.03 10.08 A1.58 1.58 0 0 1 3.91 7.38 L6.69 6.99 A0.85 0.85 0 0 0 7.35 6.52 L8.57 3.99 A1.58 1.58 0 0 1 11.42 3.99 Z"/>';

/** Star, live. Rating: pass value from 0 to 1. */
export function LiveStarIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
