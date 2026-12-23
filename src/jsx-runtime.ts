export const Fragment: unique symbol = Symbol("feather.frag");

export type Props = Record<string, any>;
export type Component = (props: any) => Child;
export type Child = VNode | string | number | boolean | null | undefined | Child[] | (() => Child);
export type Key = string | number;
export type ElementType = string | typeof Fragment | Component;

export type VNode = {
  type: ElementType;
  props: Props;
  children: Child;
  key?: Key;
};

type EventProps<E extends Element> = {
  [K in keyof HTMLElementEventMap as `on${Capitalize<K>}`]?: (
    event: HTMLElementEventMap[K] & { currentTarget: E },
  ) => void;
};

type HTMLProps<E extends Element> = EventProps<E> & {
  children?: Child;
  className?: string;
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
  console.log("[jsx]: ", type);
  console.log("[jsx]: children", children);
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
