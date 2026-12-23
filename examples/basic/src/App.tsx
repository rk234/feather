import { state } from "feather";
import logo from "../../../assets/logo.svg";
import logoDark from "../../../assets/logo-dark.svg";
import { If } from "feather";

export function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1>
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset={logoDark} />
          <img className="w-64" src={logo} alt="feather" />
        </picture>
      </h1>
      <Counter />
    </main>
  );
}

function Counter() {
  // Updates the DOM by hand until feather has signals.
  const [count, setCount] = state(0);

  return (
    <button
      className="cursor-pointer rounded-lg bg-brand-strong px-4 py-2 text-white hover:bg-brand-strong/90"
      onClick={() => setCount(count() + 1)}
    >
      Count: {count} <If condition={() => count() % 2 == 0}>(Even!)</If>
    </button>
  );
}
