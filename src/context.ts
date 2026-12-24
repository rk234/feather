import { owner } from "./effect.ts";
import type { Child } from "./jsx-runtime.ts";

type CreateContextReturn<T> = [
  ({ value, children }: { value: T; children: Child }) => Child,
  () => T | undefined,
];

export function createContext<T>(): CreateContextReturn<T> {
  const sym = Symbol();

  const Provider = ({ value, children }: { value: T; children: Child }) => {
    if (owner) owner.contexts = new Map(owner?.contexts).set(sym, value);
    return children;
  };

  const use = () => owner?.contexts.get(sym);

  return [Provider, use];
}
