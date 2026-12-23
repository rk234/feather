import { effect } from "./effect.ts";
import { state } from "./state.ts";

export function memo<T>(fn: () => T) {
  const [val, setVal] = state(undefined as T);
  effect(() => {
    setVal(fn());
  });
  return val;
}
