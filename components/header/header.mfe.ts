import { EgElement } from "../../shared/kit";
import { EVENTS } from "../../microfrontend/contract";
import css from "./header.css";
import html from "./header.html";

class EgHeader extends EgElement {
  constructor() {
    super();
    this.mount(css, html);
  }
  connectedCallback() {
    // micro-frontend: no router import, the shell announces every page change on window
    this.listen(window, EVENTS.navigated, (e) =>
      this.#highlight((e as CustomEvent<string>).detail),
    );
    this.#highlight(location.pathname);
  }
  #highlight(path: string) {
    this.root
      .querySelectorAll<HTMLAnchorElement>("nav a[data-path]")
      .forEach((a) => a.classList.toggle("active", a.dataset.path === path));
  }
}
customElements.define("eg-header", EgHeader);
