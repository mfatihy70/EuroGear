import { match, clickedPath } from "../../shared/routes";
import { announce, EVENTS } from "../contract";
import { remotes } from "./remotes";

let latest = 0; // so a slow remote can't overwrite a page the user already navigated away from

async function render() {
  const mine = ++latest;
  const outlet = document.getElementById("outlet")!;
  const hit = match(location.pathname);
  if (!hit) {
    outlet.textContent = "Page not found";
    return;
  }

  // load the remote's bundle on demand (the browser caches it after the first time)
  try {
    await import(/* @vite-ignore */ remotes[hit.route.remote]);
  } catch {
    // if one remote is down only its pages break, header and the rest keep working
    if (mine === latest)
      outlet.textContent = `The "${hit.route.remote}" module is not available right now.`;
    return;
  }
  if (mine !== latest) return;

  const page = document.createElement(hit.route.tag);
  for (const [name, value] of Object.entries(hit.params))
    page.setAttribute(name, value);
  outlet.replaceChildren(page);
  announce(EVENTS.navigated, location.pathname);
}

function go(path: string) {
  history.pushState({}, "", path);
  render();
}

export function startRouter() {
  addEventListener("popstate", render);
  document.addEventListener("click", (e) => {
    const path = clickedPath(e);
    if (path) {
      e.preventDefault();
      go(path);
    }
  });
  // remotes can't call us, they send this event instead
  window.addEventListener(EVENTS.navigate, (e) =>
    go((e as CustomEvent<string>).detail),
  );
  render();
}
