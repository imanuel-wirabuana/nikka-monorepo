// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M7.78 3 L12.21 3 C17.17 3 18 3.81 18 8.74 L18 11.02 C18 16.14 17.17 17 12.21 17 L7.78 17 C2.82 17 2 16.14 2 11.02 L2 8.74 C2 3.81 2.82 3 7.78 3 Z"/><path d="M6 7.76 L7.32 8.92 C7.89 9.43 7.89 10.32 7.32 10.83 L6 12"/><path d="M10.53 12 L13.73 12" class="lv-blink"/>';

/** Terminal, live. Idle → Running: it plays while active is true. */
export function LiveTerminalIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
