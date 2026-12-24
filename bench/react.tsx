/** @jsxImportSource react */
import { memo, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { run } from "./harness";
type Row = { id: number; label: string };
let rows: Row[] = [],
  count = 0,
  id = 1;
let setR: (r: Row[]) => void, setS: (n: number) => void, setC: (n: number) => void;
const build = (n: number): Row[] =>
  Array.from({ length: n }, () => {
    const i = id++;
    return { id: i, label: "row " + i };
  });
const setRows = (r: Row[]) => {
  rows = r;
  flushSync(() => setR(r));
};
const select = (i: number) => flushSync(() => setS(i));
const remove = (i: number) => setRows(rows.filter((r) => r.id !== i));
const RowC = memo(({ row, sel }: { row: Row; sel: boolean }) => (
  <tr className={sel ? "danger" : ""}>
    <td>{row.id}</td>
    <td>
      <a onClick={() => select(row.id)}>{row.label}</a>
    </td>
    <td>
      <a onClick={() => remove(row.id)}>x</a>
    </td>
  </tr>
));
function Count() {
  const [c, s] = useState(0);
  setC = s;
  return <p id="count">{c}</p>;
}
function Table() {
  const [r, sr] = useState<Row[]>([]);
  const [s, ss] = useState(0);
  setR = sr;
  setS = ss;
  return (
    <table>
      <tbody>
        {r.map((x) => (
          <RowC key={x.id} row={x} sel={x.id === s} />
        ))}
      </tbody>
    </table>
  );
}
run({
  mount: (el) =>
    flushSync(() =>
      createRoot(el).render(
        <div>
          <Count />
          <Table />
        </div>,
      ),
    ),
  create: (n) => {
    id = 1;
    setRows(build(n));
  },
  replace: (n) => setRows(build(n)),
  append: (n) => setRows([...rows, ...build(n)]),
  update10: () => setRows(rows.map((r, i) => (i % 10 ? r : { ...r, label: r.label + " !" }))),
  updateOne: () => setRows(rows.map((r, i) => (i === 5 ? { ...r, label: r.label + " !" } : r))),
  select: () => select(rows[5].id),
  swap: () => {
    const d = rows.slice();
    [d[1], d[998]] = [d[998], d[1]];
    setRows(d);
  },
  remove: () => remove(rows[5].id),
  clear: () =>
    flushSync(() => {
      setS(0);
      rows = [];
      setR(rows);
    }),
  tick: () => {
    count++;
    flushSync(() => setC(count));
  },
});
