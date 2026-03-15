/// <reference path="./jsx.d.ts" />
export type VNode =
  | {
      type: string;
      props: Record<string, any>;
      children: VNodeChild[];
    }
  | string
  | number
  | null;

export type VNodeChild = VNode;

export function h(
  type: string,
  props: Record<string, any> | null,
  ...children: VNodeChild[]
) {
  return {
    type,
    props: props ?? {},
    children,
  };
}

export function render(vnode: VNode, container: HTMLElement): void {
  container.appendChild(createElement(vnode));
}

function isEventProp(key: string): boolean {
  return key.startsWith("on") && key.length > 2;
}

function getEventName(key: string): string {
  return key.slice(2).toLowerCase(); // onClick → click
}

function createElement(vnode: VNode): Node {
  if (typeof vnode === "string" || typeof vnode === "number") {
    return document.createTextNode(String(vnode));
  }
  if (vnode === null) {
    return document.createTextNode("");
  }

  const el = document.createElement(vnode.type);

  for (const [key, value] of Object.entries(vnode.props)) {
    if (isEventProp(key)) {
      el.addEventListener(getEventName(key), value as EventListener); // ← 変更
    } else {
      el.setAttribute(key, String(value));
    }
  }

  for (const child of vnode.children) {
    el.appendChild(createElement(child));
  }

  return el;
}

export function patch(el: Node, oldVNode: VNode, newVNode: VNode): Node {
  if (isDifferentType(oldVNode, newVNode)) {
    const newEl = createElement(newVNode);
    el.parentNode!.replaceChild(newEl, el);
    return newEl;
  }

  if (typeof newVNode === "string" || typeof newVNode === "number") {
    if (el.textContent !== String(newVNode)) {
      el.textContent = String(newVNode);
    }
    return el;
  }

  if (newVNode === null) return el;

  const element = el as HTMLElement;
  patchProps(element, (oldVNode as any).props, newVNode.props);
  patchChildren(element, (oldVNode as any).children, newVNode.children);

  return el;
}

function isDifferentType(oldVNode: VNode, newVNode: VNode): boolean {
  if (typeof oldVNode !== typeof newVNode) return true;
  if (typeof oldVNode === "object" && typeof newVNode === "object") {
    if (oldVNode === null || newVNode === null) return oldVNode !== newVNode;
    return oldVNode.type !== newVNode.type;
  }

  return false;
}

function patchProps(
  el: HTMLElement,
  oldProps: Record<string, any>,
  newProps: Record<string, any>,
): void {
  for (const key of Object.keys(oldProps)) {
    if (!(key in newProps)) {
      if (isEventProp(key)) {
        el.removeEventListener(getEventName(key), oldProps[key]);
      } else {
        el.removeAttribute(key);
      }
    }
  }
  for (const [key, value] of Object.entries(newProps)) {
    if (oldProps[key] !== value) {
      if (isEventProp(key)) {
        el.removeEventListener(getEventName(key), oldProps[key]);
        el.addEventListener(getEventName(key), value as EventListener);
      } else {
        el.setAttribute(key, String(value));
      }
    }
  }
}

function patchChildren(
  el: HTMLElement,
  oldChildren: VNodeChild[],
  newChildren: VNodeChild[],
): void {
  const max = Math.max(oldChildren.length, newChildren.length);
  for (let i = 0; i < max; i++) {
    const oldChild = oldChildren[i] ?? null;
    const newChild = newChildren[i] ?? null;

    if (oldChild === null) {
      el.appendChild(createElement(newChild));
    } else if (newChild === null) {
      el.removeChild(el.childNodes[i]);
    } else {
      patch(el.childNodes[i], oldChild, newChild);
    }
  }
}
