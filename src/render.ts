import { DefaultConfig, type FeatherConfig } from "./config.ts";
import { effect, untrack } from "./effect.ts";
import { isVNode, List, type Child, type Key, type ListVNode, type Props, type VNode } from "./jsx-runtime.ts";

function insert(parent: Node, node: () => Child, before: Node | null, config: FeatherConfig) {
  const start = parent.insertBefore(document.createTextNode(""), before);
  const end = parent.insertBefore(document.createTextNode(""), before);

  return effect(() => {
    if (config.debug && end.parentElement) flash(end.parentElement);

    while (start.nextSibling && start.nextSibling != end) {
      start.nextSibling.remove();
    }
    mount(end.parentNode!, node(), end, config);
  });
}

// Debug: outline an element when an effect re-renders its contents.
function flash(el: Element) {
  el.animate(
    [
      { outline: "4px solid red", outlineOffset: "-2px" },
      { outline: "4px solid transparent", outlineOffset: "-2px" },
    ],
    { duration: 600, easing: "ease-out" },
  );
}

function moveBefore(start: Node, end: Node, before: Node | null) {
  while (start.nextSibling !== null && start.nextSibling !== end) {
    document.moveBefore(start.nextSibling, before)
  }
}

function removeRange(start: Node, end: Node) {
  while (start.nextSibling !== null && start.nextSibling !== end) {
    start.nextSibling.remove();
  }
}

type Row = {
  start: Node,
  end: Node,
  stop: () => void
}

function mountList<T>(parent: Node, listNode: ListVNode<T>, before: Node | null, config: FeatherConfig) {
  if (listNode.type !== List) return;

  let rows = new Map<Key, Row>();
  const { each } = listNode.props;
  const { children } = listNode;

  effect(() => {
    const items = each().map(children);
    const newRows = new Set<Key>(items.map(v => isVNode(v) && v.key ? v.key : Symbol()));

    // remove old rows that no longer exist
    for (const [key, row] of rows) {
      if (!newRows.has(key)) {
        row.stop()
        removeRange(row.start, row.end);
      }
    }

    //TODO: insert or move the remaining rows
  })
}

function mount(parent: Node, node: Child, before: Node | null, config: FeatherConfig) {
  console.log(node);
  if (node === null || node === undefined || typeof node === "boolean") {
    parent.insertBefore(document.createTextNode(""), before);
  } else if (typeof node === "string" || typeof node == "number") {
    parent.insertBefore(document.createTextNode(String(node)), before);
  } else if (Array.isArray(node)) {
    node.forEach((n) => {
      mount(parent, n, before, config);
    });
  } else if (typeof node === "function") {
    insert(parent, node, before, config);
  } else {
    const { type, props } = node;
    if (typeof type == "function") {
      insert(
        parent,
        () => untrack(() => type({ ...props, children: node.children })),
        before,
        config,
      );
    } else if (typeof type == "string") {
      const el = document.createElement(type);
      bindProps(el, props);
      parent.insertBefore(el, before);

      mount(el, node.children, null, config);
    } else if (type === List) {
      parent.insertBefore(document.createTextNode("[list]"), before);
    } else {
      mount(parent, node.children, before, config);
    }
  }
}

export function render(node: Child, root: Node, config: FeatherConfig = DefaultConfig) {
  mount(root, node, null, config);
}

function bindProps(el: HTMLElement, props: Props) {
  for (const [key, value] of Object.entries(props)) {
    if (key === "className") {
      if (typeof value == "function") {
        effect(() => {
          el.className = value();
        });
      } else {
        el.className = value;
      }
    } else if (key.startsWith("on")) {
      el.addEventListener(key.substring(2).toLowerCase(), value);
    } else if (typeof value === "function") {
      effect(() => {
        el.setAttribute(key, value());
      });
    } else {
      el.setAttribute(key, value);
    }
  }
}
