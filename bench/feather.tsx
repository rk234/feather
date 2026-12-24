/** @jsxImportSource feather */
import { state, render, For } from "feather";
import { run } from "./harness";
type Row = { id: number; label: () => string; setLabel: (s: string) => void };
const [rows, setRows] = state<Row[]>([]);
const [selected, setSelected] = state(0);
const [count, setCount] = state(0);
let id = 1;
const build = (n: number): Row[] =>
  Array.from({ length: n }, () => {
    const i = id++;
    const [label, setLabel] = state("row " + i);
    return { id: i, label, setLabel };
  });
const select = (i: number) => setSelected(i);
const remove = (i: number) => setRows(rows().filter((r) => r.id !== i));
function App() {
  return (
    <div>
      <p id="count">{count}</p>
      <table>
        <tbody>
          <For each={rows} fallback={null}>
            {(r: Row) => (
              <tr key={r.id} className={() => (selected() === r.id ? "danger" : "")}>
                <td>{r.id}</td>
                <td>
                  <a onClick={() => select(r.id)}>{r.label}</a>
                </td>
                <td>
                  <a onClick={() => remove(r.id)}>x</a>
                </td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  );
}
run({
  mount: (el) => render(<App />, el),
  create: (n) => {
    id = 1;
    setRows(build(n));
  },
  replace: (n) => setRows(build(n)),
  append: (n) => setRows([...rows(), ...build(n)]),
  update10: () => {
    const d = rows();
    for (let i = 0; i < d.length; i += 10) d[i].setLabel(d[i].label() + " !");
  },
  updateOne: () => {
    const r = rows()[5];
    r.setLabel(r.label() + " !");
  },
  select: () => select(rows()[5].id),
  swap: () => {
    const d = rows().slice();
    [d[1], d[998]] = [d[998], d[1]];
    setRows(d);
  },
  remove: () => remove(rows()[5].id),
  clear: () => {
    setSelected(0);
    setRows([]);
  },
  tick: () => setCount(count() + 1),
});
