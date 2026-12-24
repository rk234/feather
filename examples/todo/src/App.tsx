import { For, If, state } from "feather";
import mark from "../../../assets/mark.svg";

// `done` is its own state, so toggling a todo updates its row in place.
type Todo = {
  id: number;
  text: string;
  done: () => boolean;
  setDone: (done: boolean) => void;
};

const filters = ["All", "Active", "Completed"] as const;
type Filter = (typeof filters)[number];

const emptyMessage: Record<Filter, string> = {
  All: "Your list is empty. Write a todo above and press Enter.",
  Active: "No active todos. Write one above to add it.",
  Completed: "Nothing completed yet. Tick a todo to see it here.",
};

let nextId = 1;

function createTodo(text: string): Todo {
  const [done, setDone] = state(false);
  return { id: nextId++, text, done, setDone };
}

export function App() {
  const [todos, setTodos] = state<Todo[]>([
    createTodo("Try feather"),
    createTodo("Build something small"),
  ]);
  const [filter, setFilter] = state<Filter>("All");

  const remaining = () => todos().filter((todo) => !todo.done()).length;
  const heading = () => {
    const count = remaining();
    if (count === 0) return "Nothing left to do";
    return count === 1 ? "1 thing to do" : `${count} things to do`;
  };
  const visible = () => {
    const current = filter();
    if (current === "All") return todos();
    return todos().filter((todo) => todo.done() === (current === "Completed"));
  };

  const addTodo = (event: SubmitEvent & { currentTarget: HTMLFormElement }) => {
    event.preventDefault();
    const form = event.currentTarget;
    const text = String(new FormData(form).get("text")).trim();
    if (!text) return;
    setTodos([...todos(), createTodo(text)]);
    form.reset();
  };

  return (
    <main className="mx-auto max-w-xl px-5 py-12 sm:py-24">
      <h1 className="text-2xl font-medium" aria-live="polite">
        {heading}
      </h1>

      <form
        className="mt-6 flex items-center gap-3 border-b border-ink/25 pb-2 transition-colors focus-within:border-brand dark:border-white/25 dark:focus-within:border-brand"
        onSubmit={addTodo}
      >
        <img className="size-7 shrink-0" src={mark} alt="" />
        <input
          className="min-w-0 flex-1 bg-transparent py-1 text-lg outline-none placeholder:text-ink/70 dark:placeholder:text-white/60"
          name="text"
          placeholder="Write a todo"
          aria-label="New todo"
          autocomplete="off"
        />
        <button className="cursor-pointer rounded-md bg-brand-strong px-4 py-1.5 text-white hover:bg-brand-strong/90">
          Add
        </button>
      </form>

      <ul className="mt-4">
        <For
          each={visible}
          fallback={
            <li className="py-3 text-ink/80 dark:text-white/70">{() => emptyMessage[filter()]}</li>
          }
        >
          {(todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              onRemove={() => setTodos(todos().filter((t) => t !== todo))}
            />
          )}
        </For>
      </ul>

      <footer className="mt-8 flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex gap-5" role="group" aria-label="Filter todos">
          {filters.map((name) => (
            <button
              className="cursor-pointer border-b-2 border-transparent py-1 text-ink/80 hover:text-ink aria-pressed:border-ink/60 aria-pressed:text-ink dark:text-white/70 dark:hover:text-white dark:aria-pressed:border-white/60 dark:aria-pressed:text-white"
              aria-pressed={() => filter() === name}
              onClick={() => setFilter(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <If condition={() => remaining() < todos().length}>
          <button
            className="cursor-pointer py-1 text-ink/80 underline-offset-4 hover:underline dark:text-white/70"
            onClick={() => setTodos(todos().filter((todo) => !todo.done()))}
          >
            Clear completed
          </button>
        </If>
      </footer>
    </main>
  );
}

function TodoItem({ todo, onRemove }: { todo: Todo; onRemove: () => void }) {
  return (
    <li className="flex items-start">
      <button
        className="group flex min-w-0 flex-1 cursor-pointer items-start gap-4 py-2.5 pl-0.5 text-left"
        role="checkbox"
        aria-checked={todo.done}
        onClick={() => todo.setDone(!todo.done())}
      >
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-ink/50 transition-colors group-hover:border-ink group-aria-checked:border-transparent group-aria-checked:bg-brand-strong dark:border-white/50 dark:group-hover:border-white dark:group-aria-checked:border-transparent">
          <span className="-mt-0.5 h-3 w-1.5 rotate-45 border-r-2 border-b-2 border-white opacity-0 group-aria-checked:opacity-100" />
        </span>
        <span className="min-w-0 wrap-break-word">
          <span className="pen-stroke transition-colors group-aria-checked:text-ink/75 dark:group-aria-checked:text-white/60">
            {todo.text}
          </span>
        </span>
      </button>
      <button
        className="-mr-4 size-11 shrink-0 cursor-pointer text-xl leading-none text-ink/60 hover:text-ink dark:text-white/50 dark:hover:text-white"
        aria-label={`Delete ${todo.text}`}
        onClick={onRemove}
      >
        ×
      </button>
    </li>
  );
}
