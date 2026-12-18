// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M10 3.76 L10 16.24" class="lv-lay"/><path d="M3.76 10 L16.24 10"/>';

/** Accordion, live. Closed → Open. Pass active to play the change. */
export function LiveAccordionIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
