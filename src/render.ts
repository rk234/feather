import { DefaultConfig, type FeatherConfig } from "./config.ts";
import { effect, untrack } from "./effect.ts";
import type { Child, Props } from "./jsx-runtime.ts";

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
    console.log(parent);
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
      console.log(type);
      const el = document.createElement(type);
      bindProps(el, props);
      parent.insertBefore(el, before);

      mount(el, node.children, null, config);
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
