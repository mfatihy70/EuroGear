import { match, clickedPath } from "../shared/routes";

const listeners = new Set<(path: string) => void>();

// put the page element for the current url into #outlet
function render() {
  const outlet = document.getElementById("outlet")!;
  const hit = match(location.pathname);
  if (!hit) {
    outlet.textContent = "Page not found";
    return;
  }
  const page = document.createElement(hit.route.tag); // e.g. <eg-product-detail>
  for (const [name, value] of Object.entries(hit.params))
    page.setAttribute(name, value);
  outlet.replaceChildren(page);
  listeners.forEach((fn) => fn(location.pathname));
}

export const router = {
  go(path: string) {
    history.pushState({}, "", path);
    render();
  },
  // components import the router and ask to be told about navigation
  subscribe(fn: (path: string) => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  start() {
    addEventListener("popstate", render); // back/forward buttons
    document.addEventListener("click", (e) => {
      const path = clickedPath(e);
      if (path) {
        e.preventDefault();
        router.go(path);
      }
    });
    render();
  },
};
