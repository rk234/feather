<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
    <img src="assets/logo.svg" alt="feather" width="320">
  </picture>
</h1>

A minimal and performant frontend web framework with fine-grained reactivity and JSX templating. Feather uses signals to make the minimal DOM updates necessary when state changes (no virtual DOM!). It offers similar or better performance compared to React in most use cases (see [benchmarks](#benchmarks)).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/todo-dark.gif">
    <img src="assets/todo.gif" alt="Adding, completing, filtering and clearing todos in the feather todo example" width="560">
  </picture>
</p>

## Common constructs

### State

State returns a getter and setter function.

```tsx
import { render, state } from "feather";

function Counter() {
  const [count, setCount] = state(0);
  const doubled = () => count() * 2;

  return (
    <button onClick={() => setCount(count() + 1)}>
      {count} doubled is {doubled}
    </button>
  );
}

render(<Counter />, document.getElementById("app")!);
```

Note that inside JSX, the getter functions should not be called. Always provide functions in places
where you need reactivity.

### Reactive attributes

```tsx
import { state } from "feather";

function Toggle() {
  const [on, setOn] = state(false);

  return (
    <button className={() => (on() ? "on" : "off")} aria-pressed={on} onClick={() => setOn(!on())}>
      {() => (on() ? "On" : "Off")}
    </button>
  );
}
```

Similarly, provide a function when you want an attribute to be reactive.

### Memos

`memo` caches a derived value. It recomputes when state it read changes, and only updates its subscribers when the result is different.

```tsx
import { memo, state } from "feather";

function Cart() {
  const [prices, setPrices] = state([5, 10]);
  const total = memo(() => prices().reduce((sum, price) => sum + price, 0));

  return (
    <button onClick={() => setPrices([...prices(), 5])}>
      Total: {total} {() => (total() >= 20 ? "(free shipping)" : "")}
    </button>
  );
}
```

### Effects

`effect` runs immediately, then again whenever state it reads inside changes.

```tsx
import { effect, state } from "feather";

const [name, setName] = state("feather");

effect(() => {
  document.title = name();
});

setName("todos"); // updates the title
```

### Conditionals

```tsx
import { If, state } from "feather";

function Greeting() {
  const [loggedIn, setLoggedIn] = state(false);

  return (
    <If condition={loggedIn} otherwise={<button onClick={() => setLoggedIn(true)}>Log in</button>}>
      <p>Welcome back!</p>
    </If>
  );
}
```

### Lists

Give each row a `key` to keep its DOM nodes when the list changes. Rows kept between renders aren't updated, so put fields that change in their own `state`.

```tsx
import { For, state } from "feather";

function Fruits() {
  const [fruits, setFruits] = state([
    { id: 1, name: "Apple" },
    { id: 2, name: "Pear" },
  ]);

  return (
    <>
      <ul>
        <For each={fruits} fallback={<li>No fruit left</li>}>
          {(fruit, index) => <li key={fruit.id}>{fruit.name}</li>}
        </For>
      </ul>
      <button onClick={() => setFruits(fruits().slice(1))}>Eat one</button>
    </>
  );
}
```

### Context

Context provides a value to every component below a provider.

```tsx
import { createContext, state } from "feather";

const [ThemeProvider, useTheme] = createContext<() => string>();

function App() {
  const [theme, setTheme] = state("light");

  return (
    <ThemeProvider value={theme}>
      <Label />
      <button onClick={() => setTheme("dark")}>Go dark</button>
    </ThemeProvider>
  );
}

function Label() {
  const theme = useTheme();
  return <p>Theme: {theme}</p>;
}
```
Note that you need to pass a getter to keep the value reactive. The closest provider takes precedence when nested.

## Examples

The todo example among others can be found in [`examples`](examples). To run the todo example:

```sh
pnpm install
pnpm build
pnpm --filter example-todo dev
```

## Benchmarks

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/bench-dark.svg">
  <img src="assets/bench.svg" alt="Bar chart of Feather's time relative to React for 11 operations. Full numbers are in the table below." width="760">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/bench-size-dark.svg">
  <img src="assets/bench-size.svg" alt="Bar chart of minified and gzipped bundle size: Feather 1.5 kB, React with React DOM 69.3 kB." width="760">
</picture>

<details>
<summary>Full numbers</summary>

| Operation                    | Feather |   React | Feather / React |
| ---------------------------- | ------: | ------: | --------------: |
| Update a counter 1,000 times | 0.91 ms | 2.46 ms |           0.37× |
| Create 10,000 rows           |  299 ms |  369 ms |           0.81× |
| Select 1 of 1,000 rows       | 0.67 ms | 0.80 ms |           0.83× |
| Remove 1 of 1,000 rows       | 3.28 ms | 3.54 ms |           0.93× |
| Update every 10th of 1,000   | 8.57 ms | 9.17 ms |           0.93× |
| Update 1 row of 10,000       | 30.1 ms | 31.0 ms |           0.97× |
| Create 1,000 rows            | 22.9 ms | 23.4 ms |           0.98× |
| Replace 1,000 rows           | 28.3 ms | 27.6 ms |           1.03× |
| Append 1,000 to 1,000 rows   | 25.9 ms | 25.1 ms |           1.03× |
| Clear 1,000 rows             | 5.50 ms | 5.28 ms |           1.04× |
| Swap 2 of 1,000 rows         | 22.7 ms | 21.8 ms |           1.04× |

Medians over 5 fresh browser runs per framework: 50 samples per operation, or 20 for those with 10,000 rows. React updates are wrapped in `flushSync`.

To run them yourself, with Chrome or Chromium installed:

```sh
pnpm install
pnpm bench
```

Set `CHROME_PATH` if your browser isn't found. `pnpm bench 5 --chart` runs 5 rounds instead of 3 and updates the charts and the table above.

</details>
