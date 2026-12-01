/**
 * Squarified treemap (Bruls, Huizing, van Wijk 2000) for the Grössen-Karte in the overview:
 * area proportional to the value, rectangles as square as possible, biggest first (top left).
 */
export interface TreeItem {
  id: string;
  value: number;
}

export interface TreeRect extends TreeItem {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Worst aspect ratio of a row of areas laid along a side of length `side`. */
function worst(areas: readonly number[], side: number): number {
  const sum = areas.reduce((a, b) => a + b, 0);
  const max = Math.max(...areas);
  const min = Math.min(...areas);
  const s2 = side * side;
  return Math.max((s2 * max) / (sum * sum), (sum * sum) / (s2 * min));
}

export function squarify(items: readonly TreeItem[], width: number, height: number): TreeRect[] {
  const list = items.filter((i) => i.value > 0 && Number.isFinite(i.value));
  list.sort((a, b) => b.value - a.value);
  const total = list.reduce((a, b) => a + b.value, 0);
  if (total <= 0 || width <= 0 || height <= 0) return [];
  const scale = (width * height) / total;
  const out: TreeRect[] = [];
  let x = 0;
  let y = 0;
  let w = width;
  let h = height;

  const layRow = (row: TreeItem[]): void => {
    const areas = row.map((r) => r.value * scale);
    const sum = areas.reduce((a, b) => a + b, 0);
    if (w >= h) {
      // Column on the left, items top to bottom.
      const cw = sum / h;
      let cy = y;
      row.forEach((r, i) => {
        const ih = areas[i]! / cw;
        out.push({ ...r, x, y: cy, w: cw, h: ih });
        cy += ih;
      });
      x += cw;
      w -= cw;
    } else {
      // Row on top, items left to right.
      const rh = sum / w;
      let cx = x;
      row.forEach((r, i) => {
        const iw = areas[i]! / rh;
        out.push({ ...r, x: cx, y, w: iw, h: rh });
        cx += iw;
      });
      y += rh;
      h -= rh;
    }
  };

  let row: TreeItem[] = [];
  for (const item of list) {
    const side = Math.min(w, h);
    const areas = row.map((r) => r.value * scale);
    const next = [...areas, item.value * scale];
    if (row.length === 0 || worst(next, side) <= worst(areas, side)) {
      row.push(item);
    } else {
      layRow(row);
      row = [item];
    }
  }
  if (row.length > 0) layRow(row);
  return out;
}
