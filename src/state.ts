import { observer, type Effect } from "./effect.ts";

export function state<T>(init: T): [() => T, (n: T) => void] {
  const subscribers = new Set<Effect<unknown>>();
  console.log(subscribers)
  let value: T = init;
  const get = () => {
    if (observer) {
      subscribers.add(observer);
      observer.deps.add(subscribers)
    }

    return value;
  };

  const set = (n: T): void => {
    if (Object.is(n, value)) return;
    value = n;
    [...subscribers].forEach(s => {
      if (subscribers.has(s))
        s.run()
    })
  };

  return [get, set]
}
