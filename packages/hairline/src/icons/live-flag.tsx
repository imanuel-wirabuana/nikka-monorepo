// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M4 3.44 C7.18 1.86 9.83 5.54 13.02 3.96 C14.61 3.18 15.93 2.91 17 3.18 L17 11.31 C15.93 11.04 14.61 11.31 13.02 12.09 C9.83 13.67 7.18 10 4 11.57 Z" fill="currentColor" stroke="none" class="lv-unfurl"/><path d="M4 3.18 L4 17.86"/><path d="M4 3.44 C7.18 1.86 9.83 5.54 13.02 3.96 C14.61 3.18 15.93 2.91 17 3.18 L17 11.31 C15.93 11.04 14.61 11.31 13.02 12.09 C9.83 13.67 7.18 10 4 11.57"/>';

/** Flag, live. Flag → Flagged. Pass active to play the change. */
export function LiveFlagIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
