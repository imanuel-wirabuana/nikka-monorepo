// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M1.84 14.08 L14.08 1.84 M5.92 18.16 L18.16 5.92 M1.84 12.04 L7.96 18.16 M4.39 9.49 L10.51 15.61 M6.94 6.94 L13.06 13.06 M9.49 4.39 L15.61 10.51 M12.04 1.84 L18.16 7.96"/>';
const o16 = '<path d="M1.47 11.26 L11.26 1.47 M4.73 14.52 L14.52 4.73 M1.47 9.63 L6.36 14.52 M3.51 7.59 L8.40 12.48 M5.55 5.55 L10.44 10.44 M7.59 3.51 L12.48 8.40 M9.63 1.47 L14.52 6.36"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Train track (Navigation). Outline and Solid, drawn at 20 px and fitted to 16. */
export function TrainTrackIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
