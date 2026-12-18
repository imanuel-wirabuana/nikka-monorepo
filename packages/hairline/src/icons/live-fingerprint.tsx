// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M2.47 13.65 C2.07 12.53 1.90 11.29 1.90 10 A7.87 7.87 0 0 1 16.85 5.78" class="lv-wave" style="--k:3"/><path d="M17.92 9.15 C18.03 9.77 18.09 10.45 18.09 11.12 C18.09 12.69 17.92 14.21 17.53 15.62" class="lv-wave" style="--k:2"/><path d="M5.58 17.31 C5.23 15.73 5 13.82 5 11.68 L5 10.28 A4.77 4.77 0 0 1 15 10.28 L15 11.68 C15 13.93 14.64 16.01 14 17.87" class="lv-wave" style="--k:1"/><path d="M10 10 L10 11.68 C10 14.04 9.52 16.24 8.70 18.15" class="lv-wave" style="--k:0"/>';

/** Fingerprint, live. Touch → Reading: it plays while active is true. */
export function LiveFingerprintIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
