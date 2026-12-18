// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M11.38 3 L15.61 3 A2.4 2.4 0 0 1 18 5.25 L18 14.75 A2.4 2.4 0 0 1 15.61 17 L11.38 17 A2.4 2.4 0 0 1 9 14.75 L9 5.25 A2.4 2.4 0 0 1 11.38 3 Z"/><path d="M2 6.25 L2 13.75 M5 4.5 L5 15.5"/>';
const s20 = '<path d="M11.38 3 L15.61 3 A2.4 2.4 0 0 1 18 5.25 L18 14.75 A2.4 2.4 0 0 1 15.61 17 L11.38 17 A2.4 2.4 0 0 1 9 14.75 L9 5.25 A2.4 2.4 0 0 1 11.38 3 Z" fill="currentColor"/><path d="M2 6.25 L2 13.75 M5 4.5 L5 15.5"/>';
const o16 = '<path d="M9.10 2.25 L12.39 2.25 A1.92 1.92 0 0 1 14.25 4.09 L14.25 11.90 A1.92 1.92 0 0 1 12.39 13.75 L9.10 13.75 A1.92 1.92 0 0 1 7.25 11.90 L7.25 4.09 A1.92 1.92 0 0 1 9.10 2.25 Z"/><path d="M1.75 4.92 L1.75 11.08 M4.25 3.48 L4.25 12.51"/>';
const s16 = '<path d="M9.10 2.25 L12.39 2.25 A1.92 1.92 0 0 1 14.25 4.09 L14.25 11.90 A1.92 1.92 0 0 1 12.39 13.75 L9.10 13.75 A1.92 1.92 0 0 1 7.25 11.90 L7.25 4.09 A1.92 1.92 0 0 1 9.10 2.25 Z" fill="currentColor"/><path d="M1.75 4.92 L1.75 11.08 M4.25 3.48 L4.25 12.51"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Gallery horizontal end (Interface). Outline and Solid, drawn at 20 px and fitted to 16. */
export function GalleryHorizontalEndIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
