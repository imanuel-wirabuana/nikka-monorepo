// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M4 6.99 L4 18.11 M13 2.15 L10.63 4.39 C10.28 4.73 10.28 5.27 10.63 5.60 L13 7.85 M10.37 5 L13.6 5 A2.28 2.28 0 0 1 16 7.28 L16 13.26"/><circle cx="4" cy="4.71" r="2.28"/><circle cx="16" cy="15.54" r="2.28"/>';
const s20 = '<path d="M4 6.99 L4 18.11 M13 2.15 L10.63 4.39 C10.28 4.73 10.28 5.27 10.63 5.60 L13 7.85 M10.37 5 L13.6 5 A2.28 2.28 0 0 1 16 7.28 L16 13.26"/><circle cx="4" cy="4.71" r="2.28" fill="currentColor"/><circle cx="16" cy="15.54" r="2.28" fill="currentColor"/>';
const o16 = '<path d="M3.25 5.34 L3.25 14.23 M10.37 1.47 L8.50 3.26 C8.22 3.53 8.22 3.96 8.50 4.23 L10.37 6.03 M8.29 3.75 L10.85 3.75 A1.82 1.82 0 0 1 12.75 5.57 L12.75 10.36"/><circle cx="3.25" cy="3.52" r="1.82"/><circle cx="12.75" cy="12.18" r="1.82"/>';
const s16 = '<path d="M3.25 5.34 L3.25 14.23 M10.37 1.47 L8.50 3.26 C8.22 3.53 8.22 3.96 8.50 4.23 L10.37 6.03 M8.29 3.75 L10.85 3.75 A1.82 1.82 0 0 1 12.75 5.57 L12.75 10.36"/><circle cx="3.25" cy="3.52" r="1.82" fill="currentColor"/><circle cx="12.75" cy="12.18" r="1.82" fill="currentColor"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Git pull request arrow (Development). Outline and Solid, drawn at 20 px and fitted to 16. */
export function GitPullRequestArrowIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
