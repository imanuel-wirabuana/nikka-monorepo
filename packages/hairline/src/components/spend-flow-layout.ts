// Hairline UI · spend-flow · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

export type SpendLink = { source: string; target: string; amount: number };
export type SpendFocus = { side: "source" | "target"; label: string };

export function layoutSpend(links: SpendLink[], selection: SpendFocus | null) {
  const rows = new Map<string, SpendLink>();
  for (const link of links) {
    if (!Number.isFinite(link.amount) || link.amount <= 0) continue;
    const key = JSON.stringify([link.source, link.target]);
    const prior = rows.get(key);
    if (prior) prior.amount += link.amount;
    else rows.set(key, { ...link });
  }
  const routes = [...rows.values()];
  const total = routes.reduce((sum, row) => sum + row.amount, 0);
  const focus = selection && routes.some(row => row[selection.side] === selection.label) ? selection : null;
  const matches = (row: SpendLink) => !focus || row[focus.side] === focus.label;
  const visible = routes.filter(matches);
  const amount = visible.reduce((sum, row) => sum + row.amount, 0);

  function column(side: SpendFocus["side"]) {
    const labels = [...new Set(routes.map(row => row[side]))];
    return labels.map((label, index) => {
      const group = routes.filter(row => row[side] === label);
      const sum = group.reduce((n, row) => n + row.amount, 0);
      const shown = group.reduce((n, row) => n + (matches(row) ? row.amount : 0), 0);
      return { side, label, index, sum, shown, y: 0, cursor: 0 };
    });
  }
  const left = column("source");
  const right = column("target");
  // Reserve a label and a gap even for a tiny node. Both ends use the same pixels per dollar.
  const height = Math.max(244, Math.max(left.length, right.length) * 64);
  let scale = total ? height * 0.74 / total : 0;
  for (const nodes of [left, right]) {
    const sorted = nodes.map(n => n.sum).sort((a, b) => b - a);
    let sum = 0;
    sorted.forEach((amount, i) => {
      sum += amount;
      scale = Math.min(scale, (height - 10 * nodes.length - 46 * (nodes.length - i - 1)) / sum);
    });
  }
  function place(nodes: typeof left) {
    const sizes = nodes.map(node => Math.max(46, node.sum * scale));
    const extra = (height - sizes.reduce((s, n) => s + n, 0)) / nodes.length;
    let top = 0;
    for (const node of nodes) {
      const size = sizes[node.index] + extra;
      node.y = top + size / 2;
      node.cursor = node.y - node.shown * scale / 2;
      top += size;
    }
  }
  place(left);
  place(right);

  const paths = [];
  for (const a of left) {
    for (const b of right) {
      const key = JSON.stringify([a.label, b.label]);
      const row = rows.get(key);
      if (!row) continue;
      const active = matches(row);
      const width = active ? row.amount * scale : 0;
      const curve = (offset: number) => {
        const y = a.cursor + offset, z = b.cursor + offset;
        return `M0 ${y} C46 ${y} 54 ${z} 100 ${z}`;
      };
      const band = curve(0) + ` V${b.cursor + width} C54 ${b.cursor + width} 46 ${a.cursor + width} 0 ${a.cursor + width} Z`;
      const count = Math.max(1, Math.round(row.amount * scale / 3));
      const fibres = Array.from({ length: count }, (_, i) => curve(width * (i + 0.5) / count)).join(" ");
      paths.push({ key, row, active, band, fibres, centre: curve(width / 2), index: a.index });
      a.cursor += width;
      b.cursor += width;
    }
  }
  return { left, right, paths, height, total, focus, amount, scale, routes };
}
