// Three more floors: the star of Moonspire, the court of Highrest and the threshing floor of Ochre Mill. Each
// paints one quarter and answers [colour, relief], as the dais in plaza.js does.
import { size, right, mason, flags, courses } from './mason.js';

const { sin, cos, sqrt, abs, PI } = Math;
export const starReach = 5.24,
  courtReach = 9.6,
  yardReach = 9.4;

// A rose of sixteen facets on a field of midnight stone, with the moon's phases round the rim.
export function star() {
  const { rand, m, spot, c, relief, bed, lay, gold, metal, line, inlay, moss } = mason(9127, starReach);
  bed((sheet) => sheet.rect(0, 0, size, size));
  flags(rand, 0, 4.1, 0.6).forEach((cell) => lay(cell, 26, [236, 262], [34, 52]));
  courses(rand, [4.1, 4.74, 5.3], 0.72).forEach((cell) => lay(cell, 0, [248, 284], [10, 22]));
  const tip = (r, a) => [cos(a) * r, sin(a) * r];
  const facets = [];
  for (const [a, r, sides] of [[right / 2, 2.75, [-1, 1]], [0, 3.92, [1]], [right, 3.92, [-1]]])
    for (const s of sides) facets.push({ s, cell: [[0, 0], tip(r, a), tip(1.22, a + (s * right) / 4)] });
  for (const { s, cell } of facets) {
    bed((sheet) => cell.forEach(([x, z]) => sheet.lineTo(x * m, z * m)));
    lay(cell, s > 0 ? -12 : 22, s > 0 ? [38, 46] : [262, 274], s > 0 ? [20, 28] : [34, 42]);
  }
  metal(['#98a6d4', '#eef2ff', '#bcc7ea'], 6);
  for (const { cell } of facets) line(
    4, () => [...cell, cell[0]].forEach(([x, z]) => gold.lineTo(x * m, z * m))
  );
  for (
    const [r, w] of [[1.5, 2.4], [4.03, 6], [4.17, 2.4], [4.67, 2.4], [4.8, 6]]
  ) line(w, () => gold.arc(0, 0, r * m, 0, right));
  // From the new moon in the west to the full one in the north.
  const moons = 7;
  for (let k = 0; k < moons; k++) {
    const [x, y] = spot(4.42, ((k + 0.5) / moons) * right),
      r = 0.155 * m,
      phase = 1 - (2 * k) / (moons - 1);
    gold.save();
    gold.translate(x, y);
    gold.rotate(((k + 0.5) / moons) * right);
    gold.lineWidth = 2;
    gold.beginPath();
    gold.arc(0, 0, r, 0, 7);
    gold.stroke();
    gold.beginPath();
    gold.arc(0, 0, r, -right, right);
    gold.ellipse(0, 0, abs(phase) * r, r, 0, right, -right, phase > 0);
    gold.fill();
    gold.restore();
  }
  // Loose stars between the points.
  for (let k = 0; k < 90; k++) {
    const r = 1.6 + 2.2 * sqrt(rand()),
      a = rand() * right,
      near = Math.min(abs(a - right / 2) * (r < 2.8 ? 1 : 9), a, right - a) * r;
    if (near < 0.42) continue;
    const [x, y] = spot(r, a),
      s = (0.03 + 0.1 * rand() ** 3) * m;
    gold.beginPath();
    for (let i = 0; i < 8; i++) gold.lineTo(
      x + sin((i * PI) / 4) * s * (i % 2 ? 0.28 : 1), y + cos((i * PI) / 4) * s * (i % 2 ? 0.28 : 1)
    );
    gold.fill();
  }
  inlay(5, 340);
  moss(5.2, 1500);
  return [c.canvas, relief.canvas];
}

