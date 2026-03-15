import { signal, effect } from "@toy-stack/reactivity";
import { render, patch } from "@toy-stack/vdom";
import type { VNode } from "@toy-stack/vdom";

const count = signal(0);

const view = (): VNode =>
  <div>
    <p>count: {count.get()}</p>
    <button onClick={() => count.set(count.get() + 1)}>+1</button>
  </div>;

let vnode = view();
render(vnode, document.getElementById("app")!);

effect(() => {
  const newVNode = view();
  patch(document.getElementById("app")!.firstChild!, vnode, newVNode);
  vnode = newVNode;
});
