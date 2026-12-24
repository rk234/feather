import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { version } from "react";

const themes = {
  "": { ink: "#33445C", muted: "#5b6878", grid: "#d5dbe2", react: "#8a96a5" },
  "-dark": { ink: "#ffffff", muted: "#a5adb8", grid: "#30363d", react: "#6e7884" },
};

const text = (x, y, content, attrs = "") => `<text x="${x}" y="${y}" ${attrs}>${content}</text>`;

const openSvg = (height, label, ink) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${label}" font-family="system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif" font-size="13" fill="${ink}">`;

const format = (v) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2));

const width = 760;
const left = 214; // where the bars start
const unit = 330; // width of React's time
const top = 92;
const rowHeight = 27;

function draw(rows, { ink, muted, grid }) {
  const bottom = top + rows.length * rowHeight;
  const height = bottom + 56;
  // Keep the ms columns clear of very slow results.
  const scale = unit / Math.max(1, Math.max(...rows.map((r) => r.ratio)) / 1.18);
  const small = `font-size="12" fill="${muted}"`;
  const label = rows.map((r) => `${r.name} ${r.ratio.toFixed(2)}x`).join(", ");

  const lines = [
    openSvg(height, `Feather's time relative to React: ${label}`, ink),
    text(0, 18, "Feather vs. React", 'font-size="16" font-weight="600"'),
    text(0, 39, "Time, less is better", `fill="${muted}"`),
    `<path d="M${left} ${top - 6}V${bottom}M${left + scale / 2} ${top - 6}V${bottom}" stroke="${grid}"/>`,
    text(left, top - 13, "0", `text-anchor="middle" ${small}`),
    text(left + scale / 2, top - 13, "0.5×", `text-anchor="middle" ${small}`),
    text(
      left + scale,
      top - 13,
      "React = 1×",
      'text-anchor="middle" font-size="12" font-weight="600"',
    ),
    text(670, top - 13, "Feather", `text-anchor="end" ${small}`),
    text(width - 2, top - 13, "React", `text-anchor="end" ${small}`),
  ];
  rows.forEach((r, i) => {
    const y = top + (i + 0.5) * rowHeight;
    const end = (left + r.ratio * scale - 4).toFixed(1);
    const number = 'text-anchor="end" style="font-variant-numeric:tabular-nums"';
    lines.push(
      text(left - 12, y + 4.5, r.name, 'text-anchor="end"'),
      `<path fill="#0A9BD8" d="M${left} ${y - 7}H${end}a4 4 0 0 1 4 4v6a4 4 0 0 1 -4 4H${left}z"/>`,
      text(670, y + 4.5, `${format(r.feather)} ms`, number),
      text(width - 2, y + 4.5, `${format(r.react)} ms`, `${number} fill="${muted}"`),
    );
  });
  const cpu = os
    .cpus()[0]
    .model.replace(/ w\/.*| @.*|\((R|TM)\)/g, "")
    .replaceAll("&", "&amp;");
  lines.push(
    `<path d="M${left + scale} ${top - 6}V${bottom}" stroke="${ink}" stroke-width="1.5"/>`,
    text(
      0,
      bottom + 28,
      `Median time including layout, not paint. React ${version} with memoized, keyed rows.`,
      small,
    ),
    text(
      0,
      bottom + 45,
      `Headless Chromium on ${cpu}. Gaps under about 10% are roughly even.`,
      small,
    ),
    "</svg>",
  );
  return lines.join("\n") + "\n";
}

function drawSize(bytes, { ink, muted, grid, react }) {
  const kb = (n) => `${(bytes[n] / 1000).toFixed(1)} kB`;
  const top = 58;
  const bottom = top + 2 * rowHeight;
  const bar = (n, name, color, i) => {
    const y = top + (i + 0.5) * rowHeight;
    const length = (bytes[n] / Math.max(bytes.feather, bytes.react)) * 470;
    const end = (left + length - 4).toFixed(1);
    return [
      text(left - 12, y + 4.5, name, 'text-anchor="end"'),
      `<path fill="${color}" d="M${left} ${y - 7}H${end}a4 4 0 0 1 4 4v6a4 4 0 0 1 -4 4H${left}z"/>`,
      text((left + length + 10).toFixed(1), y + 4.5, kb(n)),
    ];
  };
  return (
    [
      openSvg(bottom + 10, `Bundle size: Feather ${kb("feather")}, React ${kb("react")}`, ink),
      text(0, 18, "Bundle size", 'font-size="16" font-weight="600"'),
      text(0, 39, "Minified and gzipped, less is better", `fill="${muted}"`),
      `<path d="M${left} ${top - 4}V${bottom + 4}" stroke="${grid}"/>`,
      ...bar("feather", "Feather", "#0A9BD8", 0),
      ...bar("react", "React + React DOM", react, 1),
      "</svg>",
    ].join("\n") + "\n"
  );
}

export function writeCharts(rows, dir) {
  for (const [suffix, theme] of Object.entries(themes)) {
    fs.writeFileSync(path.join(dir, `bench${suffix}.svg`), draw(rows, theme));
  }
}

export function writeSizeCharts(bytes, dir) {
  for (const [suffix, theme] of Object.entries(themes)) {
    fs.writeFileSync(path.join(dir, `bench-size${suffix}.svg`), drawSize(bytes, theme));
  }
}

// Replaces the results table in the README, so it always matches the chart.
export function writeTable(rows, readme) {
  const cells = [
    ["Operation", "Feather", "React", "Feather / React"],
    ...rows.map((r) => [
      r.name,
      `${format(r.feather)} ms`,
      `${format(r.react)} ms`,
      `${r.ratio.toFixed(2)}×`,
    ]),
  ];
  const widths = cells[0].map((_, i) => Math.max(...cells.map((row) => row[i].length)));
  const lines = cells.map(
    (row) =>
      `| ${row.map((c, i) => (i ? c.padStart(widths[i]) : c.padEnd(widths[i]))).join(" | ")} |`,
  );
  const rule = widths.map((w, i) => (i ? "-".repeat(w - 1) + ":" : "-".repeat(w)));
  lines.splice(1, 0, `| ${rule.join(" | ")} |`);

  const current = fs.readFileSync(readme, "utf8");
  const table = /^\| Operation .*\n(?:\|.*\n)+/m;
  if (!table.test(current)) throw new Error("No results table found in the README");
  fs.writeFileSync(
    readme,
    current.replace(table, () => lines.join("\n") + "\n"),
  );
}
