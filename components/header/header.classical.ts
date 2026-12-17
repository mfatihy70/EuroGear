import { EgElement } from "../../shared/kit";
import { router } from "../../classical/router";
import css from "./header.css";
import html from "./header.html";

class EgHeader extends EgElement {
  constructor() {
    super();
    this.mount(css, html);
  }
  connectedCallback() {
    // classical: we import the router and ask it directly
    this.cleanups.push(router.subscribe((path) => this.#highlight(path)));
    this.#highlight(location.pathname);
  }
  #highlight(path: string) {
    this.root
      .querySelectorAll<HTMLAnchorElement>("nav a[data-path]")
      .forEach((a) => a.classList.toggle("active", a.dataset.path === path));
  }
}
customElements.define("eg-header", EgHeader);
