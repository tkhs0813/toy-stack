import { signal } from "@toy-stack/reactivity";
import type { VNode } from "@toy-stack/vdom";

export type RouteComponent = () => VNode;

export interface Route {
  path: string;
  component: RouteComponent;
}

const currentPath = signal(location.pathname);

function matchRoute(routes: Route[], path: string): RouteComponent | null {
  return routes.find((r) => r.path === path)?.component ?? null;
}

export function createRouter(routes: Route[]) {
  window.addEventListener("popstate", () => {
    currentPath.set(location.pathname);
  });

  document.addEventListener("click", (e) => {
    const target = (e.target as HTMLElement).closest("a");
    if (!target) return;
    const href = target.getAttribute("href");
    if (!href || href.startsWith("http")) return;

    e.preventDefault();
    history.pushState(null, "", href);
    currentPath.set(href);
  });

  return {
    currentPath,
    resolve(): VNode {
      const component = matchRoute(routes, currentPath.get());
      return component ? component() : null;
    },
  };
}
