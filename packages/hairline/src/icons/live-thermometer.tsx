// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M8 11.13 L8 4.49 A2.09 2.09 0 0 1 12 4.49 L12 11.13 A3.93 3.93 0 1 1 8 11.13 Z"/><path d="M10 6.06 L10 6.06 A0.65 0.65 0 0 1 11 6.72 L11 13.01 A0.65 0.65 0 0 1 10 13.67 L10 13.67 A0.65 0.65 0 0 1 9 13.01 L9 6.72 A0.65 0.65 0 0 1 10 6.06 Z" fill="currentColor" stroke="none" class="lv-column"/><circle cx="10" cy="14.45" r="1.67" fill="currentColor" stroke="none"/>';

/** Thermometer, live. Temperature: pass value from 0 to 1. */
export function LiveThermometerIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
