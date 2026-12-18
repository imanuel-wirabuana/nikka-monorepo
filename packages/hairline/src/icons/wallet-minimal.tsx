// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M16.10 3 L4.16 3 A2.16 2.16 0 0 0 2 4.84 L2 15.42 A2.44 2.44 0 0 0 4.44 18 L15.83 18 A2.16 2.16 0 0 0 18 15.71 L18 8.28 A2.16 2.16 0 0 0 15.83 6 L4.98 6"/><circle cx="14.47" cy="12" r="1.13" fill="currentColor" stroke="none"/>';
const s20 = '<path d="M2 8.28 L2 4.84 A2.16 2.16 0 0 1 4.16 3 L16.10 3"/><mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20" stroke="none"><rect width="20" height="20" fill="#fff"/><circle cx="14.47" cy="12" r="1.24" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M4.16 6 L15.83 6 A2.16 2.16 0 0 1 18 8.28 L18 15.71 A2.16 2.16 0 0 1 15.83 18 L4.16 18 A2.16 2.16 0 0 1 2 15.71 L2 8.28 A2.16 2.16 0 0 1 4.16 6 Z" fill="currentColor"/></g>';
const o16 = '<path d="M13.20 2.25 L3.51 2.25 A1.73 1.73 0 0 0 1.75 3.78 L1.75 12.21 A1.95 1.95 0 0 0 3.73 14.25 L12.98 14.25 A1.73 1.73 0 0 0 14.75 12.44 L14.75 6.56 A1.73 1.73 0 0 0 12.98 4.75 L4.17 4.75"/><circle cx="11.88" cy="9.5" r="1" fill="currentColor" stroke="none"/>';
const s16 = '<path d="M1.75 6.56 L1.75 3.78 A1.73 1.73 0 0 1 3.51 2.25 L13.20 2.25"/><mask id="__ID__0" maskUnits="userSpaceOnUse" x="0" y="0" width="16" height="16" stroke="none"><rect width="16" height="16" fill="#fff"/><circle cx="11.88" cy="9.5" r="1" fill="#000"/></mask><g mask="url(#__ID__0)"><path d="M3.51 4.75 L12.98 4.75 A1.73 1.73 0 0 1 14.75 6.56 L14.75 12.44 A1.73 1.73 0 0 1 12.98 14.25 L3.51 14.25 A1.73 1.73 0 0 1 1.75 12.44 L1.75 6.56 A1.73 1.73 0 0 1 3.51 4.75 Z" fill="currentColor"/></g>';
const data = { o20, s20: s20, o16, s16: s16 };

/** Wallet minimal (Commerce). Outline and Solid, drawn at 20 px and fitted to 16. */
export function WalletMinimalIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
