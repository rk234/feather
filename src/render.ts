import { DefaultConfig, type FeatherConfig } from "./config.ts";
import { effect, owner, scope, untrack, type Effect } from "./effect.ts";
import { isVNode, List, type Child, type Key, type ListVNode, type Props } from "./jsx-runtime.ts";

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

function createRow(
  owner: Effect<any> | null,
  parent: Node,
  node: Child,
  before: Node | null,
  config: FeatherConfig,
): Row {
  const start = parent.insertBefore(document.createTextNode(""), before);
  const end = parent.insertBefore(document.createTextNode(""), before);
  const stop = scope(owner, () => mount(parent, node, end, config));
  return { start, end, stop };
}

function moveBefore(start: Node, end: Node, before: Node | null) {
  let curr: Node | null = start;
  while (curr !== null && curr !== end) {
    const next: Node | null = curr.nextSibling;
    curr.parentNode?.moveBefore(curr, before);
    curr = next;
  }
  curr?.parentNode?.moveBefore(end, before);
}

function removeRange(start: Node, end: Node) {
  let curr: Node | null = start;
  while (curr != null && curr !== end) {
    const next: ChildNode | null = curr?.nextSibling ?? null;
    curr?.parentNode?.removeChild(curr);
    curr = next;
  }
  curr?.parentNode?.removeChild(end);
}

type Row = {
  start: Node;
  end: Node;
  stop: () => void;
};

function mountList<T>(
  parent: Node,
  listNode: ListVNode<T>,
  before: Node | null,
  config: FeatherConfig,
) {
  if (listNode.type !== List) return;

  let rows = new Map<Key, Row>();
  const { each } = listNode.props;
  const { children } = listNode;

  // const start = document.insertBefore(document.createTextNode(""), before);
  const end = parent.insertBefore(document.createTextNode(""), before);

  let parentEffectOwner = owner;
  let fallbackRow: Row | null = null;

  effect(() => {
    if (fallbackRow) {
      fallbackRow.stop();
      removeRange(fallbackRow.start, fallbackRow.end);
      fallbackRow = null;
    }

    const items = each().map(children);

    const key = (v: Child) => (isVNode(v) && v.key !== undefined ? v.key : Symbol());
    const newRowKeys = new Set<Key>(items.map(key));
    const newRows = new Map<Key, Row>();
    let cursor: Node | null = end;

    // remove old rows that no longer exist
    for (const [key, row] of rows) {
      if (!newRowKeys.has(key)) {
        row.stop();
        removeRange(row.start, row.end);
      }
    }

    // insert or move the remaining rows
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      const k = key(item);
      if (rows.has(k)) {
        // existing row, move it only if out of place
        const row = rows.get(k)!;
        if (row.end.nextSibling !== cursor) moveBefore(row.start, row.end, cursor);
        cursor = row.start;
        newRows.set(k, row);
      } else {
        // new row
        const row = createRow(parentEffectOwner, parent, item, cursor, config);
        cursor = row.start;
        newRows.set(k, row);
      }
    }

    if (items.length === 0) {
      fallbackRow = createRow(parentEffectOwner, parent, listNode.props.fallback, end, config);
    }
    rows = newRows;
  });
}

function mount(parent: Node, node: Child, before: Node | null, config: FeatherConfig) {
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
      mountList(parent, node as ListVNode<any>, before, config);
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
