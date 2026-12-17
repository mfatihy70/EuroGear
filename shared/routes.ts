// route table both routers use. `tag` = the page element, `remote` = which micro-frontend
// bundle has it (the classical variant ignores that)
export interface Route {
  path: string;
  tag: string;
  remote: string;
}

export const routes: Route[] = [
  { path: "/", tag: "eg-catalog", remote: "catalog" },
  {
    path: "/product/:product-id",
    tag: "eg-product-detail",
    remote: "product-detail",
  },
  { path: "/cart", tag: "eg-cart", remote: "cart" },
  { path: "/seller", tag: "eg-seller-dashboard", remote: "seller" },
  { path: "/account", tag: "eg-account", remote: "account" },
];

// "/product/7" -> { route, params: { 'product-id': '7' } }. params end up as attributes on the page element
export function match(pathname: string) {
  const parts = pathname.split("/").filter(Boolean);
  for (const route of routes) {
    const pattern = route.path.split("/").filter(Boolean);
    if (pattern.length !== parts.length) continue;
    const params: Record<string, string> = {};
    const ok = pattern.every((seg, i) =>
      seg.startsWith(":")
        ? ((params[seg.slice(1)] = parts[i]), true)
        : seg === parts[i],
    );
    if (ok) return { route, params };
  }
  return null;
}

// if the click was on a link inside our app, returns its path (links sit in shadow roots, hence composedPath)
export function clickedPath(e: MouseEvent): string | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey)
    return null;
  const a = e
    .composedPath()
    .find((n): n is HTMLAnchorElement => n instanceof HTMLAnchorElement);
  return a && a.origin === location.origin ? a.pathname : null;
}
