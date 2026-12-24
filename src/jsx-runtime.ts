import type { ForProps } from "./components.tsx";

export const Fragment: unique symbol = Symbol.for("feather.frag");
export const List: unique symbol = Symbol.for("feather.list");

export type Props = Record<string, any>;
export type Component = (props: any) => Child;
export type Child =
  | VNode
  | string
  | number
  | boolean
  | null
  | undefined
  | Child[]
  | ((...args: any[]) => Child);
export type Key = string | number | symbol;
export type ElementType = string | typeof Fragment | typeof List | Component;

export type VNode = {
  type: ElementType;
  props: Props;
  children: Child;
  key?: Key;
};

export function isVNode(node: Child): node is VNode {
  return typeof node === "object" && node !== null && !Array.isArray(node);
}

export type ListVNode<T> = {
  type: typeof List;
  props: ForProps<T>;
  children: (item: T, index: number) => Child;
  key?: Key;
};

export function listVNode<T>(
  props: ForProps<T>,
  children: (item: T, index: number) => Child,
  key?: Key,
): ListVNode<T> {
  return {
    type: List,
    props,
    children,
    key,
  };
}

export function vnode(type: ElementType, props: Props, children: Child, key?: Key): VNode {
  return {
    type,
    props,
    children,
    key,
  };
}

type EventProps<E extends Element> = {
  [K in keyof HTMLElementEventMap as `on${Capitalize<K>}`]?: (
    event: HTMLElementEventMap[K] & { currentTarget: E },
  ) => void;
};

type HTMLProps<E extends Element> = EventProps<E> & {
  children?: Child;
  className?: string | (() => string);
  style?: Partial<CSSStyleDeclaration>;
  [attr: string]: unknown;
};

export namespace JSX {
  export type Element = VNode;
  // What may appear as a tag: intrinsic names, or functions returning any Child
  export type ElementType = keyof IntrinsicElements | Component;
  export interface ElementChildrenAttribute {
    children: {};
  }
  export interface IntrinsicAttributes {
    key?: Key;
  }
  export type IntrinsicElements = {
    [K in keyof HTMLElementTagNameMap]: HTMLProps<HTMLElementTagNameMap[K]>;
  };
}

export function jsx(type: ElementType, props: Props, key?: Key): JSX.Element {
  const { children, ...rest } = props;
  return {
    type,
    props: rest,
    children,
    key,
  };
}

export function createElement(
  type: ElementType,
  config: (VNode["props"] & { key?: Key }) | null,
  ...children: Child[]
): VNode {
  const { key, ...props } = config ?? {};
  let c = null;
  if (children.length) c = children.length === 1 ? children[0] : children;
  return { type, props, key, children: c };
}

export { jsx as jsxs, jsx as jsxDEV };
