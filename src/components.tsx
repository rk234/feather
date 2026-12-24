import { List, vnode, type Child, type VNode } from "./jsx-runtime.ts";
import { memo } from "./memo.ts";

export type ForProps<T> = {
  each: () => T[];
  fallback?: Child;
  children: (item: T, index: number) => Child;
};

export function For<T>({ children, ...props }: ForProps<T>) {
  // return <>{() => (each().length === 0 ? fallback : each().map((v, i) => children(v, i)))}</>;
  return vnode(
    List,
    props,
    children
  )
}

type IfProps<T> = {
  condition: () => T;
  otherwise?: Child;
  children: VNode | Child | ((value: T) => Child);
};

export function If<T>({ condition, otherwise, children }: IfProps<T>) {
  const show = memo(() => !!condition());
  return (
    <>
      {() =>
        show() ? (typeof children === "function" ? children(condition()) : children) : otherwise
      }
    </>
  );
}
