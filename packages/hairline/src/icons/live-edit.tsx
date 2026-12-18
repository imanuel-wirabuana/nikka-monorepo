// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<g class="lv-away"><path d="M2.42 15.92 L2.92 13.17 A1.14 1.14 0 0 1 3.23 12.57 L11.32 4.48 A2.73 2.73 0 0 1 15.19 4.48 L15.51 4.80 A2.73 2.73 0 0 1 15.51 8.67 L7.42 16.76 A1.14 1.14 0 0 1 6.82 17.07 L4.08 17.57 A1.42 1.42 0 0 1 2.42 15.92 Z"/><path d="M11.85 6.37 L13.62 8.14"/></g><path d="M3.5 10.52 L6.04 13.06 C6.93 13.95 8.38 13.95 9.27 13.06 L16.5 5.84" class="lv-draw lv-late" pathLength="1"/>';

/** Edit, live. Edit → Done. Pass active to play the change. */
export function LiveEditIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
