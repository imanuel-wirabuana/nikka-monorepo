// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M8.71 5 L11.29 5 C16.68 5 17.56 5.91 17.56 11.41 L17.56 11.58 C17.56 17.09 16.68 18 11.29 18 L8.71 18 C3.31 18 2.44 17.09 2.44 11.58 L2.44 11.41 C2.44 5.91 3.31 5 8.71 5 Z"/><path d="M10 5 L10 2.15"/><path d="M7 10.31 L7 12.38 M13 10.31 L13 12.38" class="lv-glance"/>';

/** Thinking, live. Ready → Thinking: it plays while active is true. */
export function LiveThinkingIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
