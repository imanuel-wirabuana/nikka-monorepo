// Hairline Icons · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/icons

import { HairlineIcon, type IconProps } from './icon-base';

const o20 = '<path d="M2 4.85 A2.85 2.85 0 0 1 5.12 2 M14.87 2 A2.85 2.85 0 0 1 18 4.85 M18 15.14 A2.85 2.85 0 0 1 14.87 18 M5.12 18 A2.85 2.85 0 0 1 2 15.14 M9.25 2 L10.75 2 M9.25 18 L10.75 18 M2 9.14 L2 10.85 M18 9.14 L18 10.85"/><path d="M7 6 L7 11.71 M10 6 L10 9.42 M13 6 L13 14"/>';
const o16 = '<path d="M1.75 3.98 A2.28 2.28 0 0 1 3.93 1.75 M12.06 1.75 A2.28 2.28 0 0 1 14.25 3.98 M14.25 12.01 A2.28 2.28 0 0 1 12.06 14.25 M3.93 14.25 A2.28 2.28 0 0 1 1.75 12.01 M7.5 1.75 L8.87 1.75 M7.5 14.25 L8.87 14.25 M1.75 7.33 L1.75 8.67 M14.25 7.33 L14.25 8.67"/><path d="M5.25 4.87 L5.25 9.33 M8.25 4.87 L8.25 7.55 M10.75 4.87 L10.75 11.12"/>';
const data = { o20, s20: o20, o16, s16: o16 };

/** Square dashed kanban (Interface). Outline and Solid, drawn at 20 px and fitted to 16. */
export function SquareDashedKanbanIcon(props: IconProps) {
  return <HairlineIcon {...props} data={data} />;
}
