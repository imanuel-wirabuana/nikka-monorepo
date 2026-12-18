// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M8.47 4.92 Q9.46 10.53 15.07 11.52 Q9.46 12.51 8.47 18.12 Q7.48 12.51 1.87 11.52 Q7.48 10.53 8.47 4.92 Z" class="lv-twinkle" style="--k:0"/><path d="M15.07 2.12 Q15.49 4.50 17.87 4.92 Q15.49 5.34 15.07 7.71 Q14.66 5.34 12.28 4.92 Q14.66 4.50 15.07 2.12 Z" fill="currentColor" class="lv-twinkle" style="--k:1"/>';

/** Generate, live. Generate → Generating: it plays while active is true. */
export function LiveGenerateIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
