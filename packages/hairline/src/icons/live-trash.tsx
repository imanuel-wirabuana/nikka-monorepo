// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<g class="lv-lid"><path d="M2.3 4 L17.7 4 M8 4 L8 3.5 A1.71 1.71 0 0 1 9.5 2 L10.5 2 A1.71 1.71 0 0 1 12 3.5 L12 4"/></g><path d="M4.29 4 L5.26 13.54 C5.65 17.36 6.34 18 9.84 18 L10.15 18 C13.65 18 14.34 17.36 14.73 13.54 L15.70 4"/><path d="M8.25 8.08 L8.5 13.91 M11.75 8.08 L11.5 13.91"/>';

/** Trash, live. Delete → Confirm. Pass active to play the change. */
export function LiveTrashIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
