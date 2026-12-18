// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<circle cx="10" cy="10" r="3.33"/><path d="M16.12 10 L17.35 10 M14.33 14.33 L15.19 15.19 M10 16.12 L10 17.35 M5.66 14.33 L4.80 15.19 M3.87 10 L2.65 10 M5.66 5.66 L4.80 4.80 M10 3.87 L10 2.65 M14.33 5.66 L15.19 4.80"/>';
const s20 = '<circle cx="10" cy="10" r="3.33" fill="currentColor"/><path d="M16.12 10 L17.35 10 M14.33 14.33 L15.19 15.19 M10 16.12 L10 17.35 M5.66 14.33 L4.80 15.19 M3.87 10 L2.65 10 M5.66 5.66 L4.80 4.80 M10 3.87 L10 2.65 M14.33 5.66 L15.19 4.80"/>';
const o16 = '<circle cx="8.25" cy="8.25" r="2.66"/><path d="M13.15 8.25 L14.13 8.25 M11.71 11.71 L12.40 12.40 M8.25 13.15 L8.25 14.13 M4.78 11.71 L4.09 12.40 M3.35 8.25 L2.37 8.25 M4.78 4.78 L4.09 4.09 M8.25 3.35 L8.25 2.37 M11.71 4.78 L12.40 4.09"/>';
const s16 = '<circle cx="8.25" cy="8.25" r="2.66" fill="currentColor"/><path d="M13.15 8.25 L14.13 8.25 M11.71 11.71 L12.40 12.40 M8.25 13.15 L8.25 14.13 M4.78 11.71 L4.09 12.40 M3.35 8.25 L2.37 8.25 M4.78 4.78 L4.09 4.09 M8.25 3.35 L8.25 2.37 M11.71 4.78 L12.40 4.09"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Sun medium (Nature). Outline and Solid, drawn at 20 px and fitted to 16. */
export function SunMediumIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
