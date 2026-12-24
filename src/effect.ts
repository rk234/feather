type Subscribers = Set<Effect<unknown>>;

export type Effect<T> = {
  run: () => T;
  deps: Set<Subscribers>; // set of effects that are subscribed to this one
  children: Effect<unknown>[]; // effects created under this one
  contexts: Map<symbol, any>;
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
    contexts: owner?.contexts ?? new Map(),
  };

  owner?.children.push(e);
  return e.run();
}

// runs function within a new effect scope under owner
export function scope<T>(parent: Effect<any> | null, fn: () => T): () => void {
  const e: Effect<void> = {
    run: () => {},
    deps: new Set(),
    children: [],
    contexts: parent?.contexts ?? new Map(),
  };
  parent?.children.push(e);
  let prevOwner = owner;
  let prevObserver = observer;
  observer = null;
  owner = e;
  try {
    fn();
  } finally {
    owner = prevOwner;
    observer = prevObserver;
  }
  return () => {
    dispose(e);
    const i = parent?.children.indexOf(e) ?? -1;
    if (i !== -1) parent?.children.splice(i, 1);
  };
}

export function dispose<T>(e: Effect<T>) {
  for (const subs of e.deps) {
    subs.delete(e);
  }
  e.deps.clear();
  e.children.forEach((c) => dispose(c));
  e.children = [];
}
