type Api = {
  mount(el: HTMLElement): void;
  create(n: number): void;
  replace(n: number): void;
  append(n: number): void;
} & Record<"update10" | "updateOne" | "select" | "swap" | "remove" | "clear" | "tick", () => void>;
declare const gc: () => void;
const trs = () => document.querySelectorAll("tr");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export async function run(a: Api) {
  try {
    const out: any = { script: {}, total: {}, html: {}, identity: {} };
    a.mount(document.getElementById("app")!);
    const heap = async () => {
      await sleep(50);
      gc();
      await sleep(20);
      gc();
      return (performance as any).memory.usedJSHeapSize;
    };
    const c1 = () => a.create(1000),
      c10 = () => a.create(10000);
    const tests: [string, () => void, () => void, number][] = [
      ["Create 1,000 rows", () => {}, c1, 10],
      ["Create 10,000 rows", () => {}, c10, 4],
      ["Replace 1,000 rows", c1, () => a.replace(1000), 10],
      ["Append 1,000 to 1,000 rows", c1, () => a.append(1000), 10],
      ["Update every 10th of 1,000", c1, a.update10, 10],
      ["Update 1 row of 10,000", c10, a.updateOne, 4],
      ["Select 1 of 1,000 rows", c1, a.select, 10],
      ["Swap 2 of 1,000 rows", c1, a.swap, 10],
      ["Remove 1 of 1,000 rows", c1, a.remove, 10],
      ["Clear 1,000 rows", c1, a.clear, 10],
      [
        "Update a counter 1,000 times",
        () => {},
        () => {
          for (let i = 0; i < 1000; i++) a.tick();
        },
        10,
      ],
    ];
    for (const [name, setup, op, n] of tests) {
      const s: number[] = [],
        t: number[] = [],
        warm = n > 5 ? 5 : 1;
      for (let i = 0; i < n + warm; i++) {
        a.clear();
        setup();
        void document.body.offsetHeight;
        await sleep(0);
        gc();
        await sleep(0);
        const t0 = performance.now();
        op();
        const t1 = performance.now();
        void document.body.offsetHeight;
        const t2 = performance.now();
        if (i >= warm) {
          s.push(t1 - t0);
          t.push(t2 - t0);
        }
      }
      out.script[name] = s;
      out.total[name] = t;
      out.html[name] =
        document.getElementById("app")!.textContent + [...trs()].map((x) => x.className).join();
    }
    for (const k of ["swap", "remove", "append"] as const) {
      a.clear();
      c1();
      const before = new Set(trs());
      if (k === "append") a.append(1000);
      else a[k]();
      out.identity[k] = [...trs()].filter((x) => before.has(x)).length;
    }
    a.clear();
    const b = await heap();
    c10();
    out.heap10k = (await heap()) - b;
    a.clear();
    const l0 = await heap();
    for (let i = 0; i < 50; i++) {
      c1();
      a.clear();
    }
    out.leak50 = (await heap()) - l0;
    await fetch("/result", { method: "POST", body: JSON.stringify(out) });
  } catch (e: any) {
    await fetch("/result", { method: "POST", body: JSON.stringify({ error: e.stack }) });
  }
}
