// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M10 13 L10 18.15"/><g class="lv-press"><path d="M7.48 2 L12.51 2 A0.91 0.91 0 0 1 13.22 3.51 L12.18 4.79 A0.81 0.81 0 0 0 12 5.32 L12 7.30 C12 7.94 12.07 8.12 12.54 8.55 L14.92 10.79 C15.44 11.27 15.52 11.46 15.52 12.17 L15.52 12.17 A0.81 0.81 0 0 1 14.71 13 L5.28 13 A0.81 0.81 0 0 1 4.47 12.17 L4.47 12.17 C4.47 11.46 4.55 11.27 5.07 10.79 L7.45 8.55 C7.92 8.12 8 7.94 8 7.30 L8 5.32 A0.81 0.81 0 0 0 7.81 4.79 L6.78 3.51 A0.91 0.91 0 0 1 7.48 2 Z" fill="currentColor" stroke="none" class="lv-fill"/><path d="M7.48 2 L12.51 2 A0.91 0.91 0 0 1 13.22 3.51 L12.18 4.79 A0.81 0.81 0 0 0 12 5.32 L12 7.30 C12 7.94 12.07 8.12 12.54 8.55 L14.92 10.79 C15.44 11.27 15.52 11.46 15.52 12.17 L15.52 12.17 A0.81 0.81 0 0 1 14.71 13 L5.28 13 A0.81 0.81 0 0 1 4.47 12.17 L4.47 12.17 C4.47 11.46 4.55 11.27 5.07 10.79 L7.45 8.55 C7.92 8.12 8 7.94 8 7.30 L8 5.32 A0.81 0.81 0 0 0 7.81 4.79 L6.78 3.51 A0.91 0.91 0 0 1 7.48 2 Z"/></g>';

/** Pin, live. Pin → Pinned. Pass active to play the change. */
export function LivePinIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
