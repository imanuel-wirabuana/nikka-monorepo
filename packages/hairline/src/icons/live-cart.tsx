// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M4.92 5 L15.58 5 A1.82 1.82 0 0 1 17.37 7.23 L16.76 10.34 C16.32 12.62 15.87 13 13.60 13 L8.65 13 C6.45 13 6.01 12.63 5.51 10.44 L4.42 5.65 A0.52 0.52 0 0 1 4.92 5 Z"/><path d="M1.40 2 L2.45 2 A1.56 1.56 0 0 1 3.96 3.46 L4.27 5"/><circle cx="7.39" cy="17.16" r="1.45" fill="currentColor" stroke="none"/><circle cx="14.68" cy="17.16" r="1.45" fill="currentColor" stroke="none"/><path d="M8.69 9 L9.55 9.88 C9.94 10.27 10.57 10.27 10.96 9.88 L13.64 7.13" class="lv-draw" pathLength="1"/>';

/** Cart, live. Add to cart → Added. Pass active to play the change. */
export function LiveCartIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
