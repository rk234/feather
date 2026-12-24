// Usage: pnpm bench [rounds] [--chart]
// Times feather (from ../src) against React in headless Chromium.
// --chart also regenerates assets/bench*.svg and the results table in the README.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";
import { writeCharts, writeSizeCharts, writeTable } from "./chart.mjs";

const dir = import.meta.dirname;
const src = path.join(dir, "../src");
const args = process.argv.slice(2);
const rounds = Number(args.find((a) => /^[1-9]\d*$/.test(a)) ?? 3);
const names = ["feather", "react"];

function findBrowser() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = path.join(os.homedir(), ".cache/ms-playwright");
  const shells = fs.existsSync(cache)
    ? fs
        .readdirSync(cache)
        .filter((d) => d.startsWith("chromium_headless_shell-"))
        .sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]))
        .map((d) => path.join(cache, d, "chrome-headless-shell-linux64/chrome-headless-shell"))
    : [];
  const onPath = (process.env.PATH ?? "")
    .split(path.delimiter)
    .flatMap((d) =>
      ["chromium", "chromium-browser", "google-chrome"].map((bin) => path.join(d, bin)),
    );
  const found = [...shells, ...onPath].find((f) => fs.existsSync(f));
  if (!found) throw new Error("No Chromium found. Set CHROME_PATH to a Chrome or Chromium binary.");
  return found;
}

async function bundle(input) {
  const result = await build({
    ...input,
    bundle: true,
    minify: true,
    write: false,
    format: "esm",
    target: "es2022",
    jsx: "automatic",
    tsconfigRaw: { compilerOptions: { jsxImportSource: "feather" } },
    define: { "process.env.NODE_ENV": '"production"' },
    alias: {
      feather: path.join(src, "index.ts"),
      "feather/jsx-runtime": path.join(src, "jsx-runtime.ts"),
    },
  });
  return result.outputFiles[0].text;
}

// Typical imports, to compare library size without the benchmark code.
const libs = {
  feather: `import { render, state, For, If, effect } from "feather";
    import { jsx } from "feather/jsx-runtime";
    globalThis.x = [render, state, For, If, effect, jsx];`,
  react: `import { useState, useEffect, memo } from "react";
    import { createRoot } from "react-dom/client";
    import { jsx } from "react/jsx-runtime";
    globalThis.x = [useState, useEffect, memo, createRoot, jsx];`,
};

const browser = findBrowser();
const js = {};
const size = {};
for (const n of names) {
  js[n] = await bundle({ entryPoints: [path.join(dir, `${n}.tsx`)] });
  const lib = await bundle({ stdin: { contents: libs[n], resolveDir: dir } });
  size[n] = gzipSync(lib).length;
}

// Cross-origin isolation gives performance.now() its finest resolution.
const headers = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};
let onResult;
const server = http.createServer((req, res) => {
  const name = req.url.slice(1);
  if (req.method === "POST") {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      res.end();
      onResult(JSON.parse(body));
    });
  } else if (name.endsWith(".js") && js[name.slice(0, -3)]) {
    res.writeHead(200, { ...headers, "content-type": "text/javascript" });
    res.end(js[name.slice(0, -3)]);
  } else if (js[name]) {
    res.writeHead(200, { ...headers, "content-type": "text/html" });
    res.end(
      `<!doctype html><meta charset="utf8"><div id="app"></div><script type="module" src="/${name}.js"></script>`,
    );
  } else {
    res.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

// The page posts its own results: a devtools connection would skew the timings.
async function runPage(name) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "feather-bench-"));
  const child = spawn(
    browser,
    [
      "--headless",
      "--no-first-run",
      "--remote-debugging-port=0", // keeps headless shell open
      `--user-data-dir=${profile}`,
      "--js-flags=--expose-gc",
      "--enable-precise-memory-info",
      `http://127.0.0.1:${server.address().port}/${name}`,
    ],
    { stdio: "ignore" },
  );
  const exited = new Promise((resolve) => child.on("close", resolve));
  let timer;
  try {
    const result = await new Promise((resolve, reject) => {
      onResult = resolve;
      child.on("error", reject);
      child.on("exit", (code) => reject(new Error(`Browser exited early (${code})`)));
      timer = setTimeout(() => reject(new Error(`${name} timed out`)), 120_000);
    });
    if (result.error) throw new Error(`${name}: ${result.error}`);
    return result;
  } finally {
    clearTimeout(timer);
    child.kill();
    await exited;
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

const results = { feather: [], react: [] };
try {
  for (let r = 0; r < rounds; r++) {
    // Alternate the order so that thermal drift doesn't favour one side.
    for (const n of r % 2 ? names.toReversed() : names) {
      console.log(`round ${r + 1}/${rounds}: ${n}`);
      results[n].push(await runPage(n));
    }
  }
} finally {
  server.close();
}

function median(values) {
  const s = values.toSorted((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const hash = (s) => createHash("md5").update(s).digest("hex");
const rows = Object.keys(results.react[0].total).map((name) => {
  const outputs = names.flatMap((n) => results[n].map((x) => hash(x.html[name])));
  if (new Set(outputs).size !== 1) throw new Error(`Rendered output differs for "${name}"`);
  const of = (n, kind) => median(results[n].flatMap((x) => x[kind][name]));
  const feather = of("feather", "total");
  const react = of("react", "total");
  return {
    name,
    feather,
    react,
    ratio: feather / react,
    featherJs: of("feather", "script"),
    reactJs: of("react", "script"),
  };
});
rows.sort((a, b) => a.ratio - b.ratio);

console.log("\nMedian ms, including layout but not paint. JS columns exclude layout.");
console.table(
  Object.fromEntries(
    rows.map(({ name, ...r }) => [
      name,
      Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Number(v.toFixed(2))])),
    ]),
  ),
);
const mb = (n, key) => `${(median(results[n].map((x) => x[key])) / 1e6).toFixed(1)} MB`;
console.table(
  Object.fromEntries(
    names.map((n) => [
      n,
      {
        "min+gzip": `${(size[n] / 1000).toFixed(1)} kB`,
        "heap, 10k rows": mb(n, "heap10k"),
        "heap growth, 50 create/clear": mb(n, "leak50"),
        "rows kept after swap/remove/append": Object.values(results[n][0].identity).join(" / "),
      },
    ]),
  ),
);

if (args.includes("--chart")) {
  writeCharts(rows, path.join(dir, "../assets"));
  writeSizeCharts(size, path.join(dir, "../assets"));
  writeTable(rows, path.join(dir, "../README.md"));
  console.log("Updated assets/bench*.svg and the README table");
}
