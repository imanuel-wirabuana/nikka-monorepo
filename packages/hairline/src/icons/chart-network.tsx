// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M2 2.04 L2 16.29 A1.71 1.71 0 0 0 3.71 18 L17.96 18"/><path d="M11.17 6.48 L13.05 8.99 M12.37 11.33 L9.29 12.41 M17.67 2.89 L11.91 4.37"/><circle cx="9.98" cy="4.89" r="1.99"/><circle cx="14.25" cy="10.59" r="1.99"/><circle cx="7.41" cy="13.15" r="1.99"/>';
const s20 = '<path d="M2 2.04 L2 16.29 A1.71 1.71 0 0 0 3.71 18 L17.96 18"/><path d="M11.17 6.48 L13.05 8.99 M12.37 11.33 L9.29 12.41 M17.67 2.89 L11.91 4.37"/><circle cx="9.98" cy="4.89" r="1.99" fill="currentColor"/><circle cx="14.25" cy="10.59" r="1.99" fill="currentColor"/><circle cx="7.41" cy="13.15" r="1.99" fill="currentColor"/>';
const o16 = '<path d="M1.75 1.48 L1.75 12.88 A1.36 1.36 0 0 0 3.11 14.25 L14.51 14.25"/><path d="M9.09 5.03 L10.59 7.04 M10.04 8.91 L7.58 9.78 M14.29 2.16 L9.68 3.35"/><circle cx="8.13" cy="3.76" r="1.59"/><circle cx="11.55" cy="8.32" r="1.59"/><circle cx="6.08" cy="10.37" r="1.59"/>';
const s16 = '<path d="M1.75 1.48 L1.75 12.88 A1.36 1.36 0 0 0 3.11 14.25 L14.51 14.25"/><path d="M9.09 5.03 L10.59 7.04 M10.04 8.91 L7.58 9.78 M14.29 2.16 L9.68 3.35"/><circle cx="8.13" cy="3.76" r="1.59" fill="currentColor"/><circle cx="11.55" cy="8.32" r="1.59" fill="currentColor"/><circle cx="6.08" cy="10.37" r="1.59" fill="currentColor"/>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Chart network (Data). Outline and Solid, drawn at 20 px and fitted to 16. */
export function ChartNetworkIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
