import baseCss from "./base.css";

export type Values = Record<
  string,
  string | number | boolean | null | undefined
>;

// goes through all elements with data-<attr>="key" and applies the value for that key
// (keys that are not in `v` are left alone, so you can fill a template in several steps)
function hooks(
  root: ParentNode,
  attr: string,
  apply: (el: HTMLElement, x: Values[string]) => void,
  v: Values,
) {
  root.querySelectorAll<HTMLElement>(`[data-${attr}]`).forEach((el) => {
    const key = el.getAttribute(`data-${attr}`)!;
    if (key in v) apply(el, v[key]);
  });
}

// the whole "template engine": data-text, data-src, data-href and data-show in the html files
export function fill(root: ParentNode, v: Values) {
  hooks(root, "text", (el, x) => (el.textContent = String(x ?? "")), v);
  hooks(root, "href", (el, x) => el.setAttribute("href", String(x ?? "")), v);
  hooks(root, "show", (el, x) => (el.hidden = !x), v);
  hooks(
    root,
    "src",
    (el, x) =>
      x ? el.setAttribute("src", String(x)) : el.removeAttribute("src"),
    v,
  );
}

// stamps <template data-tpl="name"> once per item into <tbody data-list="name"> (or whatever has data-list)
export function repeat<T>(
  root: ParentNode,
  name: string,
  items: T[],
  each: (row: DocumentFragment, item: T) => void,
) {
  const tpl = root.querySelector<HTMLTemplateElement>(
    `template[data-tpl=${name}]`,
  )!;
  const rows = items.map((item) => {
    const row = tpl.content.cloneNode(true) as DocumentFragment;
    each(row, item);
    return row;
  });
  root.querySelector(`[data-list=${name}]`)!.replaceChildren(...rows);
}

// base class of every eg-* element: shadow root, css/html setup and listener cleanup
export class EgElement extends HTMLElement {
  protected root = this.attachShadow({ mode: "open" });
  protected cleanups: Array<() => void> = [];

  // css + html are the component's own files, base.css is the shared look
  protected mount(css: string, html: string) {
    this.root.innerHTML = `<style>${baseCss}${css}</style>${html}`;
  }
  protected $<T extends HTMLElement = HTMLElement>(selector: string) {
    return this.root.querySelector(selector) as T;
  }
  // addEventListener that gets undone automatically when the element leaves the page
  protected listen(target: EventTarget, type: string, fn: EventListener) {
    target.addEventListener(type, fn);
    this.cleanups.push(() => target.removeEventListener(type, fn));
  }
  disconnectedCallback() {
    this.cleanups.forEach((undo) => undo());
    this.cleanups = [];
  }
}