// Great squared slabs inside a border of interlacing bands, 19 metres by 15.
export function court() {
  const { rand, m, c, relief, bed, lay, gold, metal, line, inlay, moss } = mason(3313, courtReach);
  const slabs = (x0, x1, z0, z1, wide, deep, dark, hue, grey) => {
    const rows = Math.max(1, Math.round((z1 - z0) / deep));
    for (let j = 0; j < rows; j++) {
      const a = z0 + ((z1 - z0) * j) / rows,
        b = z0 + ((z1 - z0) * (j + 1)) / rows;
      let x = x0;
      for (let first = true; x < x1 - 0.01; first = false) {
        // The first stone of every other row lies across the mirror line.
        let w = wide * (0.75 + 0.5 * rand()) * (first && j % 2 ? 0.5 : 1);
        if (x + w > x1 - wide * 0.45) w = x1 - x;
        const e = 0.022,
          skew = () => (rand() - 0.5) * 0.03;
        const left = x > 0.01 ? x + e : x,
          low = a > 0.01 ? a + e : a;
        lay(
          [
            [left, low + skew()], [x + w / 2, low], [x + w - e, low + skew()], [x + w - e, b - e],
            [x + w / 2, b - e + skew()], [left, b - e],
          ],
          dark, hue, grey
        );
        x += w;
      }
    }
  };
  bed((sheet) => sheet.rect(0, 0, 9.5 * m, 7.5 * m));
  slabs(0, 7.7, 0, 5.7, 1.5, 0.96, 0, [204, 226], [7, 17]);
  slabs(0, 9.5, 5.7, 7.5, 1.9, 1.8, 22, [208, 222], [12, 20]);
  slabs(7.7, 9.5, 0, 5.7, 1.8, 1.9, 22, [208, 222], [12, 20]);
  metal(['#6f93b8', '#c4e4f8', '#8db4d4'], 13);
  // The middle of the border, once round its corner, with a point for every step along it.
  const spine = (s) => {
    const x1 = 8.6 - 1.1,
      z1 = 6.6 - 1.1,
      bend = right * 1.1;
    if (s < x1) return [s, 6.6, 0, 1];
    if (s < x1 + bend) {
      const a = (s - x1) / 1.1;
      return [x1 + 1.1 * sin(a), z1 + 1.1 * cos(a), sin(a), cos(a)];
    }
    return [8.6, z1 - (s - x1 - bend), 1, 0];
  };
  const whole = 7.5 + right * 1.1 + 5.5,
    waves = 17,
    step = whole / waves;
  const strand = (k, sign) => {
    const path = new Path2D();
    for (let i = 0; i <= 14; i++) {
      const s = Math.min(whole, Math.max(0, (k - 0.5 + i / 14) * step)),
        [x, z, nx, nz] = spine(s),
        off = 0.36 * sign * sin((s / step) * PI);
      path.lineTo((x + nx * off) * m, (z + nz * off) * m);
    }
    return path;
  };
  for (let k = 0; k <= waves; k++)
    for (const sign of k % 2 ? [1, -1] : [-1, 1]) {
      // Whoever comes second passes over the first.
      const path = strand(k, sign);
      gold.save();
      gold.globalCompositeOperation = 'destination-out';
      gold.lineWidth = 21;
      gold.lineCap = 'butt';
      gold.stroke(path);
      gold.restore();
      gold.lineWidth = 11;
      gold.stroke(path);
    }
  for (const [d, w] of [[0.62, 6], [-0.62, 6], [0.74, 2]])
    line(w, () => {
      for (let s = 0; s <= whole; s += 0.1) {
        const [x, z, nx, nz] = spine(s);
        gold.lineTo((x + nx * d) * m, (z + nz * d) * m);
      }
    });
  // A shield knot in each corner of the inner floor: three hooked arms in a ring.
  const cx = 5.9,
    cz = 4;
  for (const [r, w] of [[1.12, 6], [1, 2.4]]) line(w, () => gold.arc(cx * m, cz * m, r * m, 0, 7));
  for (let k = 0; k < 3; k++)
    line(9, () => {
      for (let i = 0; i <= 26; i++) {
        const t = i / 26,
          a = (k * 2 * PI) / 3 + t * 4.4,
          r = 0.08 + 0.78 * sin(t * PI * 0.62);
        gold.lineTo((cx + r * cos(a)) * m, (cz + r * sin(a)) * m);
      }
    });
  for (const r of [1.55, 1.72, 2.5, 2.62]) line(r % 1 > 0.6 ? 2.4 : 5, () => gold.arc(0, 0, r * m, 0, right));
  inlay(12, 800);
  moss(11, 5200);
  // Snow has softened the outer edge.
  c.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < 150; k++) {
    const long = rand() * 17;
    const [x, z] = long < 9.5 ? [long, 7.5 - rand() ** 3 * 0.4] : [9.5 - rand() ** 3 * 0.4, long - 9.5];
    c.globalAlpha = 0.3 + 0.6 * rand();
    c.beginPath();
    c.ellipse(x * m, z * m, (8 + rand() * 22) * 1.3, 8 + rand() * 18, rand() * 3, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  return [c.canvas, relief.canvas];
}

// Round field stones, swept clean in the middle where the flails fall, and straw over everything else.
export function yard() {
  const { rand, m, spot, c, relief, joints, bed, lay, gold, metal, line, inlay } = mason(6247, yardReach);
  const edge = 5.6;
  bed((sheet) => {
    sheet.moveTo(0, 0);
    sheet.arc(0, 0, edge * m, 0, right);
  });
  courses(rand, [0.9, 1.34, 1.78, 2.24], 0.5).forEach((cell) => lay(cell, 0, [22, 38], [16, 30]));
  courses(rand, [2.24, 3.36], 0.95).forEach((cell) => lay(cell, 16, [18, 30], [20, 34]));
  courses(rand, [3.36, 3.86, 4.34, 4.84, 5.3, 5.8], 0.56).forEach((cell) => lay(cell, 4, [22, 42], [14, 30]));
  metal(['#a8742a', '#eec267', '#c98e36'], 6);
  for (
    const [r, w] of [[2.32, 6], [2.44, 2], [3.16, 2], [3.28, 6]]
  ) line(w, () => gold.arc(0, 0, r * m, 0, right));
  // Ears of wheat lean after one another round the ring.
  for (let k = 0; k < 7; k++) {
    const a = ((k + 0.5) / 7) * right;
    line(4, () => {
      gold.moveTo(...spot(2.56, a - 0.1));
      gold.quadraticCurveTo(...spot(2.72, a), ...spot(3.06, a + 0.07));
    });
    for (let j = 0; j < 7; j++) {
      const t = j / 6;
      for (const s of [-1, 1]) {
        const [x, y] = spot(2.68 + 0.36 * t, a - 0.03 + 0.1 * t);
        gold.save();
        gold.translate(x, y);
        gold.rotate(a + s * 0.62);
        gold.beginPath();
        gold.ellipse(0.055 * m, 0, 0.065 * m, 0.024 * m, 0, 0, 7);
        gold.fill();
        gold.restore();
      }
    }
  }
  inlay(4, 420);
  // The rim crumbles into the yard.
  c.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < 110; k++) {
    const [x, y] = spot(edge + 0.1 - rand() ** 2 * 0.9, rand() * right);
    c.globalAlpha = 0.35 + 0.6 * rand();
    c.beginPath();
    c.ellipse(x, y, 8 + rand() * 26, 7 + rand() * 18, rand() * 3, 0, 7);
    c.fill();
  }
  c.globalCompositeOperation = 'source-over';
  // Straw lies in drifts and thins out towards the houses.
  relief.globalCompositeOperation = 'source-over';
  for (let k = 0; k < 5200; k++) {
    const r = 0.9 + 8.4 * rand() ** 0.8,
      a = rand() * right,
      [x, y] = spot(r, a),
      drift = 0.5 + 0.5 * sin(x * 0.013 + 1.7 * sin(y * 0.017)) * cos(y * 0.012 + 0.6);
    if (rand() > drift * (r < 5 ? 0.42 : 1) * (1 - (r / 9.4) ** 4)) continue;
    const long = (0.08 + 0.2 * rand()) * m,
      turn = rand() * PI;
    c.globalAlpha = 0.45 + 0.5 * rand();
    c.strokeStyle = `hsl(${36 + rand() * 12},${52 + rand() * 22}%,${42 + rand() * 30}%)`;
    c.lineWidth = 1.4 + rand() * 1.8;
    c.beginPath();
    c.moveTo(x - (cos(turn) * long) / 2, y - (sin(turn) * long) / 2);
    c.quadraticCurveTo(
      x + (rand() - 0.5) * long * 0.3, y + (rand() - 0.5) * long * 0.3, x + (cos(turn) * long) / 2,
      y + (sin(turn) * long) / 2
    );
    c.stroke();
  }
  c.globalAlpha = 1;
  joints.length = 0;
  return [c.canvas, relief.canvas];
}
