// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M10 2.02 A7.98 7.98 0 1 1 2.02 10" class="lv-whirl"/>';

/** Loading, live. Idle → Loading: it plays while active is true. */
export function LiveLoadingIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
