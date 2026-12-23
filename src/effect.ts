type Subscribers = Set<Effect<unknown>>;

export type Effect<T> = {
  run: () => T;
  deps: Set<Subscribers>; // set of effects that are subscribed to this one
  children: Effect<unknown>[]; // effects created under this one
};

export let owner: Effect<unknown> | null = null;
export let observer: Effect<unknown> | null = null;

export function untrack<T>(fn: () => T) {
  let prev = observer;
  observer = null;
  try {
    return fn();
  } finally {
    observer = prev;
  }
}

export function effect<T>(fn: () => T): T {
  const e: Effect<T> = {
    run: () => {
      dispose(e); // reset this effect
      let prevOwner = owner;
      let prevOserver = observer;
      observer = e;
      owner = e;
      try {
        return fn();
      } finally {
        observer = prevOserver;
        owner = prevOwner;
      }
    },
    deps: new Set(),
    children: [],
  };

  owner?.children.push(e);
  return e.run();
}

function dispose<T>(e: Effect<T>) {
  for (const subs of e.deps) {
    subs.delete(e);
  }
  e.deps.clear();
  e.children.forEach((c) => dispose(c));
  e.children = [];
}
