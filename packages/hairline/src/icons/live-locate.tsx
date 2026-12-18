// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<circle cx="10" cy="10" r="5.25"/><path d="M10 1.75 L10 4.75 M10 15.25 L10 18.25 M1.75 10 L4.75 10 M15.25 10 L18.25 10"/><circle cx="10" cy="10" r="1.6" fill="currentColor" stroke="none" class="lv-pop"/>';

/** Locate, live. Locate → Located. Pass active to play the change. */
export function LiveLocateIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
