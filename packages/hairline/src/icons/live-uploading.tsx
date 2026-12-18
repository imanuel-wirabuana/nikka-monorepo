// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineLiveIcon, type LiveIconProps } from './icon-live';

const body = '<path d="M5.79 16.83 C3.47 16.83 1.84 15.10 1.84 12.89 C1.84 10.84 3.37 9.21 5.31 9.00 C5.89 6.00 8.10 3.95 10.94 3.95 C14.10 3.95 16.57 6.52 16.57 9.73 L16.57 9.89 C17.52 10.52 18.15 11.63 18.15 12.89 C18.15 15.05 16.47 16.83 14.31 16.83 Z"/><path d="M10 13.68 L10 9.50 M7.89 11.05 L9.05 9.89 C9.57 9.37 10.42 9.37 10.94 9.89 L12.10 11.05" class="lv-rise"/>';

/** Uploading, live. Idle → Uploading: it plays while active is true. */
export function LiveUploadingIcon(props: LiveIconProps) {
  return <HairlineLiveIcon {...props} body={body} />;
}
