import { state } from "feather";

export function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-3xl font-extralight italic">feather</h1>
      <Counter />
    </main>
  );
}

function Counter() {
  // Updates the DOM by hand until feather has signals.
  const [count, setCount] = state(0)

  return (
    <button
      className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500"
      onClick={() => setCount(count() + 1)}
    >
      Count: {count}
    </button>
  );
}
